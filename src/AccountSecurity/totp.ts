// Small TOTP helper (the same codes Google / Microsoft Authenticator show).
// NOTE: for now the secret is made in the browser so the QR works without the backend.
// Later the backend should create and store the secret and check the code.

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

export function generateSecret(bytes = 20): string {
  const data = crypto.getRandomValues(new Uint8Array(bytes))
  let bits = ''
  data.forEach((b) => (bits += b.toString(2).padStart(8, '0')))
  let out = ''
  for (let i = 0; i + 5 <= bits.length; i += 5) out += BASE32[parseInt(bits.slice(i, i + 5), 2)]
  return out
}

function base32ToBytes(secret: string): Uint8Array {
  let bits = ''
  for (const ch of secret.replace(/=+$/, '').toUpperCase()) {
    const v = BASE32.indexOf(ch)
    if (v >= 0) bits += v.toString(2).padStart(5, '0')
  }
  const bytes = new Uint8Array(Math.floor(bits.length / 8))
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2)
  return bytes
}

export function buildOtpAuthUrl(secret: string, account: string, issuer = 'CSuite'): string {
  const label = encodeURIComponent(`${issuer}:${account}`)
  return `otpauth://totp/${label}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`
}

async function codeAt(secret: string, counter: number): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    base32ToBytes(secret) as BufferSource,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign'],
  )
  const msg = new ArrayBuffer(8)
  new DataView(msg).setUint32(4, counter)
  const h = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg))
  const o = h[h.length - 1] & 0x0f
  const num = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]
  return (num % 1_000_000).toString().padStart(6, '0')
}

// Accepts the current code and one step before / after (clock drift)
export async function verifyCode(secret: string, code: string): Promise<boolean> {
  const counter = Math.floor(Date.now() / 1000 / 30)
  for (const step of [0, -1, 1]) {
    if ((await codeAt(secret, counter + step)) === code) return true
  }
  return false
}
