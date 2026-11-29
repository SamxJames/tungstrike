import { describe, it, expect } from 'vitest'
import { checkSettingsHash, runPreflight, format } from './preflight.mjs'

const base = 'https://example.vercel.app'
const SHA = 'abc1234deadbeef'
const html = '<html><body><div id="app"></div><script type="module" src="/assets/main.js"></script></body></html>'
const goodJs = 'const a="abc1234";const f="https://formspree.io/f/xyzzy123";'
const site = (over: Record<string, { status: number; text: string; url?: string }> = {}) => async (url: string) =>
  over[url] ?? (url === `${base}/` ? { status: 200, url, text: html } : url === `${base}/assets/main.js` ? { status: 200, url, text: goodJs } : { status: 404, url, text: '' })
const run = (fetchText = site(), hash = '#v1&rad=25', gate1Sha: string | null = SHA) => runPreflight({ base, hash, fetchText, gate1Sha })
const by = (rs: Awaited<ReturnType<typeof run>>, name: string) => rs.find((r) => r.name === name)!

describe('checkSettingsHash', () => {
  it('accepts a link with settings', () => expect(checkSettingsHash('#v1&rad=25&lead=60').ok).toBe(true))
  it('rejects unknown keys', () => expect(checkSettingsHash('#v1&zz=5').ok).toBe(false))
  it.each(['', '#', '#v1', '#v1&<<SAM: PASTE THE FROZEN LAB SETTINGS HERE>>'])('rejects %j', (h) => expect(checkSettingsHash(h).ok).toBe(false))
})

describe('runPreflight', () => {
  it('passes everything for a healthy deploy', async () => {
    const rs = await run()
    expect(rs.every((r) => r.ok)).toBe(true)
    expect(format(rs)).toContain('All checks passed')
  })
  it('flags a login wall (401) and a redirect', async () => {
    expect(by(await run(site({ [`${base}/`]: { status: 401, text: '' } })), 'link opens').reason).toMatch(/login wall/)
    expect(by(await run(site({ [`${base}/`]: { status: 200, url: 'https://vercel.com/login', text: html } })), 'link opens').ok).toBe(false)
  })
  it('flags a missing feedback form without printing any address', async () => {
    const rs = await run(site({ [`${base}/assets/main.js`]: { status: 200, text: 'const a="abc1234"' } }))
    expect(by(rs, 'feedback form in build').ok).toBe(false)
    const pass = format(await run())
    expect(pass).not.toContain('xyzzy123')
  })
  it('flags a stale build', async () => {
    const rs = await run(site(), '#v1&rad=25', 'fffffff000')
    expect(by(rs, 'build matches gate1').ok).toBe(false)
  })
  it('flags an unreadable gate1 branch', async () => expect(by(await run(site(), '#v1&rad=25', null), 'build matches gate1').ok).toBe(false))
  it('survives a network error', async () => {
    const rs = await run(async () => { throw new Error('boom') })
    expect(by(rs, 'link opens').reason).toMatch(/boom/)
    expect(rs.some((r) => !r.ok)).toBe(true)
  })
})
