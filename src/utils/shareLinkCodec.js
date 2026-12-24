/**
 * Mã hóa / giải nén dữ liệu thiệp gọn nhẹ cho URL (không cần backend/database).
 * Ưu tiên CompressionStream('deflate-raw') + Base64URL (~45–60% ngắn hơn query tiếng Việt thường).
 * Tiền tố 'z.' = nén deflate-raw, 'j.' = dự phòng JSON Base64URL nếu trình duyệt cũ.
 */

function bytesToBase64Url(bytes) {
  let binary = ''
  const chunkSize = 0x8000
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize))
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function base64UrlToBytes(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)
  const binary = atob(padded)
  const out = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i)
  }
  return out
}

async function readStreamToBytes(stream) {
  const reader = stream.getReader()
  const chunks = []
  let total = 0
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    chunks.push(value)
    total += value.length
  }
  const merged = new Uint8Array(total)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.length
  }
  return merged
}

export function buildCompactSharePayload(src, defaults) {
  const payload = {}
  const to = (src.recipientName || '').trim()
  const from = (src.senderName || '').trim()
  const dateText = (src.dateText || '').trim()
  const pm = (src.postmarkDate || '').trim()
  const msg = (src.msgText || '').trim()
  const sig = (src.signature || '').trim()
  const theme = (src.theme || 'pastel').trim()

  if (to && to !== defaults.recipientName) payload.t = to
  if (from && from !== defaults.senderName) payload.f = from
  if (dateText && dateText !== defaults.dateText) payload.d = dateText
  if (pm && pm !== defaults.postmarkDate) payload.p = pm
  if (msg && msg !== defaults.msgText) payload.m = msg
  // Lược bỏ sig nếu trùng mặc định ('Thân gửi'); dùng cờ 1 nếu trùng tên người gửi
  if (sig && sig !== defaults.signature) {
    payload.s = sig.toLowerCase() === from.toLowerCase() ? 1 : sig
  }
  if (theme && theme !== 'pastel') payload.h = theme

  const externalPhotos = (src.photos || [])
    .filter((p) => /^https?:\/\//i.test((p.imageUrl || '').trim()))
    .slice(0, 4)
    .map((p) => ({
      u: p.imageUrl.trim(),
      t: (p.title || '').trim(),
      d: (p.date || '').trim(),
      n: (p.note || '').trim(),
    }))
  if (externalPhotos.length) {
    payload.i = externalPhotos
  }
  return payload
}

export async function encodeSharePayload(payload) {
  const json = JSON.stringify(payload)
  if (!json || json === '{}') return ''
  const rawBytes = new TextEncoder().encode(json)

  if (typeof CompressionStream === 'function') {
    try {
      const cs = new CompressionStream('deflate-raw')
      const writer = cs.writable.getWriter()
      writer.write(rawBytes)
      writer.close()
      const compressed = await readStreamToBytes(cs.readable)
      return `z.${bytesToBase64Url(compressed)}`
    } catch {
      // Rơi về dự phòng Base64URL thuần
    }
  }
  return `j.${bytesToBase64Url(rawBytes)}`
}

export async function decodeSharePayload(token) {
  if (!token || typeof token !== 'string') return null
  try {
    if (token.startsWith('z.') && typeof DecompressionStream === 'function') {
      const bytes = base64UrlToBytes(token.slice(2))
      const ds = new DecompressionStream('deflate-raw')
      const writer = ds.writable.getWriter()
      writer.write(bytes)
      writer.close()
      const decompressed = await readStreamToBytes(ds.readable)
      return JSON.parse(new TextDecoder().decode(decompressed))
    }
    if (token.startsWith('j.')) {
      const bytes = base64UrlToBytes(token.slice(2))
      return JSON.parse(new TextDecoder().decode(bytes))
    }
  } catch {
    return null
  }
  return null
}
