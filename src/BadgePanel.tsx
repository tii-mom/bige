import type { Profile } from './model.ts'
import { badgeFor } from './badges.ts'

export function BadgePanel({
  profile,
  inPoster,
  onPosterChange,
  disabled,
}: {
  profile: Profile
  inPoster: boolean
  onPosterChange: (visible: boolean) => void
  disabled: boolean
}) {
  const en = profile.lang === 'en'
  const badge = badgeFor(profile, profile.lang)
  if (!badge) return null
  const t = (zh: string, english: string) => (en ? english : zh)
  const math = profile.e === 'AAAA' ? badge.combination : undefined
  return (
    <section
      className="hidden-badge"
      aria-label={t('本次特殊观察', 'Special observation')}
    >
      <div className="badge-discovery">
        <small>
          {badge.id === 'mystery'
            ? t('观察待补充', 'More evidence needed')
            : t('特殊身份已解锁', 'Special identity unlocked')}
        </small>
        <h3>{badge.label}</h3>
        {math && <p className="badge-combination">{math.text}</p>}
      </div>
      <details>
        <summary>
          {t('查看含义', 'What this means')}{' '}
          <small>
            {inPoster && math
              ? t('已加入海报', 'Included on poster')
              : t('默认不加入海报', 'Not on poster by default')}
          </small>
        </summary>
        <div className="hidden-badge-body">
          <p>{badge.description}</p>
          <p className="badge-caveat">
            {math
              ? t(
                  '仅是数学分数组合，不是真实人群比例，不代表能力、优越性或奖励。',
                  'This is only a mathematical score combination, not a population statistic, ranking, superiority claim or reward.',
                )
              : t(
                  '证据不足不计算组合比例，也不赋予稀有度或优越性。',
                  'Insufficient evidence: no combination rate, rarity or superiority is assigned.',
                )}
          </p>
          {math && (
            <label className="badge-poster-choice">
              <input
                type="checkbox"
                checked={inPoster}
                disabled={disabled}
                onChange={(e) => onPosterChange(e.target.checked)}
              />
              {t(
                '在分享海报显示特殊身份（含数学比例与非人群说明）',
                'Show the special identity on the poster, with mathematical rate and non-population caveat',
              )}
            </label>
          )}
          <small>
            {t(
              '徽章不改变人格类型、分数或结果链接；只有你主动勾选时才加入海报。发帖文案不加入徽章。',
              'The badge does not change type, scores or result links. It appears on the poster only if you explicitly select this option. The copied post does not include it.',
            )}
          </small>
        </div>
      </details>
    </section>
  )
}
