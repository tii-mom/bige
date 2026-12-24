# BIGE 公开协议与结果解读 · 正式发布验收

生产版本 2b44dd62，预览版本 2d9f12d9。bige.life 和 www.bige.life 绑定均为 active。未进行 DNS 写入，未修改旧项目 ideapilot-web。需要回退时在 bige-life 的 Pages 部署记录恢复 a0077bee，保留两条绑定，按旧版本的 /ai/ 和结果页重新核验。不要将域名指回旧展示馆。

正式站首页复制 https://bige.life/ai/bige-v1 。/ai 同步提供完整协议。两者均有独立静态 HTML、BIGE 标题、站标和分享元信息。旧 /logo.jpg、/favicon.ico 和 Apple 图标路径均返回新角色。两个域名 22 个请求与构建产物逐字节相符，详情见 output/live-v1/http.txt。站点无法强制刷新第三方缓存或既有聊天里的卡片。

本次助手通过普通 HTTPS 读取指令，按给定合成数据构造结果链接。未调取任何用户画像或账号。独立联网检索工具无法获取该域名，未验证 ChatGPT、Claude、Gemini 客户端的自主抓取。若读取失败可使用 /import 复制完整指令、导入 JSON。

执行 node tests/protocol-preview.mjs live 复验。Chromium 桌面与 WebKit 手机模拟视口均通过禁用 JS 读协议、JSON Schema 校验、结果渲染、证据限制、异常拒绝、导入和 PNG 下载。AAAL 展示待探索镜像，AAAA 对照为造浪者。四维解读与练习根据链接字段在本地推演，不声称知道具体经历，任何持有同一链接的人都能看到同样的解读。海报不包含该段文字。两个尺寸下载与画布像素一致，二维码解码为通用首页。文件分享参数使用模拟接口核验，实际验证了不支持时转为下载，未做真机发送。测试记录和截图见 output/live-v1。
