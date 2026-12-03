/**
 * Workspace lock — a password gate in front of the DSH workspace.
 *
 * Both Web and Desktop carry the same page-level hook: the Host's structured
 * index injections (`webserver/index-inject`). The Web index renders those rows
 * inline, and the Desktop renderer applies them before it mounts the app, so
 * the lock overlay exists before any workspace content can paint.
 *
 * The API gate (`connection/request`) is defense in depth: page traffic from a
 * browser is refused with 423 while locked. The Desktop shell forwards page
 * requests after stripping `Origin` and `Sec-Fetch-Site`, so those calls are
 * indistinguishable from in-process clients and stay allowed; the overlay keeps
 * `#root` hidden instead.
 *
 * State lives in `<profile>/workspace-lock/vault.json` (password hash, recovery
 * code hashes, auto-lock preference). Deleting that file and restarting
 * DeepSeek is the documented reset path.
 */
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import {
  createRecoveryCodes,
  hashRecoveryCode,
  hashSecret,
  normalizeCode,
  verifyRecoveryCode,
  verifySecret,
} from './lib/vault.js'
import { overlayRows } from './lib/overlay.js'
import { resolveLang, stringsFor } from './lib/i18n.js'

export const name = 'workspace-lock'

const DEFAULT_AUTO_LOCK_MINUTES = 5
const MAX_AUTO_LOCK_MINUTES = 240
const MIN_PASSWORD_LENGTH = 8
const LOCK_PREFIX = '/api/lock/'
const IDLE_TICK_MS = 15_000
const FAIL_WINDOW = 30_000
const FAIL_WINDOW_LONG = 5 * 60_000

/** Absolute path of this profile's vault file. */
function vaultFile() {
  const root = process.env.DSH_PROFILE_DIR || process.env.DSH_HOME || join(homedir(), '.dsh')
  return join(root, 'workspace-lock', 'vault.json')
}

async function readVault() {
  try {
    const text = await readFile(vaultFile(), 'utf8')
    const parsed = JSON.parse(text)
    return parsed && typeof parsed === 'object' ? parsed : undefined
  } catch (error) {
    if (error && error.code === 'ENOENT') return undefined
    throw error
  }
}

async function writeVault(vault) {
  const file = vaultFile()
  await mkdir(dirname(file), { recursive: true })
  const temp = `${file}.${process.pid}.tmp`
  await writeFile(temp, `${JSON.stringify(vault, null, 2)}\n`, { mode: 0o600 })
  await rename(temp, file)
}

const json = (value, status = 200) => new Response(JSON.stringify(value), {
  status,
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
})

/**
 * Read a JSON body (the overlay always posts JSON).
 * @param {Request} request
 * @returns {Promise<Record<string, any>>}
 */
async function readBody(request) {
  const text = await request.text()
  if (!text) return {}
  try {
    const parsed = JSON.parse(text)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {any} config
 */
export async function apply(ctx, config) {
  const t = stringsFor(resolveLang(config?.language))

  const state = {
    /** @type {'setup'|'locked'|'unlocked'} */
    phase: 'setup',
    /** @type {any} */
    vault: undefined,
    failures: 0,
    blockedUntil: 0,
    lastActivity: Date.now(),
  }

  state.vault = await readVault()
  state.phase = state.vault?.password ? 'locked' : 'setup'

  const autoLockMinutes = () => {
    const value = state.vault?.autoLockMinutes
    return Number.isInteger(value) && value >= 0 ? Math.min(value, MAX_AUTO_LOCK_MINUTES) : DEFAULT_AUTO_LOCK_MINUTES
  }

  const unlock = () => {
    state.phase = 'unlocked'
    state.lastActivity = Date.now()
    state.failures = 0
    state.blockedUntil = 0
  }

  const lock = () => {
    if (state.phase !== 'setup') state.phase = 'locked'
  }

  const persist = async (mutate) => {
    const next = { version: 1, ...(state.vault ?? {}), ...mutate, updatedAt: Date.now() }
    await writeVault(next)
    state.vault = next
  }

  const snapshot = () => ({
    phase: state.phase,
    hasPassword: Boolean(state.vault?.password),
    autoLockMinutes: autoLockMinutes(),
    blockedForMs: Math.max(0, state.blockedUntil - Date.now()),
  })

  const done = payload => json({ ok: true, ...payload })
  const fail = (message, status = 400) => json({ ok: false, message }, status)

  const noteFailure = () => {
    state.failures += 1
    if (state.failures >= 10) state.blockedUntil = Date.now() + FAIL_WINDOW_LONG
    else if (state.failures >= 5) state.blockedUntil = Date.now() + FAIL_WINDOW
  }

  const checkBlocked = () => {
    if (state.blockedUntil && Date.now() >= state.blockedUntil) {
      state.blockedUntil = 0
      state.failures = 0
    }
    return Date.now() < state.blockedUntil
  }

  const routes = [
    {
      path: '/api/lock/state',
      methods: ['GET'],
      requestBody: 'buffered',
      fetch: async () => json(snapshot()),
    },
    {
      path: '/api/lock/heartbeat',
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async () => {
        if (state.phase === 'unlocked') state.lastActivity = Date.now()
        return json({ ok: true })
      },
    },
    {
      path: '/api/lock/setup',
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        if (state.vault?.password) return fail(t.errAlreadySetup, 409)
        const body = await readBody(request)
        const password = String(body.password ?? '')
        if (password.length < MIN_PASSWORD_LENGTH) return fail(t.errShort, 400)
        if (password !== String(body.confirm ?? '')) return fail(t.errMismatch, 400)
        const codes = createRecoveryCodes()
        await persist({
          password: hashSecret(password),
          recovery: codes.map(hashRecoveryCode),
          autoLockMinutes: DEFAULT_AUTO_LOCK_MINUTES,
          createdAt: Date.now(),
        })
        unlock()
        return done({ codes })
      },
    },
    {
      path: '/api/lock/unlock',
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        if (!state.vault?.password) return fail(t.errNotSetup, 409)
        if (checkBlocked()) return fail(t.errBlocked, 429)
        const body = await readBody(request)
        if (!verifySecret(String(body.password ?? ''), state.vault.password)) {
          noteFailure()
          return fail(t.errBadPassword, 401)
        }
        unlock()
        return done()
      },
    },
    {
      path: '/api/lock/lock',
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async () => {
        lock()
        return done()
      },
    },
    {
      path: '/api/lock/password',
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        if (state.phase !== 'unlocked') return fail(t.errLocked, 423)
        const body = await readBody(request)
        if (!verifySecret(String(body.current ?? ''), state.vault?.password)) {
          return fail(t.errBadPassword, 401)
        }
        const next = String(body.next ?? '')
        if (next.length < MIN_PASSWORD_LENGTH) return fail(t.errShort, 400)
        await persist({ password: hashSecret(next) })
        return done()
      },
    },
    {
      path: '/api/lock/recovery-codes',
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        if (state.phase !== 'unlocked') return fail(t.errLocked, 423)
        const body = await readBody(request)
        if (!verifySecret(String(body.password ?? ''), state.vault?.password)) {
          return fail(t.errBadPassword, 401)
        }
        const codes = createRecoveryCodes()
        await persist({ recovery: codes.map(hashRecoveryCode) })
        return done({ codes })
      },
    },
    {
      path: '/api/lock/recovery',
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        const body = await readBody(request)
        const next = String(body.next ?? '')
        if (next.length < MIN_PASSWORD_LENGTH) return fail(t.errShort, 400)
        if (checkBlocked()) return fail(t.errBlocked, 429)
        const code = normalizeCode(body.code)
        const list = Array.isArray(state.vault?.recovery) ? [...state.vault.recovery] : []
        for (let index = 0; index < list.length; index += 1) {
          if (verifyRecoveryCode(code, list[index])) {
            list.splice(index, 1)
            await persist({ password: hashSecret(next), recovery: list })
            unlock()
            return done({ remaining: list.length })
          }
        }
        noteFailure()
        return fail(t.errBadRecovery, 401)
      },
    },
    {
      path: '/api/lock/settings',
      methods: ['POST'],
      requestBody: 'buffered',
      fetch: async (request) => {
        if (state.phase !== 'unlocked') return fail(t.errLocked, 423)
        const body = await readBody(request)
        const minutes = Number(body.autoLockMinutes)
        if (!Number.isInteger(minutes) || minutes < 0 || minutes > MAX_AUTO_LOCK_MINUTES) {
          return fail(t.errSettings, 400)
        }
        await persist({ autoLockMinutes: minutes })
        return done({ autoLockMinutes: minutes })
      },
    },
  ]

  ctx.effect(() => {
    const timer = setInterval(() => {
      if (state.phase !== 'unlocked') return
      const minutes = autoLockMinutes()
      if (minutes <= 0) return
      if (Date.now() - state.lastActivity >= minutes * 60_000) state.phase = 'locked'
    }, IDLE_TICK_MS)
    return () => clearInterval(timer)
  }, 'workspace-lock: idle timer')

  ctx.on('connection/request', async (req, res, next) => {
    const pathname = new URL(req.url ?? '/', 'http://dsh.internal').pathname
    if (pathname.startsWith(LOCK_PREFIX)) return next()
    // Chromium always attaches fetch metadata to page requests; the Desktop
    // shell, in-process clients, and CLI callers fetch over this same channel
    // without it. Only page traffic is gated: the shell's own startup RPCs
    // (settings/describe, llm/listConfigurableProviders, …) must keep working
    // or the window cannot open at all.
    const fromBrowser = req.headers['sec-fetch-site'] !== undefined || req.headers.origin !== undefined
    if (state.phase === 'unlocked') {
      if (fromBrowser) state.lastActivity = Date.now()
      return next()
    }
    if (!fromBrowser) return next()
    res.writeHead(423, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    })
    res.end(JSON.stringify({ error: 'workspace-locked' }))
  })

  ctx.inject(['webServer'], (webCtx) => {
    webCtx.on('webserver/index-inject', (table) => {
      for (const row of overlayRows(t)) table.push(row)
    })
  })

  ctx.inject(['connection'], (connectionCtx) => {
    for (const route of routes) connectionCtx.connection.fetch.register(route)
  })
}
