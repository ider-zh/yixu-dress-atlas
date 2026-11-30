# 衣绪 · 世界服饰图谱

衣绪按国家、地区与年代索引历史服饰。每条记录链接馆藏或档案证据，说明穿着的历史背景，并以真人照片风格的 AI 复原图呈现服饰轮廓和细节。新条目由同一网站展示。

## 在本地构建

使用 Node.js 22 或更高版本。共享前端采用 Bootstrap 5.3.8，使用 npm 按锁文件安装依赖。

```sh
npm ci
npm run build
npm test
python -m http.server 8000 --directory dist
```

`npm run build` 从图录和共享前端生成 `dist/`。`npm test` 检查目录层级、唯一 ID、来源链接格式、图片编码及比较条目的引用。上面的 Python 命令可选，用于在 [localhost:8000](http://localhost:8000/) 静态预览。修改内容或页面后重新构建。加入新条目无需编辑共享清单。

## 仓库结构

| 路径 | 内容 |
| --- | --- |
| `catalog/<country>/<region>/<id>.json` | 单条服饰记录 |
| `catalog/<country>/<region>/images/<id>.webp` | AI 真人穿搭复原图 |
| `catalog/<country>/<region>/images/<id>-reference.webp` | 可公开发布的证据图或结构示意，按需提供 |
| `comparisons/` | 引用已有条目的服饰比较 |
| `web/` | 共享前端 |
| `dist/` | 构建生成的网站 |

并行工作按国家和地区分配。每位代理使用独立分支或带独立分支的 worktree，在负责的目录提交源文件。字段和图片规则见[图录格式](docs/catalog.md)，分工、复核和合并流程见[协作规范](AGENTS.md)。GitHub 会在新建 PR 时提供交接模板。
