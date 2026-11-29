// Tester preflight: `npm run preflight [-- <full tester link>]`.
// Checks the gate1 preview a stranger will open. Prints PASS/FAIL with a plain-English reason. Never prints the form address.
import { execFileSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'

export const DEFAULT_BASE = 'https://tungstrike-git-gate1-sam-dev-projects.vercel.app'
const FORM_RE = /https:\/\/formspree\.io\/f\/[A-Za-z0-9_-]+/
const SCRIPT_RE = /<script[^>]+src="([^"]+)"/g

/** The pasted link must carry at least one `key=number` setting after `#v1&`, and no placeholder text. */
export function checkSettingsHash(hash) {
  if (!hash || hash === '#') return { ok: false, reason: 'the link has no #v1&... settings on the end, so testers would get default settings' }
  if (/[<>]|PASTE/i.test(hash)) return { ok: false, reason: 'the link still has the "paste the frozen settings here" placeholder' }
  const pairs = hash.replace(/^#/, '').split('&').filter((p) => /^(rad|loop|shp|sct|zm)=-?\d+$/.test(p))
  if (pairs.length === 0) return { ok: false, reason: 'no known settings (rad, loop, shp, sct, zm) found after the # in the link' }
  return { ok: true, reason: `${pairs.length} frozen settings found in the link` }
}

/** Pure core: all I/O is injected so it can be tested. Returns [{name, ok, reason}]. */
export async function runPreflight({ base, hash, fetchText, gate1Sha }) {
  const results = []
  const add = (name, r) => results.push({ name, ...r })

  let page = null
  try {
    const res = await fetchText(base + '/')
    if (res.url && new URL(res.url).origin !== new URL(base).origin) add('link opens', { ok: false, reason: `it redirected to ${new URL(res.url).host}: probably a login wall` })
    else if (res.status !== 200) add('link opens', { ok: false, reason: `the page answered HTTP ${res.status}${res.status === 401 || res.status === 403 ? ' (looks like a Vercel login wall: create a shareable link)' : ''}` })
    else if (/vercel\.com\/login|Log in to Vercel/i.test(res.text)) add('link opens', { ok: false, reason: 'the page is a Vercel login wall: create a shareable link' })
    else if (!/<div id="app"|<script/i.test(res.text)) add('link opens', { ok: false, reason: 'the page loaded but has no game in it' })
    else {
      page = res.text
      add('link opens', { ok: true, reason: 'opened with no login' })
    }
  } catch (e) {
    add('link opens', { ok: false, reason: `could not reach the page (${e instanceof Error ? e.message : e})` })
  }
  const s = checkSettingsHash(hash)
  add('frozen settings in link', s)

  let bundle = ''
  if (page) {
    const srcs = [...page.matchAll(SCRIPT_RE)].map((m) => m[1])
    for (const src of srcs) {
      try {
        const r = await fetchText(new URL(src, base + '/').href)
        if (r.status === 200) bundle += r.text
      } catch {
        /* reported below as missing */
      }
    }
  }
  if (!bundle) {
    add('feedback form in build', { ok: false, reason: 'could not read the game script to check' })
    add('build matches gate1', { ok: false, reason: 'could not read the game script to check' })
  } else {
    add('feedback form in build', FORM_RE.test(bundle)
      ? { ok: true, reason: 'a form address is built in (not shown here)' }
      : { ok: false, reason: 'no form address in this build: set VITE_FEEDBACK_URL in Vercel (preview) and redeploy gate1' })
    if (!gate1Sha) add('build matches gate1', { ok: false, reason: 'could not read the gate1 branch from GitHub' })
    else {
      const id = gate1Sha.slice(0, 7)
      add('build matches gate1', bundle.includes(`"${id}"`)
        ? { ok: true, reason: `build ${id} is the latest gate1 commit` }
        : { ok: false, reason: `the live build is not gate1's latest commit (${id}): wait for the Vercel deploy or redeploy` })
    }
  }
  return results
}

export function format(results) {
  const lines = results.map((r) => `${r.ok ? 'PASS' : 'FAIL'}  ${r.name}: ${r.reason}`)
  const bad = results.filter((r) => !r.ok).length
  lines.push(bad === 0 ? 'All checks passed: safe to send to testers.' : `${bad} of ${results.length} checks failed: fix before sending.`)
  return lines.join('\n')
}

function gate1FromGit() {
  try {
    const out = execFileSync('git', ['ls-remote', 'origin', 'refs/heads/gate1'], { encoding: 'utf8', timeout: 20000 })
    return out.split(/\s/)[0] || null
  } catch {
    return null
  }
}

async function realFetch(url) {
  const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000) })
  return { status: res.status, url: res.url, text: await res.text() }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg = process.argv[2]
  let link
  try {
    link = new URL(arg ?? DEFAULT_BASE)
  } catch {
    console.log('FAIL  link: that is not a valid web address')
    process.exit(1)
  }
  const base = link.origin
  const results = await runPreflight({ base, hash: link.hash, fetchText: realFetch, gate1Sha: gate1FromGit() })
  console.log(format(results))
  process.exit(results.every((r) => r.ok) ? 0 : 1)
}
