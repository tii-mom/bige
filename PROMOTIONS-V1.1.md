# BIGE V1.1 自有项目推广 · 本地候选验收

状态为待审批。没有推送、合并、发布或改动 DNS。仅对两个目标的公开文档和标志做只读检查，无钱包、交易或 A9 API 请求。未修改其他项目。

## 基线与变更

原 main 没有提交，原文件未跟踪。使用单独索引创建本地快照 332de1b83064dd6dec113069cf24291fd5655be1，在独立工作树的 candidate/bige-v1.1-promotions 分支增量开发。基线构建的 index-CkMyJNl7.js、index-DsP4aIiN.css、/ai/my-card、/llms.txt、/ai/schema.json 与生产响应逐字节相同。生产没有可核对的源码提交号。原目录 Git 状态前后一致。后续不得将此根快照当作已有远端分支直接强推。

| 文件 | 改动 |
|---|---|
| src/promotions.ts | 强类型双语配置，enabled 为品牌总开关，placements.home 与 placements.result 分别控制位置 |
| src/PartnerPromotions.tsx | 独立组件，仅接收语言和位置，空列表不生成任何节点 |
| src/main.tsx | 首页样张和图鉴之间、有效结果页完整解读之后挂载 |
| src/style.css | 卡片网格、响应式排版、焦点和悬停 |
| public/projects/3api.svg、public/projects/a9.svg | 未改色、未修改的官网 SVG，合计 3231 字节 |
| tests/promotions.mjs | 位置、开关、双语、外链隔离、截图和布局回归 |
| tests/browser.mjs | 修正已过时的中文协议断言，匹配生产已有“真实可见的互动”，未更改协议 |
| PROMOTIONS-V1.1.md | 验收与回退说明 |

## 本地验收

- 构建、类型检查、6 项单元测试通过。实际在 4260、4261 端口回放构建前后两套文件，沿用项目 headers。推广测试使用 node tests/promotions.mjs http://localhost:4261 http://localhost:4260。既有 browser、resilience 脚本以临时副本指向本地 4261 端口。
- Chromium 中英文首页与结果页检查 320、375、390、430、1280、1440 px，桌面等高、手机堆叠、无横向溢出。WebKit 另测 320、390 px 双语，原回归套件另覆盖六档宽度。390 和 1440 的完整截图在本地 output/v11，index.html 对照查看。
- 使用此前真实 ChatGPT 结果在本地回放五句原文，刷新后仍为五项且推广低于解读。交付截图只保留四维分数路径，避免存储私人短评。未发起新 AI 会话。合成样张、图鉴、主入口链接复制、JSON 导入、错误态、16 种角色海报、二维码解码及分享下载回退通过。原生分享用模拟系统接口核查文件参数，未向他人发送。生产基线 /play 已回到首页，未发现可玩的挑战流程，保留路由且不插入推广，不计作挑战玩法通过。
- 各品牌和各位置开关独立验证，全关无残留。浏览器未主动发起第三方 HTTP 请求。两处 CTA 在 Chromium 与 WebKit 键盘激活后拦截新窗口首个请求，核对完整 HTTPS 地址、无来源头、无附加参数、无 opener，不加载对方脚本。另行只读 GET 两个公开目标均为 HTTP 200 HTML，无重定向。链接无归因或追踪。真实点击后外站仍能获得常规网络信息。
- 公开协议各 HTML、schema.json、llms.txt、纯文本协议、robots 和 headers 与基线逐字节一致。相同输入下导出的 PNG 和发帖文案完全一致。对照 PNG SHA-256 为 04368ba7fa0d9a8fe44375f9c1d8fb1f5e6018735eb319b43bc124300b4c8d28。二维码仅指向 https://bige.life 。

## 发布门禁与回退

[3API 接入页](https://3api.shop/api-relay) 标注独立第三方服务。只宣传 API 接入，不推广页面内其他业务。[官网图标](https://3api.shop/logo.svg) 的 SHA-256 为 82975b674c5c61f068a01ddd6b9d0aee457981b983bb8bd039ce7ab3519b1330。

[A9 绿皮书](https://a9.lat/greenpaper/) 本次只读检查为 v17.5，含通关条件、奖励分配、本金风险、主网核验。推广仅描述协议、规则及验证，双语可见数字资产风险。[绿皮书引用的原始图标](https://a9.lat/mark.svg?v=4dc71ad651ac) 的 SHA-256 为 4dc71ad651aca88df53ef3e1569a2af3825f315f0d46680cfbf3e7ba9abc86a8。

两个品牌当前仅在候选构建中启用。正式投放前需再次核对落地页、标志及绿皮书、风险披露、投放地区与项目合规审批。以上技术核验不代表合规许可。未通过则将对应 enabled 设为 false 后重新构建并复验。无明确发布授权不得上线。

局部回退可关闭某个品牌或位置，重新构建。完整回退可在候选分支 revert 本次增量提交，或在正式发布后恢复发布前记录的 Pages 部署，不改 DNS。当前无需生产回退。原始主工作树保留，不执行 reset 或 clean。
