import { PartnerPromotions } from './PartnerPromotions'
import { Chart } from './Chart'
import { Reading } from './Reading.tsx'
import React, { useState, useEffect, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  roles,
  axes,
  codes,
  keys,
  example,
  classify,
  type Profile,
  type Lang,
} from './model.ts'
import { parse, fragment } from './parse.ts'
import { origin, render } from './cards.ts'
import prompts from './prompts.json'
import './style.css'
import './ink.css'

const icons = {
  copy: 'M9 9h11v12H9z M15 6V3H4v12h2',
  link: 'M10 14a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2M14 10a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  right: 'M4 12h16m-7-7 7 7-7 7',
  left: 'M20 12H4m7-7-7 7 7 7',
  up: 'M5 19 19 5M5 5h14v14',
  close: 'M5 5l14 14M5 19 19 5',
  download: 'M12 2v13m-6-6 6 6 6-6M3 16v5h18v-5',
  share: 'M12 16V2M6 8l6-6 6 6M5 11H3v10h18V11h-2',
  globe:
    'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
  cards: 'M9 6h12v16H9zM6 18l-4-14 12-3 .6 2',
}
function Icon({ id }: { id: keyof typeof icons }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[id]} />
    </svg>
  )
}
const protocolOrigin =
  import.meta.env.MODE === 'protocol'
    ? 'https://protocol-v1.bige-life.pages.dev'
    : origin
const path = location.pathname.replace(/\/$/, '')
function read() {
  try {
    if (
      location.search &&
      !/^\?utm_source=(chatgpt\.com|gemini\.google\.com|claude\.ai)$/.test(
        location.search,
      )
    )
      throw Error('fields')
    const raw = location.hash.slice(1)
    if (/(?:^|&)(who|think|gift|twist|grow|roast)=/.test(raw)) {
      history.replaceState(null, '', location.pathname)
      const data = parse(raw)
      const { who, think, gift, twist, grow, roast, ...scores } = data
      history.replaceState(
        { reflection: fragment(data) },
        '',
        location.pathname + '#' + fragment(scores),
      )
      return data
    }
    const saved = history.state?.reflection
    if (typeof saved === 'string') {
      const { who, think, gift, twist, grow, roast, ...scores } = parse(saved)
      if (raw === fragment(scores)) return parse(saved)
    }
    return parse(raw)
  } catch (e) {
    return (e as Error).message
  }
}
const initial = ['/result', '/sample'].includes(path) ? read() : null
function App() {
  const [lang, setLang] = useState<Lang>(
    (typeof initial === 'object' && initial?.lang) ||
      (location.search === '?lang=en' ? 'en' : 'zh'),
  )
  const en = lang === 'en',
    t = (a: string, b: string) => (en ? b : a)
  const home = en ? '/?lang=en' : '/',
    imp = en ? '/import?lang=en' : '/import'
  const [notice, setNotice] = useState(''),
    [manual, setManual] = useState(''),
    timer = useRef(0)
  function toast(s: string) {
    setNotice(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setNotice(''), 3800)
  }
  async function copy(s: string, msg = t('已复制', 'Copied')) {
    try {
      await navigator.clipboard.writeText(s)
      toast(msg)
    } catch {
      setManual(s)
    }
  }
  useEffect(() => {
    document.documentElement.lang = lang
    document.title =
      path === '/result'
        ? t('BIGE · 人格结果', 'BIGE · Personality result')
        : t('BIGE · AI 人格镜像', 'BIGE · AI Personality Mirror')
  }, [lang])
  useEffect(() => {
    const refresh = () => location.reload()
    if (initial) window.addEventListener('hashchange', refresh)
    return () => window.removeEventListener('hashchange', refresh)
  }, [])
  const props = { lang, t, en, home, imp, copy, toast }
  return (
    <>
      <header>
        <a className="brand" href={home}>
          <img width="108" src="/logo.svg" alt="BIGE" />
          <sup>™</sup>
        </a>
        <nav>
          <a href={(path ? home : '') + '#atlas'}>
            <Icon id="grid" />
            {t('人格图鉴', 'Gallery')}
          </a>
          <i />
          <span>
            <Icon id="globe" />
            <button aria-pressed={!en} onClick={() => setLang('zh')}>
              中
            </button>{' '}
            /{' '}
            <button aria-pressed={en} onClick={() => setLang('en')}>
              EN
            </button>
          </span>
        </nav>
      </header>
      <main>
        {path === '' ? (
          <Home {...props} />
        ) : path === '/play' ? (
          <Home {...props} />
        ) : path === '/import' ? (
          <Import {...props} />
        ) : initial && typeof initial === 'object' ? (
          <>
            <Result {...props} profile={{ ...initial, lang }} />
            {path === '/result' && (
              <PartnerPromotions placement="result" lang={lang} />
            )}
          </>
        ) : (
          <section className="document">
            <b>BIGE / V1</b>
            <h1>{t('无法打开这面镜像', 'Cannot open this mirror')}</h1>
            <p>{reason(String(initial), t)}</p>
            <a className="primary" href={imp}>
              {t('改用 JSON 导入', 'Import JSON')}
            </a>
            　<a href={home}>{t('返回首页', 'Home')}</a>
          </section>
        )}
      </main>
      <footer>
        <strong>
          BIGE　<span>Be Individual. Grow. Explore.</span>
        </strong>
        <a href={'/ai' + (en ? '#en' : '')}>
          {t('AI 公开协议', 'AI Protocol')} <Icon id="up" />
        </a>
        <a href={imp}>{t('导入结果', 'Import')}</a>
      </footer>
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
      {manual && (
        <Modal close={() => setManual('')}>
          <h2>{t('请手动复制', 'Copy manually')}</h2>
          <textarea
            readOnly
            value={manual}
            ref={(el) => {
              el?.select()
            }}
            onClick={(e) => e.currentTarget.select()}
          />
        </Modal>
      )}
    </>
  )
}
type Props = {
  lang: Lang
  en: boolean
  t: (a: string, b: string) => string
  home: string
  imp: string
  copy: (s: string, msg?: string) => Promise<void>
  toast: (s: string) => void
}
function Modal({
  close,
  children,
}: {
  close: () => void
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div>
        <button
          className="circle close"
          aria-label="关闭 / Close"
          onClick={close}
        >
          <Icon id="close" />
        </button>
        {children}
      </div>
    </dialog>
  )
}
function useVectorFallback(event: React.SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget
  if (image.src.endsWith('.png'))
    image.src = image.src
      .replace('/icons/', '/characters/')
      .replace('.png', '.svg')
}
// Editorial samples only. These never supply text to a user result.
const sampleQuotes: Record<string, string[]> = {
  BEDA: [
    '你连遗言都得改八版，死神先熬死了。',
    'Eight drafts of your last words. Death died waiting.',
  ],
  SVDA: ['人家回了个嗯，你在脑子里连席都吃完了。', 'One OK. A whole divorce.'],
  SEDC: [
    '你查了八篇论文，终于证明自己没空干正事。',
    'You cited eight papers to prove you were too busy to work.',
  ],
}
function Home({ lang, en, t, copy, imp }: Props) {
  const [i, set] = useState(3),
    [chosen, choose] = useState('')
  const code = codes[i],
    name = (c: string) => roles[c][en ? 3 : 1],
    title = (c: string) => roles[c][en ? 2 : 0],
    line = (c: string) => sampleQuotes[c]?.[+en] ?? roles[c][en ? 5 : 4]
  const sample = (c: string) => '/sample#' + fragment(example(c, lang))
  const start = () =>
    copy(
      protocolOrigin + '/ai/roast-me',
      t('已复制链接，直接发给你的 AI', 'Link copied. Send it to your AI.'),
    )
  return (
    <>
      <section className="hero">
        <div className="intro">
          <div className="kicker">
            <span /> {t('AI 人格镜像', 'AI PERSONALITY MIRROR')}
          </div>
          <h1>
            {en ? (
              <>
                What does
                <br />
                your AI <em>really think?</em>
              </>
            ) : (
              <>
                你的 AI，
                <br />
                <em>忍你</em>多久了？
              </>
            )}
          </h1>
          <p>
            {t(
              '把链接丢进常聊的对话。平时它说「你说得对」，今天听听后半句。',
              'Send one link to a familiar chat. Let your AI roast your biggest contradiction.',
            )}
          </p>
          <div className="actions">
            <button className="primary" onClick={start}>
              <Icon id="copy" />
              {t('让 AI 骂醒我', 'Let my AI roast me')}
            </button>
          </div>
          <a className="backup" href={imp}>
            {t('导入 JSON', 'AI can’t read the link?')}
            <Icon id="up" />
          </a>
        </div>
        <div className="stage">
          <div className="art">
            <img
              onError={useVectorFallback}
              key={code}
              src={'/characters/' + code + '.png'}
              alt={name(code)}
            />
          </div>
          <div className="pager">
            <button
              className="circle"
              aria-label={t('上一个', 'Previous')}
              onClick={() => set((i + 15) % 16)}
            >
              <Icon id="left" />
            </button>
            <button
              className="caption"
              onClick={() => choose(code)}
              aria-live="polite"
            >
              {name(code)} <small>{code}</small>
            </button>
            <button
              className="circle"
              aria-label={t('下一个', 'Next')}
              onClick={() => set((i + 1) % 16)}
            >
              <Icon id="right" />
            </button>
          </div>
        </div>
      </section>
      <section className="examples">
        <div className="heading">
          <h2>
            <Icon id="cards" />
            {t('AI 吐槽样张', 'Sample cards')}
          </h2>
          <a href="#atlas">
            {t('浏览全部 16 种人格', 'Meet all 16 types')} <Icon id="right" />
          </a>
        </div>
        <div className="samples">
          {['BEDA', 'SVDA', 'SEDC'].map((c) => (
            <a key={c} style={{ background: roles[c][6] }} href={sample(c)}>
              <div>
                <img width="66" alt="BIGE" src="/logo.svg" /> / AI PERSONALITY{' '}
                <small>{t('示例', 'Sample')}</small>
              </div>
              <img
                onError={useVectorFallback}
                loading="lazy"
                className="figure"
                src={'/characters/' + c + '.png'}
                alt=""
              />
              <h3>{name(c)}</h3>
              <p>{line(c)}</p>
            </a>
          ))}
        </div>
      </section>
      {path === '' && <PartnerPromotions placement="home" lang={lang} />}
      <section id="atlas">
        <h2>
          <Icon id="grid" />
          {t('人格图鉴', 'Character gallery')} <small>BIGE–16</small>
        </h2>
        <div className="gallery">
          {codes.map((c) => (
            <button key={c} onClick={() => choose(c)}>
              <img
                onError={useVectorFallback}
                loading="lazy"
                src={'/icons/' + c + '.png'}
                alt=""
              />
              <strong>{name(c)}</strong>
              <small>
                {c} · {title(c)}
              </small>
            </button>
          ))}
        </div>
      </section>
      {chosen && (
        <Modal close={() => choose('')}>
          <div className="detail">
            <img
              onError={useVectorFallback}
              src={'/characters/' + chosen + '.png'}
              alt=""
            />
            <b>
              {chosen} / {title(chosen)}
            </b>
            <h2>{name(chosen)}</h2>
            <p>{line(chosen)}</p>
            <p>
              {axes
                .map(
                  (a, j) => a[(en ? 3 : 0) + ('SEDA'[j] === chosen[j] ? 1 : 2)],
                )
                .join(' · ')}
            </p>
            <a className="primary" href={sample(chosen)}>
              {t('查看示例卡片', 'View sample card')} <Icon id="right" />
            </a>
          </div>
        </Modal>
      )}
    </>
  )
}
function reason(id: string, t: Props['t']) {
  switch (id) {
    case 'version':
      return t(
        '版本缺失或不支持，请使用 v=1。',
        'Missing or unsupported version. Use v=1.',
      )
    case 'size':
      return t(
        '内容为空或超过 2048 个字符。',
        'Empty input or more than 2048 characters.',
      )
    case 'evidence':
      return t(
        '分数与证据不一致。A 需要整数，N 需要 u。',
        'Scores conflict with evidence. A requires an integer, N requires u.',
      )
    case 'URI malformed':
    case 'notes':
      return t(
        '五项评价不完整、过长或缺少证据。请让 AI 缩短后重新生成。',
        'Incomplete, unsupported or oversized reflection. Ask your AI to retry.',
      )
    case 'roast':
      return t(
        '公开吐槽超过32字、含不支持的字符或缺乏依据。',
        'Invalid public caption or missing evidence.',
      )
    case 'line':
      return t(
        '公开文案不安全、超长或编码有误。请移除 line。',
        'Invalid public text or encoding. Remove line.',
      )
    default:
      return t(
        '格式错误或字段不完整。请让 AI 按协议重新生成。',
        'Invalid format or missing fields. Ask your AI to follow the protocol again.',
      )
  }
}
function Import(props: Props) {
  const { t, copy, lang } = props

  const [raw, set] = useState(''),
    [error, show] = useState('')
  function submit() {
    try {
      const p = parse(raw, true)
      if (p.who || p.roast) {
        set('')
        const { who, think, gift, twist, grow, roast, ...scores } = p
        history.pushState(
          { reflection: fragment(p) },
          '',
          '/result#' + fragment(scores),
        )
        location.reload()
        return
      }
      location.assign('/result#' + fragment(p))
    } catch (e) {
      show((e as Error).message)
    }
  }

  return (
    <section className="document">
      <b>BIGE / JSON</b>
      <h1>{t('导入 AI 结果', 'Import AI result')}</h1>
      <p>
        {t(
          '把完整指令发给你的 AI，再将它返回的 JSON 粘贴到下方。请勿粘贴私聊或个人资料。',
          'Send the instructions to your AI, then paste only its JSON here. No private chats or personal details.',
        )}
      </p>
      <button
        className="link"
        onClick={() =>
          copy(
            prompts[lang].replaceAll(origin, protocolOrigin) +
              t(
                '\n这次请只输出 JSON。',
                '\nFor this request return JSON only.',
              ),
          )
        }
      >
        <Icon id="copy" />
        {t('复制完整分析指令', 'Copy full instructions')}
      </button>
      <textarea
        aria-label="JSON"
        autoComplete="off"
        spellCheck={false}
        placeholder={'{ "v": 1, "d": … }'}
        value={raw}
        onChange={(e) => {
          set(e.target.value)
          show('')
        }}
      />
      {error && <p role="alert">{reason(error, t)}</p>}
      <button className="primary" onClick={submit}>
        {t('生成人格卡片', 'Create card')} <Icon id="right" />
      </button>
    </section>
  )
}
function Result({
  profile: p,
  en,
  t,
  toast,
  copy,
  home,
}: Props & { profile: Profile }) {
  const code = classify(p),
    role = roles[code],
    title = role[en ? 3 : 1]
  const tall = false,
    showLine = true,
    showAxes = true,
    publicName = '',
    line = p.line ?? (path === '/sample' ? role[en ? 5 : 4] : ''),
    bad = false
  const [ready, setReady] = useState<{ blob: Blob; url: string; id: string }>(),
    [failed, fail] = useState(false),
    [attempt, retry] = useState(0)
  const opts = { tall, showLine, showAxes, name: publicName, line }
  const id = JSON.stringify([p, opts, attempt])
  useEffect(() => {
    let live = true,
      url = ''
    fail(false)
    if (!bad)
      render(
        path === '/sample' ? { ...p, roast: sampleQuotes[code]?.[+en] } : p,
        opts,
      )
        .then((blob) => {
          if (live) {
            url = URL.createObjectURL(blob)
            setReady({ blob, url, id })
          }
        })
        .catch(() => {
          if (live) fail(true)
        })
    return () => {
      live = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [id])
  const current = ready?.id === id ? ready : null,
    fileName = 'BIGE-' + code + (tall ? '-story' : '') + '.png'
  function download() {
    if (!current) return
    const a = document.createElement('a')
    a.href = current.url
    a.download = fileName
    document.body.append(a)
    a.click()
    a.remove()
  }
  async function share() {
    if (!current) return
    try {
      const files = [new File([current.blob], fileName, { type: 'image/png' })]
      if (navigator.canShare?.({ files })) {
        await navigator.share({ files })
        return
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
    download()
    toast(
      t('无法直接分享，已改为下载', 'Sharing unavailable. Download started.'),
    )
  }
  return (
    <section className="result">
      <div className={'poster' + (tall ? ' tall' : '')}>
        {current ? (
          <img alt={title} src={current.url} />
        ) : failed ? (
          <button onClick={() => retry(attempt + 1)}>
            {t('加载失败，点击重试', 'Load failed. Retry')}
          </button>
        ) : bad ? (
          t('请检查公开文字', 'Check public text')
        ) : (
          t('正在绘制…', 'Drawing…')
        )}
      </div>
      <div className="options">
        <b>
          {path === '/sample'
            ? t('合成示例', 'SAMPLE')
            : t('你的 AI 人格镜像', 'YOUR AI MIRROR')}
          　/　{code}
        </b>
        <h1>{title}</h1>
        <p>
          {role[en ? 2 : 0]} ·{' '}
          {code === 'OPEN'
            ? keys
                .flatMap((k, i) =>
                  p.e[i] === 'A'
                    ? []
                    : [
                        axes[i][en ? 3 : 0] +
                          (p.e[i] === 'L'
                            ? t('证据有限', ' has limited evidence')
                            : t('未观察', ' unobserved')),
                      ],
                )
                .join(t('、', ', ')) + t('，暂不归类', ' · no type assigned')
            : code === 'MIX'
              ? t('有些维度偏向两端之间', 'Some dimensions are balanced')
              : keys
                  .map(
                    (k, i) =>
                      axes[i][(en ? 3 : 0) + (Number(p[k]) < 45 ? 1 : 2)],
                  )
                  .join(' · ')}
        </p>
        <div className="buttons">
          <button className="primary" disabled={!current} onClick={download}>
            <Icon id="download" />
            {t('下载 PNG', 'Download PNG')}
          </button>
          <button className="outline" disabled={!current} onClick={share}>
            <Icon id="share" />
            {t('分享图片', 'Share image')}
          </button>
        </div>
        {p.roast && p.roast !== 'u' && (
          <div className="captionCopy">
            <button
              className="link"
              onClick={() =>
                copy(
                  t(
                    '我以为它在陪我成长，原来它在攒证据。',
                    'I asked my AI for the truth.',
                  ) +
                    '\n' +
                    p.roast +
                    '\n\n#BIGE ' +
                    origin,
                  t(
                    '已复制发帖文案，不含五项短评',
                    'Post copied, without private notes',
                  ),
                )
              }
            >
              <Icon id="copy" />
              {t('复制发帖文案', 'Copy post')}
            </button>
            <small>
              {t(
                '海报只公开这句吐槽和角色。发图前请检查内容，别转发原链接。',
                'Check the public caption and character before posting. Keep the original link private.',
              )}
            </small>
          </div>
        )}
        <Chart p={p} />
        {path !== '/sample' && <Reading p={p} />}
        {path === '/sample' && (
          <a className="link" href={home}>
            {t('让 AI 骂醒我', 'Make my own')} <Icon id="right" />
          </a>
        )}
      </div>
    </section>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
