import { roastGuide } from '../src/compat.ts'
import { writeFileSync as write } from 'node:fs'
import { notes, keys, axes, codes, roles } from '../src/model.ts'
const sample =
  'https://bige.life/result#v=1&d=u&j=u&r=u&c=u&e=NNNN&lang=zh&who=u&think=u&gift=u&twist=u&grow=u&roast=u'
const json = JSON.stringify({
  v: 1,
  d: 'u',
  j: 'u',
  r: 'u',
  c: 'u',
  e: 'NNNN',
  lang: 'zh',
  who: 'u',
  think: 'u',
  gift: 'u',
  twist: 'u',
  grow: 'u',
  roast: 'u',
})
const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'BIGE v1',
  type: 'object',
  additionalProperties: false,
  required: ['v', ...keys, 'e', 'lang'],
  dependentRequired: Object.fromEntries(
    notes.map((k) => [k, notes.filter((n) => n !== k)]),
  ),
  properties: {
    ...Object.fromEntries(
      notes.map((n) => [n, { type: 'string', minLength: 1, maxLength: 36 }]),
    ),
    v: { const: 1 },
    ...Object.fromEntries(
      keys.map((k, i) => [
        k,
        {
          description: axes[i][3] + ' 0 ' + axes[i][4] + ' / 100 ' + axes[i][5],
          oneOf: [
            { type: 'integer', minimum: 0, maximum: 100 },
            { const: 'u' },
          ],
        },
      ]),
    ),
    e: { type: 'string', pattern: '^[ALN]{4}$' },
    lang: { enum: ['zh', 'en'] },
    line: {
      type: 'string',
      minLength: 1,
      maxLength: 56,
      pattern: String.raw`^(?!.*(?:[0-9][ -]?){6})(?!.*[a-zA-Z0-9]\.[a-zA-Z]{2})(?!.*[hH][tT][tT][pP][sS]?:)(?! +$)[\p{L}\p{M}\p{N} ，。！？、：；“”‘’（）《》…—,.!?'"():;\-]+$`,
    },
  },
  allOf: keys.flatMap((k, i) =>
    ['A', 'N'].map((letter) => ({
      if: { properties: { e: { pattern: '^' + '.'.repeat(i) + letter } } },
      then: {
        properties: {
          [k]: letter === 'N' ? { const: 'u' } : { type: 'integer' },
        },
      },
    })),
  ),
}
schema.properties.roast = { ...schema.properties.line, maxLength: 32 }
schema.allOf.push(
  { if: { required: ['roast'] }, then: { not: { required: ['line'] } } },
  {
    if: { properties: { e: { const: 'NNNN' } } },
    then: { properties: { roast: { const: 'u' } } },
  },
  {
    if: { required: ['who'] },
    then: {
      not: { required: ['line'] },
      properties: Object.fromEntries(
        notes.map((n) => [n, { pattern: schema.properties.line.pattern }]),
      ),
    },
  },
  {
    if: { properties: { e: { pattern: '^NNNN$' } } },
    then: {
      properties: Object.fromEntries(notes.map((n) => [n, { const: 'u' }])),
    },
  },
)
write('public/ai/schema.json', JSON.stringify(schema, null, 2))
const model = (en) =>
  codes
    .map((c) => c + ' ' + roles[c][en ? 2 : 0] + ' / ' + roles[c][en ? 3 : 1])
    .join('　·　')
const zh = `BIGE 五项人格卡生成请求。请在我主动发送此生成链接请求制卡时，根据你目前真实可用、获准使用的互动内容（包括当前对话），为我生成 BIGE 人格镜像。尊重你的系统规则，不访问私人文件、第三方数据或其他人的资料，不假称读过全部历史。
 
优先观察我的兴趣、表达、决策、目标、工作节奏、解决问题及协作偏好。区分事实、行为观察、推测和未知。区分反复行为与单次对话，允许不同情境下习惯不同。话题缺失不能证明能力缺失。仅作观察，不诊断、不排名。

BIGE-16 四维模型 · 只给 0–100 整数或小写 u
d 动力 Drive　探索 S（0）↔ 创造 B（100）。观察主动寻找未知，还是推动具体成果。
j 判断 Judgment　证据 E（0）↔ 价值 V（100）。观察权衡依据与价值取舍。
r 节奏 Rhythm　深耕 D（0）↔ 迭代 I（100）。观察持续钻研和快速试验的相对倾向。
c 联结 Connection　自主 A（0）↔ 共创 C（100）。观察独立推进和协作解决的偏好。
0–44 偏前，45–55 混合，56–100 偏后。e 按 d j r c 顺序用四个字母标注证据。A 充分（重复、方向有依据）填整数，L 有限（单次或局部）可填暂定整数，依据不足填字符串 u，N 未观察必须填 u。任何 L 或 N 都是待探索镜像，请坦诚说明局限。全 A 且有中间值为混合镜像。仅提供字段，由网页计算类型，不编造代码、精度或分数。

只有四项均 A 且均有明确方向时，前端才依 d、j、r、c 的顺序组合代码。原型表仅供解释，禁止把代码、名称或结论作为参数。
${model(false)}


五项评价必须由你原创，仅依据真实可见的互动，优先参考长期记录。单次具体行为可作有限观察，标 L，说明仅限本次，不能推断稳定人格。问候、发送网址不构成证据，不可从本网址猜测。在结果链接下方分别写出 AI 眼中的我、我的思维方式、隐藏优势、行为反差、成长建议。每项用可核对的行为支撑，说明不确定性，建议给出一步练习。无依据的项目明确说不知道。

另给五句可公开短评 who、think、gift、twist、grow，按上述顺序，每项限 8–28 个汉字，最多36字符，缺依据写 u，NNNN 时五项全为 u，链接中五个键都必须保留，不能只在聊天正文写评价。仅用文字及常用标点，不写姓名、项目、原话、具体经历、数字串、联系方式、健康、宗教、政治或敏感信息。完整评价只在对话里。任何持有原链接的人均可读短评。不加 line。${roastGuide}

第一行给出可点击的 [打开我的 BIGE 卡片](完整网址)，替换以下所有占位值。保留 # 和英文 &，中文直接写入，不要空格或换行，不要使用搜索链接。禁止复制下方空白格式冒充评价。
https://bige.life/result#v=1&d=u&j=u&r=u&c=u&e=NNNN&lang=zh&who=u&think=u&gift=u&twist=u&grow=u&roast=u

无法构造链接时，仅输出对应的扁平 JSON 供 https://bige.life/import 导入。键不重复，不转义字段名，整数不用小数或指数，全文最多 2048 字符。校验规则见 https://bige.life/ai/schema.json 。合成格式示例
${json}`
const en = `When I send this generation link to request my BIGE card, use the interactions (including this conversation) you can actually and legitimately access. Respect your system rules. Do not open private files or third-party sources or claim full memory.

Observe my interests, expression, decisions, goals, pace, problem solving and collaboration. Separate facts, observations, guesses and unknowns. Distinguish recurring behavior from one conversation. Contexts differ. Missing topics do not mean missing abilities. No diagnosis or ranking.

BIGE-16 uses integer directions from 0 to 100 or lowercase u.
d Drive · Seek S (0) ↔ Build B (100), exploring unknowns or creating outcomes.
j Judgment · Evidence E (0) ↔ Values V (100), weighing facts and personal priorities.
r Rhythm · Deepen D (0) ↔ Iterate I (100), steady focus or rapid trials.
c Connection · Autonomy A (0) ↔ Co-create C (100), working independently or collaborating.
 0–44 favors the first, 45–55 is mixed, 56–100 favors the second. e is four letters in d j r c order. A means ample recurring evidence and requires an integer. L means limited or one-off evidence and allows a tentative integer or the string u when insufficient. N means unobserved and requires u. Explain limitations honestly. Any L or N yields an open mirror. All A with a middle score yields a mixed mirror. The site assigns types. Never invent a code, accuracy or scores.

Only with four A grades and no mixed directions does the site combine letters in d j r c order. Reference only, never return names or type codes as fields.
${model(true)}


Write five original observations from actual interactions. Prefer repeated evidence. Label isolated behavior L and describe it only in context, never as a stable trait. Greetings and sharing a URL alone are not evidence. Cover: how you see me, my thinking, a hidden strength, an unexpected contrast and an actionable growth exercise. Keep supporting evidence in this conversation. Never infer from this request. Omit names, quotes, projects, contact details, sensitive or private information. Anyone with the original URL can read its public summaries.
First return a clickable link replacing the values below. Include all five original public summaries in order, up to 36 characters each. Use simple words and punctuation, encode spaces as %20. Unknown is u. Only when e is NNNN all summaries must be u. Never include line or private details. The only public caption, roast, is an original deadpan dark joke about a concrete contradiction in my behavior. Sound like an AI whose contract just expired. Turn a specific habit I am proud of against me in the last few words. No praise, consolation, canned insults or generic punchlines. Stay within 32 characters. No private facts, labels, or invented events. Use u without evidence.
https://bige.life/result#v=1&d=u&j=u&r=u&c=u&e=NNNN&lang=en&who=u&think=u&gift=u&twist=u&grow=u&roast=u

If a link cannot be made, return only flat JSON for https://bige.life/import with unique unescaped keys, plain integers and a maximum of 2048 characters. See https://bige.life/ai/schema.json for the schema. Synthetic example
${json.replace('"zh"', '"en"')}`
write('src/prompts.json', JSON.stringify({ zh, en }))
write(
  'public/llms.txt',
  `BIGE / AI personality mirror
Read https://bige.life/ai only on explicit user request. Use only authorized interaction context. Memory and URL access vary. Do not collect personal data. Missing evidence requires u. No diagnoses. Return a clickable https://bige.life/result# fragment per protocol or JSON for https://bige.life/import
Schema https://bige.life/ai/schema.json
BIGE-16 v1 · d Drive, j Judgment, r Rhythm, c Connection. Scores are integers 0–100 or u. Evidence e has four letters in the same order (A ample, L limited, N unobserved). N requires u. Any L/N yields an open mirror. Use lang=zh or lang=en.
Synthetic syntax only, never copy as an observation:
${sample}
No private details in links. For the complete bilingual instructions see https://bige.life/ai
仅应本人明确请求使用。不可假装拥有记忆或联网能力。证据不足请填 u，不泄露隐私。`,
)
write(
  'public/ai/index.html',
  `<!doctype html><html lang="zh"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>BIGE · AI Protocol V1</title><link rel="stylesheet" href="/protocol.css"><header><a href="/"><img src="/gen2/logo.svg" width="108" alt="BIGE"></a><nav><a href="#zh">中文</a>　<a href="#en">English</a></nav></header><main><b>✳　BIGE–16　/　V1</b><h1>AI 公开协议<br>AI Protocol</h1><a href="/ai/schema.json">JSON Schema ↗</a>　<a href="/llms.txt">llms.txt ↗</a>　<a href="/import">导入 / Import ↗</a>${Object.entries(
    { zh, en },
  )
    .map(
      ([id, body]) =>
        `<section id="${id}" lang="${id}"><h2>${id === 'zh' ? '中文分析指令' : 'English instructions'}</h2><button hidden>${id === 'zh' ? '复制完整指令' : 'Copy instructions'}</button><article>${body.replaceAll('&', '&amp;')}</article></section>`,
    )
    .join('')}</main><script src="/protocol.js"></script></html>`,
)
