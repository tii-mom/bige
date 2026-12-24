import { createRoot } from 'react-dom/client'
import React from 'react'

// The new observation workflow is isolated from both historical formats.
const path = location.pathname.replace(/\/$/, '')
const observationRoutes = { '': 'home', '/observe': 'workspace', '/observe/share': 'share' } as const
const portraitRoutes = { '/portrait/home': 'home', '/portrait': 'workspace', '/portrait/share': 'share' } as const
const observationRoute = observationRoutes[path as keyof typeof observationRoutes]
const portraitRoute = portraitRoutes[path as keyof typeof portraitRoutes]
function showLoadFailure() {
  const root = document.getElementById('root')
  if (!root) return
  const status = document.createElement('p')
  status.setAttribute('role', 'alert')
  status.textContent = '本地工具加载失败，请检查网络后刷新。The local tool could not load. Check your connection and reload.'
  root.append(status)
}
if (observationRoute && !(path === '' && import.meta.env.MODE === 'protocol')) {
  void import('./v4/ObservationApp.tsx').then(({ default: ObservationApp }) =>
    createRoot(document.getElementById('root')!).render(<ObservationApp route={observationRoute} />),
  ).catch(showLoadFailure)
} else if (portraitRoute) {
  void import('./v3/PortraitApp.tsx').then(({ default: PortraitApp }) =>
    createRoot(document.getElementById('root')!).render(<PortraitApp route={portraitRoute} />),
  ).catch(showLoadFailure)
} else {
  void import('./main.tsx').catch(showLoadFailure)
}
