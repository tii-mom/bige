import { notes, type Profile } from './model.ts'
const headings = [
  ['AI 眼中的你', 'How your AI sees you'],
  ['你的思维方式', 'How you think'],
  ['你的隐藏优势', 'Your hidden strength'],
  ['你的行为反差', 'Your unexpected contrast'],
  ['你的成长建议', 'One step to try'],
]
export function Reading({ p }: { p: Profile }) {
  const en = p.lang === 'en'
  const empty = p.e === 'NNNN'
  const limited = p.e !== 'AAAA'
  return (
    <section className="reading">
      <h2>{en ? 'Your AI’s words' : '你的 AI 原文'}</h2>
      <small>
        {empty
          ? en
            ? 'No observations'
            : '尚无可用观察'
          : limited
            ? en
              ? 'Limited evidence · specific to this context'
              : '证据有限 · 仅供本次互动参考'
            : en
              ? 'Repeated evidence reported by AI'
              : 'AI 标注四维证据充分'}
      </small>
      {empty ? (
        <p>
          {en
            ? 'Your AI reported no evidence. Try a conversation with prior exchanges.'
            : 'AI 将四个维度都标为未观察。请在有过实际讨论的对话中发送制卡链接。'}
        </p>
      ) : !p.who ? (
        <p>
          {en
            ? 'No five-part reflection was received. Open the original AI reply or request a new card.'
            : '此链接只含四维数据。请打开 AI 回复中的原始链接，或从首页重新生成。'}
        </p>
      ) : (
        <>
          <small>
            {en
              ? 'Stored with this browser history entry. Not on the poster. Keep the original link private.'
              : '短评随本条浏览记录保留，刷新可见，不进入海报。请勿转发原链接。'}
          </small>
          {notes.map((k, i) => (
            <p key={k}>
              <strong>
                0{i + 1}　{headings[i][+en]}
              </strong>
              {p[k] === 'u'
                ? en
                  ? 'Not enough evidence'
                  : '暂无足够观察'
                : p[k]}
            </p>
          ))}
        </>
      )}
    </section>
  )
}
