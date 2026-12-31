# 流体云 Pro · 沉浸

全功能版（与 `dodk3/tongziling` 同一套引擎），只换沉浸皮肤。

- 线上：<https://dodk3.github.io/tongziling-pro/>
- 皮肤：深黑底 / 悬浮胶囊导航 / 封面全屏动态背景

## 怎么更新

在 `tongziling` 仓库改完后执行：

```bash
python3 scripts/make-pro.py            # 生成全功能 Pro 页
bash scripts/sync-pro-repo.sh          # 同步到本仓库并推送
```

`index.html` 与 `assets/*.js|css` 都是生成/复制产物，不要在这里手改。

## Nuxt 4 架构（2027.0 Pro）

- 入口：`legacy/index.html`（原 Pro 引擎模板，功能/播放器/登录/搜索原样保留）
- 外壳：`app/app.vue`（Nuxt 4，`ssr: false`，按原时序恢复样式与脚本）
- 配置：`nuxt.config.ts`，`baseURL` 默认 `/tongziling-pro/`
- 装配：`npm run build:pages` 后由 `scripts/assemble.mjs` 生成根目录 `index.html` 与 `_nuxt/`
- 2027 UI 层：`assets/v27-2027.css` / `assets/v27-2027.js`（夜航 2027、零绿色、新开机动画、五种场景布局）
