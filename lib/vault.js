/**
 * Password and recovery-code primitives for the workspace lock.
 *
 * Hashes use scrypt with an explicit, stored parameter set so a later change of
 * defaults cannot invalidate existing vaults. Nothing here is reversible: the
 * vault keeps salts and hashes only.
 */
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

const MAXMEM = 96 * 1024 * 1024
const PARAMS = { N: 32768, r: 8, p: 1 }

/** Unambiguous recovery alphabet: no 0/O, 1/I/L. */
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function derive(secret, salt, length, params) {
  return scryptSync(secret, salt, length, {
    N: params.N,
    r: params.r,
    p: params.p,
    maxmem: MAXMEM,
  })
}

/**
 * Hash a password for storage.
 * @param {string} secret - plain password.
 * @returns {{algo: string, N: number, r: number, p: number, salt: string, hash: string}}
 */
export function hashSecret(secret) {
  const salt = randomBytes(16)
  const hash = derive(secret, salt, 64, PARAMS)
  return {
    algo: 'scrypt',
    N: PARAMS.N,
    r: PARAMS.r,
    p: PARAMS.p,
    salt: salt.toString('base64'),
    hash: hash.toString('base64'),
  }
}

/**
 * Check a password against a stored hash in constant time.
 * @param {string} secret
 * @param {object|undefined} record
 * @returns {boolean}
 */
export function verifySecret(secret, record) {
  if (!record || record.algo !== 'scrypt' || typeof record.hash !== 'string' || typeof record.salt !== 'string') {
    return false
  }
  try {
    const salt = Buffer.from(record.salt, 'base64')
    const expected = Buffer.from(record.hash, 'base64')
    if (expected.length === 0) return false
    const actual = derive(secret, salt, expected.length, {
      N: Number(record.N) || PARAMS.N,
      r: Number(record.r) || PARAMS.r,
      p: Number(record.p) || PARAMS.p,
    })
    return actual.length === expected.length && timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}

/** @returns {string[]} ten one-time recovery codes, formatted `XXXXX-XXXXX`. */
export function createRecoveryCodes(count = 10) {
  const codes = []
  for (let index = 0; index < count; index += 1) {
    const bytes = randomBytes(10)
    let text = ''
    for (let cursor = 0; cursor < 10; cursor += 1) {
      text += RECOVERY_ALPHABET[bytes[cursor] % RECOVERY_ALPHABET.length]
    }
    codes.push(`${text.slice(0, 5)}-${text.slice(5)}`)
  }
  return codes
}

/**
 * Normalize a typed recovery code: case and separators are not significant.
 * @param {unknown} value
 * @returns {string}
 */
export function normalizeCode(value) {
  return String(value ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
}

/**
 * Hash one recovery code for storage as `<salt>:<hash>`.
 * @param {string} code
 * @returns {string}
 */
export function hashRecoveryCode(code) {
  const salt = randomBytes(8)
  const hash = derive(normalizeCode(code), salt, 32, PARAMS)
  return `${salt.toString('base64')}:${hash.toString('base64')}`
}

/**
 * Check a typed recovery code against one stored hash.
 * @param {string} code
 * @param {string} stored
 * @returns {boolean}
 */
export function verifyRecoveryCode(code, stored) {
  if (typeof stored !== 'string') return false
  const [saltText, hashText] = stored.split(':')
  if (!saltText || !hashText) return false
  try {
    const salt = Buffer.from(saltText, 'base64')
    const expected = Buffer.from(hashText, 'base64')
    if (expected.length === 0) return false
    const actual = derive(normalizeCode(code), salt, expected.length, PARAMS)
    return actual.length === expected.length && timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}
