> 当前生产版本为 770f0e6d。以 [真实 AI 对话验收](AI-CLOSURE.md) 为准，下方为旧版记录。

> 最新正式版本为 2b44dd62，详见 [正式发布验收](LIVE-PROTOCOL.md)。早期记录均按当时状态保留。

# BIGE V1 · AI 人格镜像

Behavior · Identity · Growth · Expression ｜ 行为、身份、成长、表达

Be Individual. Grow. Explore.

BIGE 根据 AI 能真实观察到的互动，生成一张可编辑的四维人格海报。免费、无账户、无问卷。观察仅代表可见情境，不用于诊断或能力评定。

## 本地运行

本次在 macOS、Node 24.24、pnpm 11 上构建。生成脚本直接加载 TypeScript，建议使用 Node 24。仓库有 pnpm-lock.yaml，推荐用 pnpm 安装锁定依赖。也可以在独立环境用 npm install 安装。无需密钥、数据库、平台账户或环境变量。

```sh
pnpm install --frozen-lockfile
npm run dev
```

开发地址为 http://localhost:5173 。预览构建版使用以下命令。

```sh
npm run build
npm run preview
```

预览地址为 http://localhost:4173 。不要双击 dist/index.html，资源与路由使用站点根路径。构建会先生成角色与协议，再执行 tsc 和 Vite。预览服务读取 public/_headers 模拟安全策略，开发服务有热更新，隔离验收使用预览版。

## 体验路径

1. 首页主按钮复制含 https://bige.life/ai 的请求。由本人把它发给自己的 AI。也可仅复制链接。剪贴板权限不足时出现可选中的文本。
2. AI 在用户明确请求时按静态协议分析，返回可点击链接。[公开协议](https://bige.life/ai) 已上线。遇到 AI 不支持打开链接的情况，可从 [备用入口](https://bige.life/import) 复制完整指令并导入 JSON。
3. 本地合成结果可直接打开 [人类重启键](http://localhost:4173/result#v=1&d=78&j=24&r=86&c=20&e=AAAA&lang=zh)、[混合镜像](http://localhost:4173/result#v=1&d=50&j=24&r=86&c=20&e=AAAA&lang=zh)、[待探索镜像](http://localhost:4173/result#v=1&d=u&j=u&r=u&c=u&e=NNNN&lang=zh)。首页示例和图鉴链接走 /sample，页面标注合成示例。
4. 在结果页可选 4:5 或 9:16，默认匿名，也可添加昵称、改写或隐藏公开文案、关闭四维标记。下载与分享使用预览同一 Blob。支持文件分享时调用系统分享面板，不支持时下载 PNG，用户主动取消时不再下载。社交文案和二维码均只带通用首页地址。
5. 中英文切换保留当前编辑状态，不调用翻译服务。AI 自己填写的 line 和手动编辑的文字保持原文。所有编辑仅在当前页面内生效，刷新回到原链接，不会回写链接。

## 路由和代码

| 路径 | 内容 |
| --- | --- |
| src/main.tsx、style.css | 首页、角色图鉴、示例、结果、导入、中英文界面和错误状态 |
| src/model.ts | 四维定义、原型、文案、合成数据及确定性计算 |
| src/parse.ts | URL fragment、JSON、Markdown 代码块的统一校验 |
| src/cards.ts | 浏览器本地画布、分行排版、通用二维码、PNG 编码 |
| scripts/art.mjs | 18 组独立矢量插画与纸纹生成，含两种非单一原型 |
| public/characters、public/icons | 透明 SVG、1500 × 1500 PNG、192 × 192 小图 |
| scripts/protocol.mjs | 生成静态 /ai、/ai/schema.json、/llms.txt 及备用指令 |
| src/prompts.json、src/vectors.json | 构建时生成，分别与协议正文和角色 SVG 保持一致 |
| public/_headers、vite.config.js | 静态安全头、本地协议路由和预览策略 |
| tests | 模型、资源、浏览器交互、网络及导出验收 |
| output | 本地验收材料，不发布、不随 Git 跟踪 |
| dist | 可交付的静态站点，唯一预期发布目录 |

## V1 数据约定

请求使用 /result# 后的参数。版本为 1，lang 只接受 zh 或 en。示例 JSON 如下。

```json
{"v":1,"d":78,"j":24,"r":86,"c":20,"e":"AAAA","lang":"zh"}
```

| 字段 | 0–44 | 56–100 |
| --- | --- | --- |
| d 动力 | 探索 S | 创造 B |
| j 判断 | 证据 E | 价值 V |
| r 节奏 | 深耕 D | 迭代 I |
| c 联结 | 自主 A | 共创 C |

45–55 为混合。e 依次对应 d、j、r、c。A 代表充分的重复观察，需要整数。L 为有限的单次或局部观察，可暂填整数，无可靠依据时填字符串 u。N 为未观察，必须填 u。优先判断信息是否足够，有 L 或 N 一律待探索。全 A 且任一维混合时返回混合镜像。只有其他情况才由前端匹配 16 种原型。

可选 line 为 1–56 个字符，URL 中需 encodeURIComponent，不能确定时请 AI 直接省略。省略时显示原型默认句。收到无效编码、超长文案、重复键、额外字段、错误版本或不一致的证据时显示错误。输入最大长度 2048 个 UTF-16 代码单元。V1 无时间字段，不推测链接日期，已淘汰或未知版本按不支持处理。

## 隐私与资源

- 不请求 AI API、私聊、外部字体、第三方分析或身份授权。无 Cookie、画像存储、钱包、支付、链上操作或账户后端。系统字体依次使用 Arial、苹方、微软雅黑和设备默认无衬线字体，不分发字体文件。生僻字覆盖取决于设备。
- URL 片段通常不随 HTTP 请求发送，仍可能出现在历史、聊天、复制内容和浏览器扩展中。公开信息不可放入私密内容。规则能拒绝常见联系方式格式、网址及危险字符，无法理解所有姓名和隐私语义。分享前应核对文字。
- 结果页使用固定的全部矢量资源包，角色选择与图像合成均在本地完成。首页与图鉴按需请求展示素材，与个人结果无关。昵称、文案和分数不写入元信息。生成 SVG 来自本项目的固定绘图程序，输入只当文本处理。
- 页面不接受远程图片、外部重定向或自定义 SVG。静态响应头限制资源和脚本来源、嵌入、引用来源及硬件权限。可变文件每次重新验证缓存。没有联网爬取和自动提交。

## 验收复现

在 4173 预览运行期间，另开终端执行以下命令。首次运行需安装 Playwright 浏览器。

```sh
npx playwright install chromium webkit
npm run typecheck
npm test
npm run sheet
npm run accept
```

验收只使用合成数据。浏览器脚本会重新输出 output/playwright 截图和 output/cards 的 32 张中文合成海报。独立图册为 output/characters.png。浏览器版本、验收范围和边界见 [验收记录](ACCEPTANCE.md)。

## Cloudflare Pages 生产运行与回退

生产站点为 [bige.life](https://bige.life/) 和 [www.bige.life](https://www.bige.life/)。独立项目名 bige-life，直接上传静态目录 dist，生产分支标识 main。没有连接 Git 自动发布。当前生产部署快照为 https://2b44dd62.bige-life.pages.dev 。旧站点原有的两个 BIGE 域名已迁出，其他项目代码和部署历史保留。

### 运行检查

在已安装 Playwright 浏览器的项目目录中执行以下命令。只使用合成数据。测试不会向第三方 AI 发送消息。

```sh
node tests/live.mjs bige.life
node tests/live.mjs www.bige.life
```

每次发布前先运行本地测试。留存现有部署 ID 和 dist。经授权后可使用已登录的 Wrangler 在 BIGE 目录执行以下命令。先用独立预览分支验证，再单独发布 main。确保项目名为 bige-life。GitHub 仓库与 Pages 独立管理。

```sh
npm run build
wrangler pages deploy dist --project-name bige-life --branch staging
# 预览验收通过并获准正式发布后
wrangler pages deploy dist --project-name bige-life --branch main
```

保留 public/_headers 的 no-transform，防止边缘自动插入统计脚本。生产快照 a0077bee 的 /ai 跳转至 /ai/，/result 使用单页回退。现行版本由 scripts/routes.mjs 生成 ai.html、result.html、sample.html、import.html 和 404.html，/ai 直接提供静态协议，不存在的文件返回 404。[专项验收记录](PROTOCOL-CHECK.md) 列出了预览和正式构建的区别。robots.txt 经过 Cloudflare 托管规则处理，未修改全域爬虫策略。

### 回退

在 Cloudflare Pages 的 bige-life 项目内选择已验证的历史生产部署进行回退，也可从留存的发布包中重新上传 dist。保留现有域名和 DNS 指向，重新执行正式站检查。首个部署未加 no-transform，不建议回退到该版本。若需要恢复旧站，须另行确认撤回 BIGE 服务，再按本地 output/release/before.json 和 dns-before.txt 恢复旧绑定。禁止删除其他项目或改动无关记录。
