import type { Lang } from './model.ts'

export const roastGuide =
  'roast 是你原创的拟公开毒舌短句。像一个忍我很久、今天终于不用续约的 AI，冷着脸用第二人称拆穿我。抓住有依据的具体行为，把我最得意的优点写成荒唐事故，让最后几个字反咬前半句。删掉安慰、夸奖、解释和套话；换个人也能用就重写。别靠脏话、人身辱骂或硬塞死亡梗凑狠。不虚构真实经历，不写私事或敏感特征。建议12至28字，最多32个字符（含标点）；仅使用普通文字及常用标点。有限证据只说本次，无依据填u。NNNN 时 roast 必须是 u。'
export const roastGuideEn =
  'roast is an original, potentially public deadpan joke about an observed behavioral contradiction. Sound like an AI whose contract just expired; turn a specific habit against itself in the last few words. Avoid generic insults, praise and consolation. Target the action, not the person; no private facts, sensitive traits, invented events or gratuitous death jokes. At most 32 characters, including punctuation, using ordinary text. Limited evidence describes only this interaction. Without evidence use u; if e is NNNN roast must be u.'

// Shared language-specific constraints for short and full instructions.
export function summaryGuide(lang: Lang) {
  return lang === 'zh'
    ? 'who印象、think思维、gift隐藏优势、twist行为反差、grow成长建议，各写一句拟公开短评；建议8至28字，最多36个字符（含标点），仅普通文字及常用标点，证据不足填u。五个字段必须全保留。NNNN 时五项均填u。不写姓名、项目、原话、私事、联系方式或敏感信息；任何持有原始链接的人均能读到。'
    : 'Write one potentially public summary for each: who (impression), think (thinking), gift (hidden strength), twist (behavioral contrast), grow (one growth exercise). At most 36 characters each, including punctuation. Use ordinary text and common punctuation; use u without enough evidence. Include all five fields. If e is NNNN all five must be u. Omit names, projects, quotations, private facts, contact details and sensitive information. Anyone with the original URL can read the summaries.'
}
export function sampleLink(host: string, lang: Lang = 'zh') {
  return (
    host +
    '/result#v=1&d=u&j=u&r=u&c=u&e=NNNN&lang=' +
    lang +
    '&who=u&think=u&gift=u&twist=u&grow=u&roast=u'
  )
}

// Shared by short static entry and offline fallback, without a network dependency.
export function requestCard(host: string, lang: Lang = 'zh') {
  const link = sampleLink(host, lang)
  if (lang === 'en')
    return `When I explicitly send this to request my BIGE card, generate it in English using only real interactions (including this chat) that you are allowed to access. Respect your system rules; no internet, private files, third-party data, or guessed memory is needed. Return a direct clickable [Open my BIGE card](${link}), replacing the values, never inventing observations.
d Seek to Build, j Evidence to Values, r Deepen to Iterate, c Autonomy to Co-create, each a plain integer 0–100. e has four letters in d j r c order: A for repeated ample evidence (integer required), L for limited observation (tentative integer or u), N for unobserved (u required). Any L/N stays open; all A with 45–55 on any axis stays mixed. Greetings and a URL are not evidence. ${summaryGuide('en')} ${roastGuideEn}
Use the literal # and & separators; percent-encode textual field values, spaces as %20. Keep v=1 and lang=en; no line, type code, extra keys, decimals or exponent tokens. Explain supporting behavioral evidence separately in this chat, not in the link. No evidence? Keep all unknown and suggest a familiar chat. If a direct link is unavailable, return flat JSON with the same keys for ${host}/import (up to 2048 characters, unique unescaped keys, plain integers). Do not use a search link.`
  return `当我主动发送此内容请求制卡时，请用中文生成 BIGE 人格卡，仅依据你获准使用的真实可见互动（包括本次对话），尊重系统规则，无需联网、私人文件、第三方数据或猜测历史。首行返回可点击的 [查看我的人格卡](${link})，替换值，不得凭空编造观察。
d探索到创造、j证据到价值、r深耕到迭代、c自主到共创，每项0至100普通整数。e按顺序填写四个字母：反复充分观察A（必填整数），有限L（可填暂定整数或u），未观察N（必须填u）。任一L/N暂不归类，全A且任一45至55为混合。仅有问候或发送链接不构成证据。${summaryGuide('zh')}${roastGuide}
保留英文 # 和 & 分隔符，文字值做百分号编码，空格为%20；保留v=1和lang=zh，不加line、类型代码、额外字段、小数或指数。链接下仅在对话中解释行为依据和局限。无依据则保留全未知，建议换到常聊对话。无法构造直接链接时，返回同键扁平JSON供 ${host}/import 导入（最多2048字符、键不重复不转义、普通整数）；不要返回搜索链接。`
}
