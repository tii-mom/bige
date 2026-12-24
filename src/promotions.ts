import type { Lang } from './model'

export type Placement = 'home' | 'result'
type Localized = Record<Lang, string>
type Promotion = {
  id: string
  enabled: boolean
  placements: Record<Placement, boolean>
  logo: `/projects/${string}`
  title: Localized
  description: Localized
  href: `https://${string}`
  cta: Localized
  disclosure: Localized | null
  riskNotice: Localized | null
}

export const promotions: readonly Promotion[] = [
  {
    id: '3API',
    enabled: false,
    placements: { home: true, result: true },
    logo: '/projects/3api.svg',
    title: { zh: '给灵感接上一台引擎', en: 'Power your ideas with AI' },
    description: {
      zh: '多模型 AI API 接入，面向开发者与智能体。',
      en: 'Multi-model API access for developers and agents.',
    },
    href: 'https://3api.shop/api-relay',
    cta: { zh: '了解 API', en: 'Explore the API' },
    disclosure: {
      zh: '独立第三方服务',
      en: 'Independent third-party service.',
    },
    riskNotice: null,
  },
  {
    id: 'A9',
    enabled: false,
    placements: { home: true, result: true },
    logo: '/projects/a9.svg',
    title: {
      zh: '探索另一种链上协议',
      en: 'Explore a different on-chain protocol',
    },
    description: {
      zh: '了解 A9 Protocol、规则与链上验证。',
      en: 'Discover A9 Protocol, its rules and on-chain verification.',
    },
    href: 'https://a9.lat/greenpaper/',
    cta: { zh: '了解协议', en: 'Explore protocol' },
    disclosure: null,
    riskNotice: { zh: '数字资产存在风险', en: 'Digital assets involve risk.' },
  },
]
