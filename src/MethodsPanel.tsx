import type { Profile } from './model.ts'
import { methodsFor } from './methods.ts'

type Copy = (text: string, message?: string, trigger?: HTMLElement) => Promise<void>
export function MethodsPanel({ profile, copy }: { profile: Profile; copy: Copy }) {
  const en = profile.lang === 'en'
  const methods = methodsFor(profile, profile.lang)
  const t = (zh: string, english: string) => en ? english : zh
  return (
    <details className="ai-methods">
      <summary>
        <span>{t('我的 AI 使用说明书', 'My AI playbook')}</span>
        <small>{t('3 条可复制指令', '3 copyable prompts')}</small>
      </summary>
      <p className="ai-methods-note">
        {methods.mode === 'typed'
          ? t('根据本次互动倾向提供的三个工具。它们只是可以试用的方法，不是人格规定。', 'Three tools based on this interaction. Try what helps; they are not rules about who you are.')
          : t('目前不适合给出固定人格建议，先试这三条通用指令。', 'A fixed personality recommendation is not warranted. Start with these three general prompts.')}
      </p>
      <ol className="ai-methods-list">
        {methods.cards.map(card => (
          <li key={card.id}>
            <h3>{card.title}</h3>
            <p>{card.description}</p>
            <blockquote>{card.prompt}</blockquote>
            <button
              type="button"
              className="link"
              onClick={e => copy(card.prompt, t('已复制指令，发给你的 AI 即可', 'Prompt copied. Send it to your AI.'), e.currentTarget)}
            >{t('复制指令', 'Copy prompt')}</button>
          </li>
        ))}
      </ol>
      <p className="ai-methods-note">{t('仅复制上述通用文字，不附带本条分数、短评或个人资料。', 'Only the text above is copied; no scores, private observations or personal details are attached.')}</p>
    </details>
  )
}
