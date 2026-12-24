> 最新正式版本为 2b44dd62，详见 [正式发布验收](LIVE-PROTOCOL.md)。早期记录均按当时状态保留。

# BIGE · 公开协议专项验收

本次仅发布 Cloudflare Pages 的 protocol-v1 预览。生产发布、DNS、Worker、绑定、旧项目、爬虫规则和 GitHub 均未改动。

## 入口

- [隔离预览](https://protocol-v1.bige-life.pages.dev/) ｜ [固定快照](https://75f75d75.bige-life.pages.dev/) ｜ [中英文 AI 协议](https://protocol-v1.bige-life.pages.dev/ai)
- [指定 AAAL 合成样例](https://protocol-v1.bige-life.pages.dev/result#v=1&d=91&j=22&r=88&c=72&e=AAAL&lang=zh) ｜ [证据充分的对照](https://protocol-v1.bige-life.pages.dev/result#v=1&d=91&j=22&r=88&c=72&e=AAAA&lang=zh)
- [备用导入](https://protocol-v1.bige-life.pages.dev/import) ｜ [llms.txt](https://protocol-v1.bige-life.pages.dev/llms.txt) ｜ [JSON Schema](https://protocol-v1.bige-life.pages.dev/ai/schema.json)

## 正式站只读调查

控制台确认根域和 www 均是已代理 CNAME，TTL 自动，指向 bige-life.pages.dev。命令行的 DNS 查询权限为 403，以上记录来自只读控制台。Pages 两项自定义绑定均为 active。域名对应的 Workers 路由和自定义域名查询均为空。正式项目 bige-life 仍为 a0077bee，旧项目 ideapilot-web 保留原始部署 5f06810b，独立地址仍返回 ALEX LABS 数字玩具展示馆。

本次从 Cloudflare NRT 节点请求正式站，首页正文含 BIGE 标题，/ai 经 308 至 /ai/ 返回独立协议，/llms.txt 与 /ai/schema.json 分别为文本和 JSON。当前生产 /result 的初始文档与首页哈希相同，靠客户端路由呈现结果。没有复现五个地址都返回旧站。当前会话独立联网检索工具无法打开正式或预览地址，未给出可判断的 HTTP 正文，不能认定为旧站、DNS 错误或缓存问题。没有修改 DNS 或清缓存来猜测修复。详见 output/protocol-check 下的 before.txt、after.txt。

## 预览实测

| 请求 | HTTP | Content-Type | 正文与行为 |
| --- | --- | --- | --- |
| / | 200 | text/html | BIGE 主页，主按钮与仅复制链接均指向预览 /ai |
| /ai | 200 | text/html | 无重定向，9086 字节。关闭 JS 仍可读中英四维、16 型、六项认知习惯、证据与隐私限制、链接与导入示例 |
| /llms.txt | 200 | text/plain | 1075 字节，含预览协议、能力限制与字段说明 |
| /ai/schema.json | 200 | application/json | 3636 字节。Ajv 2020 编译成功，验证有效及非法数据 |
| /result | 200 | text/html | 1361 字节，独立标题、提示与 noscript。前端读取片段后作图，不向服务器提交画像 |
| /import | 200 | text/html | 独立入口。复制完整指令，粘贴 Markdown JSON 后得到相同链接和相同 PNG |
| /ai/does-not-exist.json | 404 | text/html | 未命中资源返回实际 404，避免首页伪装为协议 |

当前助手通过 HTTPS GET 提取静态指令，按用户指定的合成输入构造 AAAL 链接。未使用外部模型、真实聊天或账户。桌面 Chromium 1440 × 960 和 WebKit 390 × 844 模拟视口打开同一条链接。动力 91 创造、判断 22 证据、节奏 88 迭代均为 A。联结 72 倾向共创但为 L，显示待探索镜像并展开逐项证据。只有将 e 改成 AAAA 的对照才显示 BEIC 造浪者／全员开工机。NNNN 全未知也返回待探索。缺片段、错误版本、N 与数字冲突、越界、重复参数、危险文案均拒绝生成。

两端均真实下载 1080 × 1350 和 1080 × 1920 PNG，核对解码像素与页面预览一致。文件分享能力不足时实际触发下载，原生分享仅模拟接口并检查文件，未操作真机系统分享面板或对外发送。二维码和社交文案仅指向通用 bige.life 首页，符合原有分享规则。未发现测试分数、证据字段或第三方网络请求外传。未实测 ChatGPT、Claude 或 Gemini 客户端的网页获取和记忆能力，不承诺所有 AI 可读取。无法联网时使用备用导入。

## 可复核材料

output/protocol-check/ 内含 responses.json（状态、类型、重定向、节点、字节数和 SHA-256）、raw-*.body 原文、protocol.txt 解析正文、copied-request.txt、backup-prompt.txt、两端 screenshots（以 desktop- 和 mobile- 开头）、真实卡片、请求列表与 test.log。复验命令为 npm run build:protocol、npm test、node tests/protocol-preview.mjs。最后一项只读测试已部署预览，不发布文件。预览产物使用固定分支别名，禁止把预览产物上传至生产。

## 待批准的正式发布和回退

1. 批准后先只读重新核对生产部署、CNAME、Pages 自定义域名、Workers 路由和旧站归属。若与当前记录相同，无须换绑或动 DNS。保留 a0077bee 快照与旧项目。用 npm run build 生成正式 dist，确认文档、首页复制和导入无预览地址，再仅将 dist 发布到 bige-life 生产环境。
2. 如发现实际绑定已变，暂停发布，保存现有部署 ID、目标、代理、TTL 与回退记录。另获确认后先迁移 www，验证证书、实际正文和结果下载，再迁移根域。出现故障立即将受影响的域名和 CNAME 恢复至切换前的项目与目标，保留原代理和 TTL。不得删除旧项目。只有切换前实际指向 ideapilot-web 时才恢复至其地址。
3. 正式发布后从独立网络与 AI 浏览能力复核裸域和 www 的协议原文、状态、类型、跳转、证据分级、下载和分享。若外部仍见 ALEX LABS，先对比访问时间、最终 URL、CF-Ray、缓存头和正文哈希，排查缓存、旧索引或来源差异。不得仅依据 200 判定通过。若是本次应用回归，回退至 a0077bee 并复核，无须迁移域名。
