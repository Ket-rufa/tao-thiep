import * as THREE from 'three'

// Dùng chung 1 WebGLRenderer ẩn cho toàn bộ các mô hình 3D trang trí để tiết kiệm tài nguyên GPU
let sharedRenderer = null
let sharedCanvas = null
let animId = null
const OFFSCREEN_SIZE = 260

const subscribers = new Map()
const sceneCache = new Map()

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

function addStandardStudioLights(scene) {
  const ambient = new THREE.AmbientLight(0xbbe0d4, 0.78)
  const hemi = new THREE.HemisphereLight(0xfdf8ee, 0x051410, 0.85)
  const key = new THREE.DirectionalLight(0xfff1d0, 1.6)
  key.position.set(2.8, 3.6, 4.2)
  const rim = new THREE.DirectionalLight(0xf6d365, 0.85)
  rim.position.set(-3.0, 2.0, -2.5)
  scene.add(ambient, hemi, key, rim)
}

/**
 * Mô hình 1: Hộp quà nhung đỏ thắt nơ vàng 3D
 */
function createGiftModel() {
  const group = new THREE.Group()

  const redVelvet = new THREE.MeshStandardMaterial({
    color: 0x9e1b24,
    roughness: 0.42,
    metalness: 0.14,
  })
  const goldRibbon = new THREE.MeshStandardMaterial({
    color: 0xf6d365,
    roughness: 0.2,
    metalness: 0.88,
    emissive: 0x4f3a0c,
    emissiveIntensity: 0.15,
  })

  // Thân hộp
  const box = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.96, 1.18), redVelvet)
  box.position.y = -0.14
  group.add(box)

  // Nắp hộp hơi nhô ra
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.24, 1.28), redVelvet)
  lid.position.y = 0.42
  group.add(lid)

  // Dải ruy-băng vàng bọc chữ thập quanh hộp và nắp
  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(1.31, 1.22, 0.18), goldRibbon)
  rib1.position.y = -0.05
  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.22, 1.31), goldRibbon)
  rib2.position.y = -0.05
  group.add(rib1, rib2)

  // Chiếc nơ 4 cánh trên đỉnh nắp hộp
  const loopGeo = new THREE.TorusGeometry(0.22, 0.062, 12, 24)
  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(loopGeo, goldRibbon)
    const angle = (i * Math.PI) / 2 + Math.PI / 4
    loop.position.set(Math.cos(angle) * 0.16, 0.66, Math.sin(angle) * 0.16)
    loop.rotation.y = -angle
    loop.rotation.x = 0.65
    group.add(loop)
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), goldRibbon)
  knot.position.y = 0.61
  group.add(knot)

  group.rotation.x = 0.24
  return group
}

/**
 * Mô hình 2: Kẹo gậy Giáng Sinh sọc đỏ trắng & nơ xanh ngọc 3D
 */
function createCandyCaneModel() {
  const group = new THREE.Group()

  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.18, -0.95, 0),
    new THREE.Vector3(-0.18, 0.35, 0),
    new THREE.Vector3(-0.14, 0.72, 0),
    new THREE.Vector3(0.08, 0.92, 0),
    new THREE.Vector3(0.32, 0.78, 0),
    new THREE.Vector3(0.38, 0.48, 0),
  ])

  const candyGeo = new THREE.TubeGeometry(path, 64, 0.145, 20, false)
  const candyMat = new THREE.MeshStandardMaterial({
    map: createCandyStripeTexture(),
    roughness: 0.22,
    metalness: 0.08,
  })
  const cane = new THREE.Mesh(candyGeo, candyMat)
  group.add(cane)

  // Nắp tròn bịt hai đầu ống kẹo
  const capGeo = new THREE.SphereGeometry(0.145, 16, 16)
  const capMat = new THREE.MeshStandardMaterial({ color: 0xfdf8ee, roughness: 0.25 })
  const capBottom = new THREE.Mesh(capGeo, capMat)
  capBottom.position.set(-0.18, -0.95, 0)
  const capTop = new THREE.Mesh(capGeo, capMat)
  capTop.position.set(0.38, 0.48, 0)
  group.add(capBottom, capTop)

  // Chiếc nơ xanh lục bảo & chuông vàng trang trí trên thân kẹo
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x187354,
    roughness: 0.35,
    metalness: 0.18,
  })
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf6d365,
    roughness: 0.2,
    metalness: 0.88,
  })
  const bowL = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 10, 20), emeraldMat)
  bowL.position.set(-0.32, 0.1, 0.14)
  bowL.rotation.y = 0.4
  const bowR = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 10, 20), emeraldMat)
  bowR.position.set(-0.04, 0.1, 0.14)
  bowR.rotation.y = -0.4
  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), goldMat)
  bowKnot.position.set(-0.18, 0.1, 0.15)
  group.add(bowL, bowR, bowKnot)

  group.rotation.z = -0.2
  return group
}

/**
 * Mô hình 3: Cặp chuông vàng Giáng Sinh & quả châu đỏ 3D
 */
function createBellModel() {
  const group = new THREE.Group()

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf6d365,
    roughness: 0.18,
    metalness: 0.9,
    emissive: 0x5c420e,
    emissiveIntensity: 0.14,
  })
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0xa31c24,
    roughness: 0.3,
    metalness: 0.3,
  })
  const hollyMat = new THREE.MeshStandardMaterial({
    color: 0x196e50,
    roughness: 0.48,
    metalness: 0.1,
  })

  const buildSingleBell = (tiltZ, offsetX) => {
    const bGroup = new THREE.Group()
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.44, 0.72, 24, 1, false), goldMat)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), goldMat)
    dome.position.y = 0.35
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.055, 12, 28), goldMat)
    rim.rotation.x = Math.PI / 2
    rim.position.y = -0.36
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), goldMat)
    clapper.position.y = -0.42

    bGroup.add(body, dome, rim, clapper)
    bGroup.position.set(offsetX, -0.05, 0)
    bGroup.rotation.z = tiltZ
    return bGroup
  }

  group.add(buildSingleBell(0.28, -0.34), buildSingleBell(-0.28, 0.34))

  // Cụm lá nhựa ruồi và quả mọng đỏ phía trên cặp chuông
  const leafGeo = new THREE.ConeGeometry(0.16, 0.48, 6)
  leafGeo.scale(1, 1, 0.25)
  const leafL = new THREE.Mesh(leafGeo, hollyMat)
  leafL.position.set(-0.26, 0.56, 0.08)
  leafL.rotation.z = 0.95
  const leafR = new THREE.Mesh(leafGeo, hollyMat)
  leafR.position.set(0.26, 0.56, 0.08)
  leafR.rotation.z = -0.95

  const berryGeo = new THREE.SphereGeometry(0.095, 14, 14)
  const b1 = new THREE.Mesh(berryGeo, crimsonMat)
  b1.position.set(0, 0.52, 0.18)
  const b2 = new THREE.Mesh(berryGeo, crimsonMat)
  b2.position.set(-0.11, 0.43, 0.15)
  const b3 = new THREE.Mesh(berryGeo, crimsonMat)
  b3.position.set(0.11, 0.43, 0.15)

  group.add(leafL, leafR, b1, b2, b3)
  return group
}

/**
 * Mô hình 4: Người tuyết nhỏ 3D đội mũ cao và quàng khăn đỏ
 */
function createSnowmanModel() {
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

  const bottomBall = new THREE.Mesh(new THREE.SphereGeometry(0.52, 22, 20), snowMat)
  bottomBall.position.y = -0.45
  const midBall = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 20), snowMat)
  midBall.position.y = 0.12
  const headBall = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 20), snowMat)
  headBall.position.y = 0.58

  // Khăn quàng đỏ & hai dải khăn
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.068, 12, 24), crimsonMat)
  scarf.rotation.x = Math.PI / 2
  scarf.position.y = 0.36
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.36, 0.05), crimsonMat)
  scarfTail.position.set(0.22, 0.18, 0.22)
  scarfTail.rotation.z = -0.25

  // Mũ cao thắt dải vàng
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.045, 22), hatMat)
  brim.position.y = 0.81
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.32, 20), hatMat)
  crown.position.y = 0.98
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.06, 20), goldMat)
  hatBand.position.y = 0.86

  // Mũi cà rốt & đôi mắt tròn
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 12), carrotMat)
  nose.rotation.x = Math.PI / 2
  nose.position.set(0, 0.57, 0.34)

  const eyeGeo = new THREE.SphereGeometry(0.032, 10, 10)
  const eyeL = new THREE.Mesh(eyeGeo, hatMat)
  eyeL.position.set(-0.09, 0.64, 0.25)
  const eyeR = new THREE.Mesh(eyeGeo, hatMat)
  eyeR.position.set(0.09, 0.64, 0.25)

  // Cúc áo vàng trên bụng
  const btn1 = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), goldMat)
  btn1.position.set(0, 0.18, 0.37)
  const btn2 = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), goldMat)
  btn2.position.set(0, 0.03, 0.36)

  group.add(
    bottomBall,
    midBall,
    headBall,
    scarf,
    scarfTail,
    brim,
    crown,
    hatBand,
    nose,
    eyeL,
    eyeR,
    btn1,
    btn2
  )
  return group
}

function getOrCreateSceneBundle(modelType) {
  if (sceneCache.has(modelType)) {
    return sceneCache.get(modelType)
  }

  const scene = new THREE.Scene()
  addStandardStudioLights(scene)

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20)
  camera.position.set(0, 0.35, 3.85)
  camera.lookAt(0, 0.05, 0)

  let model
  if (modelType === 'gift') model = createGiftModel()
  else if (modelType === 'candycane') model = createCandyCaneModel()
  else if (modelType === 'bell') model = createBellModel()
  else model = createSnowmanModel()

  scene.add(model)
  const bundle = { scene, camera, model }
  sceneCache.set(modelType, bundle)
  return bundle
}

function ensureSharedRenderer() {
  if (sharedRenderer) return
  sharedCanvas = document.createElement('canvas')
  sharedCanvas.width = OFFSCREEN_SIZE
  sharedCanvas.height = OFFSCREEN_SIZE

  sharedRenderer = new THREE.WebGLRenderer({
    canvas: sharedCanvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  sharedRenderer.setSize(OFFSCREEN_SIZE, OFFSCREEN_SIZE, false)
  sharedRenderer.toneMapping = THREE.ACESFilmicToneMapping
  sharedRenderer.toneMappingExposure = 1.15
}

function renderTick(nowMs) {
  if (subscribers.size === 0) {
    animId = null
    return
  }

  animId = window.requestAnimationFrame(renderTick)
  ensureSharedRenderer()
  const t = nowMs / 1000

  subscribers.forEach((sub, canvas2d) => {
    // Bỏ qua canvas đang bị ẩn ở breakpoint khác để không tốn GPU
    if (!canvas2d.isConnected || canvas2d.offsetParent === null) return

    const bundle = getOrCreateSceneBundle(sub.modelType)
    const speed = sub.hovered ? 2.4 : 0.85
    sub.angle += speed * 0.016

    bundle.model.rotation.y = sub.angle + sub.phaseOffset
    bundle.model.rotation.x = sub.tiltX * 0.35 + Math.sin(t * 1.8 + sub.phaseOffset) * 0.08
    bundle.model.position.y = Math.sin(t * 2.1 + sub.phaseOffset) * 0.07

    sharedRenderer.render(bundle.scene, bundle.camera)

    const ctx = canvas2d.getContext('2d')
    if (ctx) {
      ctx.clearRect(0, 0, canvas2d.width, canvas2d.height)
      ctx.drawImage(sharedCanvas, 0, 0, canvas2d.width, canvas2d.height)
    }
  })
}

export function subscribeOrnamentCanvas(canvas2d, modelType, phaseOffset = 0) {
  subscribers.set(canvas2d, {
    modelType,
    phaseOffset,
    angle: phaseOffset,
    hovered: false,
    tiltX: 0,
  })
  if (!animId) {
    animId = window.requestAnimationFrame(renderTick)
  }
}

export function updateOrnamentInteraction(canvas2d, { hovered, tiltX }) {
  const sub = subscribers.get(canvas2d)
  if (!sub) return
  if (typeof hovered === 'boolean') sub.hovered = hovered
  if (typeof tiltX === 'number') sub.tiltX = tiltX
}

export function unsubscribeOrnamentCanvas(canvas2d) {
  subscribers.delete(canvas2d)
  if (subscribers.size === 0 && animId) {
    window.cancelAnimationFrame(animId)
    animId = null
  }
}
