<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import {
  createMidnightBackdropTexture,
  createSnowTextures,
  createBokehTexture,
  createHeartTexture,
  getSnowHeight,
  buildDioramaIsland,
  buildHyperDetailedTree,
  buildGiftClusters,
} from '../utils/dioramaTreeAndIsland.js'
import {
  buildDioramaSanta,
  buildDioramaElf,
  buildDioramaSnowman,
  buildSnowAndStardustSystem,
} from '../utils/dioramaCharactersAndParticles.js'

const props = defineProps({
  // Bật/tắt hệ thống tuyết rơi 3D đa tầng
  snowActive: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['open-wish', 'character-interact', 'tree-boom'])

const canvasContainerRef = ref(null)
const hoveredTarget = ref(null)

let renderer = null
let scene = null
let camera = null
let controls = null
let composer = null
let bloomPass = null
let envRenderTarget = null
let animFrameId = null

// Các cụm mô hình và ánh sáng tương tác trong cảnh
let treeBundle = null
let santaBundle = null
let elfBundle = null
let snowmanBundle = null
let giftItems = []
let activeGift = null
let lastOpenedGiftIdx = -1
let particleSystem = null
let shockwaveRing = null
let shockwaveMat = null
let starPointLight = null
let midTreeLight = null

// Các tài nguyên texture cần giải phóng khi unmount
const disposableTextures = []
let interactiveTargets = []
let lastHoverCheckMs = 0

// Trạng thái hoạt ảnh tương tác, quỹ đạo chạy quanh cây, hiệu ứng nổ bùm và mượt hóa camera
let santaOrbitAngle = 1.15
let elfOrbitAngle = 2.08
let santaCheer = 0
let elfCheer = 0
// Trạng thái chu kỳ cả 2 nhân vật tự chọn ngẫu nhiên hộp quà thật quanh gốc cây và cứ tới nơi là mở ngay
let duoNextCooldown = 0.65
let duoPhase = 'running' // 'running' | 'approaching' | 'opening'
let duoElfStopAngle = Math.PI / 2 + 0.34
let duoSantaStopAngle = Math.PI / 2 - 0.34
let duoElfArrived = false
let duoSantaArrived = false
let duoTimer = 0
let duoBursted = false
const DUO_OPEN_DURATION = 3.6
const MIN_CHAR_GAP = 0.68 // Luôn giữ khoảng cách tối thiểu giữa Chú Lùn và Ông già Noel để không chạy xuyên nhau
let treeSurge = 0
let boomCharge = 0
let boomShake = 0
let shockwaveProgress = 0
let isResettingCamera = false
let isUserDragging = false
let boomExplodeTimer = null
let modalOpenTimer = null

const heroCameraPos = new THREE.Vector3(0.24, 2.55, 7.05)
const heroTargetPos = new THREE.Vector3(0.24, 1.15, 0)

let pointerDownPos = { x: 0, y: 0 }
const raycaster = new THREE.Raycaster()
const pointerNdc = new THREE.Vector2()

/**
 * Tự động tính khoảng cách và FOV camera phù hợp với cả màn hình rộng desktop lẫn điện thoại dọc
 */
function computeResponsiveCameraFraming(width, height) {
  const aspect = width / Math.max(height, 1)

  if (aspect >= 1.35) {
    camera.fov = 38
    heroCameraPos.set(0.24, 2.55, 7.05)
    heroTargetPos.set(0.24, 1.15, 0)
  } else if (aspect >= 0.85) {
    camera.fov = 42
    heroCameraPos.set(0.24, 2.75, 7.9)
    heroTargetPos.set(0.24, 1.12, 0)
  } else {
    // Màn hình dọc di động (375px–430px): lùi camera hợp lý để toàn bộ đảo + Người tuyết không bị cắt hay đè nút dưới
    camera.fov = 46
    const dist = Math.min(11.0, Math.max(8.6, 5.3 / Math.max(aspect, 0.45)))
    heroCameraPos.set(0.26, 3.05, dist)
    heroTargetPos.set(0.26, 1.05, 0)
  }

  camera.aspect = aspect
  camera.updateProjectionMatrix()
}

function initScene() {
  const container = canvasContainerRef.value
  if (!container) return

  const width = window.innerWidth
  const height = window.innerHeight

  scene = new THREE.Scene()
  const backdropTex = createMidnightBackdropTexture()
  disposableTextures.push(backdropTex)
  scene.background = backdropTex

  camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 50)
  computeResponsiveCameraFraming(width, height)
  camera.position.copy(heroCameraPos)

  // Thiết lập WebGLRenderer cân bằng độ nét và độ mượt 60fps (giới hạn dpr tối đa 1.25)
  const effectiveDpr = Math.min(window.devicePixelRatio || 1, 1.25)
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(effectiveDpr)
  renderer.setSize(width, height)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.85
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  container.appendChild(renderer.domElement)

  // Ánh sáng phản xạ môi trường RoomEnvironment cường độ dịu để không gây cháy sáng bề mặt
  const pmremGenerator = new THREE.PMREMGenerator(renderer)
  envRenderTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04)
  scene.environment = envRenderTarget.texture
  scene.environmentIntensity = 0.35
  pmremGenerator.dispose()

  // Chuỗi hậu kỳ Selective UnrealBloomPass chạy ở nửa độ phân giải để giữ 60fps mượt mà
  composer = new EffectComposer(renderer)
  composer.setPixelRatio(effectiveDpr)
  composer.setSize(width, height)

  const renderPass = new RenderPass(scene, camera)
  composer.addPass(renderPass)

  bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5))),
    0.25,
    0.35,
    1.05
  )
  composer.addPass(bloomPass)

  const outputPass = new OutputPass()
  composer.addPass(outputPass)

  // Điều khiển xoay 360° mượt với quán tính, giới hạn góc không lọt xuống dưới đáy đảo và xoay nghỉ cực dịu
  controls = new OrbitControls(camera, renderer.domElement)
  controls.target.copy(heroTargetPos)
  controls.enableDamping = true
  controls.dampingFactor = 0.06
  controls.enablePan = false
  controls.enableZoom = true
  controls.minDistance = 4.6
  controls.maxDistance = 12.2
  controls.minPolarAngle = Math.PI * 0.2
  controls.maxPolarAngle = Math.PI * 0.465
  controls.autoRotate = false
  controls.update()

  controls.addEventListener('start', () => {
    isUserDragging = true
    isResettingCamera = false
    controls.autoRotate = false
  })
  controls.addEventListener('end', () => {
    isUserDragging = false
  })

  // Hệ thống ánh sáng cân bằng độ tương phản cao, giữ nền đêm lục bảo sâu và bóng đổ mềm rõ nét
  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x0b1f1a, 0.45)
  scene.add(hemiLight)

  const keyDirLight = new THREE.DirectionalLight(0xeef6ff, 1.1)
  keyDirLight.position.set(4.2, 6.8, 5.2)
  keyDirLight.castShadow = true
  keyDirLight.shadow.mapSize.set(1024, 1024)
  keyDirLight.shadow.camera.near = 1.0
  keyDirLight.shadow.camera.far = 18
  keyDirLight.shadow.camera.left = -3.4
  keyDirLight.shadow.camera.right = 3.4
  keyDirLight.shadow.camera.top = 4.0
  keyDirLight.shadow.camera.bottom = -2.0
  keyDirLight.shadow.bias = -0.0006
  keyDirLight.shadow.radius = 2.4
  scene.add(keyDirLight)

  const emeraldRimLight = new THREE.DirectionalLight(0x2fa87d, 0.45)
  emeraldRimLight.position.set(-4.5, 3.6, -4.2)
  scene.add(emeraldRimLight)

  starPointLight = new THREE.PointLight(0xffcf5c, 0.85, 5.0, 2)
  starPointLight.position.set(0, 3.12, 0.15)
  scene.add(starPointLight)

  midTreeLight = new THREE.PointLight(0xffb84d, 1.2, 6, 2)
  midTreeLight.position.set(0, 1.4, 0.4)
  scene.add(midTreeLight)

  // Dựng các tài nguyên texture chia sẻ
  const snowMaps = createSnowTextures()
  const bokehTex = createBokehTexture('rgba(255,255,255,1)', 'rgba(244,248,251,0.45)')
  const glowTex = createBokehTexture('rgba(255,250,224,1)', 'rgba(255,204,102,0.55)')
  const heartTex = createHeartTexture()
  disposableTextures.push(snowMaps.bumpMap, snowMaps.roughnessMap, bokehTex, glowTex, heartTex)

  // Dựng toàn bộ Diorama 3D: Đảo tuyết, Cây thông lá kim 14 tầng, 10 hộp quà và 3 nhân vật
  const dioramaRoot = new THREE.Group()
  dioramaRoot.add(buildDioramaIsland(snowMaps))

  treeBundle = buildHyperDetailedTree(glowTex)
  dioramaRoot.add(treeBundle.treeGroup)
  const giftCluster = buildGiftClusters()
  dioramaRoot.add(giftCluster.group)
  giftItems = giftCluster.gifts

  santaBundle = buildDioramaSanta()
  dioramaRoot.add(santaBundle.group)

  elfBundle = buildDioramaElf()
  dioramaRoot.add(elfBundle.group)

  snowmanBundle = buildDioramaSnowman(snowMaps)
  dioramaRoot.add(snowmanBundle.group)

  scene.add(dioramaRoot)

  // Chỉ kiểm tra Raycaster trên lõi nón cây thông và 3 nhân vật để tránh quét 40.000 tam giác lá khi rê chuột
  interactiveTargets = [
    treeBundle.hitCone,
    santaBundle.group,
    elfBundle.group,
    snowmanBundle.group,
  ].filter(Boolean)

  // Dựng hệ thống tuyết 3D đa tầng, bụi sao vàng và pháo hoa tương tác
  particleSystem = buildSnowAndStardustSystem(bokehTex, glowTex, heartTex)
  scene.add(particleSystem.root)

  // Vòng sóng xung kích 3D ánh vàng lan rộng quanh cây thông khi nổ bùm
  shockwaveMat = new THREE.MeshBasicMaterial({
    color: 0xffd875,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
  shockwaveRing = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.045, 12, 48), shockwaveMat)
  shockwaveRing.rotation.x = Math.PI / 2
  shockwaveRing.position.set(0, 1.5, 0)
  shockwaveRing.visible = false
  scene.add(shockwaveRing)
}

function handleResize() {
  if (!renderer || !camera || !composer) return
  const width = window.innerWidth
  const height = window.innerHeight
  computeResponsiveCameraFraming(width, height)
  renderer.setSize(width, height)
  composer.setSize(width, height)
  if (bloomPass) {
    bloomPass.resolution.set(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5)))
  }
  if (!isUserDragging) {
    isResettingCamera = true
  }
}

function getRaycasterHitType(clientX, clientY) {
  if (!renderer || !camera || interactiveTargets.length === 0) return null
  const rect = renderer.domElement.getBoundingClientRect()
  pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1
  pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(pointerNdc, camera)
  const hits = raycaster.intersectObjects(interactiveTargets, true)
  for (let i = 0; i < hits.length; i++) {
    const t = hits[i].object?.userData?.interactType
    if (t) return { type: t, point: hits[i].point }
  }
  return null
}

function handlePointerDown(e) {
  pointerDownPos = { x: e.clientX, y: e.clientY }
}

function handlePointerMove(e) {
  if (isUserDragging) return
  const now = performance.now()
  if (now - lastHoverCheckMs < 55) return
  lastHoverCheckMs = now
  const hit = getRaycasterHitType(e.clientX, e.clientY)
  hoveredTarget.value = hit ? hit.type : null
}

function handlePointerUp(e) {
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y)
  if (dist > 7) return

  const hit = getRaycasterHitType(e.clientX, e.clientY)
  if (!hit) return

  if (hit.type === 'santa' || hit.type === 'elf' || hit.type === 'snowman') {
    triggerCharacterCheer(hit.type)
  } else if (hit.type === 'tree') {
    triggerTreeWishSurge()
  }
}

/**
 * Kích hoạt màn nhảy múa xoay vòng vui nhộn + bùng nổ trái tim & bụi sao vàng quanh Ông già Noel & Chú Lùn
 */
function triggerCharacterCheer(focus = 'both') {
  if (duoPhase === 'opening') {
    if (activeGift && particleSystem) {
      particleSystem.spawnBurst(activeGift.basePos.clone().add(new THREE.Vector3(0, activeGift.height * 0.75, 0)), 'character')
    }
    emit('character-interact')
    return
  }
  if (focus === 'santa' || focus === 'both' || focus === 'snowman') {
    santaCheer = 1.0
    if (santaBundle && particleSystem) {
      const origin = santaBundle.group.position.clone().add(new THREE.Vector3(0, 0.55, 0))
      particleSystem.spawnBurst(origin, 'character')
    }
  }
  if (focus === 'elf' || focus === 'both' || focus === 'snowman') {
    elfCheer = 1.0
    if (elfBundle && particleSystem) {
      const origin = elfBundle.group.position.clone().add(new THREE.Vector3(0, 0.48, 0))
      particleSystem.spawnBurst(origin, 'character')
    }
  }
  emit('character-interact')
}

/**
 * Quy đổi tâm cây thông 3D sang tọa độ màn hình 2D để pháo giấy nổ đúng tâm cây
 */
function getTreeScreenCenter() {
  if (!camera || !renderer) {
    return { x: window.innerWidth / 2, y: window.innerHeight * 0.46 }
  }
  const vec = new THREE.Vector3(0, 1.65, 0).project(camera)
  return {
    x: (vec.x * 0.5 + 0.5) * window.innerWidth,
    y: (-vec.y * 0.5 + 0.5) * window.innerHeight,
  }
}

/**
 * Kích hoạt chuỗi "nổ bùm" từ cây thông: nén lực -> nổ sóng xung kích 3D + 2D + rung nhẹ camera -> bung thiệp chúc
 */
function triggerTreeWishSurge() {
  if (boomExplodeTimer) clearTimeout(boomExplodeTimer)
  if (modalOpenTimer) clearTimeout(modalOpenTimer)

  // Nhịp 1 (0ms): Cây thông nén nhẹ lấy đà tích tụ ánh sáng
  boomCharge = 1.0

  // Nhịp 2 (130ms): NỔ BÙM! Sóng xung kích, rung camera, pháo hoa 3D & 2D tung ra
  boomExplodeTimer = window.setTimeout(() => {
    boomCharge = 0
    treeSurge = 1.0
    boomShake = 1.0
    shockwaveProgress = 0.01
    santaCheer = 1.0
    elfCheer = 1.0

    if (particleSystem) {
      particleSystem.spawnBurst(new THREE.Vector3(0, 1.65, 0.1), 'boom')
      particleSystem.spawnBurst(new THREE.Vector3(0, 2.95, 0), 'tree')
    }

    emit('tree-boom', getTreeScreenCenter())
  }, 130)

  // Nhịp 3 (580ms): Bật mở tấm thiệp chúc mừng ngay từ tâm vụ nổ
  modalOpenTimer = window.setTimeout(() => {
    emit('open-wish')
  }, 580)
}

/**
 * Đưa góc nhìn camera mượt mà trở về góc chính diện ban đầu
 */
function resetCamera() {
  isResettingCamera = true
  if (controls) {
    controls.autoRotate = false
  }
}

function updateAnimations(elapsed, dt) {
  // 1. Nhấp nháy 96 bóng đèn tiên và ngôi sao đỉnh cây + bừng sáng khi bấm cây thông
  if (treeSurge > 0) {
    treeSurge = Math.max(0, treeSurge - dt * 0.72)
  }
  const surgeBoost = Math.sin(treeSurge * Math.PI)

  if (treeBundle) {
    treeBundle.fairyLights.forEach((bulb) => {
      const base = bulb.baseIntensity ?? 1.25
      const twinkle = base + Math.sin(elapsed * bulb.speed + bulb.phase) * 0.16
      bulb.mat.emissiveIntensity = twinkle + surgeBoost * 0.65
    })

    const starPulse = 1 + Math.sin(elapsed * 2.4) * 0.04 + surgeBoost * 0.14
    treeBundle.starGroup.rotation.y = Math.sin(elapsed * 0.85) * 0.35
    treeBundle.starMat.emissiveIntensity = 0.52 + Math.sin(elapsed * 2.4) * 0.06 + surgeBoost * 0.65
    treeBundle.starHalo.scale.set(0.36 * starPulse, 0.36 * starPulse, 1)

    // Phản hồi scale khi nén lực trước khi nổ, bật bung khi nổ bùm, hoặc di chuột qua cây thông
    let targetTreeScale = hoveredTarget.value === 'tree' ? 1.018 : 1.0
    if (boomCharge > 0) {
      boomCharge = Math.max(0, boomCharge - dt * 6.5)
      targetTreeScale = 0.91
    } else if (surgeBoost > 0.05) {
      targetTreeScale = 1.0 + surgeBoost * 0.11
    }
    const s = THREE.MathUtils.lerp(treeBundle.treeGroup.scale.x, targetTreeScale, dt * 14)
    treeBundle.treeGroup.scale.setScalar(s)
  }

  // Vòng sóng xung kích 3D lan tỏa quanh thân cây khi nổ bùm
  if (shockwaveRing && shockwaveMat) {
    if (shockwaveProgress > 0) {
      shockwaveProgress += dt * 2.1
      if (shockwaveProgress >= 1) {
        shockwaveProgress = 0
        shockwaveRing.visible = false
        shockwaveMat.opacity = 0
      } else {
        shockwaveRing.visible = true
        const sc = 0.25 + shockwaveProgress * 3.8
        shockwaveRing.scale.set(sc, sc, sc)
        shockwaveMat.opacity = (1 - shockwaveProgress) * 0.9
      }
    }
  }

  if (starPointLight) {
    starPointLight.intensity = 0.42 + Math.sin(elapsed * 2.4) * 0.06 + surgeBoost * 1.8
  }
  if (midTreeLight) {
    midTreeLight.intensity = 1.2 + Math.sin(elapsed * 3.1 + 1.2) * 0.14 + surgeBoost * 2.2
  }
  if (bloomPass) {
    bloomPass.strength = 0.25 + surgeBoost * 0.34
  }

  // 2. Ông già Noel & Chú Lùn chạy đuổi vui nhộn: đủ 1 vòng (2π rad) thì cả hai dừng lại chính diện cùng mở hộp quà
  const chaseSpeed = 0.72 + Math.sin(elapsed * 0.9) * 0.14
  const santaR = 1.73
  const elfBaseR = 1.74 + Math.sin(elapsed * 2.4) * 0.04

  const lerpAngle = (a, b, t) => {
    const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI
    return a + diff * t
  }
  const smooth01 = (v) => {
    const c = Math.max(0, Math.min(1, v))
    return c * c * (3 - 2 * c)
  }

  // Không chờ hết vòng: vừa chạy một nhịp ngắn là chọn ngẫu nhiên hộp quà thật tiếp theo, cứ tới nơi là mở
  if (duoPhase === 'running' && santaCheer <= 0 && elfCheer <= 0 && giftItems.length > 0) {
    duoNextCooldown -= dt
    if (duoNextCooldown <= 0) {
      const pool = giftItems.map((_, idx) => idx).filter((idx) => idx !== lastOpenedGiftIdx)
      const chosenIdx = pool[Math.floor(Math.random() * pool.length)] ?? 0
      lastOpenedGiftIdx = chosenIdx
      activeGift = giftItems[chosenIdx]

      const refAngle = Math.max(elfOrbitAngle, santaOrbitAngle + MIN_CHAR_GAP)
      const targetElfRaw = activeGift.angle + MIN_CHAR_GAP * 0.5
      const k = Math.ceil((refAngle - targetElfRaw + 0.12) / (Math.PI * 2))
      duoElfStopAngle = targetElfRaw + k * Math.PI * 2
      duoSantaStopAngle = duoElfStopAngle - MIN_CHAR_GAP
      duoElfArrived = false
      duoSantaArrived = false
      duoPhase = 'approaching'
      activeGift.lidGroup.rotation.x = 0
      activeGift.glowCore.visible = false
      activeGift.glowCore.scale.setScalar(0.01)
    }
  }

  // Hộp quà được chọn khẽ rung nhẹ ra hiệu trong lúc hai nhân vật tiến lại gần
  if (activeGift && duoPhase === 'approaching') {
    activeGift.group.rotation.z = Math.sin(elapsed * 5.2) * 0.03
  }

  // Biến trạng thái mở quà đôi dùng chung cho cả Ông già Noel và Chú Lùn
  let duoBend = 0
  let duoDip = 0
  let duoArmReach = 0
  let duoCheerWave = 0
  let duoTurnK = 0
  let duoPhaseExit = false

  if (duoPhase === 'opening' && activeGift) {
    duoTimer += dt
    if (duoTimer < 0.85) {
      const k = smooth01(duoTimer / 0.85)
      duoBend = k * 0.44
      duoDip = -k * 0.06
      duoArmReach = k * 1.12
      activeGift.group.rotation.z = Math.sin(duoTimer * 26) * 0.075
    } else if (duoTimer < 1.7) {
      const k = smooth01((duoTimer - 0.85) / 0.85)
      if (!duoBursted && duoTimer >= 0.92) {
        duoBursted = true
        if (particleSystem) {
          particleSystem.spawnBurst(
            activeGift.basePos.clone().add(new THREE.Vector3(0, activeGift.height * 0.65, 0)),
            'character'
          )
        }
      }
      duoBend = (1 - k) * 0.44
      duoDip = -(1 - k) * 0.06
      duoArmReach = (1 - k) * 1.12
      duoCheerWave = k
      activeGift.group.rotation.z = 0
      activeGift.lidGroup.rotation.x = -k * 1.85
      activeGift.glowCore.visible = true
      activeGift.glowCore.scale.setScalar(activeGift.glowBaseR * (0.2 + k * 1.25))
    } else if (duoTimer < 2.85) {
      const waveT = duoTimer - 1.7
      duoDip = 0
      duoCheerWave = 1.0
      const pulse = 1.25 + Math.sin(waveT * 7) * 0.18
      activeGift.glowCore.scale.setScalar(activeGift.glowBaseR * pulse)
    } else if (duoTimer < DUO_OPEN_DURATION) {
      const k = smooth01((duoTimer - 2.85) / (DUO_OPEN_DURATION - 2.85))
      duoCheerWave = 1 - k
      duoTurnK = k
      duoPhaseExit = true
      activeGift.lidGroup.rotation.x = -(1 - k) * 1.85
      activeGift.glowCore.scale.setScalar(activeGift.glowBaseR * Math.max(0.05, (1 - k) * 1.25))
    } else {
      activeGift.group.rotation.z = 0
      activeGift.lidGroup.rotation.x = 0
      activeGift.glowCore.visible = false
      activeGift.glowCore.scale.setScalar(0.01)
      activeGift = null
      duoPhase = 'running'
      duoTimer = 0
      duoBursted = false
      duoNextCooldown = 0.65
      duoElfArrived = false
      duoSantaArrived = false
    }
  }

  // Cập nhật chuyển động cho Ông già Noel
  if (santaBundle) {
    const baseS = santaBundle.baseScale || 1.0
    santaBundle.sack.scale.set(0.95, 1.18, 0.85)

    if (santaCheer > 0) {
      const maxSanta = elfOrbitAngle - MIN_CHAR_GAP
      santaOrbitAngle = Math.min(santaOrbitAngle + dt * (chaseSpeed * 0.45), maxSanta)
      const sx = Math.cos(santaOrbitAngle) * santaR
      const sz = Math.sin(santaOrbitAngle) * santaR
      const groundY = getSnowHeight(sx, sz) + 0.015
      const tangentRot = Math.atan2(-Math.sin(santaOrbitAngle), Math.cos(santaOrbitAngle))

      santaCheer = Math.max(0, santaCheer - dt * 0.92)
      const p = 1 - santaCheer
      santaBundle.group.position.set(sx, groundY, sz)
      santaBundle.group.rotation.set(0, tangentRot + p * Math.PI * 2, 0, 'YXZ')
      santaBundle.leftArm.rotation.set(0, 0, 1.85 + Math.sin(elapsed * 18) * 0.45)
      santaBundle.rightArm.rotation.set(-1.2 + Math.sin(elapsed * 18) * 0.25, 0, -0.14)
      santaBundle.leftLeg.rotation.x = Math.sin(p * Math.PI * 2) * 0.45
      santaBundle.rightLeg.rotation.x = -Math.sin(p * Math.PI * 2) * 0.45
      santaBundle.headGroup.rotation.x = 0
    } else if (duoPhase === 'opening') {
      const sx = Math.cos(duoSantaStopAngle) * santaR
      const sz = Math.sin(duoSantaStopAngle) * santaR
      const groundY = getSnowHeight(sx, sz) + 0.015
      const faceGiftRot = activeGift
        ? Math.atan2(activeGift.basePos.x - sx, activeGift.basePos.z - sz)
        : Math.atan2(-sx, -sz)
      const tangentRot = Math.atan2(-Math.sin(duoSantaStopAngle), Math.cos(duoSantaStopAngle))
      const rotY = duoPhaseExit ? lerpAngle(faceGiftRot, tangentRot, duoTurnK) : faceGiftRot

      santaBundle.group.position.set(sx, groundY + duoDip, sz)
      santaBundle.group.rotation.set(duoBend, rotY, 0, 'YXZ')
      santaBundle.leftLeg.rotation.x = 0
      santaBundle.rightLeg.rotation.x = 0
      santaBundle.leftArm.rotation.set(
        -duoArmReach - duoCheerWave * 0.3,
        0,
        0.35 + duoCheerWave * (1.45 + Math.sin(elapsed * 14) * 0.28)
      )
      santaBundle.rightArm.rotation.set(-0.78 - duoArmReach * 0.35, 0, -0.14)
      santaBundle.headGroup.rotation.x = duoBend * 0.4 - duoCheerWave * 0.14
    } else if (duoPhase === 'approaching' && duoSantaArrived) {
      const sx = Math.cos(duoSantaStopAngle) * santaR
      const sz = Math.sin(duoSantaStopAngle) * santaR
      const groundY = getSnowHeight(sx, sz) + 0.015
      const faceGiftRot = activeGift
        ? Math.atan2(activeGift.basePos.x - sx, activeGift.basePos.z - sz)
        : Math.atan2(-sx, -sz)
      santaBundle.group.position.set(sx, groundY, sz)
      santaBundle.group.rotation.set(0, faceGiftRot, 0, 'YXZ')
      santaBundle.leftLeg.rotation.x = 0
      santaBundle.rightLeg.rotation.x = 0
      santaBundle.leftArm.rotation.set(0, 0, 0.35 + Math.sin(elapsed * 5) * 0.12)
      santaBundle.rightArm.rotation.set(-0.78, 0, -0.14)
      santaBundle.headGroup.rotation.x = 0.12
    } else {
      const maxSantaAngle = elfOrbitAngle - MIN_CHAR_GAP
      let santaRunSpeed = chaseSpeed
      if (duoPhase === 'approaching') {
        const rem = duoSantaStopAngle - santaOrbitAngle
        if (rem <= 0.06) {
          santaOrbitAngle = Math.min(duoSantaStopAngle, maxSantaAngle)
          duoSantaArrived = true
          santaRunSpeed = 0
        } else {
          // Chạy đều theo tốc độ Chú Lùn, chỉ tiến vào sát khi khoảng cách đủ rộng (không bao giờ vượt mặt)
          const rawSpeed = Math.min(1.06, Math.max(chaseSpeed * 0.85, rem * 1.4))
          const nextSanta = Math.min(duoSantaStopAngle, santaOrbitAngle + dt * rawSpeed)
          santaOrbitAngle = Math.min(nextSanta, maxSantaAngle)
        }
      } else {
        const targetSantaAngle = elfOrbitAngle - (0.82 + Math.sin(elapsed * 1.1) * 0.12)
        const gap = targetSantaAngle - santaOrbitAngle
        santaRunSpeed = THREE.MathUtils.clamp(chaseSpeed + gap * 0.55, chaseSpeed * 0.55, 1.06)
        santaOrbitAngle = Math.min(santaOrbitAngle + dt * santaRunSpeed, maxSantaAngle)
      }

      const sx = Math.cos(santaOrbitAngle) * santaR
      const sz = Math.sin(santaOrbitAngle) * santaR
      const groundY = getSnowHeight(sx, sz) + 0.015
      const tangentRot = Math.atan2(-Math.sin(santaOrbitAngle), Math.cos(santaOrbitAngle))

      const stride = elapsed * 10.2
      santaBundle.group.position.set(sx, groundY, sz)
      santaBundle.group.rotation.set(0, tangentRot, 0, 'YXZ')
      santaBundle.leftLeg.rotation.x = Math.sin(stride) * 0.62
      santaBundle.rightLeg.rotation.x = -Math.sin(stride) * 0.62
      santaBundle.leftArm.rotation.x = -Math.sin(stride) * 0.5
      santaBundle.leftArm.rotation.z = 0.35 + Math.sin(stride * 0.5) * 0.15
      santaBundle.rightArm.rotation.x = -0.88 + Math.sin(stride) * 0.12
      santaBundle.rightArm.rotation.z = -0.14
      santaBundle.headGroup.rotation.x = 0
    }
    santaBundle.headGroup.rotation.z = Math.sin(elapsed * 5.1) * 0.06
    santaBundle.hatPivot.rotation.z = Math.sin(elapsed * 5.1) * 0.09

    const targetSantaScale = hoveredTarget.value === 'santa' ? baseS * 1.07 : baseS
    const ss = THREE.MathUtils.lerp(santaBundle.group.scale.x, targetSantaScale, dt * 8)
    santaBundle.group.scale.setScalar(ss)
  }

  // Cập nhật chuyển động cho Chú Lùn
  if (elfBundle) {
    if (elfCheer > 0) {
      elfOrbitAngle += dt * (chaseSpeed * 0.45)
      const ex = Math.cos(elfOrbitAngle) * elfBaseR
      const ez = Math.sin(elfOrbitAngle) * elfBaseR
      const groundY = getSnowHeight(ex, ez) + 0.01
      const tangentRot = Math.atan2(-Math.sin(elfOrbitAngle), Math.cos(elfOrbitAngle))

      elfCheer = Math.max(0, elfCheer - dt * 0.96)
      const p = 1 - elfCheer
      elfBundle.group.position.set(ex, groundY, ez)
      elfBundle.group.rotation.set(0, tangentRot - p * Math.PI * 2, 0, 'YXZ')
      elfBundle.leftArm.rotation.set(0, 0, 1.9 + Math.sin(elapsed * 20) * 0.45)
      elfBundle.leftLeg.rotation.x = Math.sin(p * Math.PI * 2) * 0.52
      elfBundle.rightLeg.rotation.x = -Math.sin(p * Math.PI * 2) * 0.52
      elfBundle.headGroup.rotation.x = 0
    } else if (duoPhase === 'opening') {
      const ex = Math.cos(duoElfStopAngle) * elfBaseR
      const ez = Math.sin(duoElfStopAngle) * elfBaseR
      const groundY = getSnowHeight(ex, ez) + 0.01
      const faceGiftRot = activeGift
        ? Math.atan2(activeGift.basePos.x - ex, activeGift.basePos.z - ez)
        : Math.atan2(-ex, -ez)
      const tangentRot = Math.atan2(-Math.sin(duoElfStopAngle), Math.cos(duoElfStopAngle))
      const rotY = duoPhaseExit ? lerpAngle(faceGiftRot, tangentRot, duoTurnK) : faceGiftRot

      elfBundle.group.position.set(ex, groundY + duoDip, ez)
      elfBundle.group.rotation.set(duoBend, rotY, 0, 'YXZ')
      elfBundle.leftLeg.rotation.x = 0
      elfBundle.rightLeg.rotation.x = 0
      elfBundle.leftArm.rotation.set(
        -duoArmReach - duoCheerWave * 0.25,
        0,
        0.42 + duoCheerWave * (1.42 + Math.sin(elapsed * 15) * 0.3)
      )
      elfBundle.rightArm.rotation.set(-0.68 - duoArmReach * 0.38, 0, 0)
      elfBundle.headGroup.rotation.x = duoBend * 0.4 - duoCheerWave * 0.14
      elfBundle.headGroup.rotation.y = 0
    } else if (duoPhase === 'approaching' && duoElfArrived) {
      const ex = Math.cos(duoElfStopAngle) * elfBaseR
      const ez = Math.sin(duoElfStopAngle) * elfBaseR
      const groundY = getSnowHeight(ex, ez) + 0.01
      const faceGiftRot = activeGift
        ? Math.atan2(activeGift.basePos.x - ex, activeGift.basePos.z - ez)
        : Math.atan2(-ex, -ez)
      elfBundle.group.position.set(ex, groundY, ez)
      elfBundle.group.rotation.set(0, faceGiftRot, 0, 'YXZ')
      elfBundle.leftLeg.rotation.x = 0
      elfBundle.rightLeg.rotation.x = 0
      elfBundle.leftArm.rotation.set(0, 0, 0.42 + Math.sin(elapsed * 5.8) * 0.16)
      elfBundle.rightArm.rotation.set(-0.68, 0, 0)
      elfBundle.headGroup.rotation.x = 0.1
      elfBundle.headGroup.rotation.y = Math.sin(elapsed * 2.5) * 0.22
    } else {
      if (duoPhase === 'approaching') {
        const rem = duoElfStopAngle - elfOrbitAngle
        if (rem <= 0.06) {
          elfOrbitAngle = duoElfStopAngle
          duoElfArrived = true
        } else {
          elfOrbitAngle = Math.min(duoElfStopAngle, elfOrbitAngle + dt * chaseSpeed)
        }
      } else {
        elfOrbitAngle += dt * chaseSpeed
      }

      const ex = Math.cos(elfOrbitAngle) * elfBaseR
      const ez = Math.sin(elfOrbitAngle) * elfBaseR
      const groundY = getSnowHeight(ex, ez) + 0.01
      const tangentRot = Math.atan2(-Math.sin(elfOrbitAngle), Math.cos(elfOrbitAngle))

      const stride = elapsed * 11.8
      elfBundle.group.position.set(ex, groundY, ez)
      elfBundle.group.rotation.set(0, tangentRot, 0, 'YXZ')
      elfBundle.leftLeg.rotation.x = Math.sin(stride) * 0.72
      elfBundle.rightLeg.rotation.x = -Math.sin(stride) * 0.72
      elfBundle.leftArm.rotation.x = -Math.sin(stride) * 0.58
      elfBundle.leftArm.rotation.z = 0.42
      elfBundle.rightArm.rotation.x = -0.68 + Math.sin(stride) * 0.18
      elfBundle.headGroup.rotation.x = 0
      elfBundle.headGroup.rotation.y = Math.sin(elapsed * 2.1) * 0.42
    }

    // Chú Lùn chuyển động mũ tinh nghịch
    elfBundle.hatPivot.rotation.z = Math.sin(elapsed * 5.9) * 0.1

    const baseE = elfBundle.baseScale || 1.0
    const targetElfScale = hoveredTarget.value === 'elf' ? baseE * 1.08 : baseE
    const es = THREE.MathUtils.lerp(elfBundle.group.scale.x, targetElfScale, dt * 8)
    elfBundle.group.scale.setScalar(es)

    // Khóa an toàn: nếu đang chờ/chạy và Chú Lùn lùi sát Ông già Noel khi nhảy ăn mừng thì đẩy nhẹ giữ đúng khoảng cách
    if (duoPhase !== 'opening' && elfOrbitAngle < santaOrbitAngle + MIN_CHAR_GAP) {
      elfOrbitAngle = santaOrbitAngle + MIN_CHAR_GAP
    }

    // Đảm bảo khi cả hai đều tới vị trí thì lập tức chuyển sang mở quà chung
    if (duoPhase === 'approaching' && duoElfArrived && duoSantaArrived) {
      duoPhase = 'opening'
      duoTimer = 0
      duoBursted = false
    }
  }

  // 4. Người tuyết đứng im vững vàng trên mỏm tuyết bên phải
  if (snowmanBundle) {
    snowmanBundle.leftArm.rotation.z = 0
    snowmanBundle.rightArm.rotation.z = 0
    const targetSmScale = hoveredTarget.value === 'snowman' ? 1.06 : 1.0
    const sms = THREE.MathUtils.lerp(snowmanBundle.group.scale.x, targetSmScale, dt * 8)
    snowmanBundle.group.scale.setScalar(sms)
  }

  // 5. Cập nhật tuyết 3D, bụi sao vàng và hiệu ứng bùng nổ
  if (particleSystem) {
    particleSystem.update(elapsed, dt, props.snowActive)
  }

  // 6. Đưa camera mượt về góc mặc định khi bấm nút đặt lại
  if (isResettingCamera && camera && controls) {
    camera.position.lerp(heroCameraPos, Math.min(1, dt * 5.2))
    controls.target.lerp(heroTargetPos, Math.min(1, dt * 5.2))
    if (
      camera.position.distanceTo(heroCameraPos) < 0.04 &&
      controls.target.distanceTo(heroTargetPos) < 0.03
    ) {
      isResettingCamera = false
    }
  }
}

let prevTime = performance.now()
function animate(nowMs) {
  animFrameId = window.requestAnimationFrame(animate)
  const dt = Math.min((nowMs - prevTime) / 1000, 0.05)
  prevTime = nowMs
  const elapsed = nowMs / 1000

  updateAnimations(elapsed, dt)

  if (controls) {
    controls.update()
  }

  // Rung nhẹ camera theo nhịp vụ nổ rồi tắt dần tự nhiên
  if (boomShake > 0.005 && camera) {
    boomShake = Math.max(0, boomShake - dt * 2.6)
    const amp = boomShake * boomShake * 0.12
    const sx = (Math.random() - 0.5) * amp
    const sy = (Math.random() - 0.5) * amp
    camera.position.x += sx
    camera.position.y += sy
    if (composer) composer.render()
    camera.position.x -= sx
    camera.position.y -= sy
  } else if (composer) {
    composer.render()
  }
}

onMounted(() => {
  initScene()
  window.addEventListener('resize', handleResize)
  prevTime = performance.now()
  animFrameId = window.requestAnimationFrame(animate)
})

onUnmounted(() => {
  if (animFrameId) window.cancelAnimationFrame(animFrameId)
  if (boomExplodeTimer) clearTimeout(boomExplodeTimer)
  if (modalOpenTimer) clearTimeout(modalOpenTimer)
  window.removeEventListener('resize', handleResize)

  if (controls) controls.dispose()
  if (envRenderTarget) envRenderTarget.dispose()
  disposableTextures.forEach((tex) => tex.dispose())

  if (scene) {
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose()
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
        else obj.material.dispose()
      }
    })
  }
  if (composer) composer.dispose()
  if (renderer) {
    renderer.dispose()
    renderer.domElement?.remove()
  }
})

defineExpose({
  resetCamera,
  triggerCharacterCheer,
  triggerTreeWishSurge,
})
</script>

<template>
  <!-- Sân khấu WebGL 3D toàn màn hình tràn viền 100% -->
  <div
    ref="canvasContainerRef"
    @pointerdown="handlePointerDown"
    @pointermove="handlePointerMove"
    @pointerup="handlePointerUp"
    class="fixed inset-0 z-0 w-full h-dvh touch-none select-none"
    :class="hoveredTarget ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'"
  />
</template>
