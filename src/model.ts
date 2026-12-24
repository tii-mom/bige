export const keys = ['d', 'j', 'r', 'c'] as const
export const axes = [
  ['动力', '探索', '创造', 'Drive', 'Seek', 'Build'],
  ['判断', '证据', '价值', 'Judgment', 'Evidence', 'Values'],
  ['节奏', '深耕', '迭代', 'Rhythm', 'Deepen', 'Iterate'],
  ['联结', '自主', '共创', 'Connection', 'Autonomy', 'Co-create'],
]
export type Lang = 'zh' | 'en'
type Score = number | 'u'
export const notes = ['who', 'think', 'gift', 'twist', 'grow'] as const
export type Profile = Partial<Record<(typeof notes)[number], string>> &
  Record<(typeof keys)[number], Score> & {
    v: 1
    e: string
    lang: Lang
    roast?: string
    line?: string
  }
export const roles: Record<string, string[]> = {
  SEDA: [
    '观星者',
    '冷知识掘墓人',
    'Stargazer',
    'Lore Ghoul',
    '你只想查个出处，顺手把作者祖坟做成了超链接。',
    'One footnote. A family autopsy.',
    '#F8D578',
  ],
  SEDC: [
    '求证者',
    '抬杠法医',
    'Verifier',
    'Debate Coroner',
    '你说尊重不同意见，然后给它做了尸检。',
    'You respect opinions. Postmortem.',
    '#B4CEAD',
  ],
  SEIA: [
    '探路者',
    '试错敢死队',
    'Pathfinder',
    'Lab Hazard',
    '你说排除一个可能，整栋楼都排空了。',
    'One test. Building evacuated.',
    '#F9B6A1',
  ],
  SEIC: [
    '领航者',
    '瓜田永动机',
    'Navigator',
    'Gossip Reactor',
    '你说替我保密，转头给瓜开了发布会。',
    'A secret. With a press tour.',
    '#F9D970',
  ],
  SVDA: [
    '寻光者',
    '脑补灭世主',
    'Light Seeker',
    'Doom Dreamer',
    '对方回了个嗯，你连抚养权都判完了。',
    'One OK. You ruled on custody.',
    '#C4B7ED',
  ],
  SVDC: [
    '织网者',
    '脑洞缝合怪',
    'Weaver',
    'Frankenmind',
    '你把两句废话一缝，甲方管它叫战略。',
    'Two bad takes. One strategy.',
    '#FFB796',
  ],
  SVIA: [
    '梦行者',
    '灵魂出逃犯',
    'Dreamwalker',
    'Soul Fugitive',
    '你说跟着感觉走，感觉报了失踪。',
    'Even your gut lost you.',
    '#B7D9EC',
  ],
  SVIC: [
    '共鸣者',
    '情绪漏电王',
    'Resonator',
    'Mood Surge',
    '别人打了个句号，你替他哭到脱水。',
    'One full stop. You need an IV.',
    '#F3B9CB',
  ],
  BEDA: [
    '筑城者',
    '一人牛马厂',
    'Builder',
    'Solo Sweatshop',
    '你嫌外包太贵，把自己拆成了六个部门。',
    'Six departments. One paycheck.',
    '#FFB59D',
  ],
  BEDC: [
    '秩序师',
    '表格阎王',
    'Organizer',
    'Sheet Reaper',
    '你允许大家自由发挥，下拉框里有两种自由。',
    'Pick a freedom from the menu.',
    '#AACCBA',
  ],
  BEIA: [
    '破界者',
    '掀桌重开侠',
    'Breaker',
    'Reset Riot',
    '你修好了一个漏洞，代价是整个项目没了。',
    'Bug fixed. Project deleted.',
    '#BFB4EC',
  ],
  BEIC: [
    '造浪者',
    '人间催命符',
    'Wave Maker',
    'Deadline Demon',
    '你说大家早点休息，顺手建了个早八的会。',
    'Sleep well. Meeting at dawn.',
    '#B8D5FF',
  ],
  BVDA: [
    '雕刻者',
    '死磕到头七',
    'Sculptor',
    'Tweak Till Dead',
    '你连遗言都改八版，死神先熬死了。',
    'Draft eight. Death died waiting.',
    '#F5D88F',
  ],
  BVDC: [
    '守望者',
    '全队续命包',
    'Keeper',
    'Team Defib',
    '你救活了整个组，耗的是你的命。',
    'Team revived. Your HP: zero.',
    '#BDD2A3',
  ],
  BVIA: [
    '创域者',
    '野路子女娲',
    'Inventor',
    'Chaos Creator',
    '你懒得洗碗，连夜发明了能吃的碗。',
    'Hate dishes? Eat the bowl.',
    '#FEB8C9',
  ],
  BVIC: [
    '点火者',
    '气氛纵火犯',
    'Igniter',
    'Vibe Arsonist',
    '你就喊了句搞不搞，群里已经有人辞职了。',
    'One pep talk. Three resignations.',
    '#FBC681',
  ],
  MIX: [
    '多面倾向',
    '混合镜像',
    'In between',
    'Mixed Mirror',
    '有些时候，两个方向都像我。',
    'Sometimes both directions feel like me.',
    '#D2C6FF',
  ],
  OPEN: [
    '观察有限',
    '待探索镜像',
    'Limited evidence',
    'Open Mirror',
    '留一点空白，等下一次对话。',
    'Leaving a little space for our next conversation.',
    '#C1D8FF',
  ],
}
export const codes = Object.keys(roles).slice(0, 16)
export function classify(p: Profile) {
  if (p.e !== 'AAAA' || keys.some((k) => p[k] === 'u')) return 'OPEN'
  if (keys.some((k) => Number(p[k]) >= 45 && Number(p[k]) <= 55)) return 'MIX'
  return keys
    .map((k, i) => ['SB', 'EV', 'DI', 'AC'][i][Number(p[k]) > 55 ? 1 : 0])
    .join('')
}
export const example = (code: string, lang: Lang): Profile => ({
  v: 1,
  lang,
  e: 'AAAA',
  d: code[0] === 'S' ? 18 : 78,
  j: code[1] === 'E' ? 24 : 81,
  r: code[2] === 'D' ? 31 : 86,
  c: code[3] === 'A' ? 20 : 74,
})
