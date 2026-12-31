// Fluid Cloud Pro · 2027 — Nuxt 4 配置（Pro 版）
// 静态生成后由 scripts/assemble.mjs 把 index.html + _nuxt/ 写回仓库根目录，
// GitHub Pages 继续从 main 根目录提供服务（baseURL 固定 /tongziling-pro/）。
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  ssr: false,
  devtools: { enabled: false },
  telemetry: false,
  app: {
    baseURL: process.env.NUXT_APP_BASE_URL || '/tongziling-pro/',
    head: {
      title: 'Fluid Cloud Pro · 沉浸',
      htmlAttrs: {
        lang: 'zh-CN',
        'data-theme': 'dark',
        'data-skin': 'pro'
      },
      bodyAttrs: {
        class: 'skin-pro'
      },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width,initial-scale=1,viewport-fit=cover' },
        { name: 'theme-color', content: '#080a12' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
        { name: 'apple-mobile-web-app-title', content: 'Fluid Cloud Pro' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'build', content: 'pro-folia-v7-207' }
      ],
      link: [
        { rel: 'manifest', href: 'manifest.webmanifest' },
        { rel: 'apple-touch-icon', href: 'assets/icon-192.png' },
        { rel: 'preconnect', href: 'https://zm.wwoyun.cn', crossorigin: '' },
        { rel: 'preconnect', href: 'https://api.vkeys.cn', crossorigin: '' },
        { rel: 'preconnect', href: 'https://p1.music.126.net', crossorigin: '' }
      ],
      style: [
        {
          key: 'fc27-shell',
          children: 'html,body,#__nuxt{height:100%;margin:0}html:not(.fc27-legacy-on) #__nuxt{background:#080a12}.fc27-nuxt-fallback{position:fixed;inset:0;display:grid;place-items:center;color:#f4f6fb;font:600 14px/1.6 system-ui,sans-serif;text-align:center;padding:24px}#__nuxt:empty::after{content:"Fluid Cloud";position:fixed;inset:0;display:grid;place-items:center;color:#7f89a3;font:800 20px/1 system-ui,sans-serif;letter-spacing:.08em;animation:fc27pulse 1.4s ease infinite}@keyframes fc27pulse{50%{opacity:.4}}'
        }
      ]
    }
  }
})
