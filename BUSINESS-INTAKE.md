# BIGE 商务推广合作接口契约 v1（待批准）

目前仅有本地界面，禁止生产启用。未创建 Worker、数据库、域名路由或后台。负责人 5 后续负责私人指挥中心。以下路径和阈值是拟定值。

## 公开收件

独立 Worker bige-business-intake，仅挂载 BIGE 的 /api/business/v1/applications。仅接受同源 HTTPS POST，禁止 GET、HEAD、OPTIONS、列表、单条、搜索及状态查询，其他方法返回 405。其他路径 404。Origin 必须严格匹配 https://bige.life 或 https://www.bige.life，不开放跨域。响应 Cache-Control 为 no-store。客户端不附加凭据、来源、查询参数或页面 URL。

请求头 Content-Type 为 application/json，Idempotency-Key 为用户点击时生成的随机 UUID v4，同一提交重试复用。UTF-8 请求体最多 8 KiB，严格拒绝未知键、重复键、错误类型及控制字符。字段如下。

|字段|要求|
|---|---|
|type|promotion、brand 或 other|
|brand|去首尾空白后 1–60 字符|
|contact|3–120 字符，只需一个联系方式|
|message|5–600 字符，允许换行|
|consent|布尔 true，前端默认不勾选|
|consentVersion|固定 bige-business-v1|
|website|防机器人隐藏空字段，必须为空字符串|

文本规范化为 NFC，按 UTF-16 码元计长，与前端一致。服务端重新校验，拒绝人格结果链接、画像参数及疑似密钥。禁止附加昵称、分数、对话、用户 ID、会话、统计和其他业务字段。禁止在 URL、日志和错误回显中放入内容。显示时仅作纯文本。

## 回执与异常

仅在专用 D1 确认事务提交后返回 HTTP 201，JSON 包含 status 为 received、receiptId 为服务端随机 UUID、receivedAt 为 UTC ISO 8601 时间。不得返回申请内容。相同幂等键及内容在 24 小时内重试返回 HTTP 200 和同一真实回执，必须重新提供完整匹配的申请，不能凭键查询。客户端校验状态码及全部字段后才显示“已收到申请”，不代表通过。超时、断网、缺字段或非 JSON 显示“未确认收到”，保留当前输入供同键重试，不落本地存储。

错误 JSON 仅含 code 和可选 field。400 invalid_json，403 forbidden，409 duplicate 或 key_conflict，413 too_large，415 unsupported_media，422 invalid_field 或 consent_required，429 rate_limited（带 Retry-After 秒），503 unavailable。服务端失败不得返回成功，禁止自动转发邮件或第三方表单。

## 隔离与防滥用

- 独立 D1 bige-business-only，applications 仅存 receipt_id、type、brand、contact、message、consent_version、consented_at、received_at。拒绝复用人格、匿名统计、A9、T9 数据库及密钥。收件 Worker 无私人中心、钱包或其他项目绑定。
- 商务库独立限流表，使用独立服务端密钥 HMAC 后的来源地址短期桶，每 10 分钟 5 次，每联系方式每日 3 次。原始 IP 和 UA 不落库，计数原子更新，过期清理。蜜罐非空、恶意批量或格式异常拒收。入口限流覆盖重试，已确认重试不重复占用联系配额。
- 以规范化四项内容的 HMAC 和幂等键摘要分别建唯一索引，独立去重表与申请同一事务写入，24 小时到期。不同键相同内容拒绝重复，不透露原回执。并发冲突后复核，失败关闭。申请建议 90 天到期删除，正式接入前确认期限及隐私告知。
- 负责人 5 的私人中心仅本人可访问，独立私有读取服务，身份白名单、强认证、默认拒绝，服务绑定仅授权 BIGE 商务栏目，严禁对公网开放读取。日志仅保留必要状态和错误码，禁用请求体采集。

## 上线前验收

实库验证成功回执可对应唯一记录、并发去重、重试、限流、无同意拒绝、越权拒绝、失败无成功提示、隐私隔离与过期清理。通过后仍需本人明确批准方可启用提交及上线。
