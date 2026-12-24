> 最新正式版本为 2b44dd62，详见 [正式发布验收](LIVE-PROTOCOL.md)。早期记录均按当时状态保留。

# BIGE V1 · 生产发布记录

2026-12-24 已直接发布到 Cloudflare Pages 独立项目 bige-life，生产部署 [a0077bee](https://a0077bee.bige-life.pages.dev)。本次直接上传 dist，不依赖 GitHub。没有推送 main，没有更改其他站点的代码、账户、安全策略或资金配置。

| 域名 | 迁移前 | 当前 | Cloudflare 状态 |
| --- | --- | --- | --- |
| [bige.life](https://bige.life/) | ideapilot-web.pages.dev | bige-life.pages.dev | active |
| [www.bige.life](https://www.bige.life/) | ideapilot-web.pages.dev | bige-life.pages.dev | active |

旧项目为 ALEX LABS 展示站。已移除两个 BIGE 自定义域名绑定，保留旧项目及其历史版本以便恢复。两条 CNAME 继续使用 Cloudflare 代理和自动 TTL。迁移过程中 www 曾短暂返回 522，验证完成后已恢复。没有调整无关域名、邮箱记录或整个账户的爬虫策略。

## 正式站验收

- 两个域名均用 Chromium 390px 和 WebKit 1440px 验证 HTTPS 首页、静态 AI 正文、JSON 导入、结果页刷新、1080 × 1350 与 1080 × 1920 下载。四组均通过，见 output/release/live.log。
- 比对正式主域名 64 个静态文件，内容均与 dist 一致。另有 robots.txt 由 Cloudflare 追加托管内容，_headers 是平台配置。/ai 自动跳转 /ai/，/llms.txt、/ai/schema.json、/result、/sample、/import 均可直接访问。
- 首次切换 www 时发现 Cloudflare 尝试插入统计脚本。已增加 no-transform 并重新部署，最终浏览器检查未发现第三方请求或 HTTP 错误。正式结果页返回 noindex、nofollow 与安全策略。
- 公开协议通过普通 HTTPS 和浏览器读取，禁用脚本仍有完整正文。本次会话中的独立联网检索工具无法读取此域名。没有验证 ChatGPT、Claude、Gemini 对新域名的访问和真实记忆。用户可以使用 https://bige.life/import 的完整指令与 JSON 导入。未向外部 AI 发送真实对话或测试账户信息。

构建、运营检查和回退见 README.md。仅发布 dist，不要把整个源码包上传至公网。
