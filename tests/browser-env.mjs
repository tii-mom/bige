import { chromium, webkit } from 'playwright'

// Default to both Playwright-managed engines. A restricted local machine can
// select one engine, but the release evidence must identify the limitation.
export function selectedEngines(list = [chromium, webkit]) {
  const wanted = process.env.BIGE_TEST_ENGINES?.split(',').map(x => x.trim())
  if (!wanted) return list
  const selected = list.filter(x => wanted.includes(x.name()))
  if (!selected.length) throw Error('No matching test engine selected')
  return selected
}
export async function launchEngine(engine) {
  if (engine === chromium && process.env.BIGE_CHROMIUM_EXECUTABLE) {
    const pkg = process.env.BIGE_CHROMIUM_PACKAGE
      ? (await import(process.env.BIGE_CHROMIUM_PACKAGE)).default
      : null
    return engine.launch({
      executablePath: process.env.BIGE_CHROMIUM_EXECUTABLE,
      args: pkg?.args ?? ['--no-sandbox', '--disable-dev-shm-usage'],
    })
  }
  return engine.launch()
}
export function testBase(fallback) {
  const configured = process.env.BIGE_TEST_URL
  if (!configured) return fallback
  const u = new URL(configured)
  if (u.protocol !== 'http:' || !['127.0.0.1','localhost','::1','[::1]'].includes(u.hostname))
    throw Error('BIGE_TEST_URL must be a local synthetic fixture')
  return u.origin
}
