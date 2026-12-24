import type { Profile } from './model.ts'
import { badgeFor } from './badges.ts'

export function BadgePanel({ profile }: { profile: Profile }) {
  const en = profile.lang === 'en'
  const badge = badgeFor(profile, profile.lang)
  if (!badge) return null
  const t = (zh: string, english: string) => en ? english : zh
  const math = profile.e === 'AAAA' ? badge.combination : undefined
  return (
    <details className="hidden-badge">
      <summary>
        <span>{t('隐藏徽章', 'Hidden badge')}</span>
        <small>{t('可选查看 · 不会加入海报', 'Optional reveal · not on the poster')}</small>
      </summary>
      <div className="hidden-badge-body">
        <h3>{badge.label}</h3>
        <p>{badge.description}</p>
        {math && <p className="badge-combination">{math.text}</p>}
        <p className="badge-caveat">
          {math
            ? t('仅是数学分数组合，不是真实人群比例，不代表能力、优越性或奖励。', 'This is only a mathematical score combination, not a population statistic, ranking, superiority claim or reward.')
            : t('证据不足不计算组合比例，也不赋予稀有度或优越性。', 'Insufficient evidence: no combination rate, rarity or superiority is assigned.')}
        </p>
        <small>{t('徽章仅在此处查看，不改变人格类型、分数、结果链接或导出图片。', 'This badge is for viewing here only. It does not change your type, scores, result link or exported image.')}</small>
      </div>
    </details>
  )
}
