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
    '冷门考古机',
    'Stargazer',
    'Obscurity Digger',
    '本来只想查个词，出来时已经懂了半部冷门史。',
    'I looked up one word and came back with a thesis.',
    '#F8D578',
  ],
  SEDC: [
    '求证者',
    '真相搜索器',
    'Verifier',
    'Truth Scanner',
    '我相信你，顺便把原始出处发我一下。',
    'I trust you. Send me the original source, too?',
    '#B4CEAD',
  ],
  SEIA: [
    '探路者',
    '野生实验员',
    'Pathfinder',
    'Rogue Scientist',
    '说明书还没翻开，对照组已经跑起来了。',
    'The manual is still sealed. My trial is underway.',
    '#F9B6A1',
  ],
  SEIC: [
    '领航者',
    '好奇雷达',
    'Navigator',
    'Curiosity Radar',
    '我就随口一问，怎么大家都开了十个标签页？',
    'One small question. Now we all have ten tabs open.',
    '#F9D970',
  ],
  SVDA: [
    '寻光者',
    '脑内宇宙',
    'Light Seeker',
    'Pocket Cosmos',
    '我在发呆，脑内的行星正在重新排队。',
    'I look idle. My planets are realigning.',
    '#C4B7ED',
  ],
  SVDC: [
    '织网者',
    '灵感拼图',
    'Weaver',
    'Idea Puzzle',
    '你们各说各的，我却听出了同一个故事。',
    'You told different stories. I heard how they fit.',
    '#FFB796',
  ],
  SVIA: [
    '梦行者',
    '自由漫游器',
    'Dreamwalker',
    'Free Roamer',
    '路线可以重算，沿途的怪东西可不能错过。',
    'Routes can change. Weird little detours are sacred.',
    '#B7D9EC',
  ],
  SVIC: [
    '共鸣者',
    '情绪接收站',
    'Resonator',
    'Mood Receiver',
    '大家还在打字，我已经听见标点的语气了。',
    'You’re still typing. I can hear the punctuation.',
    '#F3B9CB',
  ],
  BEDA: [
    '筑城者',
    '人形施工队',
    'Builder',
    'One-Person Crew',
    '别人遇到问题先叹气，我先新建一个项目。',
    'Some people sigh. I start a new project.',
    '#FFB59D',
  ],
  BEDC: [
    '秩序师',
    '秩序修理厂',
    'Organizer',
    'Order Repair Shop',
    '大家随便聊，我顺手把流程理好了。',
    'Keep chatting. I’ve sorted out our workflow.',
    '#AACCBA',
  ],
  BEIA: [
    '破界者',
    '人类重启键',
    'Breaker',
    'Human Reset',
    '刚说完再想想，第二版已经在路上了。',
    'I said I’d think it over. Version two is on its way.',
    '#BFB4EC',
  ],
  BEIC: [
    '造浪者',
    '全员开工机',
    'Wave Maker',
    'Team Starter',
    '我说了句要不试试，群里突然有了分工。',
    'I said “what if” and suddenly everyone had a role.',
    '#B8D5FF',
  ],
  BVDA: [
    '雕刻者',
    '完美抛光机',
    'Sculptor',
    'Polish Machine',
    '最后再改一处，这句话我也改过三遍。',
    'One last tweak. I’ve edited that sentence three times.',
    '#F5D88F',
  ],
  BVDC: [
    '守望者',
    '人间补给站',
    'Keeper',
    'Comfort Station',
    '计划里有截止日期，也有大家喝茶的时间。',
    'The schedule has deadlines and room for tea.',
    '#BDD2A3',
  ],
  BVIA: [
    '创域者',
    '野生造物机',
    'Inventor',
    'Wild Maker',
    '找不到合适的工具，就顺手造了一个。',
    'I couldn’t find the right tool, so I made one.',
    '#FEB8C9',
  ],
  BVIC: [
    '点火者',
    '全场点火器',
    'Igniter',
    'Spark Plug',
    '我只画了个火柴人，大家已经开始筹拍电影。',
    'I drew a stick figure. We’re making a movie now.',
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
