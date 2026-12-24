import { PartnerPromotions } from './PartnerPromotions'
import { Chart } from './Chart'
import { Reading } from './Reading.tsx'
import { MethodsPanel } from './MethodsPanel.tsx'
import { BadgePanel } from './BadgePanel.tsx'
import { badgeFor } from './badges.ts'
import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useId,
} from 'react'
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
import {
  parse,
  fragment,
  parseInput,
  parseResultLocation,
  publicLegacyLine,
} from './parse.ts'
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
// The visible URL holds only canonical scores, never free-text reflections.
function scoreOnly(p: Profile): Profile {
  const { who, think, gift, twist, grow, roast, line, ...scores } = p
  return scores
}
function hasText(p: Profile) {
  return Boolean(
    p.who || p.think || p.gift || p.twist || p.grow || p.roast || p.line,
  )
}
function historyLang(): Lang | undefined {
  const value = history.state?.uiLang
  return value === 'zh' || value === 'en' ? value : undefined
}
function canonicalResult(p: Profile, pathname: string, uiLang?: Lang) {
  return {
    state: {
      ...(hasText(p) ? { reflection: fragment(p) } : {}),
      ...(uiLang ? { uiLang } : {}),
    },
    url: pathname + '#' + fragment(scoreOnly(p)),
  }
}
function read() {
  const hash = location.hash,
    search = location.search
  const saved = history.state?.reflection
  const savedVisibility = history.state?.captionVisible
  const uiLang = historyLang()
  // Even malformed sensitive input must be removed from the address bar.
  const hasSensitive =
    /(?:^|[&#])(?:who|think|gift|twist|grow|roast|line)=/i.test(hash)
  if (hasSensitive) history.replaceState(null, '', location.pathname)
  try {
    const parsed = parseResultLocation(hash, search)
    let data = parsed,
      restored = false
    if (!hasText(parsed) && typeof saved === 'string') {
      try {
        const candidate = parse(saved)
        if (fragment(scoreOnly(candidate)) === fragment(scoreOnly(parsed))) {
          data = candidate
          restored = true
        }
      } catch {
        /* A stale/malformed local state cannot override a valid URL. */
      }
    }
    if (path === '/sample') {
      data = scoreOnly(data)
      restored = false
    }
    const clean = canonicalResult(data, location.pathname, uiLang)
    history.replaceState(
      {
        ...clean.state,
        ...(restored && typeof savedVisibility === 'boolean'
          ? { captionVisible: savedVisibility }
          : {}),
      },
      '',
      clean.url,
    )
    return data
  } catch (e) {
    // Do not preserve an invalid original, including unfamiliar query fields.
    history.replaceState(null, '', location.pathname)
    return (e as Error).message
  }
}
let initial = ['/result', '/sample'].includes(path) ? read() : null
// Capture AFTER read() canonicalizes the URL and removes private free text.
function routeSnapshot() {
  const route = location.pathname.replace(/\/$/, '')
  return (
    route +
    location.search +
    (['/result', '/sample'].includes(route) ? location.hash : '')
  )
}
const initialRoute = routeSnapshot()
function App() {
  const [lang, setLang] = useState<Lang>(
    historyLang() ||
      (typeof initial === 'object' && initial?.lang) ||
      (location.search === '?lang=en' ? 'en' : 'zh'),
  )
  const [result, setResult] = useState(initial)
  const [cleared, setCleared] = useState(false)
  const renderedRoute = useRef(initialRoute)
  const clearedHeading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (cleared) clearedHeading.current?.focus()
  }, [cleared])
  function chooseLang(next: Lang) {
    setLang(next)
    history.replaceState({ ...history.state, uiLang: next }, '', location.href)
  }
  const en = lang === 'en',
    t = (a: string, b: string) => (en ? b : a)
  const classicHome = import.meta.env.MODE === 'protocol' && path === '' ? '/' : '/classic'
  const home = en ? classicHome + '?lang=en' : classicHome,
    imp = en ? '/import?lang=en' : '/import'
  const [notice, setNotice] = useState(''),
    [manual, setManual] = useState(''),
    timer = useRef(0)
  const manualFocus = useRef<HTMLElement | null>(null)
  const copyVersion = useRef(0)
  function cancelCopy() {
    copyVersion.current++
    setManual('')
    setNotice('')
    clearTimeout(timer.current)
  }
  function clearResult() {
    cancelCopy()
    history.replaceState(null, '', location.pathname)
    renderedRoute.current = routeSnapshot()
    initial = null
    setResult(null)
    setCleared(true)
  }
  function toast(s: string) {
    setNotice(s)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setNotice(''), 3800)
  }
  async function copy(
    s: string,
    msg = t('已复制', 'Copied'),
    trigger?: HTMLElement,
  ) {
    const version = ++copyVersion.current
    manualFocus.current =
      trigger || (document.activeElement as HTMLElement | null)
    try {
      await navigator.clipboard.writeText(s)
      if (version === copyVersion.current) toast(msg)
    } catch {
      if (version === copyVersion.current) setManual(s)
    }
  }
  useEffect(() => {
    document.documentElement.lang = lang
    document.title =
      path === '/result'
        ? t('BIGE · 人格结果', 'BIGE · Personality result')
        : t('BIGE · AI 人格镜像', 'BIGE · AI Personality Mirror')
  }, [lang])
  useLayoutEffect(() => {
    let reloading = false
    const refresh = (traversal = false) => {
      if (reloading) return
      const resultRoute = ['/result', '/sample'].includes(path)
      const expectedReflection =
        resultRoute &&
        initial &&
        typeof initial === 'object' &&
        hasText(initial)
          ? fragment(initial)
          : undefined
      const savedReflection =
        typeof history.state?.reflection === 'string'
          ? history.state.reflection
          : undefined
      // Same-document traversal may lead to an identical score URL with a
      // different private history entry. Never retain the previous result.
      if (
        routeSnapshot() !== renderedRoute.current ||
        (resultRoute && (savedReflection !== expectedReflection || traversal))
      ) {
        reloading = true
        location.reload()
      }
    }
    const onPopstate = () => refresh(true)
    const onHashchange = () => refresh()
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        reloading = false
        refresh()
      }
    }
    window.addEventListener('popstate', onPopstate)
    window.addEventListener('hashchange', onHashchange)
    window.addEventListener('pageshow', onPageShow)
    // A fast Forward can arrive between parsing the module and React commit.
    // Reconcile immediately without preserving the original raw fragment.
    refresh()
    return () => {
      window.removeEventListener('popstate', onPopstate)
      window.removeEventListener('hashchange', onHashchange)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [])
  const props = { lang, t, en, home, imp, copy, toast, cancelCopy }
  return (
    <>
      <header>
        <a className="brand" href={home}>
          <img width="108" src="/gen2/logo.svg" alt="BIGE" />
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
            <button aria-pressed={!en} onClick={() => chooseLang('zh')}>
              中
            </button>{' '}
            /{' '}
            <button aria-pressed={en} onClick={() => chooseLang('en')}>
              EN
            </button>
          </span>
        </nav>
      </header>
      <main>
        {cleared ? (
          <section className="document">
            <h1 ref={clearedHeading} tabIndex={-1}>
              {t('本条结果已清除', 'This result was cleared')}
            </h1>
            <p role="status">
              {t(
                '当前浏览记录已移除本条结果。已保存或发送的内容无法撤回。',
                'This browser entry no longer contains the result. Previously saved or sent copies cannot be recalled.',
              )}
            </p>
            <a className="primary" href={home}>
              {t('重新生成', 'Start again')}
            </a>
          </section>
        ) : path === '' || path === '/classic' ? (
          <Home {...props} />
        ) : path === '/play' ? (
          <Home {...props} />
        ) : path === '/import' ? (
          <Import {...props} />
        ) : result && typeof result === 'object' ? (
          <>
            <Result
              {...props}
              profile={{ ...result, lang }}
              clearResult={clearResult}
            />
            {path === '/result' && (
              <PartnerPromotions placement="result" lang={lang} />
            )}
          </>
        ) : (
          <section className="document">
            <b>BIGE / V1</b>
            <h1>{t('无法打开这面镜像', 'Cannot open this mirror')}</h1>
            <p>{reason(String(result), t)}</p>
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
        <a href={'/' + (en ? '?lang=en' : '')}>{t('AI 人物志 · 新版', 'AI Portraits · New')}</a>
        <a href={'/privacy' + (en ? '#en' : '#zh')}>
          {t('隐私与使用说明', 'Privacy & use')}
        </a>
      </footer>
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
      {manual && (
        <Modal
          title={t('请手动复制', 'Copy manually')}
          close={() => setManual('')}
          returnFocus={manualFocus.current}
        >
          <p>
            {t(
              '长按选中并复制以下内容。',
              'Select and copy the content below.',
            )}
          </p>
          <textarea
            aria-label={t('要复制的内容', 'Content to copy')}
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
  copy: (s: string, msg?: string, trigger?: HTMLElement) => Promise<void>
  toast: (s: string) => void
  cancelCopy: () => void
}
function Modal({
  close,
  title,
  children,
  returnFocus,
  hiddenTitle = false,
}: {
  close: () => void
  title: string
  children: React.ReactNode
  returnFocus?: HTMLElement | null
  hiddenTitle?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const previous = useRef(
    returnFocus || (document.activeElement as HTMLElement | null),
  )
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => {
      if (dialog?.open) dialog.close()
      if (previous.current?.isConnected)
        previous.current.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
      onKeyDown={(e) => {
        if (e.key !== 'Tab') return
        const list = Array.from(
          ref.current?.querySelectorAll<HTMLElement>(
            'a[href],button,textarea,input:not([type="hidden"]),select,[tabindex]',
          ) || [],
        ).filter(
          (el) =>
            el.tabIndex >= 0 &&
            !el.matches(':disabled') &&
            !el.closest('[inert]') &&
            el.getClientRects().length > 0 &&
            getComputedStyle(el).visibility === 'visible',
        )
        if (!list.length) return
        // Safari's default Tab order can skip links even inside a modal.
        // Advance every Tab explicitly in the dialog's visible DOM order.
        e.preventDefault()
        const position = list.indexOf(document.activeElement as HTMLElement)
        const next =
          position < 0
            ? e.shiftKey
              ? list.length - 1
              : 0
            : (position + (e.shiftKey ? -1 : 1) + list.length) % list.length
        list[next].focus()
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
        <h2 id={titleId} className={hiddenTitle ? 'sr-only' : 'modal-title'}>
          {title}
        </h2>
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
function Home({ lang, en, t, copy, imp }: Props) {
  const [i, set] = useState(3),
    [chosen, choose] = useState('')
  const detailFocus = useRef<HTMLElement | null>(null)
  function openDetail(code: string, trigger: HTMLElement) {
    detailFocus.current = trigger
    choose(code)
  }
  const code = codes[i],
    name = (c: string) => roles[c][en ? 3 : 1],
    title = (c: string) => roles[c][en ? 2 : 0],
    line = (c: string) => roles[c][en ? 5 : 4]
  const sample = (c: string) => '/sample#' + fragment(example(c, lang))
  const start = (trigger: HTMLElement) =>
    copy(
      protocolOrigin + (en ? '/ai/bige-v1-en' : '/ai/bige-v1'),
      t(
        '已复制链接，发给常聊的 AI，打开它返回的结果',
        'Link copied. Send it to your AI, then open its result.',
      ),
      trigger,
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
            <button className="primary" onClick={(e) => start(e.currentTarget)}>
              <Icon id="copy" />
              {t('让 AI 骂醒我', 'Let my AI roast me')}
            </button>
          </div>
          <ol
            className="quick-steps"
            aria-label={t('如何生成', 'How to make a card')}
          >
            <li>{t('复制链接', 'Copy link')}</li>
            <li>{t('发给常聊的 AI', 'Send to your AI')}</li>
            <li>{t('打开结果并分享', 'Open and share')}</li>
          </ol>
          <a className="backup" href={imp}>
            {t(
              'AI 读不了？完整指令 / 导入',
              'AI can’t read the link? Instructions / Import',
            )}
            <Icon id="up" />
          </a>
        </div>
        <div className="stage">
          <div className="art">
            <img
              onError={useVectorFallback}
              key={code}
              src={'/gen2/characters/' + code + '.png'}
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
              onClick={(e) => openDetail(code, e.currentTarget)}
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
                <img width="66" alt="BIGE" src="/gen2/logo.svg" /> / AI
                PERSONALITY <small>{t('示例', 'Sample')}</small>
              </div>
              <img
                onError={useVectorFallback}
                loading="lazy"
                className="figure"
                src={'/gen2/characters/' + c + '.png'}
                alt=""
              />
              <h3>{name(c)}</h3>
              <p>{line(c)}</p>
            </a>
          ))}
        </div>
      </section>
      {(path === '' || path === '/classic') && <PartnerPromotions placement="home" lang={lang} />}
      <section id="atlas">
        <h2>
          <Icon id="grid" />
          {t('人格图鉴', 'Character gallery')} <small>BIGE–16</small>
        </h2>
        <div className="gallery">
          {codes.map((c) => (
            <button key={c} onClick={(e) => openDetail(c, e.currentTarget)}>
              <img
                onError={useVectorFallback}
                loading="lazy"
                src={'/gen2/icons/' + c + '.png'}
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
        <Modal
          title={name(chosen)}
          hiddenTitle
          returnFocus={detailFocus.current}
          close={() => choose('')}
        >
          <div className="detail">
            <img
              onError={useVectorFallback}
              src={'/gen2/characters/' + chosen + '.png'}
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
        '结果内容为空或过长。请只粘贴 BIGE 结果链接、参数或 JSON。',
        'The result is empty or too long. Paste only a BIGE result link, parameters or JSON.',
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
  const inputRef = useRef<HTMLTextAreaElement>(null)
  function submit() {
    try {
      const p = parseInput(raw, protocolOrigin)
      set('')
      const clean = canonicalResult(p, '/result', lang)
      history.pushState(clean.state, '', clean.url)
      location.reload()
    } catch (e) {
      show((e as Error).message)
      inputRef.current?.focus()
    }
  }

  return (
    <section className="document">
      <b>BIGE / IMPORT</b>
      <h1>{t('导入 AI 结果', 'Import AI result')}</h1>
      <p>
        {t(
          '把完整指令发给常聊的 AI，再粘贴它返回的 BIGE 结果链接、参数或 JSON。请勿粘贴私聊或个人资料。',
          'Send the full instructions to your AI, then paste its BIGE result link, parameters or JSON. No private chats or personal details.',
        )}
      </p>
      <button
        className="link"
        onClick={(e) =>
          copy(
            prompts[lang].replaceAll(origin, protocolOrigin) +
              t(
                '\n这次请只输出 JSON。',
                '\nFor this request return JSON only.',
              ),
            undefined,
            e.currentTarget,
          )
        }
      >
        <Icon id="copy" />
        {t('复制完整分析指令', 'Copy full instructions')}
      </button>
      <textarea
        ref={inputRef}
        aria-label={t('BIGE 结果链接或 JSON', 'BIGE result link or JSON')}
        autoComplete="off"
        spellCheck={false}
        placeholder={t(
          'https://bige.life/result#… 或 { "v": 1, … }',
          'https://bige.life/result#… or { "v": 1, … }',
        )}
        aria-invalid={!!error}
        aria-describedby={error ? 'import-error' : undefined}
        value={raw}
        onChange={(e) => {
          set(e.target.value)
          show('')
        }}
      />
      {error && (
        <p id="import-error" role="alert">
          {reason(error, t)}
        </p>
      )}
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
  cancelCopy,
  home,
  clearResult,
}: Props & { profile: Profile; clearResult: () => void }) {
  const code = classify(p),
    role = roles[code],
    title = role[en ? 3 : 1],
    sample = path === '/sample',
    roast = p.e !== 'NNNN' && p.roast && p.roast !== 'u' ? p.roast : '',
    legacyLine = publicLegacyLine(p),
    caption =
      sample && codes.includes(code) ? role[en ? 5 : 4] : roast || legacyLine
  const [captionVisible, setCaptionVisible] = useState(() =>
    sample
      ? true
      : typeof history.state?.captionVisible === 'boolean'
        ? history.state.captionVisible
        : Boolean(roast),
  )
  const [showSpecialBadge, setShowSpecialBadge] = useState(false)
  const selectedBadge =
    !sample && showSpecialBadge && p.e === 'AAAA' ? badgeFor(p, p.lang) : null
  const publicBadge = selectedBadge?.combination ? selectedBadge : null
  const [confirmClear, setConfirmClear] = useState(false)
  const clearFocus = useRef<HTMLElement | null>(null)
  const [ready, setReady] = useState<{ blob: Blob; url: string; id: string }>(),
    [failed, fail] = useState(false),
    [request, setRequest] = useState<{ attempt: number; budget?: number }>({
      attempt: 0,
    }),
    [quickChoice, setQuickChoice] = useState(false),
    [sharing, setSharing] = useState(false),
    [updating, setUpdating] = useState(true),
    [longWait, setLongWait] = useState(false),
    [degraded, setDegraded] = useState(false)
  const readyRef = useRef<{ blob: Blob; url: string; id: string } | undefined>(
    undefined,
  )
  const shareLock = useRef(false),
    mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      if (readyRef.current) URL.revokeObjectURL(readyRef.current.url)
      readyRef.current = undefined
    }
  }, [])
  const shownCaption = captionVisible ? caption : ''
  // Only public, currently visible content enters the renderer. Never pass private notes.
  const publicProfile: Profile = {
    ...scoreOnly(p),
    ...((roast || sample) && shownCaption ? { roast: shownCaption } : {}),
  }
  const opts = {
    tall: false,
    showLine: Boolean(shownCaption && !roast && !sample),
    showAxes: true,
    name: '',
    line: shownCaption && !roast && !sample ? shownCaption : '',
    showSpecialBadge: Boolean(publicBadge),
  }
  const id = JSON.stringify([publicProfile, opts])
  const currentId = useRef(id)
  currentId.current = id
  useEffect(() => {
    let live = true,
      fallback = false
    const controller = new AbortController()
    // A new privacy/language/content state must never display or download stale art.
    // Retry of unchanged content preserves the usable earlier Blob until replacement.
    if (readyRef.current?.id !== id) {
      if (readyRef.current) URL.revokeObjectURL(readyRef.current.url)
      readyRef.current = undefined
      setReady(undefined)
      setDegraded(false)
    }
    fail(false)
    setUpdating(true)
    setLongWait(false)
    setQuickChoice(false)
    const quickTimer = window.setTimeout(() => {
      if (live) setQuickChoice(true)
    }, 2000)
    const waiting = window.setTimeout(() => {
      if (live) setLongWait(true)
    }, 8000)
    const timeout = window.setTimeout(() => {
      if (!live) return
      controller.abort()
      fail(true)
      setUpdating(false)
    }, 18000)
    render(publicProfile, {
      ...opts,
      ...(request.budget === undefined
        ? {}
        : { imageTimeoutMs: request.budget }),
      signal: controller.signal,
      onFallback: () => {
        if (live && !controller.signal.aborted) fallback = true
      },
    })
      .then((blob) => {
        if (live && !controller.signal.aborted && currentId.current === id) {
          const replacement = { blob, url: URL.createObjectURL(blob), id }
          const previous = readyRef.current
          readyRef.current = replacement
          setReady(replacement)
          setDegraded(fallback)
          if (previous) URL.revokeObjectURL(previous.url)
        }
      })
      .catch(() => {
        if (live && !controller.signal.aborted) fail(true)
      })
      .finally(() => {
        clearTimeout(timeout)
        clearTimeout(waiting)
        clearTimeout(quickTimer)
        if (live) setUpdating(false)
      })
    return () => {
      live = false
      controller.abort()
      clearTimeout(timeout)
      clearTimeout(waiting)
      clearTimeout(quickTimer)
    }
  }, [id, request])
  const current = ready?.id === id ? ready : null
  const fileName = 'BIGE-' + code + '.png'
  function retryDrawing(budget = 5000) {
    if (!shareLock.current)
      setRequest((previous) => ({ attempt: previous.attempt + 1, budget }))
  }
  function toggleCaption() {
    if (shareLock.current) return
    cancelCopy()
    const visible = !captionVisible
    setCaptionVisible(visible)
    if (!sample)
      history.replaceState(
        { ...history.state, captionVisible: visible },
        '',
        location.href,
      )
  }
  function download(blob = readyRef.current) {
    if (!blob || blob.id !== currentId.current || !mounted.current) return
    const a = document.createElement('a')
    a.href = blob.url
    a.download = fileName
    document.body.append(a)
    a.click()
    a.remove()
  }
  async function share() {
    const selected = readyRef.current
    if (!selected || selected.id !== currentId.current || shareLock.current)
      return
    shareLock.current = true
    setSharing(true)
    try {
      const files = [new File([selected.blob], fileName, { type: 'image/png' })]
      if (navigator.canShare?.({ files })) {
        await navigator.share({ files })
        return
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    } finally {
      shareLock.current = false
      if (mounted.current) setSharing(false)
    }
    if (selected.id !== currentId.current || !mounted.current) return
    download(readyRef.current)
    toast(
      t('无法直接分享，已改为下载', 'Sharing unavailable. Download started.'),
    )
  }
  return (
    <section className="result">
      <div className="poster" aria-busy={updating}>
        {current ? (
          <img
            alt={[
              title,
              shownCaption,
              publicBadge?.label,
              publicBadge?.combination?.text,
            ]
              .filter(Boolean)
              .join(' · ')}
            src={current.url}
          />
        ) : failed ? (
          <button onClick={() => retryDrawing()}>
            {t('加载失败，点击重试', 'Load failed. Retry')}
          </button>
        ) : (
          <div className="poster-wait">
            <span role="status">
              {longWait
                ? t(
                    '仍在绘制，请稍等或重试。',
                    'Still drawing. Wait a little longer or retry.',
                  )
                : t(
                    '正在绘制，弱网时可能需要几秒…',
                    'Drawing your card. Slow networks may take a few seconds…',
                  )}
            </span>
            {quickChoice && request.budget !== 250 && (
              <button
                className="link"
                type="button"
                onClick={() => retryDrawing(250)}
              >
                {t('立即生成简版', 'Make a simplified card now')}
              </button>
            )}
            {longWait && (
              <button className="link" onClick={() => retryDrawing()}>
                {t('重新绘制', 'Retry drawing')}
              </button>
            )}
          </div>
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
          <button
            className="primary"
            disabled={!current || sharing}
            onClick={() => download()}
          >
            <Icon id="download" />
            {t('下载 PNG', 'Download PNG')}
          </button>
          <button
            className="outline"
            disabled={!current || sharing}
            onClick={share}
            aria-busy={sharing}
          >
            <Icon id="share" />
            {sharing
              ? t('正在分享…', 'Sharing…')
              : t('分享图片', 'Share image')}
          </button>
        </div>
        {current && (degraded || failed || updating) && (
          <div className="render-recovery">
            <p role="status">
              {updating
                ? t(
                    '正在尝试高清版本，当前卡片仍可保存。',
                    'Trying a higher-quality version. You can still save this card.',
                  )
                : failed
                  ? t(
                      '高清重试未成功，当前卡片仍可保存。',
                      'High-quality retry did not finish. You can still save this card.',
                    )
                  : t(
                      '部分素材未加载，已生成可保存的简版。',
                      'Some artwork could not load. A simplified card is ready to save.',
                    )}
            </p>
            <button
              className="link"
              type="button"
              disabled={updating || sharing}
              onClick={() => retryDrawing()}
            >
              {t('重试高清', 'Retry high quality')}
            </button>
          </div>
        )}
        {!sample && caption && (
          <div className="captionCopy preview-controls">
            <strong>
              {roast
                ? t('公开吐槽预览', 'Public roast preview')
                : t(
                    '旧版文案（默认隐藏）',
                    'Legacy caption (hidden by default)',
                  )}
            </strong>
            <p className="caption-preview">{caption}</p>
            <button
              className="link"
              type="button"
              disabled={sharing}
              aria-pressed={captionVisible}
              onClick={toggleCaption}
            >
              {captionVisible
                ? t('从海报和发帖文案隐藏', 'Hide from poster and post')
                : t('显示在海报和发帖文案', 'Show on poster and post')}
            </button>
            <button
              className="link"
              disabled={!current || sharing}
              onClick={(e) =>
                copy(
                  t(
                    '我以为它在陪我成长，原来它在攒证据。',
                    'I asked my AI for the truth.',
                  ) +
                    (shownCaption ? '\n' + shownCaption : '') +
                    '\n\n#BIGE ' +
                    origin,
                  t(
                    '已复制公开文案，不含五项短评',
                    'Public post copied, without private notes',
                  ),
                  e.currentTarget,
                )
              }
            >
              <Icon id="copy" />
              {t('复制发帖文案', 'Copy post')}
            </button>
            <small>
              {t(
                '分享前检查当前海报和公开文案。切换隐藏会更新海报及复制内容；已复制或分享的旧内容不会自动撤回。请勿转发原始链接。',
                'Review the current poster and public text before sharing. Hiding updates the card and copied text; earlier copies or shares cannot be recalled. Keep the original link private.',
              )}
            </small>
          </div>
        )}
        {sample && (
          <a className="primary result-continue" href={home}>
            {t('生成我的卡片', 'Make my own card')} <Icon id="right" />
          </a>
        )}
        <Chart p={p} />
        {!sample && (
          <>
            <Reading p={p} />
            <MethodsPanel profile={p} copy={copy} />
            <BadgePanel
              profile={p}
              inPoster={Boolean(publicBadge)}
              disabled={sharing}
              onPosterChange={(visible) => {
                if (!shareLock.current) {
                  cancelCopy()
                  setShowSpecialBadge(visible)
                }
              }}
            />
            <div className="result-next">
              <a className="primary" href={home}>
                {t('再生成一张', 'Make another card')} <Icon id="right" />
              </a>
              <button
                className="link"
                type="button"
                disabled={sharing}
                onClick={(e) => {
                  clearFocus.current = e.currentTarget
                  setConfirmClear(true)
                }}
              >
                {t('清除本条结果', 'Clear this result')}
              </button>
            </div>
            {confirmClear && (
              <Modal
                title={t('清除本条结果？', 'Clear this result?')}
                close={() => setConfirmClear(false)}
                returnFocus={clearFocus.current}
              >
                <p>
                  {t(
                    '将移除当前浏览记录中的结果和短评，并清空当前海报与复制预览。已保存、复制或转发的其他内容无法撤回。',
                    'This removes the result and notes from the current browser entry and clears the poster and copy preview. Previously saved, copied or sent content cannot be recalled.',
                  )}
                </p>
                <div className="clear-actions">
                  <button
                    className="outline"
                    type="button"
                    onClick={() => setConfirmClear(false)}
                  >
                    {t('取消', 'Cancel')}
                  </button>
                  <button
                    className="primary"
                    type="button"
                    onClick={() => {
                      setConfirmClear(false)
                      clearResult()
                    }}
                  >
                    {t('确认清除', 'Confirm clear')}
                  </button>
                </div>
              </Modal>
            )}
          </>
        )}
      </div>
    </section>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
