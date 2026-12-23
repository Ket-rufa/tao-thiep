import * as THREE from 'three'

/**
 * Tạo texture quầng sáng tròn mềm mại dùng cho ngôi sao và đèn tiên 3D
 */
export function createRadialGlowTexture(
  innerColor = 'rgba(255, 250, 228, 1)',
  midColor = 'rgba(246, 211, 101, 0.52)'
) {
  const canvas = document.createElement('canvas')
  canvas.width = 192
  canvas.height = 192
  const ctx = canvas.getContext('2d')

  const grad = ctx.createRadialGradient(96, 96, 2, 96, 96, 90)
  grad.addColorStop(0, innerColor)
  grad.addColorStop(0.18, 'rgba(255, 240, 185, 0.78)')
  grad.addColorStop(0.42, midColor)
  grad.addColorStop(0.7, 'rgba(229, 193, 123, 0.14)')
  grad.addColorStop(0.92, 'rgba(229, 193, 123, 0)')
  grad.addColorStop(1, 'rgba(229, 193, 123, 0)')

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 192, 192)

  const texture = new THREE.CanvasTexture(canvas)
  texture.needsUpdate = true
  return texture
}

/**
 * Dựng bệ tuyết tròn và viền vàng champagne dưới gốc cây
 */
export function buildSnowyBase() {
  const baseGroup = new THREE.Group()

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xfdf8ee,
    roughness: 0.85,
    metalness: 0.04,
  })

  // Mặt tuyết hơi phồng tự nhiên
  const moundGeo = new THREE.SphereGeometry(1.68, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.5)
  moundGeo.scale(1, 0.14, 1)
  const mound = new THREE.Mesh(moundGeo, snowMat)
  mound.position.y = 0
  baseGroup.add(mound)

  // Phần đế trụ giữ khối tuyết
  const discGeo = new THREE.CylinderGeometry(1.68, 1.6, 0.14, 40)
  const discMat = new THREE.MeshStandardMaterial({
    color: 0xd9e3dd,
    roughness: 0.75,
    metalness: 0.08,
  })
  const disc = new THREE.Mesh(discGeo, discMat)
  disc.position.y = -0.07
  baseGroup.add(disc)

  // Vòng viền kim loại vàng champagne
  const rimGeo = new THREE.TorusGeometry(1.68, 0.028, 12, 64)
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xe5c17b,
    roughness: 0.25,
    metalness: 0.86,
  })
  const rim = new THREE.Mesh(rimGeo, rimMat)
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.01
  baseGroup.add(rim)

  // Mô tuyết nhỏ nối liền bên phải làm chỗ đứng riêng cho Người tuyết
  const sideMoundGeo = new THREE.SphereGeometry(0.42, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)
  sideMoundGeo.scale(1, 0.24, 1)
  const sideMound = new THREE.Mesh(sideMoundGeo, snowMat)
  sideMound.position.set(1.62, 0.02, 0.48)
  baseGroup.add(sideMound)

  return baseGroup
}

/**
 * Tạo texture sọc chéo đỏ trắng cho các thanh kẹo gậy treo trên cây thông
 */
function createCandyStripeTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#FDF8EE'
  ctx.fillRect(0, 0, 128, 128)

  ctx.fillStyle = '#B31F28'
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i + 16, 0)
    ctx.lineTo(i + 144, 128)
    ctx.lineTo(i + 128, 128)
    ctx.closePath()
    ctx.fill()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(4, 1)
  return tex
}

/**
 * Dựng cây thông Giáng Sinh 3D chi tiết cao: 6 tầng tán xòe, dây kim tuyến vàng,
 * chuỗi hạt ngọc đỏ buông rủ, kẹo gậy, chuông vàng, quả châu có móc và 40 đèn tiên.
 */
export function buildChristmasTree(glowTexture) {
  const treeGroup = new THREE.Group()

  // Thân gỗ nâu trầm
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.24, 0.62, 16)
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x4d2a1b,
    roughness: 0.9,
    metalness: 0.05,
  })
  const trunk = new THREE.Mesh(trunkGeo, trunkMat)
  trunk.position.y = 0.3
  treeGroup.add(trunk)

  // 6 tầng tán thông xanh lục bảo xòe dày nhiều lớp
  const tierConfigs = [
    { radius: 1.08, height: 0.82, y: 0.78, color: 0x0c4232 },
    { radius: 0.92, height: 0.76, y: 1.14, color: 0x0f4f3c },
    { radius: 0.76, height: 0.7, y: 1.48, color: 0x135c46 },
    { radius: 0.6, height: 0.64, y: 1.82, color: 0x176950 },
    { radius: 0.44, height: 0.56, y: 2.14, color: 0x1b7559 },
    { radius: 0.29, height: 0.48, y: 2.44, color: 0x208264 },
  ]

  const boughTipGeo = new THREE.ConeGeometry(0.11, 0.28, 6)

  tierConfigs.forEach((tier, idx) => {
    const pineMat = new THREE.MeshStandardMaterial({
      color: tier.color,
      roughness: 0.72,
      metalness: 0.08,
      flatShading: true,
    })

    const mainCone = new THREE.Mesh(
      new THREE.ConeGeometry(tier.radius, tier.height, 14),
      pineMat
    )
    mainCone.position.y = tier.y
    mainCone.rotation.y = idx * 0.4
    treeGroup.add(mainCone)

    // Hai lớp tán phụ xoay lệch tạo độ xòe rậm rạp tự nhiên
    const subConeA = new THREE.Mesh(
      new THREE.ConeGeometry(tier.radius * 0.95, tier.height * 0.9, 11),
      pineMat
    )
    subConeA.position.y = tier.y + 0.05
    subConeA.rotation.y = idx * 0.4 + Math.PI / 11
    treeGroup.add(subConeA)

    const subConeB = new THREE.Mesh(
      new THREE.ConeGeometry(tier.radius * 0.88, tier.height * 0.85, 9),
      pineMat
    )
    subConeB.position.y = tier.y + 0.1
    subConeB.rotation.y = idx * 0.4 - Math.PI / 9
    treeGroup.add(subConeB)

    // Các chóp cành nhỏ nhô ra quanh viền mỗi tầng giúp bóng cây không bị phẳng lì
    const tipCount = Math.max(6, 12 - idx)
    for (let b = 0; b < tipCount; b++) {
      const bAngle = (b / tipCount) * Math.PI * 2 + idx * 0.55
      const bough = new THREE.Mesh(boughTipGeo, pineMat)
      const br = tier.radius * 0.86
      bough.position.set(Math.cos(bAngle) * br, tier.y - tier.height * 0.34, Math.sin(bAngle) * br)
      bough.rotation.y = -bAngle
      bough.rotation.z = -1.12
      treeGroup.add(bough)
    }
  })

  // Hệ thống bông tuyết 3D bám nhẹ thưa thoáng lên tán thông (ban đầu rỗng, tích lũy chậm)
  const maxClingSnow = 36
  const clingGeo = new THREE.SphereGeometry(0.022, 6, 5)
  clingGeo.scale(1.25, 0.36, 1.05)
  const clingMat = new THREE.MeshStandardMaterial({
    color: 0xfdf8ee,
    roughness: 0.9,
    metalness: 0.02,
    transparent: true,
    opacity: 0.85,
  })
  const clingingSnowMesh = new THREE.InstancedMesh(clingGeo, clingMat, maxClingSnow)
  clingingSnowMesh.count = 0
  clingingSnowMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  treeGroup.add(clingingSnowMesh)

  // Dây ruy-băng vàng champagne xoắn ốc quanh thân cây
  const garlandPoints = []
  const garlandSteps = 100
  for (let i = 0; i <= garlandSteps; i++) {
    const t = i / garlandSteps
    const angle = t * Math.PI * 8.2
    const y = 0.46 + t * 2.08
    const r = (1 - t * 0.86) * 1.05 + 0.04
    garlandPoints.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r))
  }
  const garlandCurve = new THREE.CatmullRomCurve3(garlandPoints)
  const garlandGeo = new THREE.TubeGeometry(garlandCurve, 110, 0.02, 8, false)
  const garlandMat = new THREE.MeshStandardMaterial({
    color: 0xf6d365,
    roughness: 0.24,
    metalness: 0.88,
    emissive: 0x6b4f15,
    emissiveIntensity: 0.16,
  })
  treeGroup.add(new THREE.Mesh(garlandGeo, garlandMat))

  // Chuỗi hạt ngọc đỏ buông rủ xen kẽ vòng quanh các tầng lá
  const pearlMat = new THREE.MeshStandardMaterial({
    color: 0xb01f29,
    roughness: 0.25,
    metalness: 0.45,
  })
  const pearlGeo = new THREE.SphereGeometry(0.02, 8, 8)
  for (let i = 0; i < 66; i++) {
    const t = i / 65
    const angle = t * Math.PI * 7.5 + 1.8
    const swag = Math.sin(t * Math.PI * 15) * 0.035
    const y = 0.52 + t * 1.98 - Math.abs(swag)
    const r = (1 - t * 0.85) * 1.04 + 0.045
    const pearl = new THREE.Mesh(pearlGeo, pearlMat)
    pearl.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r)
    treeGroup.add(pearl)
  }

  // Quả châu nhung đỏ, vàng kim loại và ngọc trai kèm móc chụp vàng
  const crimsonOrnMat = new THREE.MeshStandardMaterial({
    color: 0x9e1b24,
    roughness: 0.2,
    metalness: 0.5,
  })
  const goldOrnMat = new THREE.MeshStandardMaterial({
    color: 0xf6d365,
    roughness: 0.18,
    metalness: 0.9,
  })
  const ivoryOrnMat = new THREE.MeshStandardMaterial({
    color: 0xfdf4dc,
    roughness: 0.24,
    metalness: 0.35,
  })
  const ornGeo = new THREE.SphereGeometry(0.062, 16, 16)
  const ornCapGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.024, 10)

  for (let i = 0; i < 22; i++) {
    const t = 0.06 + (i / 22) * 0.84
    const angle = i * 2.15
    const y = 0.52 + t * 1.94
    const r = (1 - t * 0.85) * 0.98 + 0.055
    const mat = i % 3 === 0 ? crimsonOrnMat : i % 3 === 1 ? goldOrnMat : ivoryOrnMat

    const ornGroup = new THREE.Group()
    const ball = new THREE.Mesh(ornGeo, mat)
    const cap = new THREE.Mesh(ornCapGeo, goldOrnMat)
    cap.position.y = 0.062
    ornGroup.add(ball, cap)
    ornGroup.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r)
    treeGroup.add(ornGroup)
  }

  // 1. VẬT PHẨM TRANG TRÍ TRÊN CÂY: 8 chiếc kẹo gậy sọc đỏ trắng treo dọc các tán cây
  const candyPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.14, 0),
    new THREE.Vector3(0, 0.04, 0),
    new THREE.Vector3(0.01, 0.1, 0),
    new THREE.Vector3(0.05, 0.125, 0),
    new THREE.Vector3(0.085, 0.1, 0),
    new THREE.Vector3(0.095, 0.055, 0),
  ])
  const candyGeo = new THREE.TubeGeometry(candyPath, 28, 0.022, 10, false)
  const candyMat = new THREE.MeshStandardMaterial({
    map: createCandyStripeTexture(),
    roughness: 0.24,
    metalness: 0.06,
  })
  const candySpecs = [
    { t: 0.12, angle: 0.4 },
    { t: 0.22, angle: 2.5 },
    { t: 0.34, angle: 4.5 },
    { t: 0.45, angle: 1.4 },
    { t: 0.56, angle: 3.7 },
    { t: 0.67, angle: 5.7 },
    { t: 0.77, angle: 2.2 },
    { t: 0.85, angle: 4.9 },
  ]
  candySpecs.forEach(({ t, angle }) => {
    const y = 0.54 + t * 1.92
    const r = (1 - t * 0.85) * 1.0 + 0.065
    const cane = new THREE.Mesh(candyGeo, candyMat)
    cane.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r)
    cane.rotation.y = -angle + Math.PI / 2
    cane.rotation.z = 0.15
    treeGroup.add(cane)
  })

  // 2. VẬT PHẨM TRANG TRÍ TRÊN CÂY: 6 cặp chuông vàng & lá nhựa ruồi đỏ treo quanh cây
  const bellBodyGeo = new THREE.CylinderGeometry(0.026, 0.058, 0.095, 14)
  const bellRimGeo = new THREE.TorusGeometry(0.058, 0.008, 8, 16)
  const bellClapperGeo = new THREE.SphereGeometry(0.016, 8, 8)
  const hollyMat = new THREE.MeshStandardMaterial({ color: 0x1b7a58, roughness: 0.45 })
  const hollyLeafGeo = new THREE.ConeGeometry(0.025, 0.075, 5)
  hollyLeafGeo.scale(1, 1, 0.28)
  const berryGeo = new THREE.SphereGeometry(0.015, 8, 8)

  const bellSpecs = [
    { t: 0.18, angle: 1.5 },
    { t: 0.3, angle: 3.6 },
    { t: 0.42, angle: 5.5 },
    { t: 0.55, angle: 0.7 },
    { t: 0.68, angle: 3.1 },
    { t: 0.79, angle: 5.1 },
  ]
  bellSpecs.forEach(({ t, angle }) => {
    const y = 0.56 + t * 1.88
    const r = (1 - t * 0.85) * 0.99 + 0.075
    const pairGroup = new THREE.Group()

    ;[-1, 1].forEach((side) => {
      const bWrap = new THREE.Group()
      const body = new THREE.Mesh(bellBodyGeo, goldOrnMat)
      const rim = new THREE.Mesh(bellRimGeo, goldOrnMat)
      rim.rotation.x = Math.PI / 2
      rim.position.y = -0.048
      const clapper = new THREE.Mesh(bellClapperGeo, goldOrnMat)
      clapper.position.y = -0.056
      bWrap.add(body, rim, clapper)
      bWrap.position.set(side * 0.042, 0, 0)
      bWrap.rotation.z = -side * 0.28
      pairGroup.add(bWrap)
    })

    const leafL = new THREE.Mesh(hollyLeafGeo, hollyMat)
    leafL.position.set(-0.035, 0.068, 0.01)
    leafL.rotation.z = 0.95
    const leafR = new THREE.Mesh(hollyLeafGeo, hollyMat)
    leafR.position.set(0.035, 0.068, 0.01)
    leafR.rotation.z = -0.95
    const berry = new THREE.Mesh(berryGeo, crimsonOrnMat)
    berry.position.set(0, 0.062, 0.025)

    pairGroup.add(leafL, leafR, berry)
    pairGroup.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r)
    pairGroup.rotation.y = -angle + Math.PI / 2
    treeGroup.add(pairGroup)
  })

  // 40 bóng đèn tiên xoắn từ gốc lên ngọn để bật sáng lần lượt từng bóng
  const fairyLights = []
  const bulbGeo = new THREE.SphereGeometry(0.034, 12, 12)
  const bulbColors = [0xfff5cc, 0xf6d365, 0xffe082, 0xffb74d]

  const lightCount = 40
  for (let i = 0; i < lightCount; i++) {
    const t = i / (lightCount - 1)
    const angle = t * Math.PI * 12.2 + 0.6
    const y = 0.48 + t * 2.08
    const r = (1 - t * 0.86) * 1.03 + 0.055
    const colorHex = bulbColors[i % bulbColors.length]

    const mat = new THREE.MeshStandardMaterial({
      color: 0x62502c,
      emissive: colorHex,
      emissiveIntensity: 0,
      roughness: 0.2,
      metalness: 0.2,
    })

    const bulb = new THREE.Mesh(bulbGeo, mat)
    bulb.position.set(Math.cos(angle) * r, y, Math.sin(angle) * r)
    treeGroup.add(bulb)

    const haloMat = new THREE.SpriteMaterial({
      map: glowTexture,
      color: colorHex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const halo = new THREE.Sprite(haloMat)
    halo.position.copy(bulb.position)
    halo.scale.set(0.24, 0.24, 1)
    treeGroup.add(halo)

    fairyLights.push({
      bulb,
      mat,
      halo,
      haloMat,
      delayMs: i * 38,
      phase: i * 0.55,
      targetIntensity: 0,
    })
  }

  // Ngôi sao 3D 8 cánh tinh xảo trên đỉnh cây kèm vòng hào quang vàng
  const starGroup = new THREE.Group()
  starGroup.position.set(0, 2.82, 0)

  const starMat = new THREE.MeshStandardMaterial({
    color: 0x9c824c,
    emissive: 0xf6d365,
    emissiveIntensity: 0.22,
    roughness: 0.16,
    metalness: 0.85,
  })

  const spikeVGeo = new THREE.OctahedronGeometry(0.17, 0)
  spikeVGeo.scale(0.38, 1.4, 0.38)
  const spikeHGeo = new THREE.OctahedronGeometry(0.17, 0)
  spikeHGeo.scale(1.4, 0.38, 0.38)
  const spikeDGeo = new THREE.OctahedronGeometry(0.15, 0)
  spikeDGeo.scale(0.38, 0.38, 1.25)

  // Tia chéo phụ tạo ngôi sao 8 cánh lấp lánh
  const diagA = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), starMat)
  diagA.scale.set(0.32, 1.05, 0.32)
  diagA.rotation.z = Math.PI / 4
  const diagB = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), starMat)
  diagB.scale.set(0.32, 1.05, 0.32)
  diagB.rotation.z = -Math.PI / 4

  const starRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.012, 8, 28), starMat)
  starGroup.add(
    new THREE.Mesh(spikeVGeo, starMat),
    new THREE.Mesh(spikeHGeo, starMat),
    new THREE.Mesh(spikeDGeo, starMat),
    diagA,
    diagB,
    starRing
  )

  const starHaloMat = new THREE.SpriteMaterial({
    map: glowTexture,
    color: 0xf6d365,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const starHalo = new THREE.Sprite(starHaloMat)
  starHalo.scale.set(0.9, 0.9, 1)
  starGroup.add(starHalo)

  treeGroup.add(starGroup)

  return {
    treeGroup,
    fairyLights,
    garlandMat,
    starGroup,
    starMat,
    starHalo,
    starHaloMat,
    clingingSnowMesh,
    maxClingSnow,
  }
}

/**
 * 3. VẬT PHẨM TRANG TRÍ DƯỚI GỐC CÂY: 6 hộp quà nhung đỏ, vàng, xanh thắt nơ 4 cánh 3D
 */
export function buildMiniGifts() {
  const giftsGroup = new THREE.Group()
  const bowLoopGeo = new THREE.TorusGeometry(0.036, 0.011, 8, 14)

  const specs = [
    { x: 0.56, z: 0.38, size: [0.25, 0.2, 0.25], boxColor: 0x9e1b24, ribbonColor: 0xf6d365, rot: 0.32 },
    { x: -0.52, z: 0.44, size: [0.22, 0.24, 0.22], boxColor: 0xe5c17b, ribbonColor: 0x8b1e24, rot: -0.45 },
    { x: 0.14, z: -0.62, size: [0.26, 0.18, 0.22], boxColor: 0x186a50, ribbonColor: 0xf6d365, rot: 0.72 },
    { x: -0.58, z: -0.26, size: [0.2, 0.16, 0.2], boxColor: 0xb5242e, ribbonColor: 0xfdf8ee, rot: 0.2 },
    { x: 0.42, z: -0.48, size: [0.18, 0.21, 0.18], boxColor: 0xfdf4dc, ribbonColor: 0x9e1b24, rot: -0.62 },
    { x: -0.14, z: 0.64, size: [0.22, 0.15, 0.22], boxColor: 0x9e1b24, ribbonColor: 0xf6d365, rot: 0.15 },
  ]

  specs.forEach((g) => {
    const gWrap = new THREE.Group()
    const [w, h, d] = g.size
    const boxMat = new THREE.MeshStandardMaterial({ color: g.boxColor, roughness: 0.42, metalness: 0.18 })
    const ribbonMat = new THREE.MeshStandardMaterial({
      color: g.ribbonColor,
      roughness: 0.22,
      metalness: 0.82,
    })

    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), boxMat)
    const lid = new THREE.Mesh(new THREE.BoxGeometry(w + 0.022, 0.04, d + 0.022), boxMat)
    lid.position.y = h / 2 - 0.01

    const ribA = new THREE.Mesh(new THREE.BoxGeometry(w + 0.028, h + 0.028, 0.036), ribbonMat)
    const ribB = new THREE.Mesh(new THREE.BoxGeometry(0.036, h + 0.028, d + 0.028), ribbonMat)
    gWrap.add(box, lid, ribA, ribB)

    // Nơ 4 cánh nổi trên nắp hộp quà
    for (let i = 0; i < 4; i++) {
      const loop = new THREE.Mesh(bowLoopGeo, ribbonMat)
      const angle = (i * Math.PI) / 2 + Math.PI / 4
      loop.position.set(Math.cos(angle) * 0.025, h / 2 + 0.032, Math.sin(angle) * 0.025)
      loop.rotation.y = -angle
      loop.rotation.x = 0.65
      gWrap.add(loop)
    }

    gWrap.position.set(g.x, h / 2 + 0.075, g.z)
    gWrap.rotation.y = g.rot
    giftsGroup.add(gWrap)
  })

  return giftsGroup
}

/**
 * Dựng nhân vật Ông già Noel 3D cách điệu tinh nghịch với các khớp tay chân và quả bông mũ lắc lư
 */
export function buildSantaClaus() {
  const group = new THREE.Group()

  const redSuitMat = new THREE.MeshStandardMaterial({
    color: 0xb31f28,
    roughness: 0.55,
    metalness: 0.08,
  })
  const furMat = new THREE.MeshStandardMaterial({
    color: 0xfdf8ee,
    roughness: 0.85,
    metalness: 0.02,
  })
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffd2b3,
    roughness: 0.65,
  })
  const beltMat = new THREE.MeshStandardMaterial({
    color: 0x1d1615,
    roughness: 0.45,
    metalness: 0.25,
  })
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf6d365,
    roughness: 0.2,
    metalness: 0.9,
  })
  const sackMat = new THREE.MeshStandardMaterial({
    color: 0x8b5a2b,
    roughness: 0.82,
  })

  // Hàm phụ gắn cờ nhận diện raycaster cho toàn bộ bộ phận của Ông già Noel
  const tagSanta = (obj) => {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.userData.isSanta = true
        child.userData.isCharacter = true
      }
    })
    return obj
  }

  // Chân trái & chân phải xoay quanh khớp hông
  const createLeg = (xOffset) => {
    const legPivot = new THREE.Group()
    legPivot.position.set(xOffset, 0.18, 0)

    const trouser = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 0.12, 12), redSuitMat)
    trouser.position.y = -0.05
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.075, 0.13), beltMat)
    boot.position.set(0, -0.14, 0.02)

    legPivot.add(trouser, boot)
    return legPivot
  }

  const leftLeg = createLeg(-0.07)
  const rightLeg = createLeg(0.07)
  group.add(leftLeg, rightLeg)

  // Thân áo tròn trĩnh, viền lông trắng và thắt lưng khóa vàng
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.175, 20, 18), redSuitMat)
  body.scale.set(1, 1.08, 0.95)
  body.position.y = 0.3
  group.add(body)

  const coatHem = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.032, 10, 24), furMat)
  coatHem.rotation.x = Math.PI / 2
  coatHem.position.y = 0.18
  group.add(coatHem)

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 24), beltMat)
  belt.rotation.x = Math.PI / 2
  belt.position.y = 0.27
  group.add(belt)

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.052, 0.024), goldMat)
  buckle.position.set(0, 0.27, 0.168)
  group.add(buckle)

  // Tay trái & tay phải xoay quanh khớp vai
  const createArm = (side) => {
    const armPivot = new THREE.Group()
    armPivot.position.set(side * 0.16, 0.4, 0)

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.15, 10), redSuitMat)
    sleeve.position.set(side * 0.03, -0.06, 0)
    sleeve.rotation.z = side * 0.35

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.016, 8, 16), furMat)
    cuff.position.set(side * 0.055, -0.12, 0)
    cuff.rotation.x = Math.PI / 2
    cuff.rotation.y = side * 0.35

    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), furMat)
    mitten.position.set(side * 0.065, -0.15, 0.01)

    armPivot.add(sleeve, cuff, mitten)
    return armPivot
  }

  const leftArm = createArm(-1)
  const rightArm = createArm(1)
  group.add(leftArm, rightArm)

  // Đầu, bộ râu xù, mũi đỏ và mũ len nhún nhảy
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 0.51, 0.01)

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 18), skinMat)
  headGroup.add(head)

  // Đôi mắt lanh lợi & chiếc mũi đỏ đáng yêu
  const eyeGeo = new THREE.SphereGeometry(0.015, 8, 8)
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a1412, roughness: 0.2 })
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat)
  leftEye.position.set(-0.04, 0.022, 0.102)
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat)
  rightEye.position.set(0.04, 0.022, 0.102)

  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.024, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xd94b4b, roughness: 0.35 })
  )
  nose.position.set(0, -0.002, 0.116)
  headGroup.add(leftEye, rightEye, nose)

  // Chòm râu trắng bồng bềnh
  const beardMain = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.16, 12), furMat)
  beardMain.rotation.x = Math.PI
  beardMain.position.set(0, -0.095, 0.075)
  const beardPuffL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), furMat)
  beardPuffL.position.set(-0.055, -0.045, 0.078)
  const beardPuffR = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), furMat)
  beardPuffR.position.set(0.055, -0.045, 0.078)
  headGroup.add(beardMain, beardPuffL, beardPuffR)

  // Mũ Ông già Noel hơi ngả về sau cùng quả bông trắng
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.028, 10, 22), furMat)
  hatBrim.rotation.x = Math.PI / 2 - 0.16
  hatBrim.position.set(0, 0.078, -0.008)
  headGroup.add(hatBrim)

  const hatPivot = new THREE.Group()
  hatPivot.position.set(0, 0.09, -0.01)
  hatPivot.rotation.x = -0.32

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.108, 0.24, 16), redSuitMat)
  hatCone.position.set(0, 0.11, -0.02)
  const hatPom = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 12), furMat)
  hatPom.position.set(0, 0.23, -0.02)

  hatPivot.add(hatCone, hatPom)
  headGroup.add(hatPivot)
  group.add(headGroup)

  // Túi quà nhỏ đeo sau lưng
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 14), sackMat)
  sack.scale.set(0.95, 1.2, 0.85)
  sack.position.set(-0.08, 0.34, -0.17)
  const sackTie = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 8, 16), goldMat)
  sackTie.rotation.x = Math.PI / 2
  sackTie.position.set(-0.08, 0.45, -0.17)
  group.add(sack, sackTie)

  tagSanta(group)

  return {
    group,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    headGroup,
    hatPivot,
  }
}

/**
 * Dựng nhân vật Chú Lùn Giáng Sinh tinh nghịch 3D để chạy nhảy phía trước Ông già Noel
 */
export function buildElfBuddy() {
  const group = new THREE.Group()

  const emeraldSuitMat = new THREE.MeshStandardMaterial({
    color: 0x1b8a60,
    roughness: 0.48,
    metalness: 0.1,
  })
  const redAccentMat = new THREE.MeshStandardMaterial({
    color: 0xb8242e,
    roughness: 0.5,
  })
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffd7ba,
    roughness: 0.65,
  })
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf6d365,
    roughness: 0.2,
    metalness: 0.9,
  })
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e1615,
    roughness: 0.45,
  })
  const furMat = new THREE.MeshStandardMaterial({
    color: 0xfdf8ee,
    roughness: 0.85,
  })

  const createLeg = (xOffset) => {
    const legPivot = new THREE.Group()
    legPivot.position.set(xOffset, 0.14, 0)

    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.1, 10), redAccentMat)
    sock.position.y = -0.04
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.055, 0.115), darkMat)
    shoe.position.set(0, -0.11, 0.022)

    legPivot.add(sock, shoe)
    return legPivot
  }

  const leftLeg = createLeg(-0.055)
  const rightLeg = createLeg(0.055)
  group.add(leftLeg, rightLeg)

  // Thân áo xanh lục bảo gọn nhẹ và cổ áo trắng
  const torso = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.28, 16), emeraldSuitMat)
  torso.position.y = 0.24
  group.add(torso)

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 8, 18), furMat)
  collar.rotation.x = Math.PI / 2
  collar.position.y = 0.34
  group.add(collar)

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 20), darkMat)
  belt.rotation.x = Math.PI / 2
  belt.position.y = 0.21
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.038, 0.02), goldMat)
  buckle.position.set(0, 0.21, 0.12)
  group.add(belt, buckle)

  const createArm = (side) => {
    const armPivot = new THREE.Group()
    armPivot.position.set(side * 0.12, 0.32, 0)

    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.12, 10), emeraldSuitMat)
    sleeve.position.set(side * 0.025, -0.05, 0)
    sleeve.rotation.z = side * 0.35

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), skinMat)
    hand.position.set(side * 0.05, -0.12, 0.01)

    armPivot.add(sleeve, hand)
    return armPivot
  }

  const leftArm = createArm(-1)
  const rightArm = createArm(1)
  group.add(leftArm, rightArm)

  // Đầu, đôi tai nhọn lém lỉnh & chiếc mũ chóp gắn chuông vàng
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 0.43, 0.01)

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 16), skinMat)
  headGroup.add(head)

  const eyeGeo = new THREE.SphereGeometry(0.013, 8, 8)
  const leftEye = new THREE.Mesh(eyeGeo, darkMat)
  leftEye.position.set(-0.034, 0.018, 0.084)
  const rightEye = new THREE.Mesh(eyeGeo, darkMat)
  rightEye.position.set(0.034, 0.018, 0.084)

  const cheekGeo = new THREE.SphereGeometry(0.018, 8, 8)
  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf28482, roughness: 0.6 })
  const cheekL = new THREE.Mesh(cheekGeo, cheekMat)
  cheekL.position.set(-0.058, -0.008, 0.068)
  const cheekR = new THREE.Mesh(cheekGeo, cheekMat)
  cheekR.position.set(0.058, -0.008, 0.068)

  const earGeo = new THREE.ConeGeometry(0.024, 0.07, 8)
  const earL = new THREE.Mesh(earGeo, skinMat)
  earL.rotation.z = 1.15
  earL.position.set(-0.105, 0.01, 0)
  const earR = new THREE.Mesh(earGeo, skinMat)
  earR.rotation.z = -1.15
  earR.position.set(0.105, 0.01, 0)

  headGroup.add(leftEye, rightEye, cheekL, cheekR, earL, earR)

  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.022, 8, 20), redAccentMat)
  hatBrim.rotation.x = Math.PI / 2 - 0.14
  hatBrim.position.set(0, 0.065, -0.005)
  headGroup.add(hatBrim)

  const hatPivot = new THREE.Group()
  hatPivot.position.set(0, 0.075, -0.01)
  hatPivot.rotation.x = -0.25

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.22, 14), emeraldSuitMat)
  hatCone.position.set(0, 0.1, -0.015)
  const hatBell = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), goldMat)
  hatBell.position.set(0, 0.21, -0.015)

  hatPivot.add(hatCone, hatBell)
  headGroup.add(hatPivot)
  group.add(headGroup)

  group.traverse((child) => {
    if (child.isMesh) {
      child.userData.isCharacter = true
    }
  })

  return {
    group,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    headGroup,
    hatPivot,
  }
}

/**
 * Hộp quà nhỏ thắt nơ vàng để Ông già Noel cầm đuổi theo và trao cho Chú Lùn
 */
export function buildHandGiftBox() {
  const giftGroup = new THREE.Group()
  const boxMat = new THREE.MeshStandardMaterial({
    color: 0xc41e2a,
    roughness: 0.35,
    metalness: 0.2,
  })
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xf6d365,
    roughness: 0.2,
    metalness: 0.9,
    emissive: 0x6b4f15,
    emissiveIntensity: 0.25,
  })

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.11, 0.13), boxMat)
  const ribA = new THREE.Mesh(new THREE.BoxGeometry(0.138, 0.118, 0.026), ribbonMat)
  const ribB = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.118, 0.138), ribbonMat)
  const bow = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), ribbonMat)
  bow.position.y = 0.07

  giftGroup.add(box, ribA, ribB, bow)
  return giftGroup
}

/**
 * Tạo hệ thống hạt tuyết 3D bay chéo xung quanh cây thông và Ông già Noel
 */
export function buildTreeSnowParticles(glowTexture) {
  const count = 90
  const positions = new Float32Array(count * 3)
  const speeds = new Float32Array(count)

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 3.4
    positions[i * 3 + 1] = 0.1 + Math.random() * 3.2
    positions[i * 3 + 2] = (Math.random() - 0.5) * 3.4
    speeds[i] = 0.55 + Math.random() * 0.65
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))

  const mat = new THREE.PointsMaterial({
    color: 0xfdf8ee,
    map: glowTexture,
    size: 0.1,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })

  const points = new THREE.Points(geo, mat)
  return { points, geo, speeds, count }
}

/**
 * Dựng Người tuyết 3D đứng cạnh cây thông Noel với khăn quàng đỏ và mũ cao viền vàng
 */
export function buildTreeSnowman() {
  const group = new THREE.Group()

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xfdf8ee,
    roughness: 0.72,
    metalness: 0.04,
  })
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xa31c24,
    roughness: 0.48,
    metalness: 0.1,
  })
  const hatMat = new THREE.MeshStandardMaterial({
    color: 0x192421,
    roughness: 0.55,
    metalness: 0.18,
  })
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf6d365,
    roughness: 0.22,
    metalness: 0.85,
  })
  const carrotMat = new THREE.MeshStandardMaterial({
    color: 0xf57c24,
    roughness: 0.5,
  })
  const twigMat = new THREE.MeshStandardMaterial({
    color: 0x4d2a1b,
    roughness: 0.85,
  })

  const bottomBall = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 16), snowMat)
  bottomBall.position.y = 0.17
  const midBall = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 16), snowMat)
  midBall.position.y = 0.39
  const headBall = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 16), snowMat)
  headBall.position.y = 0.57

  // Khăn quàng đỏ & dải khăn rủ
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.026, 10, 20), crimsonMat)
  scarf.rotation.x = Math.PI / 2
  scarf.position.y = 0.48
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.022), crimsonMat)
  scarfTail.position.set(0.085, 0.41, 0.08)
  scarfTail.rotation.z = -0.25

  // Đôi tay cành cây vẫy nhẹ
  const armGeo = new THREE.CylinderGeometry(0.012, 0.016, 0.18, 6)
  const armL = new THREE.Mesh(armGeo, twigMat)
  armL.position.set(-0.17, 0.43, 0)
  armL.rotation.z = 0.85
  const armR = new THREE.Mesh(armGeo, twigMat)
  armR.position.set(0.17, 0.43, 0)
  armR.rotation.z = -0.85

  // Mũ cao thắt dải vàng
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.02, 18), hatMat)
  brim.position.y = 0.66
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.092, 0.12, 16), hatMat)
  crown.position.y = 0.72
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.024, 16), goldMat)
  hatBand.position.y = 0.675

  // Mũi cà rốt, mắt & cúc áo
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.09, 10), carrotMat)
  nose.rotation.x = Math.PI / 2
  nose.position.set(0, 0.565, 0.13)

  const eyeGeo = new THREE.SphereGeometry(0.013, 8, 8)
  const eyeL = new THREE.Mesh(eyeGeo, hatMat)
  eyeL.position.set(-0.036, 0.59, 0.092)
  const eyeR = new THREE.Mesh(eyeGeo, hatMat)
  eyeR.position.set(0.036, 0.59, 0.092)

  const btn1 = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), goldMat)
  btn1.position.set(0, 0.41, 0.138)
  const btn2 = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), goldMat)
  btn2.position.set(0, 0.35, 0.134)

  group.add(
    bottomBall,
    midBall,
    headBall,
    scarf,
    scarfTail,
    armL,
    armR,
    brim,
    crown,
    hatBand,
    nose,
    eyeL,
    eyeR,
    btn1,
    btn2
  )

  group.traverse((child) => {
    if (child.isMesh) {
      child.userData.isCharacter = true
    }
  })

  return { group, armL, armR }
}
