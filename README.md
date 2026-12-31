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
