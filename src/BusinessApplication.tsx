import type { Lang } from './model'

// Preview only. No submit handler or network transport before backend approval.
export function BusinessApplication({lang}: {lang: Lang}) {
  const t = (zh: string, en: string) => lang === 'zh' ? zh : en
  return (
    <details className="apply">
      <summary>
        <svg className="loud" viewBox="0 0 100 86" aria-hidden="true">
          <path fill="#ff378b" d="M0 11 29 20 32 0 47 18 76 1 69 21 100 19 80 41 99 58 71 56 77 84 52 69 38 86 28 66 1 77 14 52 0 45 15 34Z"/>
          <g transform="rotate(-16 50 43)" stroke="#14121b" strokeWidth="4" strokeLinejoin="round">
            <path fill="#deff19" d="M27 45h14l6 23-13 2Z"/>
            <path fill="white" d="M16 32H36L69 17V64L36 50H16Q9 41 16 32Z"/>
            <path fill="#22f3df" d="M19 32H36V50H19Z"/>
            <path fill="#deff19" d="M62 18 72 15V67L62 63Z"/>
          </g>
          <path stroke="#deff19" strokeWidth="5" d="m77 21 9-10m-5 19 15-4m-13 14 11 3"/>
        </svg>
        <strong>{t('商务推广合作','Business partnerships')}</strong>
        <span className="apply-toggle"><span>{t('申请推广','Apply')}</span><span>{t('收起表单','Close')}</span></span>
      </summary>
      <div className="apply-body">
        <p id="apply-status">{t('仅供预览，请勿填写真实联系信息。','Preview only. Applications are closed. Do not enter real contact details.')}</p>
        <form autoComplete="off" aria-describedby="apply-status" onSubmit={e=>e.preventDefault()}>
          <label>{t('合作类型','Partnership type')}
            <select required name="type" defaultValue="">
              <option value="" disabled>{t('请选择','Select one')}</option>
              <option value="promotion">{t('产品推广','Product promotion')}</option>
              <option value="brand">{t('品牌联名','Brand collaboration')}</option>
              <option value="other">{t('其他合作','Other')}</option>
            </select>
          </label>
          <label>{t('品牌 / 项目名','Brand or project')}
            <input required name="brand" placeholder={t("品牌或项目名称","Brand or project name")} maxLength={60}/>
          </label>
          <label >{t('联系方式','Contact details')}
            <input required name="contact" minLength={3} maxLength={120} placeholder={t('留一种联系方式即可','One contact method is enough')}/>
          </label>
          <label className="wide">{t('合作说明','Proposal')}
            <textarea required name="message" minLength={5} maxLength={600} rows={3} placeholder={t('介绍合作需求，请勿粘贴人格链接或聊天记录','Describe your proposal. No personality links or chats.')}/>
          </label>
          <label className="wide consent">
            <input type="checkbox" required name="consent"/>
            {t('我同意向 BIGE 提交以上信息，仅用于评估本次合作并联系我。','I agree to share these details with BIGE solely to review this proposal and contact me.')}
          </label>
          <button type="button" disabled aria-describedby="apply-status">{t('提交申请 · 暂未开放','Submissions closed')}</button>
        </form>
      </div>
    </details>
  )
}
