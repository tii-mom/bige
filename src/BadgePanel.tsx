import type { Profile } from './model.ts'
import { badgeFor } from './badges.ts'

export function BadgePanel({ profile }: { profile: Profile }) {
  const en = profile.lang === 'en'
  const badge = badgeFor(profile, profile.lang)
  if (!badge) return null
  const t = (zh: string, english: string) => en ? english : zh
  const math = profile.e === 'AAAA' ? badge.combination : undefined
  return (
    <section className="hidden-badge" aria-label={t('本次特殊观察', 'Special observation')}>
      <div className="badge-discovery">
        <small>{badge.id === 'mystery' ? t('观察待补充', 'More evidence needed') : t('特殊身份已解锁', 'Special identity unlocked')}</small>
        <h3>{badge.label}</h3>
        {math && <p className="badge-combination">{math.text}</p>}
      </div>
      <details>
        <summary>{t('查看含义', 'What this means')} <small>{t('不加入海报', 'Not on the poster')}</small></summary>
        <div className="hidden-badge-body">
          <p>{badge.description}</p>
          <p className="badge-caveat">
            {math
              ? t('仅是数学分数组合，不是真实人群比例，不代表能力、优越性或奖励。', 'This is only a mathematical score combination, not a population statistic, ranking, superiority claim or reward.')
              : t('证据不足不计算组合比例，也不赋予稀有度或优越性。', 'Insufficient evidence: no combination rate, rarity or superiority is assigned.')}
          </p>
          <small>{t('徽章仅在此处展示，不改变人格类型、分数、结果链接或导出图片。', 'This badge is for viewing here only. It does not change your type, scores, result link or exported image.')}</small>
        </div>
      </details>
    </section>
  )
}
