import { BusinessApplication } from './BusinessApplication'
import type { Lang } from './model'
import { promotions, type Placement } from './promotions'

export function PartnerPromotions({
  placement,
  lang,
}: {
  placement: Placement
  lang: Lang
}) {
  const items = promotions.filter(
    (item) => item.enabled && item.placements[placement],
  )
  if (!items.length) return null
  return (
    <section className="promotions" aria-labelledby="promotion-title">
      <h2 id="promotion-title">
        {lang === 'zh' ? '自有项目 · 推广' : 'Our projects · Promotion'}
      </h2>
      <div className="project-grid">
        {items.map((item) => (
          <article key={item.id} className="project">
            <div className="project-brand">
              <img
                src={item.logo}
                width="40"
                height="40"
                loading="lazy"
                decoding="async"
                alt=""
              />
              {item.id}
            </div>
            <h3>{item.title[lang]}</h3>
            <p>{item.description[lang]}</p>
            <div className="project-foot">
              <small>
                {[item.disclosure?.[lang], item.riskNotice?.[lang]]
                  .filter(Boolean)
                  .join(' · ')}
              </small>
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                referrerPolicy="no-referrer"
                aria-label={
                  item.cta[lang] +
                  ' · ' +
                  item.id +
                  (lang === 'zh' ? '（新窗口）' : ' (new tab)')
                }
              >
                {item.cta[lang]} <span aria-hidden="true">↗</span>
              </a>
            </div>
          </article>
        ))}
      </div>
      <BusinessApplication lang={lang} />
    </section>
  )
}
