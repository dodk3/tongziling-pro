// Fluid Bridge — 本机 ClassIsland × Fluid Cloud 状态/控制桥
// 默认监听 127.0.0.1:17890，提供 WebSocket /ws 与 HTTP /health /state /command。
package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"log"
	"net"
	"net/http"
	"os"
	"sync"
	"time"

	"github.com/gorilla/websocket"
)

const Version = "1.0.0"

type LyricState struct {
	Prev string `json:"prev"`
	Cur  string `json:"cur"`
	Next string `json:"next"`
}

type PlaybackState struct {
	Title    string     `json:"title"`
	Artist   string     `json:"artist"`
	Cover    string     `json:"cover"`
	Playing  bool       `json:"playing"`
	Position float64    `json:"position"`
	Duration float64    `json:"duration"`
	TrackID  string     `json:"trackId,omitempty"`
	Source   string     `json:"source,omitempty"`
	Volume   float64    `json:"volume,omitempty"`
	Lyric    LyricState `json:"lyric"`
	Updated  int64      `json:"updated"`
}

type ClassState struct {
	State       string `json:"state"` // class | break | school_end | none
	Subject     string `json:"subject"`
	NextSubject string `json:"next,omitempty"`
	Lesson      string `json:"lesson,omitempty"`
	Teacher     string `json:"teacher,omitempty"`
	StartsAt    int64  `json:"startsAt,omitempty"`
	EndsAt      int64  `json:"endsAt,omitempty"`
	EndsIn      int    `json:"endsIn,omitempty"`
	Overrun     int    `json:"overrun,omitempty"`
	Updated     int64  `json:"updated"`
}

type Envelope struct {
	Type     string         `json:"type"`
	Role     string         `json:"role,omitempty"`
	Version  string         `json:"version,omitempty"`
	Action   string         `json:"action,omitempty"`
	Value    any            `json:"value,omitempty"`
	Playback *PlaybackState `json:"playback,omitempty"`
	Class    *ClassState    `json:"class,omitempty"`
}

type Client struct {
	conn *websocket.Conn
	role string
	send chan []byte
	done chan struct{}
	mu   sync.Mutex
}

func (c *Client) write(v any) bool {
	b, err := json.Marshal(v)
	if err != nil {
		return false
	}
	c.mu.Lock()
	defer c.mu.Unlock()
	c.conn.SetWriteDeadline(time.Now().Add(3 * time.Second))
	if err := c.conn.WriteMessage(websocket.TextMessage, b); err != nil {
		return false
	}
	return true
}

type Hub struct {
	mu       sync.RWMutex
	clients  map[*Client]bool
	playback PlaybackState
	class    ClassState
	started  time.Time
}

func newHub() *Hub {
	return &Hub{
		clients: make(map[*Client]bool),
		playback: PlaybackState{
			Title: "", Artist: "", Playing: false, Updated: time.Now().UnixMilli(),
		},
		class:   ClassState{State: "none", Updated: time.Now().UnixMilli()},
		started: time.Now(),
	}
}

func (h *Hub) snapshot() Envelope {
	h.mu.RLock()
	defer h.mu.RUnlock()
	p := h.playback
	c := h.class
	return Envelope{Type: "snapshot", Playback: &p, Class: &c}
}

func (h *Hub) add(c *Client) {
	h.mu.Lock()
	h.clients[c] = true
	h.mu.Unlock()
}

func (h *Hub) remove(c *Client) {
	h.mu.Lock()
	_, ok := h.clients[c]
	delete(h.clients, c)
	h.mu.Unlock()
	if ok {
		close(c.done)
	}
}

func (h *Hub) countByRole(role string) int {
	h.mu.RLock()
	defer h.mu.RUnlock()
	n := 0
	for c := range h.clients {
		if c.role == role {
			n++
		}
	}
	return n
}

func (h *Hub) broadcast(except *Client, env Envelope) {
	b, err := json.Marshal(env)
	if err != nil {
		return
	}
	h.mu.RLock()
	clients := make([]*Client, 0, len(h.clients))
	for c := range h.clients {
		if c != except {
			clients = append(clients, c)
		}
	}
	h.mu.RUnlock()
	for _, c := range clients {
		select {
		case c.send <- b:
		case <-c.done:
		default:
			// 慢客户端直接断开，防止阻塞课堂端
			go c.conn.Close()
		}
	}
}

func (h *Hub) setPlayback(p PlaybackState) {
	now := time.Now().UnixMilli()
	p.Updated = now
	h.mu.Lock()
	h.playback = p
	h.mu.Unlock()
	h.broadcast(nil, Envelope{Type: "state", Playback: &p})
}

func (h *Hub) setClass(c ClassState) {
	c.Updated = time.Now().UnixMilli()
	h.mu.Lock()
	h.class = c
	h.mu.Unlock()
	h.broadcast(nil, Envelope{Type: "class", Class: &c})
}

var upgrader = websocket.Upgrader{
	ReadBufferSize:  4096,
	WriteBufferSize: 4096,
	CheckOrigin:     func(r *http.Request) bool { return true },
}

func (h *Hub) handleWS(w http.ResponseWriter, r *http.Request) {
	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("ws upgrade: %v", err)
		return
	}
	role := r.URL.Query().Get("role")
	if role == "" {
		role = "console"
	}
	c := &Client{conn: conn, role: role, send: make(chan []byte, 32), done: make(chan struct{})}
	h.add(c)
	defer func() {
		h.remove(c)
		conn.Close()
	}()
	log.Printf("client connected role=%s remote=%s", role, r.RemoteAddr)

	// writer pump
	go func() {
		for {
			select {
			case <-c.done:
				return
			case msg := <-c.send:
				c.mu.Lock()
				conn.SetWriteDeadline(time.Now().Add(3 * time.Second))
				err := conn.WriteMessage(websocket.TextMessage, msg)
				c.mu.Unlock()
				if err != nil {
					conn.Close()
					return
				}
			}
		}
	}()

	// 先发快照
	snap := h.snapshot()
	if b, err := json.Marshal(snap); err == nil {
		select {
		case c.send <- b:
		default:
		}
	}

	conn.SetReadLimit(256 * 1024)
	for {
		_, raw, err := conn.ReadMessage()
		if err != nil {
			log.Printf("client left role=%s: %v", role, err)
			return
		}
		var env Envelope
		if err := json.Unmarshal(raw, &env); err != nil {
			continue
		}
		switch env.Type {
		case "hello":
			if env.Role != "" {
				h.mu.Lock()
				c.role = env.Role
				h.mu.Unlock()
			}
			if b, err := json.Marshal(h.snapshot()); err == nil {
				select {
				case c.send <- b:
				default:
				}
			}
		case "state":
			if env.Playback != nil {
				h.setPlayback(*env.Playback)
			}
		case "class":
			if env.Class != nil {
				if env.Class.Updated == 0 {
					env.Class.Updated = time.Now().UnixMilli()
				}
				h.setClass(*env.Class)
			}
		case "command":
			cmd := Envelope{Type: "command", Action: env.Action, Value: env.Value}
			// 插件/网页/控制台发出的指令都转发给所有播放端，同时回显给其它控制端
			h.mu.RLock()
			var players []*Client
			for cl := range h.clients {
				if cl.role == "player" {
					players = append(players, cl)
				}
			}
			h.mu.RUnlock()
			if len(players) == 0 {
				// 无播放端：写回发送者一条 feedback
				c.write(Envelope{Type: "feedback", Action: env.Action, Value: "no-player"})
				continue
			}
			h.broadcast(nil, cmd)
		case "ping":
			c.write(Envelope{Type: "pong", Value: time.Now().UnixMilli()})
		}
	}
}

func withCORS(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type")
		w.Header().Set("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next(w, r)
	}
}

func writeJSON(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	_ = json.NewEncoder(w).Encode(v)
}

func main() {
	addr := flag.String("addr", "127.0.0.1:17890", "listen address")
	showVersion := flag.Bool("version", false, "print version")
	flag.Parse()
	if *showVersion {
		fmt.Println("fluid-bridge", Version)
		return
	}
	if env := os.Getenv("FLUID_BRIDGE_ADDR"); env != "" {
		*addr = env
	}
	hub := newHub()
	mux := http.NewServeMux()
	mux.HandleFunc("/ws", hub.handleWS)
	mux.HandleFunc("/health", withCORS(func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, map[string]any{
			"ok": true, "service": "fluid-bridge", "version": Version,
			"uptime":  int(time.Since(hub.started).Seconds()),
			"players": hub.countByRole("player"), "plugins": hub.countByRole("plugin"),
			"updated": time.Now().UnixMilli(),
		})
	}))
	mux.HandleFunc("/state", withCORS(func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, hub.snapshot())
	}))
	mux.HandleFunc("/class", withCORS(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == http.MethodPost {
			var c ClassState
			if err := json.NewDecoder(r.Body).Decode(&c); err != nil {
				http.Error(w, `{"ok":false,"error":"bad json"}`, http.StatusBadRequest)
				return
			}
			if c.State == "" {
				c.State = "none"
			}
			hub.setClass(c)
			writeJSON(w, map[string]any{"ok": true, "class": c})
			return
		}
		writeJSON(w, hub.snapshot().Class)
	}))
	mux.HandleFunc("/command", withCORS(func(w http.ResponseWriter, r *http.Request) {
		if r.Method != http.MethodPost {
			writeJSON(w, map[string]any{"ok": false, "error": "POST only"})
			return
		}
		var req struct {
			Action string `json:"action"`
			Value  any    `json:"value"`
		}
		if err := json.NewDecoder(r.Body).Decode(&req); err != nil || req.Action == "" {
			http.Error(w, `{"ok":false,"error":"bad command"}`, http.StatusBadRequest)
			return
		}
		hub.broadcast(nil, Envelope{Type: "command", Action: req.Action, Value: req.Value})
		writeJSON(w, map[string]any{"ok": true, "action": req.Action})
	}))
	mux.HandleFunc("/", withCORS(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/" {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		_, _ = w.Write([]byte(consoleHTML))
	}))

	ln, err := net.Listen("tcp", *addr)
	if err != nil {
		log.Fatalf("listen %s: %v", *addr, err)
	}
	log.Printf("Fluid Bridge %s listening on http://%s", Version, ln.Addr())
	srv := &http.Server{Handler: mux, ReadHeaderTimeout: 5 * time.Second}
	if err := srv.Serve(ln); err != nil {
		log.Fatal(err)
	}
}

const consoleHTML = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fluid Bridge</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0b0c11;color:#f3f4f8;font:14px/1.6 "Noto Sans SC","Microsoft YaHei",sans-serif;padding:28px}
.wrap{max-width:920px;margin:0 auto}h1{font-size:24px;margin:0 0 4px;letter-spacing:-.02em}p{color:#9a9eae;margin:0 0 18px;font-size:12px}
.grid{display:grid;grid-template-columns:1.1fr .9fr;gap:14px}@media(max-width:740px){.grid{grid-template-columns:1fr}}
.card{background:#15161d;border:1px solid rgba(255,255,255,.09);border-radius:16px;padding:16px;min-width:0}
.k{font-size:10px;letter-spacing:.12em;color:#8b90a2;font-weight:800;margin-bottom:8px}.row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.cover{width:64px;height:64px;border-radius:12px;object-fit:cover;background:#242633}.t{font-size:16px;font-weight:800}.s{font-size:12px;color:#9a9eae}.lyr{margin-top:12px;font-size:17px;font-weight:800}.prev,.next{font-size:12px;color:#7f8497}
.badge{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:700;background:rgba(255,106,61,.16);color:#ffa27c;border-radius:999px;padding:4px 9px}
.dot{width:7px;height:7px;border-radius:50%;background:#ff6a3d}.dot.off{background:#555}
.btns{display:flex;gap:6px;margin-top:12px;flex-wrap:wrap}button{border:0;border-radius:9px;padding:8px 11px;font:inherit;font-size:12px;font-weight:700;background:rgba(255,255,255,.08);color:#fff;cursor:pointer}button:hover{background:rgba(255,255,255,.16)}button.main{background:#f3f4f8;color:#11131a}
pre{margin:0;font:11px/1.65 ui-monospace,Consolas,monospace;color:#b8c2df;white-space:pre-wrap;word-break:break-all}
.bar{height:4px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden;margin-top:10px}.bar i{display:block;height:100%;background:linear-gradient(90deg,#ff6a3d,#ff9a5c)}
</style></head><body><div class="wrap">
<h1>Fluid Bridge</h1><p>本机 ClassIsland × Fluid Cloud 桥 · 127.0.0.1:17890 · 打开 Fluid Cloud Pro 网页即可自动连接</p>
<div class="grid">
<div class="card"><div class="k">NOW PLAYING / 播放端</div><div class="row"><img class="cover" id="cover" alt=""><div><div class="t" id="title">等待 Fluid Cloud 播放端连接…</div><div class="s" id="artist">在浏览器打开 Fluid Cloud Pro 并播放歌曲</div></div></div>
<div class="bar"><i id="bar" style="width:0"></i></div><div class="s" id="time" style="margin-top:5px">00:00 / 00:00</div>
<div class="prev" id="prev"></div><div class="lyr" id="cur">—</div><div class="next" id="next"></div>
<div class="btns"><button id="prevBtn">上一首</button><button class="main" id="playBtn">播放 / 暂停</button><button id="nextBtn">下一首</button></div></div>
<div class="card"><div class="k">CLASSISLAND / 课表联动</div><div class="row"><span class="badge"><i class="dot" id="cd"></i><span id="cs">未连接插件</span></span><span class="badge" style="background:rgba(79,169,255,.14);color:#9cd0ff"><i class="dot" id="pd"></i><span id="ps">播放端 0</span></span></div>
<div id="cls" style="margin-top:12px;font-size:14px;font-weight:700">当前没有课表事件</div>
<div class="k" style="margin-top:18px">BRIDGE STATE / 实时快照</div><pre id="raw">{}</pre></div>
</div></div>
<script>
var ws,state=null,connected=false;
function $(id){return document.getElementById(id)}
function fmt(s){s=Math.max(0,Math.floor(s||0));var m=Math.floor(s/60),x=s%60;return (m<10?'0':'')+m+':'+(x<10?'0':'')+x}
function render(){
 var p=state&&state.playback||{},c=state&&state.class||{};var d=p.duration||0,t=Math.max(0,Math.min(p.position||0,d||0));
 $('cover').src=p.cover||'';$('title').textContent=p.title||'等待 Fluid Cloud 播放端连接…';$('artist').textContent=p.artist||'在浏览器打开 Fluid Cloud Pro 并播放歌曲';
 $('bar').style.width=(d?Math.min(100,t/d*100):0)+'%';$('time').textContent=fmt(t)+' / '+fmt(d);
 var l=p.lyric||{};$('prev').textContent=l.prev||'';$('cur').textContent=l.cur||'—';$('next').textContent=l.next||'';
 $('playBtn').textContent=p.playing?'暂停':'播放';
 $('cls').textContent=c.state==='class'?('上课中 · '+c.subject+(c.endsIn?' · 剩 '+fmt(c.endsIn):'')):c.state==='break'?('课间 · 下一节 '+(c.nextSubject||'')):c.state==='school_end'?'放学了':(c.state==='none'||!c.state?'当前没有课表事件':'—');
 $('raw').textContent=JSON.stringify(state,null,2);
}
function connect(){
 if(ws){try{ws.close()}catch(e){}}
 ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws?role=console');
 ws.onopen=function(){connected=true;$('pd').classList.remove('off')};
 ws.onclose=function(){connected=false;$('pd').classList.add('off');setTimeout(connect,2000)};
 ws.onmessage=function(e){var m=JSON.parse(e.data);if(m.type==='snapshot'){state={playback:m.playback,class:m.class};render()}else if(m.type==='state'){state.playback=m.playback;render()}else if(m.type==='class'){state.class=m.class;render()}};
}
function send(a){if(ws&&ws.readyState===1)ws.send(JSON.stringify({type:'command',action:a}))}
$('playBtn').onclick=function(){send('toggle')};$('prevBtn').onclick=function(){send('prev')};$('nextBtn').onclick=function(){send('next')};
connect();
</script></body></html>`
