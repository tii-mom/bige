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
    enabled: true,
    placements: { home: true, result: true },
    logo: '/projects/3api.svg',
    title: { zh: '给灵感接上一台引擎', en: 'Power your ideas with AI' },
    description: {
      zh: '多模型 AI API 接入，面向开发者与智能体。',
      en: 'Multi-model API access for developers and agents.',
    },
    href: 'https://3api.shop/',
    cta: { zh: '访问官网', en: 'Visit website' },
    disclosure: {
      zh: '独立第三方服务',
      en: 'Independent third-party service.',
    },
    riskNotice: null,
  },
  {
    id: 'A9',
    enabled: true,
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
    href: 'https://a9.lat/',
    cta: { zh: '访问官网', en: 'Visit website' },
    disclosure: null,
    riskNotice: { zh: '数字资产存在风险', en: 'Digital assets involve risk.' },
  },
]

// The observation homepage has its own promotion copy. Keep existing placements,
// disclosures and the legacy pages' copy independent of this revision.
export const observationPromotions: readonly Promotion[] = promotions.map((item) => {
  if (item.id === '3API') return {
    ...item,
    title: {
      zh: 'DeepSeek API',
      en: 'DeepSeek API',
    },
    description: {
      zh: '多模型统一接入，一键了解配置与报价',
      en: 'One API for multiple models. Explore setup and pricing in one click.',
    },
    href: 'https://3api.shop/api-relay',
    disclosure: {
      zh: '独立第三方服务 · 价格以实际分组报价为准',
      en: 'Independent third-party service. Actual prices depend on the available pricing group.',
    },
  }
  if (item.id === 'A9') return {
    ...item,
    title: {
      zh: '创新的价格解锁机制',
      en: 'An innovative price-unlocking mechanism',
    },
  }
  return item
})
