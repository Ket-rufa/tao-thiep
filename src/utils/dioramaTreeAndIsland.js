import * as THREE from 'three'

/**
 * Tạo phông nền xanh lục bảo đêm thâu chuyển sắc tỏa tròn mượt mà cho EffectComposer + Bloom
 */
export function createMidnightBackdropTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const ctx = canvas.getContext('2d')

  const grad = ctx.createRadialGradient(512, 470, 40, 512, 512, 640)
  grad.addColorStop(0, '#0D2C22')
  grad.addColorStop(0.35, '#0A221A')
  grad.addColorStop(0.72, '#061611')
  grad.addColorStop(1, '#04100C')

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 1024, 1024)

  // Ánh sáng ấm mờ dịu ở giữa phía sau cây thông
  const warmAura = ctx.createRadialGradient(512, 460, 10, 512, 460, 310)
  warmAura.addColorStop(0, 'rgba(229, 193, 123, 0.08)')
  warmAura.addColorStop(0.5, 'rgba(20, 72, 52, 0.06)')
  warmAura.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = warmAura
  ctx.fillRect(0, 0, 1024, 1024)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Tạo bumpMap và roughnessMap hạt lấp lánh mịn cho tuyết bề mặt đảo và Người tuyết
 */
export function createSnowTextures() {
  const size = 256
  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bCtx = bumpCanvas.getContext('2d')

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = size
  roughCanvas.height = size
  const rCtx = roughCanvas.getContext('2d')

  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, size, size)
  rCtx.fillStyle = '#cfcfcf'
  rCtx.fillRect(0, 0, size, size)

  // Các gợn tuyết mềm tự nhiên
  for (let i = 0; i < 420; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const r = 3 + Math.random() * 14
    const val = 105 + Math.floor(Math.random() * 55)
    const g = bCtx.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, `rgba(${val},${val},${val},0.35)`)
    g.addColorStop(1, 'rgba(128,128,128,0)')
    bCtx.fillStyle = g
    bCtx.fillRect(x - r, y - r, r * 2, r * 2)
  }

  // Các tinh thể tuyết nhỏ bắt sáng (roughness thấp cục bộ tạo hiệu ứng lấp lánh tinh tế)
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * size
    const y = Math.random() * size
    const sparkle = Math.random() > 0.88 ? 40 : 195 + Math.floor(Math.random() * 45)
    rCtx.fillStyle = `rgb(${sparkle},${sparkle},${sparkle})`
    rCtx.fillRect(x, y, 1.5, 1.5)
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas)
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping
  bumpMap.repeat.set(4, 4)

  const roughnessMap = new THREE.CanvasTexture(roughCanvas)
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping
  roughnessMap.repeat.set(5, 5)

  return { bumpMap, roughnessMap }
}

/**
 * Tạo texture mặt tuyết trên đảo có in dấu chân mờ tự nhiên dọc đường chạy quanh cây thông
 */
function createSnowDeckColorMap() {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')

  ctx.fillStyle = '#dae5ed'
  ctx.fillRect(0, 0, size, size)

  // Chuyển sắc nhẹ từ lõi mát dưới gốc cây ra ngoài viền tuyết sáng dịu
  const centerGrad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48)
  centerGrad.addColorStop(0, 'rgba(182, 202, 218, 0.34)')
  centerGrad.addColorStop(0.6, 'rgba(222, 234, 242, 0.1)')
  centerGrad.addColorStop(1, 'rgba(202, 218, 230, 0.2)')
  ctx.fillStyle = centerGrad
  ctx.fillRect(0, 0, size, size)

  // Dấu chân nhỏ màu xanh tuyết nhạt quanh quỹ đạo chạy r ≈ 1.72 (ánh xạ UV 0.5 + x/4)
  const steps = 34
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2
    const side = i % 2 === 0 ? -0.09 : 0.09
    const rWorld = 1.71 + side
    const x = (0.5 + (Math.cos(a) * rWorld) / 4) * size
    const y = (0.5 + (Math.sin(a) * rWorld) / 4) * size

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a + Math.PI / 2)
    const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 9)
    g.addColorStop(0, 'rgba(155, 178, 198, 0.52)')
    g.addColorStop(0.65, 'rgba(175, 195, 212, 0.28)')
    g.addColorStop(1, 'rgba(218, 229, 237, 0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.ellipse(0, 0, 4.5, 8.2, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  const map = new THREE.CanvasTexture(canvas)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}

/**
 * Tạo texture tròn mờ bokeh cho tuyết rơi và bụi sao
 */
export function createBokehTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(244,248,251,0.45)') {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 60)
  grad.addColorStop(0, inner)
  grad.addColorStop(0.35, mid)
  grad.addColorStop(0.75, 'rgba(255,255,255,0.08)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Tạo texture trái tim đỏ ánh vàng cho hiệu ứng tương tác khi chạm Ông già Noel / Chú Lùn
 */
export function createHeartTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')

  ctx.save()
  ctx.translate(64, 68)
  ctx.beginPath()
  ctx.moveTo(0, 32)
  ctx.bezierCurveTo(-48, 2, -46, -42, -16, -42)
  ctx.bezierCurveTo(-4, -42, 0, -28, 0, -22)
  ctx.bezierCurveTo(0, -28, 4, -42, 16, -42)
  ctx.bezierCurveTo(46, -42, 48, 2, 0, 32)
  ctx.closePath()

  const grad = ctx.createRadialGradient(-8, -14, 4, 0, 0, 48)
  grad.addColorStop(0, '#FFE4B5')
  grad.addColorStop(0.35, '#F25C66')
  grad.addColorStop(1, '#B81D24')
  ctx.fillStyle = grad
  ctx.shadowColor = '#FFCC66'
  ctx.shadowBlur = 14
  ctx.fill()
  ctx.restore()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * Tạo texture sọc chéo đỏ trắng bóng bẩy cho kẹo gậy Giáng Sinh
 */
export function createCandyStripeTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#F7EFE0'
  ctx.fillRect(0, 0, 128, 128)
  for (let i = -128; i < 256; i += 32) {
    ctx.fillStyle = '#C91622'
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i + 14, 0)
    ctx.lineTo(i + 142, 128)
    ctx.lineTo(i + 128, 128)
    ctx.closePath()
    ctx.fill()

    // Đường viền chỉ mảnh tạo cảm giác kẹo thủ công bóng mịn
    ctx.strokeStyle = 'rgba(218, 182, 108, 0.55)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(i + 17, 0)
    ctx.lineTo(i + 145, 128)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(4, 1)
  return tex
}

/**
 * Hàm tính cao độ mặt tuyết nhấp nhô tự nhiên trên đảo để đặt nhân vật và hộp quà chuẩn xác không bị lơ lửng
 */
export function getSnowHeight(x, z) {
  const r = Math.hypot(x, z)
  const dome = Math.max(0, 1 - (r / 2.08) ** 2) * 0.16
  const wave =
    Math.sin(x * 2.1 + 0.4) * Math.cos(z * 1.9 - 0.3) * 0.028 +
    Math.sin(x * 4.2 - z * 3.4) * 0.011
  return 0.09 + dome + wave * Math.max(0, 1 - r / 2.2)
}

/**
 * Dựng hòn đảo tuyết nổi với viền kim loại vàng phay xước điêu khắc (LatheGeometry),
 * mặt tuyết gợn sóng mềm mại và phần mỏm tuyết mở rộng bên phải cho Người tuyết.
 */
export function buildDioramaIsland(snowMaps) {
  const islandGroup = new THREE.Group()

  // 1. Vành viền kim loại vàng phay xước điêu khắc bằng LatheGeometry
  const rimProfile = [
    new THREE.Vector2(1.9, -0.22),
    new THREE.Vector2(1.98, -0.2),
    new THREE.Vector2(2.04, -0.15),
    new THREE.Vector2(2.01, -0.1),
    new THREE.Vector2(2.07, -0.05),
    new THREE.Vector2(2.11, 0.01),
    new THREE.Vector2(2.09, 0.075),
    new THREE.Vector2(2.03, 0.105),
    new THREE.Vector2(1.97, 0.095),
    new THREE.Vector2(1.94, 0.06),
  ]
  const rimGeo = new THREE.LatheGeometry(rimProfile, 84)
  const brushedGoldMat = new THREE.MeshStandardMaterial({
    color: 0xe5c17b,
    metalness: 0.92,
    roughness: 0.24,
  })
  const goldRim = new THREE.Mesh(rimGeo, brushedGoldMat)
  goldRim.castShadow = true
  goldRim.receiveShadow = true
  islandGroup.add(goldRim)

  // Đáy kín màu xanh ngọc sẫm phía dưới đảo
  const underside = new THREE.Mesh(
    new THREE.CylinderGeometry(1.93, 1.88, 0.18, 64),
    new THREE.MeshStandardMaterial({ color: 0x0b1f18, roughness: 0.7, metalness: 0.3 })
  )
  underside.position.y = -0.13
  islandGroup.add(underside)

  // 2. Mặt tuyết nổi nhấp nhô tự nhiên tông lạnh dịu (#d6e2ea) kèm dấu chân mềm dọc đường chạy
  const deckColorMap = createSnowDeckColorMap()
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: deckColorMap,
    roughness: 0.88,
    metalness: 0.0,
    bumpMap: snowMaps.bumpMap,
    bumpScale: 0.022,
    roughnessMap: snowMaps.roughnessMap,
  })

  const snowGeo = new THREE.CylinderGeometry(1.97, 1.94, 0.14, 72, 1, false)
  // Tạo lưới mặt trên tùy chỉnh gồm các vòng đồng tâm để điêu khắc địa hình tuyết nhấp nhô mượt mà
  const rings = 20
  const segs = 72
  const positions = []
  const uvs = []
  const indices = []

  // Tâm đĩa
  positions.push(0, getSnowHeight(0, 0), 0)
  uvs.push(0.5, 0.5)

  for (let ri = 1; ri <= rings; ri++) {
    const frac = ri / rings
    const radius = frac * 1.98
    for (let si = 0; si < segs; si++) {
      const a = (si / segs) * Math.PI * 2
      const x = Math.cos(a) * radius
      const z = Math.sin(a) * radius
      // Mép ngoài uốn nhẹ xuống ôm lấy viền vàng
      const edgeTaper = frac > 0.9 ? (frac - 0.9) * 0.45 : 0
      const y = getSnowHeight(x, z) - edgeTaper
      positions.push(x, y, z)
      uvs.push(0.5 + x / 4, 0.5 + z / 4)
    }
  }

  // Tam giác từ tâm ra vòng 1
  for (let si = 0; si < segs; si++) {
    const next = (si + 1) % segs
    indices.push(0, 1 + next, 1 + si)
  }
  // Tứ giác nối các vòng
  for (let ri = 1; ri < rings; ri++) {
    const rowStart = 1 + (ri - 1) * segs
    const nextRowStart = 1 + ri * segs
    for (let si = 0; si < segs; si++) {
      const next = (si + 1) % segs
      const a = rowStart + si
      const b = rowStart + next
      const c = nextRowStart + si
      const d = nextRowStart + next
      indices.push(a, b, d, a, d, c)
    }
  }

  const sculptedSnowGeo = new THREE.BufferGeometry()
  sculptedSnowGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  sculptedSnowGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  sculptedSnowGeo.setIndex(indices)
  sculptedSnowGeo.computeVertexNormals()

  const sculptedSnow = new THREE.Mesh(sculptedSnowGeo, snowMat)
  sculptedSnow.receiveShadow = true
  islandGroup.add(sculptedSnow)

  const snowSideWall = new THREE.Mesh(snowGeo, snowMat)
  snowSideWall.position.y = 0.02
  snowSideWall.receiveShadow = true
  islandGroup.add(snowSideWall)

  // 3. Mỏm tuyết mở rộng mềm mại bên phải cho Người tuyết (chừa thoáng đường chạy quanh đảo)
  const ledgeGroup = new THREE.Group()
  const mainLedgeGeo = new THREE.SphereGeometry(0.62, 32, 22)
  mainLedgeGeo.scale(1.25, 0.25, 0.88)
  const mainLedge = new THREE.Mesh(mainLedgeGeo, snowMat)
  mainLedge.position.set(2.14, 0.03, 0.34)
  mainLedge.receiveShadow = true
  mainLedge.castShadow = true

  const bridgeDriftGeo = new THREE.SphereGeometry(0.45, 24, 18)
  bridgeDriftGeo.scale(1.15, 0.26, 0.95)
  const bridgeDrift = new THREE.Mesh(bridgeDriftGeo, snowMat)
  bridgeDrift.position.set(1.72, 0.07, 0.34)
  bridgeDrift.receiveShadow = true

  ledgeGroup.add(mainLedge, bridgeDrift)
  islandGroup.add(ledgeGroup)

  return islandGroup
}

/**
 * Tạo hình học một chùm nhánh lá kim sinh học nhiều cánh nhọn chồng góc (dùng cho InstancedMesh)
 */
/**
 * Tạo bộ texture vải dệt lụa kim tuyến vàng champagne (màu, bump, độ nhám) cho ruy-băng
 */
function createWovenGoldRibbonTextures() {
  const w = 256
  const h = 128

  const colorCanvas = document.createElement('canvas')
  colorCanvas.width = w
  colorCanvas.height = h
  const cCtx = colorCanvas.getContext('2d')

  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = w
  bumpCanvas.height = h
  const bCtx = bumpCanvas.getContext('2d')

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = w
  roughCanvas.height = h
  const rCtx = roughCanvas.getContext('2d')

  // Nền dải lụa vàng champagne có chuyển sắc nhẹ từ giữa ra hai mép
  const grad = cCtx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#B98C3E')
  grad.addColorStop(0.12, '#DFBA70')
  grad.addColorStop(0.5, '#C9A152')
  grad.addColorStop(0.88, '#DFBA70')
  grad.addColorStop(1, '#B98C3E')
  cCtx.fillStyle = grad
  cCtx.fillRect(0, 0, w, h)

  bCtx.fillStyle = '#7a7a7a'
  bCtx.fillRect(0, 0, w, h)

  rCtx.fillStyle = '#7d7d7d'
  rCtx.fillRect(0, 0, w, h)

  // Sợi dệt chéo tạo độ sâu bề mặt vải kim tuyến
  for (let x = -h; x < w + h; x += 4) {
    cCtx.strokeStyle = x % 8 === 0 ? 'rgba(255, 240, 198, 0.2)' : 'rgba(92, 62, 18, 0.16)'
    cCtx.lineWidth = 1.6
    cCtx.beginPath()
    cCtx.moveTo(x, 0)
    cCtx.lineTo(x + h, h)
    cCtx.stroke()

    bCtx.strokeStyle = x % 8 === 0 ? '#a8a8a8' : '#5e5e5e'
    bCtx.lineWidth = 1.4
    bCtx.beginPath()
    bCtx.moveTo(x, 0)
    bCtx.lineTo(x + h, h)
    bCtx.stroke()
  }

  // Viền chỉ kim tuyến sắc nét hai bên mép ruy-băng
  ;[9, h - 9].forEach((ey) => {
    cCtx.fillStyle = '#F6DC93'
    cCtx.fillRect(0, ey - 3, w, 6)
    rCtx.fillStyle = '#404040'
    rCtx.fillRect(0, ey - 3, w, 6)
    bCtx.fillStyle = '#d4d4d4'
    bCtx.fillRect(0, ey - 3, w, 6)
  })

  // Hạt nhũ kim tuyến mịn rải đều giúp bắt sáng dịu thay vì chói gắt
  for (let i = 0; i < 480; i++) {
    const gx = Math.random() * w
    const gy = Math.random() * h
    const bright = Math.random() > 0.4
    cCtx.fillStyle = bright ? 'rgba(255, 248, 220, 0.42)' : 'rgba(130, 88, 24, 0.26)'
    cCtx.fillRect(gx, gy, 1.8, 1.8)
    rCtx.fillStyle = bright ? '#383838' : '#9c9c9c'
    rCtx.fillRect(gx, gy, 2, 2)
  }

  const map = new THREE.CanvasTexture(colorCanvas)
  map.colorSpace = THREE.SRGBColorSpace
  const bumpMap = new THREE.CanvasTexture(bumpCanvas)
  const roughnessMap = new THREE.CanvasTexture(roughCanvas)
  ;[map, bumpMap, roughnessMap].forEach((tex) => {
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.ClampToEdgeWrapping
    tex.repeat.set(14, 1)
    tex.anisotropy = 4
  })
  return { map, bumpMap, roughnessMap }
}

/**
 * Tạo texture cành thông vân thực vật độ phân giải cao 512x512 (4 nhánh phụ bất đối xứng,
 * lõi bóng tối tạo khối 3D và lớp tuyết bột mịn ở chóp lá khi bật frosted).
 */
function createBotanicalPineTexture(frosted = false) {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, size, size)

  const drawNeedle = (x, y, angle, len, width, color) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(len * 0.46, -4.5, len, 1.2)
    ctx.stroke()
    ctx.restore()
  }

  const darkPalette = ['#05190f', '#082416', '#0c301d']
  const midPalette = ['#113d25', '#174e2f', '#1d5e39']
  const tipPalette = ['#236a40', '#2b7a4a', '#1d5d37']
  const frostPalette = ['#9ab0be', '#cfdce6', '#edf3f8']

  // Lớp bóng nền rậm dọc trục cành chính để tán lá dày khối, không bị hở lỗ xuyên sáng
  const drawBranch = (x0, y0, x1, y1, width, pairs, maxNeedleLen, angleOffset, tipFrost) => {
    const dx = x1 - x0
    const dy = y1 - y0
    const branchAngle = Math.atan2(dy, dx)

    // Thân gỗ nâu sẫm ẩn bên trong lá
    ctx.strokeStyle = '#331e12'
    ctx.lineCap = 'round'
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y1)
    ctx.stroke()

    for (let i = 0; i < pairs; i++) {
      const t = i / (pairs - 1)
      const px = x0 + dx * t
      const py = y0 + dy * t
      const taper = 1 - t * 0.42
      const nLen = maxNeedleLen * taper * (0.86 + Math.sin(i * 1.93) * 0.14)
      const spread = (0.56 - t * 0.14) * angleOffset

      // Lớp lá tối bên trong tạo bóng râm AO dày đặc quanh trục cành
      drawNeedle(px, py, branchAngle - spread * 1.32, nLen * 0.84, 5.2, darkPalette[i % 3])
      drawNeedle(px, py, branchAngle + spread * 1.32, nLen * 0.84, 5.2, darkPalette[(i + 1) % 3])

      // Lớp lá xanh rừng chủ đạo phủ dày hai bên
      const mainPal = t > 0.68 ? tipPalette : i % 3 === 0 ? darkPalette : midPalette
      drawNeedle(px, py, branchAngle - spread, nLen, 4.4, mainPal[i % 3])
      drawNeedle(px, py, branchAngle + spread, nLen, 4.4, mainPal[(i + 1) % 3])

      // Lớp lá mảnh vươn chéo phía trên tạo chiều sâu tách nét
      if (i % 2 === 0) {
        const useFrost = tipFrost && t > 0.56
        const topPal = useFrost ? frostPalette : tipPalette
        drawNeedle(px, py, branchAngle - spread * 0.48, nLen * 0.88, 3.3, topPal[i % 3])
        drawNeedle(px, py, branchAngle + spread * 0.48, nLen * 0.88, 3.3, topPal[(i + 1) % 3])
      }
    }

    // Tuyết bột mịn phủ nhẹ ngay chóp nhánh khi bật frosted
    if (tipFrost) {
      for (let s = 0; s < 14; s++) {
        const st = 0.62 + (s / 13) * 0.36
        const sx = x0 + dx * st + (Math.sin(s * 3.1) * 18) * (1 - st * 0.35)
        const sy = y0 + dy * st + Math.cos(s * 2.4) * 9
        const rad = 7 + (s % 4) * 3.2
        const g = ctx.createRadialGradient(sx, sy, 0.5, sx, sy, rad)
        g.addColorStop(0, 'rgba(244, 248, 252, 0.82)')
        g.addColorStop(0.55, 'rgba(210, 224, 234, 0.46)')
        g.addColorStop(1, 'rgba(210, 224, 234, 0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(sx, sy, rad, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  // 4 nhánh phụ bất đối xứng + 1 trục chính dày tạo chùm thông Nordmann tự nhiên
  drawBranch(256, 415, 114, 230, 8.5, 42, 68, 1.05, frosted)
  drawBranch(256, 392, 398, 214, 8.5, 42, 68, 1.05, frosted)
  drawBranch(256, 275, 158, 112, 6.5, 32, 54, 0.96, frosted)
  drawBranch(256, 252, 356, 98, 6.5, 32, 54, 0.96, frosted)
  drawBranch(256, 498, 256, 34, 11.5, 96, 86, 1.08, frosted)

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.anisotropy = 4
  return tex
}

/**
 * Hình học cành thông 3D chữ V cong rũ + mặt cắt chéo (chỉ 16 tam giác/cành)
 * giúp hiển thị hàng chục nghìn lá kim thật từ mọi góc nhìn với 60fps.
 */
function createCrossedPineBoughGeometry() {
  const positions = []
  const normals = []
  const uvs = []
  const indices = []

  const segsZ = 3
  const len = 0.36
  const halfW = 0.172

  // 1. Cánh chữ V 3 mặt cắt chéo rậm tán, uốn cong nhẹ chữ S tự nhiên ở đầu ngọn
  const addQuadStrip = (tiltRoll, archHeight) => {
    const baseVertex = positions.length / 3
    for (let iz = 0; iz <= segsZ; iz++) {
      const tz = iz / segsZ
      const z = tz * len
      const droopY =
        -Math.sin(tz * Math.PI * 0.72) * 0.036 +
        Math.pow(tz, 2.2) * 0.024 +
        Math.sin(tz * Math.PI) * archHeight
      const w = halfW * (0.76 + Math.sin(tz * Math.PI * 0.85) * 0.24)

      const cosR = Math.cos(tiltRoll)
      const sinR = Math.sin(tiltRoll)
      const lift = 0.025

      // 3 điểm theo chiều ngang (trái, sống cành giữa, phải) tạo nếp gấp chữ V nổi khối
      const pts = [
        [-w, lift],
        [0, 0],
        [w, lift],
      ]
      const uCoords = [0, 0.5, 1]

      pts.forEach(([px, py], ix) => {
        const rx = px * cosR - py * sinR
        const ry = px * sinR + py * cosR + droopY
        positions.push(rx, ry, z)
        normals.push(-sinR * 0.3, cosR, 0.25)
        uvs.push(uCoords[ix], tz)
      })
    }

    for (let iz = 0; iz < segsZ; iz++) {
      const rowA = baseVertex + iz * 3
      const rowB = baseVertex + (iz + 1) * 3
      indices.push(
        rowA, rowA + 1, rowB + 1,
        rowA, rowB + 1, rowB,
        rowA + 1, rowA + 2, rowB + 2,
        rowA + 1, rowB + 2, rowB + 1
      )
    }
  }

  addQuadStrip(0, 0.016)
  addQuadStrip(Math.PI * 0.36, 0.008)
  addQuadStrip(-Math.PI * 0.36, 0.008)

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

/**
 * Tạo dải ruy-băng có độ dày 3D + tọa độ UV liên tục & độ vặn mềm mại để vân vải lụa hiển thị tự nhiên
 */
function createWideSpiralRibbonGeometry(curve, segments = 240, halfWidth = 0.04, thickness = 0.008) {
  const positions = []
  const uvs = []
  const indices = []

  const points = curve.getSpacedPoints(segments)
  const up = new THREE.Vector3(0, 1, 0)
  const radial = new THREE.Vector3()
  const sideDir = new THREE.Vector3()

  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const p = points[i]
    radial.set(p.x, 0, p.z).normalize()
    const tiltWave = -0.34 + Math.sin(t * Math.PI * 10) * 0.2
    sideDir.copy(up).multiplyScalar(0.9).addScaledVector(radial, tiltWave).normalize()

    const w = halfWidth * (1 - t * 0.38)
    const halfT = thickness * 0.5

    // 4 đỉnh mặt cắt chữ nhật (trên-ngoài, dưới-ngoài, dưới-trong, trên-trong)
    const pTopOut = p.clone().addScaledVector(sideDir, w).addScaledVector(radial, halfT)
    const pBotOut = p.clone().addScaledVector(sideDir, -w).addScaledVector(radial, halfT)
    const pBotIn = p.clone().addScaledVector(sideDir, -w).addScaledVector(radial, -halfT)
    const pTopIn = p.clone().addScaledVector(sideDir, w).addScaledVector(radial, -halfT)

    positions.push(
      pTopOut.x, pTopOut.y, pTopOut.z,
      pBotOut.x, pBotOut.y, pBotOut.z,
      pBotIn.x, pBotIn.y, pBotIn.z,
      pTopIn.x, pTopIn.y, pTopIn.z
    )
    uvs.push(
      t, 1,
      t, 0,
      t, 0,
      t, 1
    )

    if (i < segments) {
      const a = i * 4
      const b = (i + 1) * 4
      for (let f = 0; f < 4; f++) {
        const fNext = (f + 1) % 4
        indices.push(a + f, a + fNext, b + f, a + fNext, b + fNext, b + f)
      }
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

/**
 * Tạo ngôi sao 5 cánh 3D pha lê vát cạnh sắc nét bằng ExtrudeGeometry ở đỉnh cây thông
 */
function createBeveledFivePointStar() {
  const shape = new THREE.Shape()
  const outerR = 0.24
  const innerR = 0.098
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR
    const angle = (i / 10) * Math.PI * 2 + Math.PI / 2
    const x = Math.cos(angle) * r
    const y = Math.sin(angle) * r
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.058,
    bevelSize: 0.02,
    bevelSegments: 2,
  })
  extrudeGeo.center()
  extrudeGeo.computeVertexNormals()
  return extrudeGeo
}

/**
 * Tạo hình học quả thông mini nhiều tầng vảy bằng LatheGeometry
 */
function createPineConeGeometry() {
  const profile = [
    new THREE.Vector2(0.002, -0.055),
    new THREE.Vector2(0.032, -0.042),
    new THREE.Vector2(0.022, -0.026),
    new THREE.Vector2(0.038, -0.012),
    new THREE.Vector2(0.024, 0.004),
    new THREE.Vector2(0.034, 0.018),
    new THREE.Vector2(0.018, 0.032),
    new THREE.Vector2(0.022, 0.044),
    new THREE.Vector2(0.002, 0.058),
  ]
  return new THREE.LatheGeometry(profile, 9)
}

/**
 * Dựng cây thông Giáng Sinh 3D siêu chi tiết theo phong cách Pixar/Blender:
 * 14 tầng tán lá kim dày rậm (InstancedMesh), tuyết phủ đầu cành, ruy-băng vàng bản rộng,
 * 32 quả châu thủy tinh clearcoat, 8 cặp chuông vàng LatheGeometry, 10 kẹo gậy,
 * 96 bóng đèn tiên phát sáng bloom và ngôi sao 5 cánh 3D vát cạnh.
 */
export function buildHyperDetailedTree(glowTexture) {
  const treeGroup = new THREE.Group()

  // Dáng cây thông cân đối bề ngang với đường cong lõm nhẹ tự nhiên kiểu thông Nordmann
  const treeBottomY = 0.38
  const treeHeight = 2.66
  const outerEnvelopeR = (t) => 0.04 + Math.pow(1 - t, 1.15) * 1.24

  // Thân cây gỗ sẫm và lõi tán sâu che khoảng hở bên trong
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.095, 0.19, 0.85, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b2216, roughness: 0.92 })
  )
  trunk.position.y = 0.42
  trunk.castShadow = true
  treeGroup.add(trunk)

  // Lõi tối vừa vặn bên trong tán cây để tạo chiều sâu bóng râm, không bao giờ lòi xuyên ra ngoài
  const innerCore = new THREE.Mesh(
    new THREE.ConeGeometry(0.5, 2.34, 14),
    new THREE.MeshStandardMaterial({ color: 0x05150d, roughness: 0.97 })
  )
  innerCore.position.y = 1.54
  innerCore.castShadow = true
  treeGroup.add(innerCore)

  // Nón nhận diện Raycaster vô hình theo đúng dáng ngoài cây thông
  const hitCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.32, 2.72, 12),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  )
  hitCone.position.y = 1.72
  hitCone.userData.interactType = 'tree'
  treeGroup.add(hitCone)

  // 1. Tán lá kim thực vật 512x512 gồm 20 tầng xòe rậm có nhuộm màu tạo khối sáng tối 3D
  const boughGeo = createCrossedPineBoughGeometry()
  const greenBoughTex = createBotanicalPineTexture(false)
  const frostedBoughTex = createBotanicalPineTexture(true)

  const greenPineMat = new THREE.MeshStandardMaterial({
    map: greenBoughTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.82,
    metalness: 0.02,
  })
  const frostedPineMat = new THREE.MeshStandardMaterial({
    map: frostedBoughTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.86,
    metalness: 0.02,
  })

  const greenTransforms = []
  const frostedTransforms = []

  const tierCount = 20
  for (let tier = 0; tier < tierCount; tier++) {
    const t = tier / (tierCount - 1)
    const tierY = treeBottomY + t * treeHeight
    const whorlRhythm = 1 + Math.sin(tier * 1.75) * 0.045
    const topT = Math.max(0, (t - 0.68) / 0.32)
    const envR = outerEnvelopeR(t) * (1 + (whorlRhythm - 1) * (1 - topT * 0.8))
    const boughCount = Math.max(5, Math.round(26 - t * 21))

    for (let b = 0; b < boughCount; b++) {
      const baseAngle = (b / boughCount) * Math.PI * 2 + tier * 0.73 + (Math.random() - 0.5) * 0.22 * (1 - topT * 0.5)
      const reachJitter = 0.94 + (Math.sin(b * 2.7 + tier * 1.9) * 0.06 + Math.random() * 0.06) * (1 - topT * 0.65)
      const boughBaseY = tierY + (Math.random() - 0.5) * 0.07 * (1 - topT * 0.65)
      const layersAlongBough = t > 0.9 ? 1 : t > 0.78 ? 2 : 3

      for (let step = 0; step < layersAlongBough; step++) {
        const sf = (step + 1) / layersAlongBough
        // Thu gọn cành mượt ở phần chóp để ngọn vuốt nhọn ôm vào đế ngôi sao, không bị xù
        const topShrink = 1 - Math.pow(topT, 1.15) * 0.62
        const scale =
          (0.84 + (1 - t) * 0.54) *
          (0.76 + sf * 0.28) *
          (0.92 + Math.random() * 0.14) *
          topShrink
        const pitch = 0.16 + sf * 0.22 - t * 0.06 + topT * 0.28 + (Math.random() - 0.5) * 0.12 * (1 - topT * 0.55)
        const horizontalReach = scale * 0.36 * Math.cos(pitch)
        const maxTipR = Math.max(0.025, envR * reachJitter)
        const outerStartDist = Math.max(0.004, maxTipR - horizontalReach)
        const dist = outerStartDist * (0.28 + sf * 0.72)
        const droopY = boughBaseY - sf * (0.095 - t * 0.04) + (Math.random() - 0.5) * 0.032 * (1 - topT * 0.6)

        // Nhuộm đậm dần vào lõi và xuống gốc để tăng chiều sâu 3D không tốn thêm draw call
        const shade = Math.min(1.08, 0.56 + sf * 0.34 + t * 0.16 + (Math.random() - 0.5) * 0.08)
        const isFrosted = step === layersAlongBough - 1 && (b + tier) % 3 === 0 && t < 0.86

        const entry = {
          x: Math.cos(baseAngle) * dist,
          y: droopY,
          z: Math.sin(baseAngle) * dist,
          rotY: Math.atan2(Math.cos(baseAngle), Math.sin(baseAngle)) + (Math.random() - 0.5) * 0.14,
          pitch,
          roll: (Math.random() - 0.5) * 0.36,
          scale,
          shade,
          frosted: isFrosted,
          t,
          sf,
          baseAngle,
        }

        if (isFrosted) {
          frostedTransforms.push(entry)
        } else {
          greenTransforms.push(entry)
        }
      }
    }
  }

  const dummy = new THREE.Object3D()
  const tintColor = new THREE.Color()
  const branchAnchors = []
  const localAnchorPt = new THREE.Vector3()
  const buildFoliageInstanced = (mat, items) => {
    if (items.length === 0) return
    const mesh = new THREE.InstancedMesh(boughGeo, mat, items.length)
    mesh.castShadow = false
    mesh.receiveShadow = true
    items.forEach((f, idx) => {
      dummy.position.set(f.x, f.y, f.z)
      dummy.rotation.set(f.pitch, f.rotY, f.roll, 'YXZ')
      dummy.scale.setScalar(f.scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(idx, dummy.matrix)

      // Lưu điểm neo thật ngay mặt dưới chóp ngoài của cành (lộ rõ phụ kiện, không lấp trong lá)
      if (f.t >= 0.07 && f.t <= 0.85 && f.sf >= 0.7) {
        const tz = 0.94
        const droopLocalY =
          -Math.sin(tz * Math.PI * 0.72) * 0.036 +
          Math.pow(tz, 2.2) * 0.024 +
          Math.sin(tz * Math.PI) * 0.016 -
          0.012
        localAnchorPt.set(0, droopLocalY, 0.36 * tz).applyMatrix4(dummy.matrix)
        branchAnchors.push({
          pos: localAnchorPt.clone(),
          angle: f.baseAngle,
          t: f.t,
        })
      }

      if (f.frosted) {
        const s = Math.min(1.06, 0.78 + f.shade * 0.28)
        tintColor.setRGB(s * 0.96, s * 0.99, s * 1.02)
      } else {
        tintColor.setRGB(f.shade * 0.88, f.shade, f.shade * 0.92)
      }
      mesh.setColorAt(idx, tintColor)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    treeGroup.add(mesh)
  }

  buildFoliageInstanced(greenPineMat, greenTransforms)
  buildFoliageInstanced(frostedPineMat, frostedTransforms)

  // 2. Dải ruy-băng vàng champagne dệt lụa kim tuyến ôm sát tán lá, để trống khoảng cho phụ kiện treo ngoài
  const ribbonHalfWidth = 0.036
  const ribbonTexSet = createWovenGoldRibbonTextures()
  const ribbonPoints = []
  const ribbonSamples = 180
  for (let i = 0; i <= ribbonSamples; i++) {
    const t = i / ribbonSamples
    const angle = t * Math.PI * 6.4 + 0.35
    const drape = Math.sin(angle * 4.2) * 0.014
    const y = treeBottomY + 0.16 + t * (treeHeight - 0.32) - Math.abs(drape) * 0.65
    const r = outerEnvelopeR(t) - 0.014 + drape
    ribbonPoints.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r))
  }
  const ribbonCurve = new THREE.CatmullRomCurve3(ribbonPoints)
  const ribbonGeo = createWideSpiralRibbonGeometry(ribbonCurve, 240, ribbonHalfWidth, 0.008)
  const ribbonMat = new THREE.MeshStandardMaterial({
    map: ribbonTexSet.map,
    bumpMap: ribbonTexSet.bumpMap,
    bumpScale: 0.008,
    roughnessMap: ribbonTexSet.roughnessMap,
    color: 0xf4dca3,
    metalness: 0.56,
    roughness: 0.44,
    envMapIntensity: 0.82,
    emissive: 0x332206,
    emissiveIntensity: 0.1,
  })
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat)
  ribbonMesh.castShadow = true
  ribbonMesh.receiveShadow = true
  treeGroup.add(ribbonMesh)

  // Lấy mẫu 200 điểm dọc đường cong ruy-băng để kiểm tra khoảng cách an toàn 3D nghiêm ngặt
  const ribbonCheckPoints = ribbonCurve.getPoints(200)
  const minDistanceToRibbon = (pt) => {
    let minD = Infinity
    for (let i = 0; i < ribbonCheckPoints.length; i++) {
      const d = pt.distanceTo(ribbonCheckPoints[i])
      if (d < minD) minD = d
    }
    return minD
  }

  // Xáo trộn có seed cố định để bố cục phụ kiện cân đối 360° qua mọi lần tải lại trang
  let rngState = 12252026
  const seededRand = () => {
    rngState = (rngState + 0x6d2b79f5) | 0
    let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const shuffledAnchors = [...branchAnchors]
  for (let i = shuffledAnchors.length - 1; i > 0; i--) {
    const j = Math.floor(seededRand() * (i + 1))
    ;[shuffledAnchors[i], shuffledAnchors[j]] = [shuffledAnchors[j], shuffledAnchors[i]]
  }

  // Danh sách phụ kiện đã gắn: buộc khoảng cách >= 0.12 đơn vị tới ruy-băng vàng và cách đều nhau 360°
  const placedOrnaments = []
  const usedAnchorSet = new Set()
  const tryReserveAnchor = (anchorIdx, anchorPos, bodyCenter, radius, minRibbonDist = 0.12, neighborMargin = 0.085) => {
    if (usedAnchorSet.has(anchorIdx)) return false
    if (minDistanceToRibbon(anchorPos) < minRibbonDist + ribbonHalfWidth) return false
    if (minDistanceToRibbon(bodyCenter) < minRibbonDist + radius * 0.45) return false
    for (let i = 0; i < placedOrnaments.length; i++) {
      const other = placedOrnaments[i]
      if (bodyCenter.distanceTo(other.center) < radius + other.radius + neighborMargin) return false
      if (anchorPos.distanceTo(other.anchor) < 0.08) return false
    }
    usedAnchorSet.add(anchorIdx)
    placedOrnaments.push({ anchor: anchorPos.clone(), center: bodyCenter.clone(), radius })
    return true
  }

  // Chọn điểm neo xa nhất so với các vật cùng tầng để phụ kiện rải đều mặt trước lẫn 360°
  const pickDistributedIndices = (predicate) => {
    const candidates = []
    for (let i = 0; i < shuffledAnchors.length; i++) {
      if (!usedAnchorSet.has(i) && predicate(shuffledAnchors[i])) candidates.push(i)
    }
    return candidates
  }

  // 3. Vật liệu cho quả châu, móc/dây treo, chuông vàng và kẹo gậy
  const redGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdc1f2b,
    metalness: 0.34,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35,
    emissive: 0x8f0d18,
    emissiveIntensity: 0.42,
  })
  const goldGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf2c96b,
    metalness: 0.72,
    roughness: 0.2,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.35,
    emissive: 0x523406,
    emissiveIntensity: 0.24,
  })
  const pearlGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7efe0,
    metalness: 0.12,
    roughness: 0.24,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    emissive: 0x2a2016,
    emissiveIntensity: 0.16,
  })
  const goldCapMat = new THREE.MeshStandardMaterial({
    color: 0xf0c96e,
    metalness: 0.85,
    roughness: 0.2,
    emissive: 0x3b2604,
    emissiveIntensity: 0.16,
  })
  const darkGoldWireMat = new THREE.MeshStandardMaterial({
    color: 0xa68232,
    metalness: 0.86,
    roughness: 0.32,
  })

  const baubleGeo = new THREE.SphereGeometry(0.066, 20, 16)
  const capGeo = new THREE.CylinderGeometry(0.017, 0.022, 0.02, 12)
  const loopGeo = new THREE.TorusGeometry(0.011, 0.0028, 6, 12)
  const wireBaseGeo = new THREE.CylinderGeometry(0.003, 0.003, 1, 6)
  // Tăng tỷ lệ quả châu đỏ ruby (1/2 đỏ, 1/4 vàng, 1/4 trắng ngọc) để sắc đỏ nổi bật đều trên tán cây
  const baubleMats = [redGlassMat, goldGlassMat, redGlassMat, pearlGlassMat]

  // Giữ điểm neo ngay sát chóp ngoài nhánh lá (chỉ dịch nhẹ 0.004–0.014 để không chìm vào trong tán)
  const getNestedAnchor = (anchor, inset) => {
    const rad = Math.hypot(anchor.pos.x, anchor.pos.z)
    if (rad < 0.001) return anchor.pos.clone()
    const scaleR = Math.max(0.05, rad - inset) / rad
    return new THREE.Vector3(anchor.pos.x * scaleR, anchor.pos.y, anchor.pos.z * scaleR)
  }

  // 4. 8 cặp chuông đồng vàng treo bằng dây mảnh thẳng đứng ngay chóp ngoài nhánh lá
  const bellProfile = [
    new THREE.Vector2(0.012, 0.065),
    new THREE.Vector2(0.026, 0.055),
    new THREE.Vector2(0.036, 0.02),
    new THREE.Vector2(0.052, -0.028),
    new THREE.Vector2(0.065, -0.048),
    new THREE.Vector2(0.058, -0.052),
  ]
  const bellGeo = new THREE.LatheGeometry(bellProfile, 18)
  const clapperGeo = new THREE.SphereGeometry(0.016, 10, 10)
  const bellCandidates = pickDistributedIndices((a) => a.t >= 0.14 && a.t <= 0.78)
  let bellsPlaced = 0
  for (let c = 0; c < bellCandidates.length && bellsPlaced < 8; c++) {
    const i = bellCandidates[c]
    const a = shuffledAnchors[i]
    const wireLen = 0.058
    const anchorPos = getNestedAnchor(a, 0.008)
    const bodyCenter = new THREE.Vector3(anchorPos.x, anchorPos.y - wireLen - 0.052, anchorPos.z)
    if (!tryReserveAnchor(i, anchorPos, bodyCenter, 0.068, 0.12, 0.14)) continue

    const pivotGroup = new THREE.Group()
    pivotGroup.position.copy(anchorPos)
    pivotGroup.rotation.y = Math.atan2(anchorPos.x, anchorPos.z)
    pivotGroup.rotation.z = (seededRand() - 0.5) * 0.08
    pivotGroup.rotation.x = (seededRand() - 0.5) * 0.06

    const wire = new THREE.Mesh(wireBaseGeo, darkGoldWireMat)
    wire.scale.set(1, wireLen, 1)
    wire.position.y = -wireLen / 2
    const eyelet = new THREE.Mesh(loopGeo, goldCapMat)
    eyelet.position.y = -wireLen
    pivotGroup.add(wire, eyelet)

    const pair = new THREE.Group()
    pair.position.y = -wireLen - 0.055
    ;[-1, 1].forEach((side) => {
      const bWrap = new THREE.Group()
      const bell = new THREE.Mesh(bellGeo, goldCapMat)
      const clapper = new THREE.Mesh(clapperGeo, goldCapMat)
      clapper.position.y = -0.054
      bWrap.add(bell, clapper)
      bWrap.position.set(side * 0.04, 0, 0)
      bWrap.rotation.z = -side * 0.28
      pair.add(bWrap)
    })
    const bowDot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), redGlassMat)
    bowDot.position.set(0, 0.056, 0.012)
    pair.add(bowDot)
    pair.scale.setScalar(0.94)
    pivotGroup.add(pair)
    treeGroup.add(pivotGroup)
    bellsPlaced++
  }

  // 5. 10 cây kẹo gậy: đặt ĐỈNH CONG MẶT TRONG của móc tại (0,0,0), thân treo thẳng đứng theo trục -Y
  const candyPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.044, -0.048, 0),
    new THREE.Vector3(0.04, -0.002, 0),
    new THREE.Vector3(0.0, 0.016, 0),
    new THREE.Vector3(-0.04, -0.002, 0),
    new THREE.Vector3(-0.044, -0.042, 0),
    new THREE.Vector3(-0.044, -0.205, 0),
  ])
  const candyGeo = new THREE.TubeGeometry(candyPath, 32, 0.016, 12, false)
  const candyMat = new THREE.MeshPhysicalMaterial({
    map: createCandyStripeTexture(),
    roughness: 0.16,
    clearcoat: 0.95,
    emissive: 0x2e080c,
    emissiveIntensity: 0.18,
  })
  const caneCandidates = pickDistributedIndices((a) => a.t >= 0.14 && a.t <= 0.78)
  let canesPlaced = 0
  for (let c = 0; c < caneCandidates.length && canesPlaced < 10; c++) {
    const i = caneCandidates[c]
    const a = shuffledAnchors[i]
    const anchorPos = getNestedAnchor(a, 0.004)
    const bodyCenter = new THREE.Vector3(anchorPos.x, anchorPos.y - 0.102, anchorPos.z)
    if (!tryReserveAnchor(i, anchorPos, bodyCenter, 0.056, 0.125, 0.13)) continue

    const pivotGroup = new THREE.Group()
    pivotGroup.position.copy(anchorPos)
    // Xoay nhẹ hướng mặt ra ngoài thân cây, thân kẹo rũ thẳng đứng theo trọng lực (-Y)
    pivotGroup.rotation.y = Math.atan2(anchorPos.x, anchorPos.z) + (canesPlaced % 2 === 0 ? 0.36 : -0.36)
    pivotGroup.rotation.z = (seededRand() - 0.5) * 0.08
    pivotGroup.rotation.x = (seededRand() - 0.5) * 0.06

    const cane = new THREE.Mesh(candyGeo, candyMat)
    cane.castShadow = true
    pivotGroup.add(cane)
    treeGroup.add(pivotGroup)
    canesPlaced++
  }

  // 6. Tối đa 38 quả châu thủy tinh 3 chất liệu (ưu tiên đỏ ruby, xen vàng ấm & trắng ngọc) treo lộ rõ ngay đầu cành ngoài
  const baubleCandidates = pickDistributedIndices((a) => a.t >= 0.08 && a.t <= 0.85)
  let baublesPlaced = 0
  for (let c = 0; c < baubleCandidates.length && baublesPlaced < 38; c++) {
    const i = baubleCandidates[c]
    const a = shuffledAnchors[i]
    const scale = (0.84 + (baublesPlaced % 3) * 0.11) * (1 - a.t * 0.12)
    const radius = 0.066 * scale
    const wireLen = 0.05 + (baublesPlaced % 3) * 0.018
    const inset = 0.002 + (baublesPlaced % 3) * 0.002
    const anchorPos = getNestedAnchor(a, inset)
    const bodyCenter = new THREE.Vector3(anchorPos.x, anchorPos.y - wireLen - radius - 0.006, anchorPos.z)
    if (!tryReserveAnchor(i, anchorPos, bodyCenter, radius, 0.12, 0.075)) continue

    const pivotGroup = new THREE.Group()
    pivotGroup.position.copy(anchorPos)
    pivotGroup.rotation.z = (seededRand() - 0.5) * 0.1
    pivotGroup.rotation.x = (seededRand() - 0.5) * 0.08

    const wire = new THREE.Mesh(wireBaseGeo, darkGoldWireMat)
    wire.scale.set(1, wireLen, 1)
    wire.position.y = -wireLen / 2
    const eyelet = new THREE.Mesh(loopGeo, goldCapMat)
    eyelet.position.y = -wireLen

    const sphere = new THREE.Mesh(baubleGeo, baubleMats[baublesPlaced % baubleMats.length])
    sphere.scale.setScalar(scale)
    sphere.castShadow = true
    sphere.position.y = -wireLen - radius - 0.006

    const cap = new THREE.Mesh(capGeo, goldCapMat)
    cap.scale.setScalar(scale)
    cap.position.y = -wireLen - 0.009 * scale

    pivotGroup.add(wire, eyelet, cap, sphere)
    treeGroup.add(pivotGroup)
    baublesPlaced++
  }

  // 7. 18 quả thông nâu tự nhiên (InstancedMesh) nép trên điểm neo cành thật, tránh ruy-băng
  const coneGeo = createPineConeGeometry()
  const coneMat = new THREE.MeshStandardMaterial({ color: 0x56341f, roughness: 0.92, metalness: 0.02 })
  const coneMatrices = []
  for (let i = 0; i < shuffledAnchors.length && coneMatrices.length < 18; i++) {
    const a = shuffledAnchors[i]
    if (a.t < 0.08 || a.t > 0.72) continue
    const pos = getNestedAnchor(a, 0.068)
    if (minDistanceToRibbon(pos) < ribbonHalfWidth + 0.065) continue
    if (usedAnchorSet.has(i)) continue
    usedAnchorSet.add(i)
    dummy.position.copy(pos)
    dummy.rotation.set(0.32 + (coneMatrices.length % 3) * 0.14, a.angle, (coneMatrices.length % 2 === 0 ? 1 : -1) * 0.22)
    dummy.scale.setScalar(0.88 + (coneMatrices.length % 3) * 0.16)
    dummy.updateMatrix()
    coneMatrices.push(dummy.matrix.clone())
  }
  if (coneMatrices.length > 0) {
    const coneInst = new THREE.InstancedMesh(coneGeo, coneMat, coneMatrices.length)
    coneInst.receiveShadow = true
    coneMatrices.forEach((m, idx) => coneInst.setMatrixAt(idx, m))
    coneInst.instanceMatrix.needsUpdate = true
    treeGroup.add(coneInst)
  }

  // 8. Tối đa 34 chùm quả mọng đỏ mùa đông (InstancedMesh) gài lộ rõ sát mép cành thật tránh ruy-băng
  const berryGeo = new THREE.SphereGeometry(0.02, 8, 8)
  const berryMat = new THREE.MeshPhysicalMaterial({
    color: 0xd91c28,
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 0.95,
    emissive: 0x700a14,
    emissiveIntensity: 0.36,
  })
  const berryPositions = []
  let clustersPlaced = 0
  for (let i = 0; i < shuffledAnchors.length && clustersPlaced < 34; i++) {
    const a = shuffledAnchors[i]
    if (a.t < 0.1 || a.t > 0.84) continue
    const cPos = getNestedAnchor(a, 0.018)
    if (minDistanceToRibbon(cPos) < ribbonHalfWidth + 0.065) continue
    if (usedAnchorSet.has(i)) continue
    usedAnchorSet.add(i)
    for (let k = 0; k < 3; k++) {
      const ka = a.angle + (k * Math.PI * 2) / 3
      berryPositions.push({
        x: cPos.x + Math.cos(ka) * 0.022,
        y: cPos.y + (k === 0 ? 0.016 : -0.009),
        z: cPos.z + Math.sin(ka) * 0.022,
        scale: 0.88 + k * 0.1,
      })
    }
    clustersPlaced++
  }
  if (berryPositions.length > 0) {
    const berryInst = new THREE.InstancedMesh(berryGeo, berryMat, berryPositions.length)
    berryPositions.forEach((bp, idx) => {
      dummy.position.set(bp.x, bp.y, bp.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(bp.scale)
      dummy.updateMatrix()
      berryInst.setMatrixAt(idx, dummy.matrix)
    })
    berryInst.instanceMatrix.needsUpdate = true
    treeGroup.add(berryInst)
  }

  // 9. Hệ thống 72 bóng đèn tiên nhỏ ấm áp (xen 1/4 bóng đỏ ruby để tạo điểm nhấn ấm giữa tán lá)
  const fairyLights = []
  const bulbGeo = new THREE.SphereGeometry(0.021, 10, 8)
  const innerBulbGeo = new THREE.SphereGeometry(0.021, 8, 8)

  const innerCount = 24
  for (let i = 0; i < innerCount; i++) {
    const t = 0.08 + (i / (innerCount - 1)) * 0.8
    const angle = i * 2.39996 + 1.2
    const y = treeBottomY + 0.1 + t * (treeHeight - 0.2)
    const r = outerEnvelopeR(t) * (0.78 + (i % 3) * 0.04)
    const isRedBulb = i % 4 === 1

    const mat = new THREE.MeshStandardMaterial({
      color: isRedBulb ? 0xff5e6c : 0xffc66e,
      emissive: isRedBulb ? 0xe61e32 : 0xffa83e,
      emissiveIntensity: isRedBulb ? 1.15 : 1.2,
      toneMapped: false,
      roughness: 0.22,
    })
    const bulb = new THREE.Mesh(innerBulbGeo, mat)
    bulb.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r)
    treeGroup.add(bulb)

    fairyLights.push({
      mat,
      phase: Math.random() * Math.PI * 2,
      speed: 1.3 + Math.random() * 1.4,
      baseIntensity: isRedBulb ? 1.14 : 1.18,
    })
  }

  const outerLightCount = 48
  for (let i = 0; i < outerLightCount; i++) {
    const t = i / (outerLightCount - 1)
    const angle = i * 2.39996 + 0.45
    const y = treeBottomY + 0.1 + t * (treeHeight - 0.16)
    const r = outerEnvelopeR(t) + 0.005 + (i % 3) * 0.008
    const isRedBulb = i % 4 === 2

    const mat = new THREE.MeshStandardMaterial({
      color: isRedBulb ? 0xff6b78 : 0xffe4a3,
      emissive: isRedBulb ? 0xe82034 : 0xffc663,
      emissiveIntensity: isRedBulb ? 1.18 : 1.25,
      toneMapped: false,
      roughness: 0.2,
    })
    const bulb = new THREE.Mesh(bulbGeo, mat)
    bulb.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r)
    treeGroup.add(bulb)

    fairyLights.push({
      mat,
      phase: Math.random() * Math.PI * 2,
      speed: 1.8 + Math.random() * 2.1,
      baseIntensity: isRedBulb ? 1.16 : 1.25,
    })
  }

  // 10. Ngôi sao 5 cánh 3D pha lê vát cạnh (ExtrudeGeometry) ánh vàng ấm không lóa mù
  const starGroup = new THREE.Group()
  starGroup.position.set(0, treeBottomY + treeHeight + 0.08, 0)
  starGroup.scale.setScalar(0.96)

  const collarMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.044, 0.16, 16),
    goldCapMat
  )
  collarMesh.position.y = -0.13
  starGroup.add(collarMesh)

  const starMat = new THREE.MeshStandardMaterial({
    color: 0xffdf82,
    emissive: 0xffcf5c,
    emissiveIntensity: 0.55,
    metalness: 0.86,
    roughness: 0.2,
    toneMapped: true,
  })
  const starMesh = new THREE.Mesh(createBeveledFivePointStar(), starMat)
  starGroup.add(starMesh)

  const starHaloMat = new THREE.SpriteMaterial({
    map: glowTexture,
    color: 0xffcf5c,
    transparent: true,
    opacity: 0.05,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const starHalo = new THREE.Sprite(starHaloMat)
  starHalo.scale.set(0.36, 0.36, 1)
  starGroup.add(starHalo)

  treeGroup.add(starGroup)

  // Đánh dấu raycaster cho toàn bộ cụm cây thông
  treeGroup.traverse((child) => {
    if (child.isMesh) {
      child.userData.interactType = 'tree'
    }
  })

  return {
    treeGroup,
    hitCone,
    fairyLights,
    starGroup,
    starMat,
    starHalo,
    starHaloMat,
  }
}

/**
 * Xếp 10 hộp quà 3D thắt nơ 4 cánh có nắp bản lề mở ngược và lõi sáng vàng quanh gốc cây thông
 */
export function buildGiftClusters() {
  const giftsGroup = new THREE.Group()
  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1)
  const bowLoopGeo = new THREE.TorusGeometry(0.044, 0.013, 8, 14)
  const glowSphereGeo = new THREE.SphereGeometry(1, 12, 10)
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x2a1410, roughness: 0.92, side: THREE.BackSide })

  const matCache = new Map()
  const getBoxMat = (hex) => {
    if (!matCache.has(`b_${hex}`)) {
      matCache.set(`b_${hex}`, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.48, metalness: 0.12 }))
    }
    return matCache.get(`b_${hex}`)
  }
  const getRibMat = (hex) => {
    if (!matCache.has(`r_${hex}`)) {
      matCache.set(`r_${hex}`, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.22, metalness: 0.75 }))
    }
    return matCache.get(`r_${hex}`)
  }

  const specs = [
    { x: -0.78, z: 1.06, size: [0.3, 0.24, 0.3], box: 0xa81b24, rib: 0xe5c17b, rot: 0.28 },
    { x: -0.32, z: 1.28, size: [0.26, 0.2, 0.26], box: 0xf3ead8, rib: 0xb81d24, rot: -0.22 },
    { x: 0.24, z: 1.27, size: [0.24, 0.28, 0.24], box: 0x16593e, rib: 0xe5c17b, rot: 0.52 },
    { x: 0.88, z: 0.94, size: [0.28, 0.22, 0.28], box: 0xdcb567, rib: 0xa81b24, rot: -0.35 },
    { x: 1.28, z: 0.26, size: [0.24, 0.2, 0.24], box: 0x9e1b24, rib: 0xf6d365, rot: 0.42 },
    { x: 1.02, z: -0.82, size: [0.32, 0.24, 0.28], box: 0x16593e, rib: 0xf6d365, rot: -0.6 },
    { x: 0.16, z: -1.3, size: [0.28, 0.22, 0.28], box: 0xb81d24, rib: 0xf3ead8, rot: 0.18 },
    { x: -0.78, z: -1.04, size: [0.26, 0.26, 0.26], box: 0xe5c17b, rib: 0x9e1b24, rot: 0.78 },
    { x: -1.26, z: -0.26, size: [0.26, 0.2, 0.24], box: 0xf3ead8, rib: 0x16593e, rot: -0.42 },
    { x: -1.16, z: 0.56, size: [0.22, 0.18, 0.22], box: 0xb81d24, rib: 0xe5c17b, rot: 0.15 },
  ]

  const gifts = []
  specs.forEach((g) => {
    const gWrap = new THREE.Group()
    const [w, h, d] = g.size
    const boxMat = getBoxMat(g.box)
    const ribMat = getRibMat(g.rib)

    // Thân hộp kèm lòng hộp tối bên trong để khi bật nắp trông thật sâu
    const box = new THREE.Mesh(unitBoxGeo, boxMat)
    box.scale.set(w, h, d)
    box.castShadow = true
    box.receiveShadow = true

    const innerBox = new THREE.Mesh(unitBoxGeo, innerMat)
    innerBox.scale.set(w - 0.022, h - 0.012, d - 0.022)
    innerBox.position.y = 0.008

    const ribA = new THREE.Mesh(unitBoxGeo, ribMat)
    ribA.scale.set(w + 0.016, h + 0.004, 0.044)
    const ribB = new THREE.Mesh(unitBoxGeo, ribMat)
    ribB.scale.set(0.044, h + 0.004, d + 0.016)
    gWrap.add(box, innerBox, ribA, ribB)

    // Lõi ánh sáng vàng rực nằm ẩn trong hộp, chỉ tỏa sáng khi nắp mở lên
    const glowCore = new THREE.Mesh(
      glowSphereGeo,
      new THREE.MeshBasicMaterial({ color: 0xffe484, toneMapped: false })
    )
    glowCore.position.y = h * 0.14
    const glowBaseR = Math.min(w, d) * 0.28
    glowCore.scale.setScalar(0.01)
    glowCore.visible = false
    gWrap.add(glowCore)

    // Nắp hộp có bản lề tại cạnh sau trên để xoay ngược ra sau (rotation.x < 0)
    const lidGroup = new THREE.Group()
    lidGroup.position.set(0, h / 2 - 0.014, -d / 2)

    const lid = new THREE.Mesh(unitBoxGeo, boxMat)
    lid.scale.set(w + 0.024, 0.046, d + 0.024)
    lid.position.set(0, 0, d / 2)
    lid.castShadow = true

    const lidRibA = new THREE.Mesh(unitBoxGeo, ribMat)
    lidRibA.scale.set(w + 0.03, 0.052, 0.044)
    lidRibA.position.set(0, 0, d / 2)
    const lidRibB = new THREE.Mesh(unitBoxGeo, ribMat)
    lidRibB.scale.set(0.044, 0.052, d + 0.03)
    lidRibB.position.set(0, 0, d / 2)
    lidGroup.add(lid, lidRibA, lidRibB)

    for (let i = 0; i < 4; i++) {
      const loop = new THREE.Mesh(bowLoopGeo, ribMat)
      const angle = (i * Math.PI) / 2 + Math.PI / 4
      loop.position.set(Math.cos(angle) * 0.03, 0.052, d / 2 + Math.sin(angle) * 0.03)
      loop.rotation.y = -angle
      loop.rotation.x = 0.65
      lidGroup.add(loop)
    }
    gWrap.add(lidGroup)

    const groundY = getSnowHeight(g.x, g.z)
    const basePos = new THREE.Vector3(g.x, groundY + h / 2 - 0.02, g.z)
    gWrap.position.copy(basePos)
    gWrap.rotation.y = g.rot
    giftsGroup.add(gWrap)

    gifts.push({
      group: gWrap,
      lidGroup,
      glowCore,
      glowBaseR,
      basePos,
      baseRotY: g.rot,
      height: h,
      angle: Math.atan2(g.z, g.x),
    })
  })

  return { group: giftsGroup, gifts }
}
