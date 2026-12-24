import { axes, keys, type Profile } from './model.ts'
export function Chart({ p }: { p: Profile }) {
  const en = p.lang === 'en',
    offset = en ? 3 : 0
  return (
    <section className="chart">
      <h2>
        {en ? 'Your four dimensions' : '四维观察'}
        <small>BIGE / 16</small>
      </h2>
      {keys.map((k, i) => {
        const n = p[k],
          a = axes[i],
          g = p.e[i],
          color = ['#b699ff', '#deff19', '#ff70b1', '#22f3df'][i]
        return (
          <div className="dimension" key={k}>
            <div>
              <strong>
                {a[offset]} <b style={{ color }}>{n === 'u' ? '—' : n}</b>
              </strong>
              <span>
                {g} ·{' '}
                {g === 'A'
                  ? en
                    ? 'Ample'
                    : '充分'
                  : g === 'L'
                    ? en
                      ? 'Limited'
                      : '有限'
                    : en
                      ? 'Unknown'
                      : '未观察'}
              </span>
            </div>
            <div className="track">
              {n !== 'u' && (
                <>
                  <i
                    style={{
                      left: Math.min(50, n) + '%',
                      width: Math.abs(n - 50) + '%',
                      background: color,
                    }}
                  />
                  <em
                    style={{
                      left: n + '%',
                      borderColor: color,
                      background: g === 'A' ? color : '#191919',
                    }}
                  />
                </>
              )}
            </div>
            <div>
              <span>{a[offset + 1]}</span>
              <span>{a[offset + 2]}</span>
            </div>
          </div>
        )
      })}
      <small>
        {en
          ? 'Direction, not ability. Shaded center = mixed.'
          : '左右表示倾向，中央色带表示混合。分数不代表能力。'}
      </small>
    </section>
  )
}
