import * as THREE from 'three'

/**
 * Tạo texture hạt ánh sáng tròn mềm cho hệ thống hạt stardust (càng sắc nét ở tâm, tán đều ở rìa)
 */
export function createSoftGlowTexture(innerRgba = 'rgba(255,255,255,1)', midRgba = 'rgba(255,220,235,0.42)') {
  const size = 96
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const c = size / 2
  const g = ctx.createRadialGradient(c, c, 0, c, c, c)
  g.addColorStop(0, innerRgba)
  g.addColorStop(0.28, innerRgba)
  g.addColorStop(0.55, midRgba)
  g.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Vẽ bông tuyết tinh thể 6 cánh sắc nét nhẹ nhàng cho lớp tuyết rơi tiền cảnh
 */
export function createCrystalSnowflakeTexture() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const cx = size / 2
  const cy = size / 2

  ctx.clearRect(0, 0, size, size)
  ctx.save()
  ctx.translate(cx, cy)
  ctx.strokeStyle = 'rgba(248, 252, 255, 0.92)'
  ctx.lineCap = 'round'

  const arm = size * 0.4
  for (let i = 0; i < 6; i++) {
    ctx.save()
    ctx.rotate((i * Math.PI) / 3)
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -arm)
    ctx.stroke()

    ;[
      { y: -arm * 0.42, len: arm * 0.25, w: 2.0 },
      { y: -arm * 0.72, len: arm * 0.18, w: 1.6 },
    ].forEach((b) => {
      ctx.lineWidth = b.w
      ctx.beginPath()
      ctx.moveTo(0, b.y)
      ctx.lineTo(-b.len * 0.72, b.y - b.len * 0.72)
      ctx.moveTo(0, b.y)
      ctx.lineTo(b.len * 0.72, b.y - b.len * 0.72)
      ctx.stroke()
    })
    ctx.restore()
  }
  ctx.restore()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Tạo texture nền trời đêm sâu (tùy biến cho 2 chủ đề 'rose_stardust' và 'aurora')
 */
export function createSkyBackdropTexture(theme = 'rose_stardust') {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  const grad = ctx.createRadialGradient(256, 210, 20, 256, 256, 360)

  if (theme === 'aurora') {
    grad.addColorStop(0, '#0c233a')
    grad.addColorStop(0.45, '#071528')
    grad.addColorStop(1, '#030812')
  } else {
    grad.addColorStop(0, '#100c18')
    grad.addColorStop(0.48, '#07060c')
    grad.addColorStop(1, '#030306')
  }

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 512, 512)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Tạo thẻ ảnh bo góc viền phát sáng hồng/vàng dịu bằng CanvasTexture.
 * Nếu có imageUrl thật sẽ tự vẽ ảnh thật lên khung bo góc khi tải xong; nếu không sẽ vẽ tranh kỷ niệm Giáng Sinh tinh tế.
 */
export function createPhotoCardTexture(imageUrl, index = 0, theme = 'rose_stardust') {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4

  const palettes = [
    ['#2a1830', '#63335c', '#f5a9c8', '#ffe3b3'],
    ['#15253a', '#2c5378', '#8ee6ff', '#fff0c4'],
    ['#361c22', '#7a3444', '#ff9db2', '#ffd485'],
    ['#162a26', '#2b5f52', '#a8f0d8', '#ffe7a6'],
    ['#231b38', '#4f3a75', '#d9a7ff', '#ffd6e5'],
    ['#30211c', '#734b38', '#ffc49b', '#fff1c9'],
    ['#1c233b', '#3b4a7a', '#b5d2ff', '#ffd1e0'],
  ]
  const pal = palettes[index % palettes.length]

  const drawRoundedRectPath = (x, y, w, h, r) => {
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.lineTo(x + w - r, y)
    ctx.quadraticCurveTo(x + w, y, x + w, y + r)
    ctx.lineTo(x + w, y + h - r)
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
    ctx.lineTo(x + r, y + h)
    ctx.quadraticCurveTo(x, y + h, x, y + h - r)
    ctx.lineTo(x, y + r)
    ctx.quadraticCurveTo(x, y, x + r, y)
    ctx.closePath()
  }

  const drawCardFrame = (imgEl = null) => {
    ctx.clearRect(0, 0, size, size)
    const pad = 14
    const innerSize = size - pad * 2

    // Ánh viền ngoài dịu (hồng phấn cho rose_stardust hoặc vàng champagne cho aurora)
    ctx.save()
    drawRoundedRectPath(pad, pad, innerSize, innerSize, 26)
    ctx.shadowColor = theme === 'aurora' ? 'rgba(160, 232, 255, 0.85)' : 'rgba(255, 160, 200, 0.88)'
    ctx.shadowBlur = 16
    ctx.fillStyle = theme === 'aurora' ? 'rgba(225, 246, 255, 0.95)' : 'rgba(255, 224, 238, 0.96)'
    ctx.fill()
    ctx.restore()

    // Vùng cắt ảnh bo góc bên trong
    const inset = pad + 6
    const photoW = size - inset * 2
    ctx.save()
    drawRoundedRectPath(inset, inset, photoW, photoW, 20)
    ctx.clip()

    if (imgEl) {
      const scale = Math.max(photoW / imgEl.width, photoW / imgEl.height)
      const dw = imgEl.width * scale
      const dh = imgEl.height * scale
      ctx.drawImage(imgEl, inset + (photoW - dw) / 2, inset + (photoW - dh) / 2, dw, dh)
    } else {
      // Minh họa Giáng Sinh ấm áp dự phòng khi chưa gán URL ảnh
      const bg = ctx.createLinearGradient(inset, inset, inset, inset + photoW)
      bg.addColorStop(0, pal[0])
      bg.addColorStop(0.65, pal[1])
      bg.addColorStop(1, pal[2])
      ctx.fillStyle = bg
      ctx.fillRect(inset, inset, photoW, photoW)

      // Vầng sáng trăng / đèn lễ hội
      const glow = ctx.createRadialGradient(size * 0.5, size * 0.42, 6, size * 0.5, size * 0.42, photoW * 0.44)
      glow.addColorStop(0, pal[3])
      glow.addColorStop(0.45, 'rgba(255,255,255,0.22)')
      glow.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = glow
      ctx.fillRect(inset, inset, photoW, photoW)

      // Đồi tuyết & bóng cây thông nhỏ
      ctx.fillStyle = 'rgba(255,255,255,0.22)'
      ctx.beginPath()
      ctx.moveTo(inset, inset + photoW * 0.78)
      ctx.quadraticCurveTo(size * 0.5, inset + photoW * 0.66, inset + photoW, inset + photoW * 0.78)
      ctx.lineTo(inset + photoW, inset + photoW)
      ctx.lineTo(inset, inset + photoW)
      ctx.closePath()
      ctx.fill()

      // Họa tiết chính ở giữa (ngôi sao, trái tim, cây thông mini hoặc hộp quà)
      ctx.fillStyle = '#fff7fb'
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'
      const iconKind = index % 4
      if (iconKind === 0) {
        // Trái tim lấp lánh
        ctx.beginPath()
        ctx.moveTo(size * 0.5, size * 0.57)
        ctx.bezierCurveTo(size * 0.34, size * 0.46, size * 0.36, size * 0.31, size * 0.5, size * 0.4)
        ctx.bezierCurveTo(size * 0.64, size * 0.31, size * 0.66, size * 0.46, size * 0.5, size * 0.57)
        ctx.fill()
      } else if (iconKind === 1) {
        // Cây thông nhỏ tối giản
        ctx.beginPath()
        ctx.moveTo(size * 0.5, size * 0.28)
        ctx.lineTo(size * 0.35, size * 0.52)
        ctx.lineTo(size * 0.65, size * 0.52)
        ctx.closePath()
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(size * 0.5, size * 0.39)
        ctx.lineTo(size * 0.31, size * 0.64)
        ctx.lineTo(size * 0.69, size * 0.64)
        ctx.closePath()
        ctx.fill()
      } else if (iconKind === 2) {
        // Bông tuyết 6 cánh
        ctx.save()
        ctx.translate(size * 0.5, size * 0.46)
        ctx.lineWidth = 4
        ctx.lineCap = 'round'
        for (let k = 0; k < 6; k++) {
          ctx.rotate(Math.PI / 3)
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.lineTo(0, -34)
          ctx.stroke()
        }
        ctx.restore()
      } else {
        // Hai bóng người nhỏ ngắm sao
        ctx.beginPath()
        ctx.arc(size * 0.44, size * 0.52, 11, 0, Math.PI * 2)
        ctx.arc(size * 0.56, size * 0.54, 10, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.ellipse(size * 0.44, size * 0.69, 15, 22, 0, Math.PI, Math.PI * 2)
        ctx.ellipse(size * 0.56, size * 0.7, 14, 20, 0, Math.PI, Math.PI * 2)
        ctx.fill()
      }

      // Chấm sao lấp lánh
      ctx.fillStyle = 'rgba(255,255,255,0.85)'
      ;[
        [0.24, 0.26, 2.2],
        [0.74, 0.24, 2.6],
        [0.68, 0.36, 1.8],
        [0.3, 0.38, 1.6],
        [0.78, 0.5, 2.0],
      ].forEach(([rx, ry, rr]) => {
        ctx.beginPath()
        ctx.arc(size * rx, size * ry, rr, 0, Math.PI * 2)
        ctx.fill()
      })
    }
    ctx.restore()

    // Viền trong mỏng sắc nét
    drawRoundedRectPath(inset, inset, photoW, photoW, 20)
    ctx.strokeStyle = theme === 'aurora' ? 'rgba(205, 242, 255, 0.9)' : 'rgba(255, 200, 225, 0.92)'
    ctx.lineWidth = 3
    ctx.stroke()

    tex.needsUpdate = true
  }

  drawCardFrame(null)

  if (imageUrl && /^https?:\/\/|^data:image\/|^\//.test(imageUrl.trim())) {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => drawCardFrame(img)
    img.src = imageUrl.trim()
  }

  return tex
}

/**
 * Lấy mẫu tọa độ & màu sắc cho cây thông hạt 3D gồm 14 tầng tán lá rũ dạng vỏ sò (scalloped tiers),
 * mật độ hạt dày hơn ở rìa tán để nhận diện rõ bóng cây thông Noel.
 */
export function buildTreeTargetBuffers(count, theme = 'rose_stardust') {
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const heights = new Float32Array(count)
  const treeHeight = 4.55
  const baseRadius = 1.72
  const tiers = 14

  const c1 = new THREE.Color()
  const c2 = new THREE.Color()
  const c3 = new THREE.Color()

  if (theme === 'aurora') {
    c1.set('#ffffff')
    c2.set('#8ce7ff')
    c3.set('#f7d57c')
  } else {
    c1.set('#fff9fb')
    c2.set('#f7c6d8')
    c3.set('#f4d2a4')
  }

  const tmp = new THREE.Color()

  for (let i = 0; i < count; i++) {
    // 6% hạt tạo chân cây lan mềm hòa xuống nền bụi sao bên dưới
    if (i < count * 0.06) {
      const a = Math.random() * Math.PI * 2
      const r = baseRadius * (0.35 + Math.sqrt(Math.random()) * 0.85)
      positions[i * 3] = Math.cos(a) * r
      positions[i * 3 + 1] = 0.02 + Math.random() * 0.22
      positions[i * 3 + 2] = Math.sin(a) * r
      heights[i] = 0.02
      tmp.copy(c1).lerp(c2, Math.random() * 0.55)
      colors[i * 3] = tmp.r
      colors[i * 3 + 1] = tmp.g
      colors[i * 3 + 2] = tmp.b
      continue
    }

    // Phân bố thiên về phần thấp hơn một chút để tán cây cân xứng theo diện tích hình nón
    const u = 1 - Math.pow(Math.random(), 0.72)
    const yBase = u * treeHeight

    // Tạo 14 tầng tán rũ rõ rệt (scalloped pine boughs)
    const tierPhase = u * tiers
    const localTier = tierPhase - Math.floor(tierPhase)
    const boughFlare = 0.72 + Math.pow(1 - localTier, 0.82) * 0.38
    const coneR = Math.pow(1 - u, 1.06) * baseRadius + 0.035

    const angle = Math.random() * Math.PI * 2
    const branchLobe = 1 + Math.sin(angle * 7 + Math.floor(tierPhase) * 1.4) * 0.085
    const maxR = coneR * boughFlare * branchLobe

    // Dồn 78% hạt về lớp vỏ ngoài (0.72..1.0) để đường nét cây thông cực kỳ rõ ràng
    const radialBias = Math.random() < 0.78 ? 0.72 + Math.pow(Math.random(), 0.55) * 0.28 : Math.sqrt(Math.random()) * 0.72
    const r = maxR * radialBias
    const droop = -Math.pow(radialBias, 1.8) * 0.14 * (1 - u * 0.65)

    positions[i * 3] = Math.cos(angle) * r
    positions[i * 3 + 1] = Math.max(0.04, yBase + droop)
    positions[i * 3 + 2] = Math.sin(angle) * r
    heights[i] = Math.min(1, Math.max(0, yBase / treeHeight))

    // Phối màu chuyển mềm: rìa ngoài sáng trắng bạc, lõi trong ánh hồng phấn/vàng champagne hoặc xanh băng
    const rnd = Math.random()
    if (rnd < 0.54) {
      tmp.copy(c1).lerp(c2, (1 - radialBias) * 0.55 + Math.random() * 0.15)
    } else if (rnd < 0.84) {
      tmp.copy(c2).lerp(c1, radialBias * 0.45)
    } else {
      tmp.copy(c3).lerp(c1, Math.random() * 0.35)
    }

    colors[i * 3] = tmp.r
    colors[i * 3 + 1] = tmp.g
    colors[i * 3 + 2] = tmp.b
  }

  return { positions, colors, heights }
}

/**
 * Lấy mẫu tọa độ chữ tiếng Việt bằng 2D Canvas ẩn (hỗ trợ đầy đủ dấu tiếng Việt),
 * tự co giãn vừa khít theo chiều rộng vùng nhìn `maxWorldWidth` để không bao giờ bị cắt chữ trên mobile.
 */
export function sampleTextToParticles(
  phrase,
  count,
  isMobile = false,
  theme = 'rose_stardust',
  maxWorldWidth = null
) {
  const canvas = document.createElement('canvas')
  const cw = 1200
  const ch = 440
  canvas.width = cw
  canvas.height = ch
  const ctx = canvas.getContext('2d')

  ctx.clearRect(0, 0, cw, ch)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  const baseFontSize = isMobile ? 76 : 88
  const fontSpec = (sz) => `700 ${sz}px "Be Vietnam Pro", "Plus Jakarta Sans", sans-serif`
  ctx.font = fontSpec(baseFontSize)

  // Tự động chia tối đa 2 dòng cân đối nhất theo độ rộng pixel thực tế
  const trimmed = phrase.trim()
  const words = trimmed.split(/\s+/)
  let lines = [trimmed]
  if ((trimmed.length > 18 || isMobile) && words.length >= 3) {
    let bestSplit = 1
    let bestDiff = Infinity
    for (let s = 1; s < words.length; s++) {
      const wA = ctx.measureText(words.slice(0, s).join(' ')).width
      const wB = ctx.measureText(words.slice(s).join(' ')).width
      const diff = Math.abs(wA - wB)
      if (diff < bestDiff) {
        bestDiff = diff
        bestSplit = s
      }
    }
    lines = [words.slice(0, bestSplit).join(' '), words.slice(bestSplit).join(' ')]
  }

  // Co cỡ chữ nếu dòng dài nhất vượt vùng an toàn của canvas ẩn
  const longestPx = Math.max(...lines.map((l) => ctx.measureText(l).width), 1)
  const fitRatio = Math.min(1, (cw - 88) / longestPx)
  const fontSize = Math.max(46, Math.round(baseFontSize * fitRatio))
  ctx.font = fontSpec(fontSize)

  const lineHeight = fontSize * 1.28
  const startY = ch / 2 - ((lines.length - 1) * lineHeight) / 2
  lines.forEach((line, idx) => {
    ctx.fillText(line, cw / 2, startY + idx * lineHeight)
  })

  const imgData = ctx.getImageData(0, 0, cw, ch).data
  const validPts = []
  let minX = cw
  let maxX = 0
  const step = 3
  for (let y = 0; y < ch; y += step) {
    for (let x = 0; x < cw; x += step) {
      const alpha = imgData[(y * cw + x) * 4 + 3]
      if (alpha > 110) {
        validPts.push([x - cw / 2, -(y - ch / 2)])
        if (x < minX) minX = x
        if (x > maxX) maxX = x
      }
    }
  }

  // Xáo trộn các điểm hợp lệ để hạt phủ đều trên mọi chữ cái
  for (let i = validPts.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[validPts[i], validPts[j]] = [validPts[j], validPts[i]]
  }

  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const pixelWidth = Math.max(1, maxX - minX)
  const targetMaxW = maxWorldWidth ?? (isMobile ? 4.35 : 7.4)
  const defaultScale = isMobile ? 0.0052 : 0.0068
  const worldScale = Math.min(defaultScale, targetMaxW / pixelWidth)
  const centerY = 2.95

  const mainCol = new THREE.Color(theme === 'aurora' ? '#dff6ff' : '#fff2f7')
  const accentCol = new THREE.Color(theme === 'aurora' ? '#7fe3ff' : '#f89ec0')
  const tmp = new THREE.Color()

  const textQuota = Math.floor(count * 0.88)
  for (let i = 0; i < count; i++) {
    if (i < textQuota && validPts.length > 0) {
      const pt = validPts[i % validPts.length]
      positions[i * 3] = pt[0] * worldScale + (Math.random() - 0.5) * 0.015
      positions[i * 3 + 1] = centerY + pt[1] * worldScale + (Math.random() - 0.5) * 0.015
      positions[i * 3 + 2] = (Math.random() - 0.5) * 0.14
      tmp.copy(mainCol).lerp(accentCol, Math.random() * 0.6)
    } else {
      // 12% hạt tán xạ mềm dạng đám mây elip (Gaussian), tan dần tự nhiên ra không gian đêm thay vì bị cắt thành khung chữ nhật
      const u1 = Math.max(1e-4, Math.random())
      const u2 = Math.random()
      const gX = Math.sqrt(-2 * Math.log(u1)) * Math.cos(Math.PI * 2 * u2)
      const gY = Math.sqrt(-2 * Math.log(u1)) * Math.sin(Math.PI * 2 * u2)
      const u3 = Math.max(1e-4, Math.random())
      const u4 = Math.random()
      const gZ = Math.sqrt(-2 * Math.log(u3)) * Math.cos(Math.PI * 2 * u4)

      const spreadX = targetMaxW * 0.48
      const spreadY = isMobile ? 1.45 : 1.75
      positions[i * 3] = THREE.MathUtils.clamp(gX * spreadX, -targetMaxW * 1.25, targetMaxW * 1.25)
      positions[i * 3 + 1] = centerY + THREE.MathUtils.clamp(gY * spreadY, -2.5, 3.6)
      positions[i * 3 + 2] = gZ * 1.45
      // Pha dịu bớt độ sáng của hạt xa tâm để chữ luôn nổi bật tự nhiên
      const distNorm = Math.min(1, Math.hypot(gX * 0.45, gY * 0.45))
      tmp.copy(accentCol).lerp(mainCol, 0.35 * (1 - distNorm * 0.6))
    }

    colors[i * 3] = tmp.r
    colors[i * 3 + 1] = tmp.g
    colors[i * 3 + 2] = tmp.b
  }

  return { positions, colors }
}

/**
 * Lấy mẫu tọa độ khối trái tim 3D có độ dày thể tích xoay mượt (phương trình tham số trái tim + hạt bụi bên trong)
 */
export function buildHeartTargetBuffers(count, theme = 'rose_stardust') {
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const scale = 0.092
  const centerY = 2.95

  const roseCore = new THREE.Color(theme === 'aurora' ? '#f59ec4' : '#ff8fb8')
  const warmWhite = new THREE.Color('#fff5f9')
  const deepRose = new THREE.Color(theme === 'aurora' ? '#7de0ff' : '#e65a8d')
  const tmp = new THREE.Color()

  for (let i = 0; i < count; i++) {
    const t = Math.random() * Math.PI * 2
    const hx = 16 * Math.pow(Math.sin(t), 3)
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)

    // 78% hạt tạo vỏ trái tim 3D phồng mịn, 22% hạt lấp lánh rải bên trong lõi tim
    const isShell = Math.random() < 0.78
    const fill = isShell ? 0.78 + Math.pow(Math.random(), 0.45) * 0.24 : Math.pow(Math.random(), 0.7) * 0.76
    const thicknessProfile = Math.sqrt(Math.max(0.02, 1 - Math.pow(fill, 2.2))) * 6.8 + 1.4
    const zSign = Math.random() < 0.5 ? -1 : 1
    const hz = isShell
      ? zSign * thicknessProfile * (0.45 + Math.random() * 0.55)
      : (Math.random() - 0.5) * thicknessProfile * 1.4

    positions[i * 3] = hx * fill * scale
    positions[i * 3 + 1] = centerY + hy * fill * scale
    positions[i * 3 + 2] = hz * scale

    const rnd = Math.random()
    if (rnd < 0.55) {
      tmp.copy(roseCore).lerp(warmWhite, Math.random() * 0.5)
    } else if (rnd < 0.85) {
      tmp.copy(warmWhite).lerp(roseCore, 0.35)
    } else {
      tmp.copy(deepRose).lerp(roseCore, 0.4)
    }

    colors[i * 3] = tmp.r
    colors[i * 3 + 1] = tmp.g
    colors[i * 3 + 2] = tmp.b
  }

  return { positions, colors }
}

/**
 * Tạo dải bụi sao trung gian khi cây thông tan ra trước khi tụ thành dòng chữ tiếng Việt
 */
export function buildWaveBandTargetBuffers(count, isMobile = false) {
  const positions = new Float32Array(count * 3)
  const spreadX = isMobile ? 5.0 : 8.5
  for (let i = 0; i < count; i++) {
    const x = (Math.random() - 0.5) * spreadX
    const waveY = 2.95 + Math.sin(x * 0.85) * 0.42 + (Math.random() - 0.5) * 0.75
    const z = (Math.random() - 0.5) * 1.8
    positions[i * 3] = x
    positions[i * 3 + 1] = waveY
    positions[i * 3 + 2] = z
  }
  return positions
}

/**
 * ShaderMaterial cho đám mây hạt chính (kích thước tự suy giảm theo khoảng cách, nhấp nháy từng hạt và sóng sáng khi chạm cây)
 */
export function createMorphParticlesMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      uPulsePos: { value: -1.0 },
      uPulseStrength: { value: 0.0 },
      uOpacity: { value: 1.0 },
      uSizeScale: { value: 1.0 },
      uIntensityScale: { value: 1.0 },
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aHeight;

      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uPulsePos;
      uniform float uPulseStrength;
      uniform float uSizeScale;
      uniform float uIntensityScale;

      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        float dist = max(1.2, -mvPosition.z);

        float twinkle = 0.68 + 0.32 * sin(uTime * 2.6 + aPhase);

        // Sóng sáng dịu lan từ gốc lên đỉnh khi người dùng chạm vào cây thông
        float waveDist = abs(aHeight - uPulsePos);
        float waveBoost = smoothstep(0.24, 0.0, waveDist) * uPulseStrength;

        float finalSize = aSize * uSizeScale * (0.88 + twinkle * 0.22 + waveBoost * 0.45);
        gl_PointSize = clamp(finalSize * uPixelRatio * (115.0 / dist), 1.2, 26.0);
        gl_Position = projectionMatrix * mvPosition;

        // Cố tình kìm đỉnh sáng ở mức dịu mắt để không bao giờ gây lóa trắng
        vColor = aColor * uIntensityScale * (0.85 + twinkle * 0.22 + waveBoost * 0.65);
        vAlpha = (0.58 + twinkle * 0.36 + waveBoost * 0.2);
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float d = length(uv);
        if (d > 0.5) discard;

        float core = smoothstep(0.5, 0.06, d);
        float soft = pow(core, 1.85);
        gl_FragColor = vec4(vColor, soft * vAlpha * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
}

/**
 * Dựng mặt đồi cong phủ bụi sao lấp lánh cho chủ đề 'rose_stardust'
 */
export function buildStardustGroundDome(count = 2000) {
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const sizes = new Float32Array(count)
  const phases = new Float32Array(count)

  const cWhite = new THREE.Color('#eceaf5')
  const cRose = new THREE.Color('#e6b2c6')
  const tmp = new THREE.Color()

  for (let i = 0; i < count; i++) {
    const r = Math.pow(Math.random(), 0.62) * 12.5
    const a = Math.random() * Math.PI * 2
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    // Vòm cong nhẹ như mặt đồi trong đêm sao
    const y = -Math.pow(r / 7.5, 2) * 0.72 + (Math.random() - 0.5) * 0.05

    positions[i * 3] = x
    positions[i * 3 + 1] = y
    positions[i * 3 + 2] = z

    const fade = Math.max(0.28, 1 - r / 14.5)
    tmp.copy(cWhite).lerp(cRose, Math.random() * 0.35).multiplyScalar(fade)
    colors[i * 3] = tmp.r
    colors[i * 3 + 1] = tmp.g
    colors[i * 3 + 2] = tmp.b
    sizes[i] = 0.22 + Math.random() * 0.38
    phases[i] = Math.random() * Math.PI * 2
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3))
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
  geo.setAttribute('aHeight', new THREE.BufferAttribute(new Float32Array(count), 1))

  const mat = createMorphParticlesMaterial()
  mat.uniforms.uOpacity.value = 0.72
  return { points: new THREE.Points(geo, mat), mat, geo }
}

/**
 * Dựng mặt địa hình đồi núi low-poly xanh đêm + mặt phẳng cực quang Aurora Borealis cho chủ đề 'aurora'
 */
export function buildAuroraEnvironment() {
  const group = new THREE.Group()

  // 1. Đồi núi low-poly đa giác xanh đêm
  const terrainGeo = new THREE.PlaneGeometry(26, 22, 28, 22)
  terrainGeo.rotateX(-Math.PI / 2)
  const pos = terrainGeo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const distCenter = Math.hypot(x, z)
    // Giữ vùng phẳng quanh gốc cây thông (r < 2.2), nâng đồi dần ra xung quanh và phía sau
    const flatMask = THREE.MathUtils.smoothstep(distCenter, 2.0, 4.8)
    const backBoost = z < -1.5 ? Math.min(1.6, (-z - 1.5) * 0.16) : 0.25
    const ridge =
      Math.abs(Math.sin(x * 0.55 + 0.7) * Math.cos(z * 0.48 - 0.3)) * 1.15 +
      Math.sin(x * 1.25 - z * 0.9) * 0.25
    pos.setY(i, -0.08 + ridge * flatMask * (0.55 + backBoost))
  }
  terrainGeo.computeVertexNormals()

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0x163156,
    roughness: 0.76,
    metalness: 0.14,
    flatShading: true,
  })
  const terrain = new THREE.Mesh(terrainGeo, terrainMat)
  group.add(terrain)

  // 2. Dải cực quang Aurora Borealis uốn lượn nhẹ phía trên bầu trời đêm
  const auroraMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vUv;

      void main() {
        float x = vUv.x;
        float y = vUv.y;

        float wave1 = sin(x * 7.5 + uTime * 0.42) * 0.12 + sin(x * 13.0 - uTime * 0.28) * 0.06;
        float band1 = exp(-pow((y - (0.48 + wave1)) * 5.2, 2.0));

        float wave2 = cos(x * 5.2 - uTime * 0.34) * 0.14 + sin(x * 11.0 + uTime * 0.5) * 0.05;
        float band2 = exp(-pow((y - (0.62 + wave2)) * 6.0, 2.0));

        // Tia sáng đứng mảnh của cực quang
        float curtains = 0.58 + 0.42 * sin(x * 46.0 + uTime * 0.8 + sin(x * 14.0) * 2.0);
        float edgeFade = smoothstep(0.0, 0.18, x) * smoothstep(1.0, 0.82, x) * smoothstep(0.0, 0.25, y) * smoothstep(1.0, 0.72, y);

        vec3 emerald = vec3(0.12, 0.82, 0.62);
        vec3 cyan = vec3(0.24, 0.72, 0.96);
        vec3 violet = vec3(0.42, 0.36, 0.85);

        vec3 col = emerald * band1 * 0.85 + cyan * band2 * 0.7 + violet * band2 * smoothstep(0.55, 0.92, y) * 0.45;
        float alpha = clamp((band1 * 0.55 + band2 * 0.42) * curtains * edgeFade * 0.52, 0.0, 0.55);

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })

  const auroraPlane = new THREE.Mesh(new THREE.PlaneGeometry(24, 6.2, 1, 1), auroraMat)
  auroraPlane.position.set(0, 5.2, -9.2)
  group.add(auroraPlane)

  return { group, auroraMat }
}

/**
 * Dựng hộp quà trắng phát sáng dịu kèm nơ đặt dưới gốc cây cho chủ đề 'aurora'
 */
export function buildGlowingGiftBox() {
  const group = new THREE.Group()
  const boxMat = new THREE.MeshStandardMaterial({
    color: 0xeef6ff,
    emissive: 0xb7dcff,
    emissiveIntensity: 0.72,
    roughness: 0.28,
    metalness: 0.1,
  })
  const ribMat = new THREE.MeshStandardMaterial({
    color: 0xf7d67e,
    emissive: 0xd9a841,
    emissiveIntensity: 0.45,
    roughness: 0.24,
    metalness: 0.7,
  })

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.46, 0.62), boxMat)
  body.position.y = 0.23
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.11, 0.66), boxMat)
  lid.position.y = 0.48
  const ribX = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.5, 0.1), ribMat)
  ribX.position.y = 0.26
  const ribZ = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.68), ribMat)
  ribZ.position.y = 0.26

  const loopGeo = new THREE.TorusGeometry(0.11, 0.028, 10, 18)
  const loopL = new THREE.Mesh(loopGeo, ribMat)
  loopL.position.set(-0.1, 0.58, 0)
  loopL.rotation.set(0.25, 0.3, 0.5)
  const loopR = new THREE.Mesh(loopGeo, ribMat)
  loopR.position.set(0.1, 0.58, 0)
  loopR.rotation.set(0.25, -0.3, -0.5)

  group.add(body, lid, ribX, ribZ, loopL, loopR)
  return group
}

/**
 * Dựng trái tim hạt bụi sao 3D hồng-trắng phát sáng đặt trên đỉnh cây thông cho chủ đề 'rose_stardust'
 * (đồng bộ hoàn toàn chất liệu hạt phát sáng với khối Trái tim 3D biến hình)
 */
export function buildPinkRibbonBowTopper(glowTex) {
  const group = new THREE.Group()

  const count = 520
  const scale = 0.0155
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)

  const roseCore = new THREE.Color('#ff8fb8')
  const warmWhite = new THREE.Color('#fff5f9')
  const deepRose = new THREE.Color('#e65a8d')
  const tmp = new THREE.Color()

  for (let i = 0; i < count; i++) {
    const t = Math.random() * Math.PI * 2
    const hx = 16 * Math.pow(Math.sin(t), 3)
    const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)

    // 72% hạt tạo viền mặt trái tim sắc nét, 28% hạt rải đầy lõi 3D lấp lánh
    const isShell = Math.random() < 0.72
    const fill = isShell ? 0.78 + Math.pow(Math.random(), 0.45) * 0.22 : Math.pow(Math.random(), 0.65) * 0.8
    // Vuốt độ dày trục Z về 0 ở sát mép để nhìn từ góc nghiêng vẫn tròn đầy, không bị tách đôi
    const maxZ = Math.sqrt(Math.max(0, 1 - fill * fill)) * 6.0
    const zSign = Math.random() < 0.5 ? -1 : 1
    const hz = isShell ? zSign * maxZ * (0.4 + Math.random() * 0.6) : (Math.random() - 0.5) * maxZ * 1.4

    positions[i * 3] = hx * fill * scale
    positions[i * 3 + 1] = hy * fill * scale + 0.04
    positions[i * 3 + 2] = hz * scale

    const rnd = Math.random()
    if (rnd < 0.54) {
      tmp.copy(roseCore).lerp(warmWhite, Math.random() * 0.65)
    } else if (rnd < 0.86) {
      tmp.copy(deepRose).lerp(roseCore, Math.random() * 0.55)
    } else {
      tmp.copy(warmWhite)
    }
    colors[i * 3] = tmp.r
    colors[i * 3 + 1] = tmp.g
    colors[i * 3 + 2] = tmp.b
  }

  const heartGeo = new THREE.BufferGeometry()
  heartGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  heartGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3))

  const heartMat = new THREE.PointsMaterial({
    map: glowTex,
    size: 0.068,
    vertexColors: true,
    transparent: true,
    opacity: 0.94,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
    toneMapped: false,
  })

  const heartPoints = new THREE.Points(heartGeo, heartMat)
  group.add(heartPoints)

  // Quầng sáng hồng dịu nhỏ gọn quanh trái tim hạt (không gây lóa màn hình)
  const haloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffa0c8,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const halo = new THREE.Sprite(haloMat)
  halo.position.y = 0.04
  halo.scale.set(0.95, 0.95, 1)
  group.add(halo)

  return { group, halo, haloMat, mat: heartMat }
}

/**
 * Dựng ngôi sao 5 cánh pha lê vàng 3D đặt đỉnh cây thông cho chủ đề 'aurora'
 */
export function buildGoldenStarTopper(glowTex) {
  const group = new THREE.Group()
  const shape = new THREE.Shape()
  const outerR = 0.24
  const innerR = 0.098
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.018,
    bevelSegments: 2,
  })
  geo.center()

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffe494,
    emissive: 0xffcf5c,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    metalness: 0.65,
    toneMapped: false,
  })
  const mesh = new THREE.Mesh(geo, mat)
  group.add(mesh)

  const haloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffd778,
    transparent: true,
    opacity: 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const halo = new THREE.Sprite(haloMat)
  halo.scale.set(1.05, 1.05, 1)
  group.add(halo)

  return { group, halo, haloMat, mat }
}

/**
 * Lấy mẫu tọa độ hình phong bì thư 3D (viền chữ nhật tỷ lệ 0.68, nếp gấp V, nếp dưới, dấu sáp tròn ở giữa & nền giấy)
 * để các hạt nổ ra từ cây thông rồi gom lại thành đúng bức thư tay trước khi chuyển sang màn mở thư thật.
 */
export function buildEnvelopeTargetBuffers(count, theme = 'rose_stardust') {
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)

  const envW = 3.7
  const envH = 2.52
  const hw = envW * 0.5
  const hh = envH * 0.5
  const centerY = 2.95
  const apexY = -0.1

  const borderCol = new THREE.Color(theme === 'aurora' ? '#f5d98e' : '#dcf3ff')
  const creaseCol = new THREE.Color(theme === 'aurora' ? '#ffd670' : '#a8dcf5')
  const fillCol = new THREE.Color(theme === 'aurora' ? '#d94854' : '#e8f7ff')
  const sealCol = new THREE.Color(theme === 'aurora' ? '#ffe594' : '#3ec4f0')
  const tmp = new THREE.Color()

  const borderEnd = Math.floor(count * 0.34)
  const vFlapEnd = Math.floor(count * 0.56)
  const lowerCreaseEnd = Math.floor(count * 0.66)
  const sealEnd = Math.floor(count * 0.76)

  const lerp2D = (x0, y0, x1, y1, t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]

  for (let i = 0; i < count; i++) {
    let lx = 0
    let ly = 0
    let lz = (Math.random() - 0.5) * 0.06

    if (i < borderEnd) {
      // 34% hạt vẽ rõ 4 cạnh ngoài của phong bì
      const edge = i % 4
      const t = Math.random()
      if (edge === 0) [lx, ly] = lerp2D(-hw, hh, hw, hh, t)
      else if (edge === 1) [lx, ly] = lerp2D(hw, hh, hw, -hh, t)
      else if (edge === 2) [lx, ly] = lerp2D(hw, -hh, -hw, -hh, t)
      else [lx, ly] = lerp2D(-hw, -hh, -hw, hh, t)
      lx += (Math.random() - 0.5) * 0.045
      ly += (Math.random() - 0.5) * 0.045
      tmp.copy(borderCol).lerp(creaseCol, Math.random() * 0.28)
    } else if (i < vFlapEnd) {
      // 22% hạt vẽ 2 đường chéo nắp tam giác chữ V từ 2 góc trên chụm về giữa
      const side = i % 2 === 0 ? -1 : 1
      const t = Math.random()
      ;[lx, ly] = lerp2D(side * hw, hh, 0, apexY, t)
      lx += (Math.random() - 0.5) * 0.04
      ly += (Math.random() - 0.5) * 0.04
      lz += 0.04
      tmp.copy(borderCol).lerp(fillCol, Math.random() * 0.32)
    } else if (i < lowerCreaseEnd) {
      // 10% hạt vẽ nhẹ 2 đường nếp gấp túi dưới
      const side = i % 2 === 0 ? -1 : 1
      const t = Math.random()
      ;[lx, ly] = lerp2D(side * hw, -hh, side * hw * 0.22, 0.05, t)
      lx += (Math.random() - 0.5) * 0.04
      ly += (Math.random() - 0.5) * 0.04
      tmp.copy(creaseCol).lerp(borderCol, 0.35)
    } else if (i < sealEnd) {
      // 10% hạt tụ thành con dấu sáp tròn phát sáng ở chính giữa đỉnh chữ V
      const ang = Math.random() * Math.PI * 2
      const r = Math.sqrt(Math.random()) * 0.26
      lx = Math.cos(ang) * r
      ly = apexY + Math.sin(ang) * r
      lz = 0.09 + (Math.random() - 0.5) * 0.04
      tmp.copy(sealCol).lerp(new THREE.Color('#ffffff'), Math.random() * 0.35)
    } else {
      // 24% hạt rải đều tạo bề mặt giấy mịn cho phong bì
      lx = (Math.random() - 0.5) * envW * 0.96
      ly = (Math.random() - 0.5) * envH * 0.95
      lz = -0.02 + (Math.random() - 0.5) * 0.05
      tmp.copy(fillCol).lerp(creaseCol, Math.random() * 0.45)
    }

    positions[i * 3] = lx
    positions[i * 3 + 1] = centerY + ly
    positions[i * 3 + 2] = lz
    colors[i * 3] = tmp.r
    colors[i * 3 + 1] = tmp.g
    colors[i * 3 + 2] = tmp.b
  }

  return { positions, colors }
}

/**
 * Tạo đường cong xoắn ốc từ gốc lên đỉnh cây thông cho hiệu ứng quét dải sáng lúc triệu hồi
 */
export function buildSpiralRibbonCurve(treeHeight = 4.55, baseRadius = 1.78, turns = 4.6, samples = 220) {
  const pts = []
  for (let i = 0; i <= samples; i++) {
    const t = i / samples
    const angle = t * Math.PI * 2 * turns
    const r = Math.pow(1 - t, 1.02) * baseRadius + 0.07
    const y = 0.08 + t * (treeHeight - 0.02)
    pts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r))
  }
  return new THREE.CatmullRomCurve3(pts)
}
