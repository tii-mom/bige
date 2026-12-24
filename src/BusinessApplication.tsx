import type { Lang } from './model'

// Preview only. No submit handler or network transport before backend approval.
export function BusinessApplication({lang}: {lang: Lang}) {
  const t = (zh: string, en: string) => lang === 'zh' ? zh : en
  return (
    <details className="apply">
      <summary>
        {t('商务推广合作','Business partnerships')}
        <span>{t('申请推广','Apply')}</span>
      </summary>
      <div className="apply-body">
        <p id="apply-status">{t('申请暂未开放。仅供预览，请勿填写真实联系信息。','Preview only. Applications are closed. Do not enter real contact details.')}</p>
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
            <input required name="brand" maxLength={60}/>
          </label>
          <label className="wide">{t('联系方式','Contact details')}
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
