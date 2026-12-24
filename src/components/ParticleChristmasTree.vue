<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import {
  createSoftGlowTexture,
  createCrystalSnowflakeTexture,
  createSkyBackdropTexture,
  createPhotoCardTexture,
  buildTreeTargetBuffers,
  sampleTextToParticles,
  buildHeartTargetBuffers,
  buildEnvelopeTargetBuffers,
  buildWaveBandTargetBuffers,
  createMorphParticlesMaterial,
  buildStardustGroundDome,
  buildAuroraEnvironment,
  buildPinkRibbonBowTopper,
  buildGoldenStarTopper,
  buildSpiralRibbonCurve,
} from '../utils/particleTreeHelpers.js'

/**
 * ============================================================================
 * CẤU HÌNH TRUNG TÂM CHO CÂY THÔNG HẠT 3D & HỆ THỐNG BIẾN HÌNH (DỄ TÙY BIẾN)
 * ============================================================================
 */
const TREE_CONFIG = {
  // 'rose_stardust' (bụi sao đêm hồng-trắng & nơ hồng 3D) | 'aurora' (cực quang xanh & đồi low-poly & sao vàng)
  theme: 'rose_stardust',
  wishes: [
    'Mong mọi điều ước của bạn sẽ thành hiện thực ✨',
    'Năm mới an khang, vạn sự như ý ✨',
    'Chúc bạn một mùa Giáng Sinh thật ấm áp bên người thương ✨',
    'Chúc mọi dự định sắp tới của bạn đều thật suôn sẻ ✨',
  ],
  letterTitle: 'MERRY CHRISTMAS',
  letterBody:
    'Chúc bạn một mùa Giáng Sinh thật ấm áp và tràn đầy niềm vui!\n\nMong rằng những ngày cuối năm này sẽ mang đến cho bạn thật nhiều khoảnh khắc bình yên bên gia đình và những người thân thiết.\n\nCảm ơn bạn vì đã luôn đồng hành suốt một năm qua. Chúc năm mới an khang, sức khỏe và thật nhiều may mắn!\n\nMerry Christmas! 🎄',
  morphPhrases: [
    'Giáng Sinh an lành nhé!',
    'Mọi ước mơ đều trở thành hiện thực.',
    'Một năm mới đầy năng lượng và may mắn',
  ],
  // Có thể thay bằng danh sách URL ảnh thật ('https://...' hoặc '/photos/1.jpg'); để trống dùng thẻ minh họa Giáng Sinh tích hợp
  photoUrls: ['', '', '', '', '', '', ''],
  particleCount: {
    desktop: 6500,
    mobile: 3500,
  },
}

// Hằng số tùy chỉnh tiêu đề thư pháp 2 tầng "Merry / Christmas" trên thân cây
const titleLine1 = 'Merry'
const titleLine2 = 'Christmas'
const titleDelayMs = 300
const shimmerIntervalMs = 4500
const LINE1_DASH = 440
const LINE2_DASH = 560

const props = defineProps({
  isMusicPlaying: {
    type: Boolean,
    default: false,
  },
  paused: {
    type: Boolean,
    default: false,
  },
  recipientName: {
    type: String,
    default: '',
  },
  customMessage: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['toggle-music', 'open-handwritten-letter', 'first-interaction'])

// ============================================================================
// TRẠNG THÁI GIAO DIỆN & MÁY TRẠNG THÁI BIẾN HÌNH ('tree' | 'text' | 'heart')
// ============================================================================
const containerRef = ref(null)
const activeTheme = ref(TREE_CONFIG.theme)
const morphMode = ref('tree') // 'tree' | 'text' | 'heart'
const hoveredInteractable = ref(false)
const activeWishIndex = ref(0)
const previewPhotoCard = ref(null)
const introPlaying = ref(true)

// Trạng thái tiêu đề thư pháp 2 tầng "Merry / Christmas" & tiến độ viết nét từng dòng
const showMerryTitle = ref(false)
const titleLine1Stroke = ref(0)
const titleLine1Fill = ref(0)
const titleLine2Stroke = ref(0)
const titleLine2Fill = ref(0)
const titleIdleActive = ref(false)
const titleSparkleCanvasRef = ref(null)
const titleLine1Ref = ref(null)
const titleLine2Ref = ref(null)

const isMerryTitleVisible = computed(
  () =>
    showMerryTitle.value &&
    morphMode.value === 'tree' &&
    !previewPhotoCard.value
)

const line1StrokeStyle = computed(() => ({
  strokeDasharray: LINE1_DASH,
  strokeDashoffset: LINE1_DASH * (1 - titleLine1Stroke.value),
  strokeOpacity: Math.max(0.22, 1 - titleLine1Fill.value * 0.78) * (titleLine1Stroke.value > 0.01 ? 1 : 0),
}))

const line1FillStyle = computed(() => ({
  fillOpacity: titleLine1Fill.value,
}))

const line2StrokeStyle = computed(() => ({
  strokeDasharray: LINE2_DASH,
  strokeDashoffset: LINE2_DASH * (1 - titleLine2Stroke.value),
  strokeOpacity: Math.max(0.22, 1 - titleLine2Fill.value * 0.78) * (titleLine2Stroke.value > 0.01 ? 1 : 0),
}))

const line2FillStyle = computed(() => ({
  fillOpacity: titleLine2Fill.value,
}))

const titleShimmerStyle = computed(() => ({
  '--shimmer-duration': `${shimmerIntervalMs}ms`,
}))

const currentWishText = computed(() => TREE_CONFIG.wishes[activeWishIndex.value % TREE_CONFIG.wishes.length])

function cycleWish() {
  emit('first-interaction')
  activeWishIndex.value = (activeWishIndex.value + 1) % TREE_CONFIG.wishes.length
}

// Biến lưu tài nguyên Three.js & vòng đời
let renderer = null
let scene = null
let camera = null
let controls = null
let composer = null
let bloomPass = null
let animFrameId = null
let isMobileViewport = false
let particleCount = TREE_CONFIG.particleCount.desktop

// Các nhóm đối tượng chính trong cảnh
let morphPoints = null
let morphGeo = null
let morphMat = null
let treeExtrasGroup = null
let hitConeMesh = null
let groundDomeBundle = null
let auroraBundle = null
let pinkBowBundle = null
let goldStarBundle = null

// Nhóm hiệu ứng intro triệu hồi (0–6.5s)
let introCometSprite = null
let introRippleMesh = null
let introRippleMat = null
let spiralRibbonMesh = null
let spiralRibbonGeo = null
let spiralRibbonMat = null
let spiralHeadSprite = null
let spiralCurve = null
let ornamentPoints = null
let ornamentGeo = null
let ornamentHeights = null

// Bầu trời sao, tuyết rơi, pháo hoa nền xa & vòng ảnh quanh trái tim 3D
let bgStarsPoints = null
let snowDotsPoints = null
let snowDotsData = null
let spinSnowflakes = []
let fireworkBursts = []
let nextFireworkAt = 1.8
let heartOrbitGroup = null
let heartOrbitCards = []

// Bộ nhớ đệm vị trí/màu mục tiêu để biến hình mượt trên cùng 1 tập hạt
let livePositions = null
let liveColors = null
let startPositions = null
let startColors = null
let targetPositions = null
let targetColors = null
let treePositions = null
let treeColors = null
let treeHeights = null
let wavePositions = null
let heartPositions = null
let heartColors = null
let envelopePositions = null
let envelopeColors = null
let explodeSnapshotPos = null
let explodeOffsets = null
let textPhraseBuffers = []

// Tài nguyên cần dọn dẹp sạch trong onUnmounted
const disposableTextures = []
const disposableMaterials = []
const disposableGeometries = []
const activeTimers = new Set()
let photoCardTextures = []

// Trạng thái hoạt ảnh thời gian thực
let introElapsed = 0
const INTRO_DURATION = 6.4
const TREE_SCALE = 1.12
let clickPulseTime = -1
let pendingLetterOpen = false
let letterMorphElapsed = 0
const LETTER_MORPH_DURATION = 2.18
let autoFlowActive = !props.paused
let explodeOriginY = 2.35
let titleTriggeredForIntro = false
let titleSparkleRafId = null
let titleRevealStartMs = 0
let titleLastFrameMs = 0
let titleSparkles = []
let morphProgress = 1
let morphDuration = 1.45
let morphSwirlAmp = 0.65
let textPhraseIdx = 0
let pointerDownXY = { x: 0, y: 0 }
const raycaster = new THREE.Raycaster()
const pointerNdc = new THREE.Vector2()

function scheduleTimer(fn, delayMs) {
  const id = window.setTimeout(() => {
    activeTimers.delete(id)
    fn()
  }, delayMs)
  activeTimers.add(id)
  return id
}

function clearMorphTimers() {
  activeTimers.forEach((id) => clearTimeout(id))
  activeTimers.clear()
  pendingLetterOpen = false
}

// ============================================================================
// HIỆU ỨNG HIỆN NÉT THƯ PHÁP "MERRY CHRISTMAS" + DẢI BỤI SAO 2D CANVAS (~2.4s)
// ============================================================================
function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
}

function resizeTitleSparkleCanvas() {
  const c = titleSparkleCanvasRef.value
  if (!c) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = window.innerWidth
  const h = window.innerHeight
  c.width = Math.floor(w * dpr)
  c.height = Math.floor(h * dpr)
  c.style.width = `${w}px`
  c.style.height = `${h}px`
  const ctx = c.getContext('2d')
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function stopTitleSparkleAnim(clearCanvas = true) {
  if (titleSparkleRafId) {
    cancelAnimationFrame(titleSparkleRafId)
    titleSparkleRafId = null
  }
  titleSparkles = []
  if (clearCanvas && titleSparkleCanvasRef.value) {
    const ctx = titleSparkleCanvasRef.value.getContext('2d')
    if (ctx) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
  }
}

function projectTreeTopToScreen() {
  if (!camera || !renderer) {
    return { x: window.innerWidth / 2, y: window.innerHeight * 0.14 }
  }
  const v = new THREE.Vector3(0, 4.95 * TREE_SCALE, 0).project(camera)
  return {
    x: (v.x * 0.5 + 0.5) * window.innerWidth,
    y: (-v.y * 0.5 + 0.5) * window.innerHeight,
  }
}

function drawFourPointSpark(ctx, x, y, r, color, alpha) {
  ctx.save()
  ctx.translate(x, y)
  ctx.globalAlpha = Math.max(0, alpha)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(0, -r)
  ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0)
  ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r)
  ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0)
  ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function setTitleInstantVisible() {
  titleLine1Stroke.value = 1
  titleLine1Fill.value = 1
  titleLine2Stroke.value = 1
  titleLine2Fill.value = 1
  titleIdleActive.value = true
}

function resetTitleStrokeState() {
  titleLine1Stroke.value = 0
  titleLine1Fill.value = 0
  titleLine2Stroke.value = 0
  titleLine2Fill.value = 0
  titleIdleActive.value = false
}

function startMerryTitleReveal() {
  stopTitleSparkleAnim(true)
  showMerryTitle.value = true

  if (prefersReducedMotion()) {
    setTitleInstantVisible()
    return
  }

  resetTitleStrokeState()
  titleRevealStartMs = performance.now()
  titleLastFrameMs = titleRevealStartMs
  resizeTitleSparkleCanvas()

  const palette =
    activeTheme.value === 'aurora'
      ? ['#ffffff', '#ccf3ff', '#ffe8a8']
      : ['#ffffff', '#ffe0ee', '#f6a8cc', '#fff1d4']

  // Nhịp 1 (0–0.32s): Vài tia sao hồng & trắng bay nhẹ từ trên đỉnh nơ lên vùng tiêu đề "Merry / Christmas"
  const topPt = projectTreeTopToScreen()
  const rect1 = titleLine1Ref.value?.getBoundingClientRect()
  const targetY = rect1 ? rect1.top + rect1.height * 0.5 : window.innerHeight * 0.1
  for (let i = 0; i < 20; i++) {
    const spreadX = (Math.random() - 0.5) * 120
    const riseDist = Math.max(36, topPt.y - targetY)
    titleSparkles.push({
      x: topPt.x + spreadX * 0.45,
      y: topPt.y - 6 + (Math.random() - 0.5) * 16,
      vx: spreadX * 0.55,
      vy: -(riseDist / 0.52) * (0.65 + Math.random() * 0.5),
      gravity: 58,
      size: 2.0 + Math.random() * 3.0,
      color: palette[i % palette.length],
      life: -Math.random() * 0.16,
      maxLife: 0.58 + Math.random() * 0.32,
      twinklePhase: Math.random() * Math.PI * 2,
    })
  }

  const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
  const easeOut = (t) => 1 - Math.pow(1 - t, 3)
  let lastEdgeSpawnMs = 0

  const spawnLineTrail = (el, progress, now) => {
    if (!el || !isMerryTitleVisible.value || now - lastEdgeSpawnMs < 32) return
    lastEdgeSpawnMs = now
    const rect = el.getBoundingClientRect()
    if (rect.width < 10) return
    const edgeX = rect.left + rect.width * progress
    for (let s = 0; s < 2; s++) {
      titleSparkles.push({
        x: edgeX + (Math.random() - 0.5) * 14,
        y: rect.top + rect.height * (0.28 + Math.random() * 0.44),
        vx: (Math.random() - 0.5) * 24 - 6,
        vy: -10 + Math.random() * 20,
        gravity: 42,
        size: 1.8 + Math.random() * 3.2,
        color: palette[Math.floor(Math.random() * palette.length)],
        life: 0,
        maxLife: 0.5 + Math.random() * 0.38,
        twinklePhase: Math.random() * Math.PI * 2,
      })
    }
  }

  const tickTitle = (now) => {
    const elapsedSec = (now - titleRevealStartMs) / 1000
    const dt = Math.min((now - titleLastFrameMs) / 1000, 0.05)
    titleLastFrameMs = now

    // Viết 1 hàng ngang "Merry Christmas": vẽ nét viền 0.22–2.05s, đổ đầy mực phát sáng 1.50–2.35s
    const l2s = THREE.MathUtils.clamp((elapsedSec - 0.22) / 1.83, 0, 1)
    const l2f = THREE.MathUtils.clamp((elapsedSec - 1.5) / 0.85, 0, 1)
    titleLine2Stroke.value = easeInOut(l2s)
    titleLine2Fill.value = easeOut(l2f)
    if (l2s > 0.02 && l2s < 0.96) {
      spawnLineTrail(titleLine1Ref.value, titleLine2Stroke.value, now)
    }

    if (l2f >= 1 && !titleIdleActive.value) {
      titleIdleActive.value = true
      if (autoFlowActive && !props.paused && morphMode.value === 'tree' && !previewPhotoCard.value && !pendingLetterOpen) {
        scheduleTimer(() => {
          if (autoFlowActive && !props.paused && morphMode.value === 'tree' && !previewPhotoCard.value && !pendingLetterOpen) {
            setMorphMode('text', true)
          }
        }, 5000)
      }
    }

    // Vẽ toàn bộ hạt bụi sao của tiêu đề lên canvas 2D
    const canvas = titleSparkleCanvasRef.value
    const ctx = canvas ? canvas.getContext('2d') : null
    if (ctx) {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight)
      for (let i = titleSparkles.length - 1; i >= 0; i--) {
        const sp = titleSparkles[i]
        sp.life += dt
        if (sp.life < 0) continue
        if (sp.life >= sp.maxLife) {
          titleSparkles.splice(i, 1)
          continue
        }
        sp.vy += sp.gravity * dt
        sp.x += sp.vx * dt
        sp.y += sp.vy * dt
        const k = sp.life / sp.maxLife
        const tw = 0.65 + 0.35 * Math.sin(now * 0.018 + sp.twinklePhase)
        const alpha = (k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8) * tw * 0.92
        drawFourPointSpark(ctx, sp.x, sp.y, sp.size * (1 - k * 0.35), sp.color, alpha)
      }
    }

    if (elapsedSec < 3.15 || titleSparkles.length > 0) {
      titleSparkleRafId = requestAnimationFrame(tickTitle)
    } else {
      titleSparkleRafId = null
    }
  }

  titleSparkleRafId = requestAnimationFrame(tickTitle)
}

// ============================================================================
// ĐỊNH KHUNG CAMERA RESPONSIVE CHO DESKTOP & DI ĐỘNG (CHỪA KHOẢNG TRỜI ĐẸP PHÍA TRÊN NƠ)
// ============================================================================
function updateResponsiveCamera(width, height) {
  if (!camera) return
  const aspect = width / Math.max(height, 1)
  if (aspect >= 1.25) {
    camera.fov = 42
    camera.position.set(0, 3.25, 11.2)
  } else if (aspect >= 0.85) {
    camera.fov = 46
    camera.position.set(0, 3.35, 12.2)
  } else {
    camera.fov = 50
    const dist = Math.min(15.2, Math.max(12.8, 7.1 / Math.max(aspect, 0.44)))
    camera.position.set(0, 3.45, dist)
  }
  camera.aspect = aspect
  camera.updateProjectionMatrix()
}

// ============================================================================
// TÍNH LẠI BỘ ĐỆM HÌNH HỌC MỤC TIÊU (CÂY THÔNG, DẢI SÓNG, CHỮ TIẾNG VIỆT, TRÁI TIM 3D)
// ============================================================================
function getSafeTextWorldWidth() {
  if (!camera) return isMobileViewport ? 4.35 : 7.4
  const dist = Math.hypot(camera.position.x, camera.position.y - 2.95, camera.position.z)
  const vFovRad = THREE.MathUtils.degToRad(camera.fov)
  const visibleHeight = 2 * dist * Math.tan(vFovRad / 2)
  const visibleWidth = visibleHeight * camera.aspect
  // Chừa lề an toàn 18% hai bên để chữ tiếng Việt không bao giờ chạm hay bị cắt mép
  return Math.max(2.6, Math.min(7.6, visibleWidth * 0.82))
}

function rebuildTextPhraseBuffers(theme = activeTheme.value) {
  const safeW = getSafeTextWorldWidth()
  textPhraseBuffers = TREE_CONFIG.morphPhrases.map((phrase) =>
    sampleTextToParticles(phrase, particleCount, isMobileViewport, theme, safeW)
  )
}

function rebuildTargetBuffers(theme) {
  const treeData = buildTreeTargetBuffers(particleCount, theme)
  treePositions = treeData.positions
  treeColors = treeData.colors
  treeHeights = treeData.heights
  wavePositions = buildWaveBandTargetBuffers(particleCount, isMobileViewport)

  const heartData = buildHeartTargetBuffers(particleCount, theme)
  heartPositions = heartData.positions
  heartColors = heartData.colors

  const envData = buildEnvelopeTargetBuffers(particleCount, theme)
  envelopePositions = envData.positions
  envelopeColors = envData.colors

  rebuildTextPhraseBuffers(theme)

  if (morphGeo && morphGeo.attributes.aHeight) {
    morphGeo.attributes.aHeight.array.set(treeHeights)
    morphGeo.attributes.aHeight.needsUpdate = true
  }
}

function beginMorphTransition(nextPos, nextCol, duration = 1.45, swirl = 0.72) {
  startPositions.set(livePositions)
  startColors.set(liveColors)
  targetPositions.set(nextPos)
  targetColors.set(nextCol)
  morphDuration = duration
  morphSwirlAmp = swirl
  morphProgress = 0
}

// ============================================================================
// CHUYỂN TRẠNG THÁI BIẾN HÌNH ('tree' | 'text' | 'heart')
// ============================================================================
function setMorphMode(mode, isAuto = false) {
  clearMorphTimers()
  if (mode === 'tree' || (mode === 'heart' && !isAuto)) {
    autoFlowActive = false
  }
  morphMode.value = mode
  introPlaying.value = false
  introElapsed = INTRO_DURATION

  if (introCometSprite) introCometSprite.visible = false
  if (introRippleMesh) introRippleMesh.visible = false
  if (spiralHeadSprite) spiralHeadSprite.visible = false

  if (mode === 'tree') {
    previewPhotoCard.value = null
    showMerryTitle.value = true
    setTitleInstantVisible()
    if (treeExtrasGroup) treeExtrasGroup.visible = true
    if (spiralRibbonGeo) spiralRibbonGeo.setDrawRange(0, Infinity)
    if (pinkBowBundle) {
      pinkBowBundle.group.visible = activeTheme.value === 'rose_stardust'
      pinkBowBundle.group.scale.setScalar(1)
    }
    if (goldStarBundle) {
      goldStarBundle.group.visible = activeTheme.value === 'aurora'
      goldStarBundle.group.scale.setScalar(1)
    }
    beginMorphTransition(treePositions, treeColors, 1.4, 0.75)
    return
  }

  // Ẩn phụ kiện riêng của cây thông khi biến hình sang chữ hoặc trái tim 3D
  if (treeExtrasGroup) treeExtrasGroup.visible = false

  if (mode === 'text') {
    previewPhotoCard.value = null
    textPhraseIdx = 0
    // Nhịp 1: Cây thông tan nhẹ thành dải bụi sao ngang (0.52s) rồi tụ nhanh vào câu chúc đầu tiên
    const firstCol = textPhraseBuffers[0]?.colors || treeColors
    beginMorphTransition(wavePositions, firstCol, 0.52, 0.95)

    const playPhraseStep = (idx) => {
      if (morphMode.value !== 'text') return
      const buf = textPhraseBuffers[idx]
      if (!buf) {
        setMorphMode('heart')
        return
      }
      textPhraseIdx = idx
      beginMorphTransition(buf.positions, buf.colors, 1.15, 0.42)

      // Giữ mỗi câu ~2.55s sau khi tụ chữ xong, câu cuối xong sẽ tự chuyển Trái tim 3D -> nổ hạt mở thư tay
      scheduleTimer(() => {
        if (morphMode.value !== 'text') return
        if (idx + 1 < textPhraseBuffers.length) {
          playPhraseStep(idx + 1)
        } else {
          setMorphMode('heart', true)
          // Giữ Trái tim 3D + vòng ảnh xoay ~4.5s rồi tự nổ hạt gom thành phong bì thư tay
          scheduleTimer(() => {
            if (morphMode.value === 'heart' && !props.paused && !previewPhotoCard.value) {
              triggerTreeClickInteraction()
            }
          }, 4500)
        }
      }, 3450)
    }

    scheduleTimer(() => {
      playPhraseStep(0)
    }, 520)
    return
  }

  if (mode === 'heart') {
    beginMorphTransition(heartPositions, heartColors, 1.6, 0.9)
  }
}

// ============================================================================
// PHÁT LẠI CHUỖI INTRO TRIỆU HỒI 6.5 GIÂY
// ============================================================================
function replaySummoningIntro() {
  clearMorphTimers()
  stopTitleSparkleAnim(true)
  showMerryTitle.value = false
  resetTitleStrokeState()
  titleTriggeredForIntro = false
  previewPhotoCard.value = null
  autoFlowActive = true
  morphMode.value = 'tree'
  introElapsed = 0
  introPlaying.value = true
  morphProgress = 1

  // Đưa toàn bộ hạt về ẩn dưới gốc (0, 0.05, 0) chờ bùng nở ở giây thứ 1.0
  for (let i = 0; i < particleCount; i++) {
    livePositions[i * 3] = 0
    livePositions[i * 3 + 1] = 0.05
    livePositions[i * 3 + 2] = 0
    liveColors[i * 3] = treeColors[i * 3]
    liveColors[i * 3 + 1] = treeColors[i * 3 + 1]
    liveColors[i * 3 + 2] = treeColors[i * 3 + 2]
  }
  if (morphGeo) {
    morphGeo.attributes.position.needsUpdate = true
    morphGeo.attributes.aColor.needsUpdate = true
  }

  if (treeExtrasGroup) treeExtrasGroup.visible = true
  if (spiralRibbonGeo) spiralRibbonGeo.setDrawRange(0, 0)
  if (spiralHeadSprite) spiralHeadSprite.visible = false
  if (pinkBowBundle) {
    pinkBowBundle.group.visible = activeTheme.value === 'rose_stardust'
    pinkBowBundle.group.scale.setScalar(0.001)
  }
  if (goldStarBundle) {
    goldStarBundle.group.visible = activeTheme.value === 'aurora'
    goldStarBundle.group.scale.setScalar(0.001)
  }
  if (ornamentGeo && ornamentGeo.attributes.aAlpha) {
    ornamentGeo.attributes.aAlpha.array.fill(0)
    ornamentGeo.attributes.aAlpha.needsUpdate = true
  }
  if (introCometSprite) {
    introCometSprite.visible = true
    introCometSprite.position.set(0, 7.6, 0)
  }
  if (introRippleMesh) {
    introRippleMesh.visible = false
    introRippleMesh.position.set(0, 0.04, 0)
    introRippleMesh.rotation.set(0, 0, 0)
    introRippleMesh.scale.setScalar(0.05)
  }
  clickPulseTime = -1
  letterMorphElapsed = 0
  if (morphMat) {
    morphMat.uniforms.uPulsePos.value = -1
    morphMat.uniforms.uPulseStrength.value = 0
  }
}

// ============================================================================
// ĐỔI NHANH CHỦ ĐỀ ('rose_stardust' <-> 'aurora')
// ============================================================================
function applyThemeVisuals(theme) {
  activeTheme.value = theme
  if (!scene) return

  const skyTex = createSkyBackdropTexture(theme)
  disposableTextures.push(skyTex)
  scene.background = skyTex

  if (groundDomeBundle) groundDomeBundle.points.visible = theme === 'rose_stardust'
  if (auroraBundle) auroraBundle.group.visible = theme === 'aurora'
  if (pinkBowBundle) pinkBowBundle.group.visible = theme === 'rose_stardust' && morphMode.value === 'tree'
  if (goldStarBundle) goldStarBundle.group.visible = theme === 'aurora' && morphMode.value === 'tree'
  if (spiralRibbonMat) {
    spiralRibbonMat.color.set(theme === 'aurora' ? 0xa3f0ff : 0xffd2e6)
    spiralRibbonMat.emissive.set(theme === 'aurora' ? 0x62d9ff : 0xff9ec7)
  }

  // Làm mới viền thẻ ảnh theo bảng màu chủ đề
  photoCardTextures = TREE_CONFIG.photoUrls.map((url, idx) => {
    const tex = createPhotoCardTexture(url, idx, theme)
    disposableTextures.push(tex)
    return tex
  })
  heartOrbitCards.forEach((card, idx) => {
    card.mesh.material.map = photoCardTextures[idx % photoCardTextures.length]
    card.mesh.material.needsUpdate = true
  })

  rebuildTargetBuffers(theme)
  if (!introPlaying.value) {
    if (morphMode.value === 'tree') {
      beginMorphTransition(treePositions, treeColors, 0.9, 0.35)
    } else if (morphMode.value === 'heart') {
      beginMorphTransition(heartPositions, heartColors, 0.9, 0.35)
    } else if (morphMode.value === 'text' && textPhraseBuffers[textPhraseIdx]) {
      beginMorphTransition(textPhraseBuffers[textPhraseIdx].positions, textPhraseBuffers[textPhraseIdx].colors, 0.85, 0.25)
    }
  }
}

function toggleTheme() {
  emit('first-interaction')
  applyThemeVisuals(activeTheme.value === 'rose_stardust' ? 'aurora' : 'rose_stardust')
}

function restoreTreeView() {
  replaySummoningIntro()
}

defineExpose({ restoreTreeView })

// ============================================================================
// TƯƠNG TÁC CHẠM CÂY THÔNG -> NỔ HẠT 3D & GOM THÀNH PHONG BÌ THƯ TAY (~2.18s)
// ============================================================================
function triggerTreeClickInteraction() {
  if (pendingLetterOpen || morphMode.value === 'to_letter') return
  clearMorphTimers()
  autoFlowActive = false
  explodeOriginY = morphMode.value === 'heart' ? 2.95 : 2.35
  stopTitleSparkleAnim(true)
  showMerryTitle.value = false
  previewPhotoCard.value = null
  introPlaying.value = false
  introElapsed = INTRO_DURATION
  pendingLetterOpen = true
  letterMorphElapsed = 0
  morphMode.value = 'to_letter'
  clickPulseTime = 0

  if (introCometSprite) introCometSprite.visible = false
  if (spiralHeadSprite) spiralHeadSprite.visible = false
  if (treeExtrasGroup) treeExtrasGroup.visible = false

  // Lưu vị trí hạt hiện tại và tính hướng nổ bung 3D từ lõi cây thông cho từng hạt
  if (!explodeSnapshotPos || explodeSnapshotPos.length !== particleCount * 3) {
    explodeSnapshotPos = new Float32Array(particleCount * 3)
    explodeOffsets = new Float32Array(particleCount * 3)
  }
  explodeSnapshotPos.set(livePositions)
  startColors.set(liveColors)

  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3
    const px = livePositions[i3]
    const py = livePositions[i3 + 1] - explodeOriginY
    const pz = livePositions[i3 + 2]
    const len = Math.max(0.25, Math.hypot(px, py * 0.85, pz))
    const speed = 2.4 + Math.random() * 3.8
    explodeOffsets[i3] = (px / len) * speed + (Math.random() - 0.5) * 1.6
    explodeOffsets[i3 + 1] = (py / len) * speed + (Math.random() - 0.42) * 1.8
    explodeOffsets[i3 + 2] = (pz / len) * speed + (Math.random() - 0.5) * 1.6
  }

  scheduleTimer(() => {
    pendingLetterOpen = false
    emit('open-handwritten-letter')
  }, Math.round(LETTER_MORPH_DURATION * 1000))
}

// ============================================================================
// PHÁO HOA NỀN XA TINH TẾ TRÊN BẦU TRỜI ĐÊM
// ============================================================================
function spawnSkyFirework(glowTex) {
  if (!scene) return
  const count = 42
  const positions = new Float32Array(count * 3)
  const velocities = new Float32Array(count * 3)
  const originX = (Math.random() - 0.5) * 9.5
  const originY = 3.2 + Math.random() * 3.1
  const originZ = -5.8 - Math.random() * 3.5

  for (let i = 0; i < count; i++) {
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    const speed = 0.85 + Math.random() * 1.25
    positions[i * 3] = originX
    positions[i * 3 + 1] = originY
    positions[i * 3 + 2] = originZ
    velocities[i * 3] = Math.sin(phi) * Math.cos(theta) * speed
    velocities[i * 3 + 1] = Math.cos(phi) * speed
    velocities[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const palette = activeTheme.value === 'aurora' ? [0x8ee7ff, 0xffe49c, 0xc3b8ff] : [0xffc4db, 0xffe3a8, 0xe8e4ff]
  const mat = new THREE.PointsMaterial({
    color: palette[Math.floor(Math.random() * palette.length)],
    map: glowTex,
    size: 0.16,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const points = new THREE.Points(geo, mat)
  scene.add(points)
  fireworkBursts.push({ points, geo, mat, velocities, life: 0, maxLife: 1.7 + Math.random() * 0.5 })
}

// ============================================================================
// KHỞI TẠO TOÀN BỘ SÂN KHẤU THREE.JS
// ============================================================================
let sharedGlowTex = null

function initScene() {
  const container = containerRef.value
  if (!container) return

  const width = window.innerWidth
  const height = window.innerHeight
  isMobileViewport = width < 640
  particleCount = isMobileViewport ? TREE_CONFIG.particleCount.mobile : TREE_CONFIG.particleCount.desktop

  scene = new THREE.Scene()
  const skyTex = createSkyBackdropTexture(activeTheme.value)
  disposableTextures.push(skyTex)
  scene.background = skyTex

  camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80)
  updateResponsiveCamera(width, height)

  const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(dpr)
  renderer.setSize(width, height)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 0.9
  container.appendChild(renderer.domElement)

  // Selective UnrealBloomPass kiểm soát chặt ngưỡng 1.04 để chấm sáng trong trẻo không bị lóa trắng
  composer = new EffectComposer(renderer)
  composer.setPixelRatio(dpr)
  composer.setSize(width, height)
  composer.addPass(new RenderPass(scene, camera))
  bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5))),
    0.32,
    0.35,
    1.04
  )
  composer.addPass(bloomPass)
  composer.addPass(new OutputPass())

  controls = new OrbitControls(camera, renderer.domElement)
  controls.target.set(0, 2.95, 0)
  controls.enableDamping = true
  controls.dampingFactor = 0.06
  controls.enablePan = false
  controls.minDistance = 5.4
  controls.maxDistance = 16.5
  controls.minPolarAngle = Math.PI * 0.2
  controls.maxPolarAngle = Math.PI * 0.485
  controls.update()

  // Ánh sáng dịu cho đồi low-poly, hộp quà, nơ hồng 3D và ngôi sao pha lê
  scene.add(new THREE.AmbientLight(0xcbd8f5, 0.55))
  const moonDir = new THREE.DirectionalLight(0xd9ecff, 1.05)
  moonDir.position.set(4, 9, 6)
  scene.add(moonDir)
  const rimDir = new THREE.DirectionalLight(0x52b8d8, 0.55)
  rimDir.position.set(-5, 4, -6)
  scene.add(rimDir)

  // Texture dùng chung
  sharedGlowTex = createSoftGlowTexture()
  const snowCrystalTex = createCrystalSnowflakeTexture()
  disposableTextures.push(sharedGlowTex, snowCrystalTex)

  photoCardTextures = TREE_CONFIG.photoUrls.map((url, idx) => {
    const tex = createPhotoCardTexture(url, idx, activeTheme.value)
    disposableTextures.push(tex)
    return tex
  })

  // 1. Bầu trời sao nền xa
  const starCount = 460
  const starPos = new Float32Array(starCount * 3)
  for (let i = 0; i < starCount; i++) {
    const r = 18 + Math.random() * 20
    const theta = Math.random() * Math.PI * 2
    const phi = Math.random() * Math.PI * 0.55
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
    starPos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) - 1.5
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
  }
  const starGeo = new THREE.BufferGeometry()
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
  const starMat = new THREE.PointsMaterial({
    color: 0xeaf2ff,
    map: sharedGlowTex,
    size: 0.22,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  disposableGeometries.push(starGeo)
  disposableMaterials.push(starMat)
  bgStarsPoints = new THREE.Points(starGeo, starMat)
  scene.add(bgStarsPoints)

  // 2. Hai môi trường nền chuyển đổi mượt: vòm bụi sao ('rose_stardust') và cực quang + đồi low-poly ('aurora')
  groundDomeBundle = buildStardustGroundDome(isMobileViewport ? 1150 : 2100)
  disposableGeometries.push(groundDomeBundle.geo)
  disposableMaterials.push(groundDomeBundle.mat)
  groundDomeBundle.points.visible = activeTheme.value === 'rose_stardust'
  scene.add(groundDomeBundle.points)

  auroraBundle = buildAuroraEnvironment()
  auroraBundle.group.visible = activeTheme.value === 'aurora'
  scene.add(auroraBundle.group)

  // 3. Hệ thống hạt chính biến hình (Cây thông -> Chữ tiếng Việt -> Trái tim 3D)
  livePositions = new Float32Array(particleCount * 3)
  liveColors = new Float32Array(particleCount * 3)
  startPositions = new Float32Array(particleCount * 3)
  startColors = new Float32Array(particleCount * 3)
  targetPositions = new Float32Array(particleCount * 3)
  targetColors = new Float32Array(particleCount * 3)

  const sizes = new Float32Array(particleCount)
  const phases = new Float32Array(particleCount)
  const heights = new Float32Array(particleCount)
  for (let i = 0; i < particleCount; i++) {
    sizes[i] = 0.28 + Math.random() * 0.46
    phases[i] = Math.random() * Math.PI * 2
  }

  morphGeo = new THREE.BufferGeometry()
  morphGeo.setAttribute('position', new THREE.BufferAttribute(livePositions, 3))
  morphGeo.setAttribute('aColor', new THREE.BufferAttribute(liveColors, 3))
  morphGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
  morphGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))
  morphGeo.setAttribute('aHeight', new THREE.BufferAttribute(heights, 1))
  morphMat = createMorphParticlesMaterial()
  disposableGeometries.push(morphGeo)
  disposableMaterials.push(morphMat)

  morphPoints = new THREE.Points(morphGeo, morphMat)
  scene.add(morphPoints)
  rebuildTargetBuffers(activeTheme.value)

  // 4. Cụm phụ kiện riêng của trạng thái cây thông (dải sáng xoắn ốc, hạt trang trí đa sắc, hộp quà & đỉnh cây)
  treeExtrasGroup = new THREE.Group()
  scene.add(treeExtrasGroup)

  // Nón vô hình nhận diện chạm/click vào cây thông
  const hitGeo = new THREE.ConeGeometry(1.85, 4.7, 14)
  const hitMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
  disposableGeometries.push(hitGeo)
  disposableMaterials.push(hitMat)
  hitConeMesh = new THREE.Mesh(hitGeo, hitMat)
  hitConeMesh.position.y = 2.35
  hitConeMesh.userData.interactType = 'tree'
  treeExtrasGroup.add(hitConeMesh)

  // Dải ánh sáng xoắn ốc quét từ gốc lên đỉnh trong intro
  spiralCurve = buildSpiralRibbonCurve(4.55, 1.82, 4.6, 220)
  spiralRibbonGeo = new THREE.TubeGeometry(spiralCurve, 220, 0.017, 6, false)
  spiralRibbonMat = new THREE.MeshStandardMaterial({
    color: activeTheme.value === 'aurora' ? 0xa3f0ff : 0xffd2e6,
    emissive: activeTheme.value === 'aurora' ? 0x62d9ff : 0xff9ec7,
    emissiveIntensity: 1.06,
    transparent: true,
    opacity: 0.78,
    roughness: 0.25,
    toneMapped: false,
  })
  disposableGeometries.push(spiralRibbonGeo)
  disposableMaterials.push(spiralRibbonMat)
  spiralRibbonMesh = new THREE.Mesh(spiralRibbonGeo, spiralRibbonMat)
  treeExtrasGroup.add(spiralRibbonMesh)

  const headMat = new THREE.SpriteMaterial({
    map: sharedGlowTex,
    color: 0xfff5e0,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  disposableMaterials.push(headMat)
  spiralHeadSprite = new THREE.Sprite(headMat)
  spiralHeadSprite.scale.set(0.75, 0.75, 1)
  spiralHeadSprite.visible = false
  treeExtrasGroup.add(spiralHeadSprite)

  // 120 chấm trang trí đa sắc li ti (vàng ấm, hồng ruby, xanh băng) thắp sáng dần khi dải xoắn đi qua
  const ornCount = 120
  const ornPos = new Float32Array(ornCount * 3)
  const ornCol = new Float32Array(ornCount * 3)
  const ornAlpha = new Float32Array(ornCount)
  ornamentHeights = new Float32Array(ornCount)
  const ornPalette = [new THREE.Color('#ffd36e'), new THREE.Color('#ff7fa8'), new THREE.Color('#8ee6ff')]
  for (let i = 0; i < ornCount; i++) {
    const u = 0.06 + Math.random() * 0.88
    const ang = Math.random() * Math.PI * 2
    const r = (Math.pow(1 - u, 1.05) * 1.7 + 0.05) * (0.76 + Math.random() * 0.22)
    ornPos[i * 3] = Math.cos(ang) * r
    ornPos[i * 3 + 1] = u * 4.5
    ornPos[i * 3 + 2] = Math.sin(ang) * r
    ornamentHeights[i] = u
    const c = ornPalette[i % ornPalette.length]
    ornCol[i * 3] = c.r
    ornCol[i * 3 + 1] = c.g
    ornCol[i * 3 + 2] = c.b
  }
  ornamentGeo = new THREE.BufferGeometry()
  ornamentGeo.setAttribute('position', new THREE.BufferAttribute(ornPos, 3))
  ornamentGeo.setAttribute('aColor', new THREE.BufferAttribute(ornCol, 3))
  ornamentGeo.setAttribute('aAlpha', new THREE.BufferAttribute(ornAlpha, 1))
  const ornMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aAlpha;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float tw = 0.72 + 0.28 * sin(uTime * 3.4 + position.x * 7.0 + position.y * 5.0);
        gl_PointSize = clamp(0.62 * uPixelRatio * (115.0 / max(1.2, -mv.z)), 2.5, 16.0);
        gl_Position = projectionMatrix * mv;
        vColor = aColor * (1.02 + tw * 0.22);
        vAlpha = aAlpha * tw;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float glow = pow(smoothstep(0.5, 0.05, d), 1.6);
        gl_FragColor = vec4(vColor, glow * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  disposableGeometries.push(ornamentGeo)
  disposableMaterials.push(ornMat)
  ornamentPoints = new THREE.Points(ornamentGeo, ornMat)
  treeExtrasGroup.add(ornamentPoints)

  // Đỉnh cây thông: Nơ hồng 3D ('rose_stardust') & Ngôi sao pha lê vàng ('aurora')
  pinkBowBundle = buildPinkRibbonBowTopper(sharedGlowTex)
  pinkBowBundle.group.position.set(0, 4.62, 0)
  treeExtrasGroup.add(pinkBowBundle.group)

  goldStarBundle = buildGoldenStarTopper(sharedGlowTex)
  goldStarBundle.group.position.set(0, 4.68, 0)
  treeExtrasGroup.add(goldStarBundle.group)

  // 5. Sao chổi rơi & vòng gợn sóng mặt đất cho pha intro Light Drop (0–1.0s)
  const cometMat = new THREE.SpriteMaterial({
    map: sharedGlowTex,
    color: 0xfff4d8,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  disposableMaterials.push(cometMat)
  introCometSprite = new THREE.Sprite(cometMat)
  introCometSprite.scale.set(0.85, 1.35, 1)
  scene.add(introCometSprite)

  const rippleGeo = new THREE.RingGeometry(0.82, 1.0, 48)
  rippleGeo.rotateX(-Math.PI / 2)
  introRippleMat = new THREE.MeshBasicMaterial({
    color: 0xdff5ff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  })
  disposableGeometries.push(rippleGeo)
  disposableMaterials.push(introRippleMat)
  introRippleMesh = new THREE.Mesh(rippleGeo, introRippleMat)
  introRippleMesh.position.y = 0.04
  scene.add(introRippleMesh)

  // 6. Tuyết rơi tinh tế (chấm tròn nhỏ + 18 bông tuyết 6 cánh xoay chậm)
  const snowDotCount = isMobileViewport ? 140 : 230
  const sPos = new Float32Array(snowDotCount * 3)
  const sSpeeds = new Float32Array(snowDotCount)
  const sPhases = new Float32Array(snowDotCount)
  for (let i = 0; i < snowDotCount; i++) {
    sPos[i * 3] = (Math.random() - 0.5) * 14
    sPos[i * 3 + 1] = -0.5 + Math.random() * 9.5
    sPos[i * 3 + 2] = (Math.random() - 0.5) * 12
    sSpeeds[i] = 0.32 + Math.random() * 0.55
    sPhases[i] = Math.random() * Math.PI * 2
  }
  const sGeo = new THREE.BufferGeometry()
  sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3))
  const sMat = new THREE.PointsMaterial({
    color: 0xf4f8ff,
    map: sharedGlowTex,
    size: 0.11,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  })
  disposableGeometries.push(sGeo)
  disposableMaterials.push(sMat)
  snowDotsPoints = new THREE.Points(sGeo, sMat)
  snowDotsData = { geo: sGeo, speeds: sSpeeds, phases: sPhases, count: snowDotCount }
  scene.add(snowDotsPoints)

  const crystalCount = isMobileViewport ? 12 : 18
  for (let i = 0; i < crystalCount; i++) {
    const mat = new THREE.SpriteMaterial({
      map: snowCrystalTex,
      color: 0xf7fbff,
      transparent: true,
      opacity: 0.38 + Math.random() * 0.28,
      depthWrite: false,
    })
    disposableMaterials.push(mat)
    const sprite = new THREE.Sprite(mat)
    const sz = 0.16 + Math.random() * 0.16
    sprite.scale.set(sz, sz, 1)
    sprite.position.set((Math.random() - 0.5) * 11, Math.random() * 8.5, -2 + Math.random() * 6)
    scene.add(sprite)
    spinSnowflakes.push({
      sprite,
      mat,
      speed: 0.28 + Math.random() * 0.35,
      spin: (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.55),
      phase: Math.random() * Math.PI * 2,
    })
  }

  // 7. Vòng 7 thẻ ảnh bo góc viền hồng phát sáng xoay quanh Trái tim 3D trong pha 'heart'
  heartOrbitGroup = new THREE.Group()
  heartOrbitGroup.position.set(0, 2.95, 0)
  heartOrbitGroup.rotation.z = 0.14
  heartOrbitGroup.rotation.x = 0.12
  heartOrbitGroup.visible = false
  scene.add(heartOrbitGroup)

  const orbitCardGeo = new THREE.PlaneGeometry(0.76, 0.76)
  disposableGeometries.push(orbitCardGeo)
  const orbitCount = Math.min(8, Math.max(6, photoCardTextures.length))
  const orbitRadius = isMobileViewport ? 2.55 : 3.25
  for (let i = 0; i < orbitCount; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: photoCardTextures[i % photoCardTextures.length],
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    disposableMaterials.push(mat)
    const mesh = new THREE.Mesh(orbitCardGeo, mat)
    const baseAngle = (i / orbitCount) * Math.PI * 2
    mesh.position.set(Math.cos(baseAngle) * orbitRadius, Math.sin(baseAngle * 2) * 0.22, Math.sin(baseAngle) * orbitRadius)
    mesh.userData.interactType = 'orbit-photo'
    mesh.userData.photoIndex = i
    heartOrbitGroup.add(mesh)
    heartOrbitCards.push({ mesh, mat, baseAngle, radius: orbitRadius })
  }

  // Bắt đầu chuỗi intro triệu hồi ngay khi mở trang
  replaySummoningIntro()

  // Khi Google Fonts tải xong, lấy mẫu lại tọa độ chữ tiếng Việt một lần để nét chữ sắc chuẩn font Be Vietnam Pro
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      rebuildTextPhraseBuffers(activeTheme.value)
    })
  }
}

// ============================================================================
// XỬ LÝ TƯƠNG TÁC CHUỘT / CHẠM (RAYCASTER CÂY THÔNG & THẺ ẢNH QUANH TRÁI TIM)
// ============================================================================
function getPointerHit(clientX, clientY) {
  if (!renderer || !camera) return null
  const rect = renderer.domElement.getBoundingClientRect()
  pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1
  pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(pointerNdc, camera)

  const targets = []
  if (morphMode.value === 'tree' && hitConeMesh && treeExtrasGroup?.visible) {
    targets.push(hitConeMesh)
  }
  if (morphMode.value === 'heart' && heartOrbitGroup?.visible) {
    heartOrbitCards.forEach((c) => targets.push(c.mesh))
  }
  if (!targets.length) return null

  const hits = raycaster.intersectObjects(targets, false)
  return hits[0]?.object || null
}

function handlePointerDown(e) {
  pointerDownXY = { x: e.clientX, y: e.clientY }
}

function handlePointerMove(e) {
  const hit = getPointerHit(e.clientX, e.clientY)
  hoveredInteractable.value = Boolean(hit)
}

function handlePointerUp(e) {
  const dist = Math.hypot(e.clientX - pointerDownXY.x, e.clientY - pointerDownXY.y)
  if (dist > 8) return
  const hit = getPointerHit(e.clientX, e.clientY)
  if (!hit) return

  if (hit.userData.interactType === 'tree') {
    triggerTreeClickInteraction()
  } else if (hit.userData.interactType === 'orbit-photo') {
    const idx = hit.userData.photoIndex ?? 0
    const tex = photoCardTextures[idx % photoCardTextures.length]
    previewPhotoCard.value = {
      index: idx + 1,
      src: tex?.image?.toDataURL ? tex.image.toDataURL('image/png') : TREE_CONFIG.photoUrls[idx] || '',
      caption: TREE_CONFIG.wishes[idx % TREE_CONFIG.wishes.length],
    }
  }
}

function handleResize() {
  if (!renderer || !camera || !composer) return
  const w = window.innerWidth
  const h = window.innerHeight
  isMobileViewport = w < 640
  updateResponsiveCamera(w, h)
  resizeTitleSparkleCanvas()
  renderer.setSize(w, h)
  composer.setSize(w, h)
  if (bloomPass) {
    bloomPass.resolution.set(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)))
  }

  // Tính lại tọa độ chữ theo đúng chiều rộng vùng nhìn mới để không bị cắt chữ khi đổi kích thước màn hình
  if (morphGeo && textPhraseBuffers.length) {
    wavePositions = buildWaveBandTargetBuffers(particleCount, isMobileViewport)
    rebuildTextPhraseBuffers(activeTheme.value)
    if (morphMode.value === 'text' && textPhraseBuffers[textPhraseIdx]) {
      beginMorphTransition(
        textPhraseBuffers[textPhraseIdx].positions,
        textPhraseBuffers[textPhraseIdx].colors,
        0.35,
        0.1
      )
    }
  }
}

// ============================================================================
// VÒNG LẶP HOẠT ẢNH 60FPS
// ============================================================================
let prevFrameMs = performance.now()
function animate(nowMs) {
  animFrameId = requestAnimationFrame(animate)
  if (props.paused) {
    prevFrameMs = nowMs
    return
  }
  const dt = Math.min((nowMs - prevFrameMs) / 1000, 0.05)
  prevFrameMs = nowMs
  const elapsed = nowMs / 1000

  if (morphMat) morphMat.uniforms.uTime.value = elapsed

  // Tự động hạ kích thước hạt, độ sáng và bloom ở chế độ Chữ hạt (đặc biệt trên điện thoại) để chữ sắc nét, không bị chói lóa
  const isTextMode = morphMode.value === 'text'
  const targetSizeScale = isTextMode ? (isMobileViewport ? 0.56 : 0.74) : 1.0
  const targetIntensityScale = isTextMode ? (isMobileViewport ? 0.58 : 0.76) : 1.0
  const targetOpacity = isTextMode ? (isMobileViewport ? 0.78 : 0.88) : 1.0
  const lerpK = Math.min(1, dt * 4.2)
  if (morphMat) {
    morphMat.uniforms.uSizeScale.value = THREE.MathUtils.lerp(morphMat.uniforms.uSizeScale.value, targetSizeScale, lerpK)
    morphMat.uniforms.uIntensityScale.value = THREE.MathUtils.lerp(morphMat.uniforms.uIntensityScale.value, targetIntensityScale, lerpK)
    morphMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(morphMat.uniforms.uOpacity.value, targetOpacity, lerpK)
  }
  if (bloomPass) {
    const targetBloomStrength = isTextMode ? (isMobileViewport ? 0.13 : 0.2) : isMobileViewport ? 0.24 : 0.32
    const targetBloomRadius = isTextMode ? (isMobileViewport ? 0.22 : 0.28) : 0.35
    const targetBloomThreshold = isTextMode ? (isMobileViewport ? 1.18 : 1.12) : 1.04
    bloomPass.strength = THREE.MathUtils.lerp(bloomPass.strength, targetBloomStrength, lerpK)
    bloomPass.radius = THREE.MathUtils.lerp(bloomPass.radius, targetBloomRadius, lerpK)
    bloomPass.threshold = THREE.MathUtils.lerp(bloomPass.threshold, targetBloomThreshold, lerpK)
  }

  if (groundDomeBundle) groundDomeBundle.mat.uniforms.uTime.value = elapsed
  if (auroraBundle) auroraBundle.auroraMat.uniforms.uTime.value = elapsed
  if (ornamentPoints) ornamentPoints.material.uniforms.uTime.value = elapsed

  // 1. Chạy chuỗi Intro Triệu Hồi 6.4s (Light Drop -> Burst & Rise -> Spiral Sweep -> Topper Ignition)
  if (introPlaying.value && morphMode.value === 'tree') {
    introElapsed += dt

    // Pha 1 (0–1.0s): Sao chổi ánh sáng rơi thẳng xuống gốc (0, 0, 0) và tỏa vòng sóng
    if (introElapsed < 1.0) {
      const p = introElapsed / 1.0
      const easeIn = p * p
      if (introCometSprite) {
        introCometSprite.visible = true
        introCometSprite.position.set(0, 7.6 * (1 - easeIn) + 0.08, 0)
      }
    } else {
      if (introCometSprite) introCometSprite.visible = false
    }

    if (introElapsed >= 0.92 && introElapsed < 1.95 && introRippleMesh && introRippleMat) {
      const rp = (introElapsed - 0.92) / 1.03
      introRippleMesh.visible = true
      const sc = 0.1 + rp * 3.1
      introRippleMesh.scale.setScalar(sc)
      introRippleMat.opacity = (1 - rp) * 0.72
    } else if (introRippleMesh) {
      introRippleMesh.visible = false
    }

    // Pha 2 (1.0–3.2s): Hàng nghìn hạt xoáy từ gốc lên thành 14 tầng thông
    if (introElapsed >= 1.0 && introElapsed <= 3.35) {
      const p = Math.min(1, (introElapsed - 1.0) / 2.2)

      for (let i = 0; i < particleCount; i++) {
        const hNorm = treeHeights[i]
        const localP = THREE.MathUtils.clamp((p - hNorm * 0.36) / 0.64, 0, 1)
        const ease = 1 - Math.pow(1 - localP, 3)
        const swirlAng = (1 - ease) * (3.6 + hNorm * 2.2)
        const tx = treePositions[i * 3]
        const ty = treePositions[i * 3 + 1]
        const tz = treePositions[i * 3 + 2]
        const cosA = Math.cos(swirlAng)
        const sinA = Math.sin(swirlAng)

        livePositions[i * 3] = (tx * cosA - tz * sinA) * ease
        livePositions[i * 3 + 1] = 0.06 + (ty - 0.06) * ease
        livePositions[i * 3 + 2] = (tx * sinA + tz * cosA) * ease
      }
      morphGeo.attributes.position.needsUpdate = true
    }

    // Pha 3 (3.2–5.0s): Dải ánh sáng xoắn ốc quét từ gốc lên đỉnh, thắp sáng dần 120 chấm trang trí
    if (introElapsed >= 3.2 && spiralRibbonGeo && spiralCurve) {
      const sp = Math.min(1, (introElapsed - 3.2) / 1.8)
      const smoothSp = sp * sp * (3 - 2 * sp)
      const totalIndices = spiralRibbonGeo.index ? spiralRibbonGeo.index.count : 0
      spiralRibbonGeo.setDrawRange(0, Math.floor(totalIndices * smoothSp))

      if (spiralHeadSprite) {
        spiralHeadSprite.visible = sp < 0.99
        if (sp < 0.99) {
          spiralHeadSprite.position.copy(spiralCurve.getPoint(smoothSp))
        }
      }

      if (ornamentGeo && ornamentGeo.attributes.aAlpha) {
        const aArr = ornamentGeo.attributes.aAlpha.array
        for (let i = 0; i < aArr.length; i++) {
          const targetA = smoothSp >= ornamentHeights[i] ? 0.92 : 0
          aArr[i] = THREE.MathUtils.lerp(aArr[i], targetA, Math.min(1, dt * 8))
        }
        ornamentGeo.attributes.aAlpha.needsUpdate = true
      }
    }

    // Pha 4 (5.0–6.2s): Thắp sáng nơ hồng 3D hoặc ngôi sao vàng pha lê trên đỉnh cây
    if (introElapsed >= 5.0) {
      const tp = Math.min(1, (introElapsed - 5.0) / 1.1)
      const overshoot = 1 + Math.sin(tp * Math.PI) * 0.16 * (1 - tp)
      const sc = Math.max(0.001, (1 - Math.pow(1 - tp, 3)) * overshoot)
      if (pinkBowBundle && activeTheme.value === 'rose_stardust') {
        pinkBowBundle.group.scale.setScalar(sc)
      }
      if (goldStarBundle && activeTheme.value === 'aurora') {
        goldStarBundle.group.scale.setScalar(sc)
      }
    }

    if (introElapsed >= INTRO_DURATION) {
      introPlaying.value = false
      livePositions.set(treePositions)
      morphGeo.attributes.position.needsUpdate = true
      if (spiralHeadSprite) spiralHeadSprite.visible = false
      if (ornamentGeo && ornamentGeo.attributes.aAlpha) {
        ornamentGeo.attributes.aAlpha.array.fill(0.92)
        ornamentGeo.attributes.aAlpha.needsUpdate = true
      }
      // Sau khi nơ hồng/ngôi sao sáng xong khoảng titleDelayMs (~0.3s), kích hoạt hiện tiêu đề thư pháp "Merry Christmas"
      if (!titleTriggeredForIntro) {
        titleTriggeredForIntro = true
        scheduleTimer(() => {
          if (morphMode.value === 'tree') {
            startMerryTitleReveal()
          }
        }, titleDelayMs)
      }
    }
  } else if (morphMode.value === 'to_letter' && explodeSnapshotPos && envelopePositions) {
    // 2A. Chuỗi nổ hạt 3D từ cây thông -> xoáy gom lại thành phong bì thư tay ở chính giữa
    letterMorphElapsed += dt
    const t = letterMorphElapsed

    if (t < 0.24) {
      // Nhịp 1: Co nhẹ vào tâm lấy đà tích tụ ánh sáng
      const p = t / 0.24
      const squeeze = 1 - p * 0.14
      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3
        livePositions[i3] = explodeSnapshotPos[i3] * squeeze
        livePositions[i3 + 1] = explodeOriginY + (explodeSnapshotPos[i3 + 1] - explodeOriginY) * squeeze
        livePositions[i3 + 2] = explodeSnapshotPos[i3 + 2] * squeeze
      }
      morphGeo.attributes.position.needsUpdate = true
    } else if (t < 0.92) {
      // Nhịp 2: NỔ BUNG toàn bộ hạt ra không gian 3D kèm vòng sóng xung kích dịu
      const p = (t - 0.24) / 0.68
      const easeOut = 1 - Math.pow(1 - p, 3)
      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3
        const sx = explodeSnapshotPos[i3] * 0.86
        const sy = explodeOriginY + (explodeSnapshotPos[i3 + 1] - explodeOriginY) * 0.86
        const sz = explodeSnapshotPos[i3 + 2] * 0.86
        livePositions[i3] = sx + explodeOffsets[i3] * easeOut
        livePositions[i3 + 1] = sy + explodeOffsets[i3 + 1] * easeOut
        livePositions[i3 + 2] = sz + explodeOffsets[i3 + 2] * easeOut

        // Chuyển nhẹ sắc hạt sang trắng hồng / xanh sáng lúc nổ
        const flash = Math.sin(p * Math.PI) * 0.45
        liveColors[i3] = Math.min(1, startColors[i3] + flash)
        liveColors[i3 + 1] = Math.min(1, startColors[i3 + 1] + flash * 0.9)
        liveColors[i3 + 2] = Math.min(1, startColors[i3 + 2] + flash)
      }
      morphGeo.attributes.position.needsUpdate = true
      morphGeo.attributes.aColor.needsUpdate = true

      if (introRippleMesh && introRippleMat) {
        introRippleMesh.visible = true
        introRippleMesh.position.set(0, explodeOriginY, 0)
        introRippleMesh.lookAt(camera.position)
        introRippleMesh.scale.setScalar(0.35 + p * 5.2)
        introRippleMat.opacity = Math.max(0, (1 - p) * 0.55)
      }
    } else {
      // Nhịp 3 & 4: Hút xoáy ngược vào trong & gom khít thành hình phong bì thư 3D hướng thẳng camera
      if (introRippleMesh) introRippleMesh.visible = false
      const p = Math.min(1, (t - 0.92) / 0.82)
      const easeInOut = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2
      const swirl = (1 - easeInOut) * 1.1

      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3
        const ex = explodeSnapshotPos[i3] * 0.86 + explodeOffsets[i3]
        const ey = explodeOriginY + (explodeSnapshotPos[i3 + 1] - explodeOriginY) * 0.86 + explodeOffsets[i3 + 1]
        const ez = explodeSnapshotPos[i3 + 2] * 0.86 + explodeOffsets[i3 + 2]

        const tx = envelopePositions[i3]
        const ty = envelopePositions[i3 + 1]
        const tz = envelopePositions[i3 + 2]

        const ang = swirl * (0.65 + (i % 7) * 0.08)
        const bx = ex + (tx - ex) * easeInOut
        const by = ey + (ty - ey) * easeInOut
        const bz = ez + (tz - ez) * easeInOut

        livePositions[i3] = bx * Math.cos(ang) - bz * Math.sin(ang) * 0.35
        livePositions[i3 + 1] = by
        livePositions[i3 + 2] = bx * Math.sin(ang) * 0.35 + bz * Math.cos(ang)

        liveColors[i3] = startColors[i3] + (envelopeColors[i3] - startColors[i3]) * easeInOut
        liveColors[i3 + 1] = startColors[i3 + 1] + (envelopeColors[i3 + 1] - startColors[i3 + 1]) * easeInOut
        liveColors[i3 + 2] = startColors[i3 + 2] + (envelopeColors[i3 + 2] - startColors[i3 + 2]) * easeInOut
      }
      morphGeo.attributes.position.needsUpdate = true
      morphGeo.attributes.aColor.needsUpdate = true

      // Nhịp ánh sáng khẽ bừng lên ngay khi phong bì hạt vừa kết tụ xong
      if (t >= 1.74 && morphMat) {
        const shimmerP = Math.min(1, (t - 1.74) / 0.44)
        morphMat.uniforms.uPulsePos.value = shimmerP * 1.1
        morphMat.uniforms.uPulseStrength.value = Math.sin(shimmerP * Math.PI) * 0.5
      }
    }
  } else {
    // 2B. Biến hình mượt giữa các hình thái ('tree' <-> 'text' <-> 'heart') kèm xoáy nhiễu nhẹ giữa đường
    if (morphProgress < 1) {
      morphProgress = Math.min(1, morphProgress + dt / morphDuration)
      const ease = morphProgress < 0.5
        ? 4 * morphProgress * morphProgress * morphProgress
        : 1 - Math.pow(-2 * morphProgress + 2, 3) / 2
      const midSwirl = Math.sin(morphProgress * Math.PI) * morphSwirlAmp

      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3
        const bx = startPositions[i3] + (targetPositions[i3] - startPositions[i3]) * ease
        const by = startPositions[i3 + 1] + (targetPositions[i3 + 1] - startPositions[i3 + 1]) * ease
        const bz = startPositions[i3 + 2] + (targetPositions[i3 + 2] - startPositions[i3 + 2]) * ease

        const phase = i * 0.017
        livePositions[i3] = bx + Math.sin(elapsed * 2.2 + phase) * midSwirl * 0.45
        livePositions[i3 + 1] = by + Math.cos(elapsed * 1.9 + phase * 1.3) * midSwirl * 0.25
        livePositions[i3 + 2] = bz + Math.cos(elapsed * 2.1 + phase) * midSwirl * 0.45

        liveColors[i3] = startColors[i3] + (targetColors[i3] - startColors[i3]) * ease
        liveColors[i3 + 1] = startColors[i3 + 1] + (targetColors[i3 + 1] - startColors[i3 + 1]) * ease
        liveColors[i3 + 2] = startColors[i3 + 2] + (targetColors[i3 + 2] - startColors[i3 + 2]) * ease
      }
      morphGeo.attributes.position.needsUpdate = true
      morphGeo.attributes.aColor.needsUpdate = true
    }
  }

  // 3. Xoay dịu cây thông & trái tim 3D; giữ chữ hướng thẳng về camera để dễ đọc
  if (morphPoints) {
    if (morphMode.value === 'tree') {
      const rot = elapsed * 0.2
      morphPoints.rotation.y = rot
      morphPoints.scale.setScalar(TREE_SCALE)
      if (treeExtrasGroup) {
        treeExtrasGroup.rotation.y = rot
        treeExtrasGroup.scale.setScalar(TREE_SCALE)
      }
    } else if (morphMode.value === 'heart') {
      morphPoints.rotation.y += dt * 0.48
      morphPoints.scale.setScalar(THREE.MathUtils.lerp(morphPoints.scale.x, 1, dt * 5))
    } else {
      morphPoints.rotation.y = THREE.MathUtils.lerp(morphPoints.rotation.y, 0, dt * 4.5)
      morphPoints.scale.setScalar(THREE.MathUtils.lerp(morphPoints.scale.x, 1, dt * 5))
    }
  }

  // Nhịp thở dịu cho nơ hồng / ngôi sao đỉnh cây
  if (pinkBowBundle && pinkBowBundle.group.visible && !introPlaying.value) {
    const p = 1 + Math.sin(elapsed * 2.4) * 0.045
    pinkBowBundle.group.scale.setScalar(p)
    pinkBowBundle.haloMat.opacity = 0.32 + Math.sin(elapsed * 2.4) * 0.08
  }
  if (goldStarBundle && goldStarBundle.group.visible && !introPlaying.value) {
    const p = 1 + Math.sin(elapsed * 2.6) * 0.05
    goldStarBundle.group.scale.setScalar(p)
    goldStarBundle.haloMat.opacity = 0.34 + Math.sin(elapsed * 2.6) * 0.08
  }

  // 4. Xung ánh sáng chạy từ gốc lên đỉnh khi bấm vào cây thông (~0.38s)
  if (clickPulseTime >= 0 && morphMat) {
    clickPulseTime += dt / 0.38
    if (clickPulseTime >= 1) {
      clickPulseTime = -1
      morphMat.uniforms.uPulsePos.value = -1
      morphMat.uniforms.uPulseStrength.value = 0
    } else {
      morphMat.uniforms.uPulsePos.value = clickPulseTime * 1.25
      morphMat.uniforms.uPulseStrength.value = Math.sin(clickPulseTime * Math.PI) * 0.95
    }
  }

  // 5. Cập nhật vòng 7 thẻ ảnh quay quanh Trái tim 3D
  if (heartOrbitGroup) {
    const showOrbit = morphMode.value === 'heart'
    if (showOrbit) {
      heartOrbitGroup.visible = true
      heartOrbitGroup.rotation.y = elapsed * 0.34
      heartOrbitCards.forEach((c) => {
        c.mat.opacity = THREE.MathUtils.lerp(c.mat.opacity, 0.96, dt * 2.6)
        c.mesh.lookAt(camera.position)
      })
    } else if (heartOrbitGroup.visible) {
      let anyVisible = false
      heartOrbitCards.forEach((c) => {
        c.mat.opacity = Math.max(0, c.mat.opacity - dt * 3.5)
        if (c.mat.opacity > 0.01) anyVisible = true
      })
      if (!anyVisible) heartOrbitGroup.visible = false
    }
  }

  // 6. Tuyết rơi tinh tế (chấm nhỏ + bông tuyết 6 cánh xoay chậm)
  if (snowDotsData) {
    const arr = snowDotsData.geo.attributes.position.array
    for (let i = 0; i < snowDotsData.count; i++) {
      const i3 = i * 3
      arr[i3] += Math.sin(elapsed * 0.7 + snowDotsData.phases[i]) * 0.16 * dt
      arr[i3 + 1] -= snowDotsData.speeds[i] * dt
      if (arr[i3 + 1] < -0.6) {
        arr[i3 + 1] = 8.8
        arr[i3] = (Math.random() - 0.5) * 14
      }
    }
    snowDotsData.geo.attributes.position.needsUpdate = true
  }

  for (let i = 0; i < spinSnowflakes.length; i++) {
    const sf = spinSnowflakes[i]
    sf.sprite.position.y -= sf.speed * dt
    sf.sprite.position.x += Math.sin(elapsed * 0.65 + sf.phase) * 0.18 * dt
    sf.mat.rotation += sf.spin * dt
    if (sf.sprite.position.y < -0.5) {
      sf.sprite.position.y = 8.4
      sf.sprite.position.x = (Math.random() - 0.5) * 11
    }
  }

  // 8. Pháo hoa tinh tế nở nhẹ trên nền trời xa phía sau cây thông
  if (elapsed >= nextFireworkAt) {
    spawnSkyFirework(sharedGlowTex)
    nextFireworkAt = elapsed + 2.4 + Math.random() * 1.6
  }
  for (let i = fireworkBursts.length - 1; i >= 0; i--) {
    const fw = fireworkBursts[i]
    fw.life += dt
    if (fw.life >= fw.maxLife) {
      scene.remove(fw.points)
      fw.geo.dispose()
      fw.mat.dispose()
      fireworkBursts.splice(i, 1)
      continue
    }
    const arr = fw.geo.attributes.position.array
    for (let j = 0; j < arr.length; j += 3) {
      fw.velocities[j] *= 0.975
      fw.velocities[j + 1] = fw.velocities[j + 1] * 0.975 - 0.55 * dt
      fw.velocities[j + 2] *= 0.975
      arr[j] += fw.velocities[j] * dt
      arr[j + 1] += fw.velocities[j + 1] * dt
      arr[j + 2] += fw.velocities[j + 2] * dt
    }
    fw.geo.attributes.position.needsUpdate = true
    fw.mat.opacity = Math.max(0, 0.82 * (1 - Math.pow(fw.life / fw.maxLife, 1.4)))
  }

  if (controls) controls.update()
  if (composer) composer.render()
}

onMounted(() => {
  initScene()
  resizeTitleSparkleCanvas()
  window.addEventListener('resize', handleResize)
  prevFrameMs = performance.now()
  animFrameId = requestAnimationFrame(animate)
})

onUnmounted(() => {
  clearMorphTimers()
  stopTitleSparkleAnim(false)
  window.removeEventListener('resize', handleResize)
  if (animFrameId) cancelAnimationFrame(animFrameId)
  if (controls) controls.dispose()

  fireworkBursts.forEach((fw) => {
    fw.geo.dispose()
    fw.mat.dispose()
  })
  disposableGeometries.forEach((g) => g.dispose())
  disposableMaterials.forEach((m) => m.dispose())
  disposableTextures.forEach((t) => t.dispose())

  if (composer) composer.dispose()
  if (renderer) {
    renderer.dispose()
    if (renderer.domElement?.parentNode) {
      renderer.domElement.parentNode.removeChild(renderer.domElement)
    }
  }
})
</script>

<template>
  <section class="relative h-dvh w-full overflow-hidden bg-[#040407] text-[#FDF8EE] select-none font-vietUI">
    <!-- SÂN KHẤU THREE.JS TRÀN VIỀN 100% -->
    <div
      ref="containerRef"
      class="absolute inset-0 h-full w-full"
      :class="hoveredInteractable ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
    />

    <!-- LỚP BỤI SAO 2D NHẸ PHỤC VỤ HIỆU ỨNG VIẾT TIÊU ĐỀ "MERRY CHRISTMAS" -->
    <canvas
      ref="titleSparkleCanvasRef"
      class="pointer-events-none fixed inset-0 z-20 h-full w-full"
    />

    <!-- TIÊU ĐỀ THƯ PHÁP 2 TẦNG "MERRY / CHRISTMAS" VẼ NÉT BÚT TRÊN THÂN CÂY THÔNG -->
    <transition name="merry-title-fade">
      <div
        v-if="isMerryTitleVisible"
        class="merry-title-stage pointer-events-none fixed inset-x-0 z-20 flex justify-center"
      >
        <div
          class="merry-title-float"
          :class="{ 'is-floating': titleIdleActive }"
          :style="titleShimmerStyle"
        >
            <svg
              viewBox="0 0 780 145"
              class="merry-title-svg"
              :class="activeTheme === 'aurora' ? 'is-aurora' : 'is-rose'"
              role="img"
              :aria-label="`${titleLine1} ${titleLine2}`"
            >
              <defs>
                <linearGradient id="merryRoseFill" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stop-color="#ffffff" />
                  <stop offset="56%" stop-color="#ffe0ee" />
                  <stop offset="100%" stop-color="#f4a9c9" />
                </linearGradient>
                <linearGradient id="merryAuroraFill" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stop-color="#ffffff" />
                  <stop offset="56%" stop-color="#ddf6ff" />
                  <stop offset="100%" stop-color="#9be3ff" />
                </linearGradient>
              </defs>

              <!-- 1 hàng ngang duy nhất: vẽ nét viền chữ ký trước, đổ màu sáng sau -->
              <text
                ref="titleLine1Ref"
                x="390"
                y="98"
                text-anchor="middle"
                class="svg-calligraphy-fill font-script text-[104px]"
                :style="line2FillStyle"
              >{{ titleLine1 }} {{ titleLine2 }}</text>
              <text
                x="390"
                y="98"
                text-anchor="middle"
                class="svg-calligraphy-stroke font-script text-[104px]"
                :style="line2StrokeStyle"
              >{{ titleLine1 }} {{ titleLine2 }}</text>
            </svg>
        </div>
      </div>
    </transition>

    <!-- GÓC TRÊN BÊN TRÁI: MỞ THƯ TAY 7 GIAI ĐOẠN -->
    <div class="fixed top-4 left-4 sm:top-6 sm:left-6 z-30 flex items-center gap-2">
      <button
        type="button"
        @click="triggerTreeClickInteraction"
        class="h-9 sm:h-10 px-3.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-xs font-medium text-white/95 flex items-center gap-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition active:scale-95"
      >
        <span>✉️</span>
        <span>Thư tay 3D</span>
      </button>
    </div>

    <!-- GÓC TRÊN BÊN PHẢI: ĐỔI CHỦ ĐỀ, XEM LẠI INTRO & ÂM THANH -->
    <div class="fixed top-4 right-4 sm:top-6 sm:right-6 z-30 flex items-center gap-2">
      <button
        type="button"
        @click="toggleTheme"
        class="h-9 sm:h-10 px-3 sm:px-3.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-xs font-medium text-white/95 flex items-center gap-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition active:scale-95"
      >
        <span>{{ activeTheme === 'rose_stardust' ? '🌸' : '🌌' }}</span>
        <span class="hidden sm:inline">{{ activeTheme === 'rose_stardust' ? 'Bụi sao hồng' : 'Cực quang' }}</span>
      </button>

      <button
        type="button"
        @click="replaySummoningIntro"
        title="Xem lại hiệu ứng triệu hồi"
        class="h-9 sm:h-10 px-3 sm:px-3.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-xs font-medium text-white/95 flex items-center gap-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition active:scale-95"
      >
        <span>↺</span>
        <span class="hidden sm:inline">Xem lại hiệu ứng</span>
      </button>

      <button
        type="button"
        @click="emit('toggle-music')"
        :aria-label="isMusicPlaying ? 'Tắt nhạc' : 'Bật nhạc'"
        class="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-[#ffd7e8] flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition active:scale-95"
      >
        <svg v-if="isMusicPlaying" viewBox="0 0 24 24" class="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M11 5L6 9H2v6h4l5 4V5z" />
          <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
        </svg>
        <svg v-else viewBox="0 0 24 24" class="w-4 h-4 sm:w-5 sm:h-5 opacity-70" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M11 5L6 9H2v6h4l5 4V5z" />
          <line x1="23" y1="9" x2="17" y2="15" />
          <line x1="17" y1="9" x2="23" y2="15" />
        </svg>
      </button>
    </div>

    <!-- CỤM ĐIỀU KHIỂN NỔI PHÍA DƯỚI GIỮA (LỜI CHÚC PHÁT SÁNG + 3 CHẾ ĐỘ BIẾN HÌNH HẠT) -->
    <div
      v-show="morphMode !== 'to_letter'"
      class="pointer-events-none fixed bottom-4 sm:bottom-6 inset-x-3 z-30 flex flex-col items-center gap-2.5"
    >
      <!-- Dải lời chúc phát sáng luân phiên — bấm vào để xem câu chúc tiếp theo -->
      <transition name="wish-swap" mode="out-in">
        <button
          :key="activeWishIndex"
          type="button"
          @click="cycleWish"
          class="pointer-events-auto max-w-[92vw] px-5 sm:px-7 py-2 sm:py-2.5 rounded-full bg-white/10 hover:bg-white/15 backdrop-blur-md border text-xs sm:text-sm font-medium text-white/95 tracking-wide transition-all duration-300 hover:scale-[1.02] active:scale-95"
          :class="
            activeTheme === 'aurora'
              ? 'border-[#8be3ff]/55 shadow-[0_0_24px_rgba(110,220,255,0.28)]'
              : 'border-[#ffb5d2]/55 shadow-[0_0_24px_rgba(255,155,200,0.28)]'
          "
        >
          {{ currentWishText }}
        </button>
      </transition>

      <!-- Thanh pill gọn chuyển đổi trực tiếp 3 hình thái hạt + mở lời chúc -->
      <div class="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
        <button
          type="button"
          @click="setMorphMode('tree')"
          class="px-3.5 py-1.5 rounded-full backdrop-blur-md border text-[11px] sm:text-xs font-medium transition active:scale-95"
          :class="
            morphMode === 'tree'
              ? 'bg-white/22 border-white/60 text-white'
              : 'bg-black/35 border-white/20 text-white/75 hover:text-white'
          "
        >
          🌲 Cây thông
        </button>
        <button
          type="button"
          @click="setMorphMode('text')"
          class="px-3.5 py-1.5 rounded-full backdrop-blur-md border text-[11px] sm:text-xs font-medium transition active:scale-95"
          :class="
            morphMode === 'text'
              ? 'bg-white/22 border-white/60 text-white'
              : 'bg-black/35 border-white/20 text-white/75 hover:text-white'
          "
        >
          ✨ Chữ hạt
        </button>
        <button
          type="button"
          @click="setMorphMode('heart')"
          class="px-3.5 py-1.5 rounded-full backdrop-blur-md border text-[11px] sm:text-xs font-medium transition active:scale-95"
          :class="
            morphMode === 'heart'
              ? 'bg-white/22 border-white/60 text-white'
              : 'bg-black/35 border-white/20 text-white/75 hover:text-white'
          "
        >
          💖 Trái tim 3D
        </button>
        <button
          type="button"
          @click="triggerTreeClickInteraction"
          class="px-3.5 py-1.5 rounded-full bg-white/12 hover:bg-white/22 backdrop-blur-md border border-white/30 text-[11px] sm:text-xs font-medium text-white transition active:scale-95"
        >
          💌 Mở hộp thư
        </button>
      </div>
    </div>

    <!-- MODAL XEM PHÓNG TO KHI CHẠM VÀO 1 THẺ ẢNH QUAY QUANH TRÁI TIM 3D -->
    <transition name="modal-fade">
      <div
        v-if="previewPhotoCard"
        class="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
        @click.self="previewPhotoCard = null"
      >
        <div class="relative w-full max-w-xs rounded-3xl p-4 bg-[#12101a]/90 border border-[#ffb5d2]/45 text-center shadow-2xl">
          <button
            type="button"
            @click="previewPhotoCard = null"
            class="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white text-sm flex items-center justify-center"
          >
            ×
          </button>
          <img
            v-if="previewPhotoCard.src"
            :src="previewPhotoCard.src"
            alt=""
            class="w-56 h-56 mx-auto rounded-2xl object-cover shadow-lg"
          />
          <p class="mt-3 text-xs sm:text-sm text-white/90 leading-relaxed">
            {{ previewPhotoCard.caption }}
          </p>
        </div>
      </div>
    </transition>
  </section>
</template>

<style scoped>
.wish-swap-enter-active,
.wish-swap-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}
.wish-swap-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.wish-swap-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.32s ease, transform 0.32s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
  transform: scale(0.96);
}

/* ============================================================================
   TIÊU ĐỀ THƯ PHÁP 2 TẦNG "MERRY / CHRISTMAS" VẼ NÉT BÚT PHÍA TRÊN ĐỈNH CÂY
   ============================================================================ */
.merry-title-stage {
  top: clamp(62px, 8.2vh, 84px);
}

@media (min-width: 640px) {
  .merry-title-stage {
    top: clamp(22px, 4.2vh, 44px);
  }
}

.merry-title-float {
  will-change: transform;
}

.merry-title-float.is-floating {
  animation: merryTitleFloat 5s ease-in-out infinite;
}

.merry-title-svg {
  width: min(92vw, 390px);
  height: auto;
  overflow: visible;
}

@media (min-width: 640px) {
  .merry-title-svg {
    width: min(58vw, 600px);
  }
}

.svg-calligraphy-fill {
  font-weight: 400;
  letter-spacing: 0.015em;
  stroke: none;
}

.svg-calligraphy-stroke {
  font-weight: 400;
  letter-spacing: 0.015em;
  fill: none;
  stroke-width: 1.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.merry-title-svg.is-rose .svg-calligraphy-fill {
  fill: url(#merryRoseFill);
}

.merry-title-svg.is-rose .svg-calligraphy-stroke {
  stroke: #ffe6f2;
}

.merry-title-svg.is-rose {
  filter:
    drop-shadow(0 2px 8px rgba(4, 4, 10, 0.92))
    drop-shadow(0 0 16px rgba(4, 4, 10, 0.72))
    drop-shadow(0 0 14px rgba(244, 169, 201, 0.56));
}

.merry-title-svg.is-aurora .svg-calligraphy-fill {
  fill: url(#merryAuroraFill);
}

.merry-title-svg.is-aurora .svg-calligraphy-stroke {
  stroke: #e4f8ff;
}

.merry-title-svg.is-aurora {
  filter:
    drop-shadow(0 2px 8px rgba(3, 10, 22, 0.92))
    drop-shadow(0 0 16px rgba(3, 10, 22, 0.72))
    drop-shadow(0 0 14px rgba(130, 222, 255, 0.54));
}

@keyframes merryTitleFloat {
  0%,
  100% {
    transform: translate3d(0, 0px, 0);
  }
  50% {
    transform: translate3d(0, -4px, 0);
  }
}

.merry-title-fade-enter-active,
.merry-title-fade-leave-active {
  transition: opacity 0.55s ease, transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), filter 0.55s ease;
}

.merry-title-fade-enter-from,
.merry-title-fade-leave-to {
  opacity: 0;
  transform: translate3d(0, -10px, 0);
  filter: blur(4px);
}

@media (prefers-reduced-motion: reduce) {
  .merry-title-float.is-floating {
    animation: none !important;
  }
  .svg-calligraphy-stroke {
    stroke-dashoffset: 0 !important;
    stroke-opacity: 0 !important;
  }
  .svg-calligraphy-fill {
    fill-opacity: 1 !important;
  }
  .merry-title-fade-enter-from,
  .merry-title-fade-leave-to {
    transform: none;
    filter: none;
  }
}
</style>
