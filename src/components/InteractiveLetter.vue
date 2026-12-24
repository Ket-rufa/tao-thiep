<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useChristmasAudio } from '../composables/useChristmasAudio.js'
import {
  buildCompactSharePayload,
  encodeSharePayload,
  decodeSharePayload,
} from '../utils/shareLinkCodec.js'

/**
 * ============================================================================
 * CẤU HÌNH NỘI DUNG BỨC THƯ (Chỉnh sửa toàn bộ thông tin cá nhân hóa tại đây)
 * ============================================================================
 */
const LETTER_CONFIG = {
  recipientName: 'Bạn',
  senderName: 'Một người bạn',
  dateText: 'ngày 24 tháng 12, 2026',
  dateTextEn: 'December 24, 2026',
  postmarkDate: '24.12.2026',
  paragraphs: [
    'Chúc bạn một mùa Giáng Sinh thật vui, thật khỏe và bình an bên gia đình cùng những người thân thiết.',
    'Một năm qua chắc hẳn có không ít ngày bận rộn và áp lực. Hy vọng mấy ngày cuối năm này bạn được nghỉ ngơi thoải mái hơn, ăn ngon hơn và gặp thật nhiều chuyện vui.',
    'Chúc mọi dự định sắp tới của bạn đều suôn sẻ.',
    'Giáng Sinh an lành nhé!',
  ],
  paragraphsEn: [
    'Wishing you a relaxed, happy, and peaceful Christmas with the people who matter most to you.',
    'This past year has probably been full of busy days and long stretches. I hope these last days of December bring you good rest, good food, and plenty of reasons to smile.',
    'Wishing you smooth sailing with everything you have planned ahead.',
    'Merry Christmas!',
  ],
  signature: 'Thân gửi',
  signatureEn: 'Warmly',
  photos: [
    {
      id: 1,
      title: 'Đêm Noel cuối năm',
      titleEn: 'Christmas Eve',
      date: '24 · 12 · 2026',
      note: 'Tạm gác lại hết việc bận rộn, tận hưởng một buổi tối cuối năm thật thoải mái nhé.',
      noteEn: 'Set the busy work aside and enjoy a quiet, easygoing Christmas evening.',
      // Có thể thay bằng URL ảnh thật (ví dụ '/photos/photo1.jpg' hoặc 'https://...')
      imageUrl: '',
      artTheme: 'twilight',
    },
    {
      id: 2,
      title: 'Cốc cacao nóng',
      titleEn: 'Warm Cocoa Break',
      date: '19 · 11 · 2026',
      note: 'Trời lạnh có một cốc đồ uống nóng với vài câu chuyện vui là đủ thấy dễ chịu rồi.',
      noteEn: 'A hot drink and good company on a chilly evening is all it takes.',
      imageUrl: '',
      artTheme: 'cocoa',
    },
    {
      id: 3,
      title: 'Khép lại năm cũ',
      titleEn: 'Wrapping Up the Year',
      date: '31 · 12 · 2026',
      note: 'Cảm ơn vì đã đồng hành trong năm vừa qua. Chúc năm mới nhiều sức khỏe và thật nhiều niềm vui mới.',
      noteEn: 'Thanks for being part of this year. Wishing you good health and great things ahead.',
      imageUrl: '',
      artTheme: 'lanterns',
    },
  ],
  // Để trống để dùng nhạc nền piano / hộp nhạc Web Audio tích hợp; điền link MP3/OGG nếu muốn phát file nhạc riêng
  musicUrl: '',
}

const props = defineProps({
  // Cho phép truyền dữ liệu tùy chỉnh từ App cha (ví dụ lấy từ URL ?to= & ?msg=)
  initialRecipient: {
    type: String,
    default: '',
  },
  initialSender: {
    type: String,
    default: '',
  },
  initialMessage: {
    type: String,
    default: '',
  },
  // 'pastel' (nền sương mai xanh pastel như mẫu) | 'christmas' (đêm Giáng Sinh lục bảo nhung đỏ)
  initialTheme: {
    type: String,
    default: 'pastel',
  },
  showBackButton: {
    type: Boolean,
    default: false,
  },
  // Phát hiệu ứng cây thông hạt nổ bung & gom thành phong bì khi mở thẳng link ?view=letter
  playIntroBurst: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close', 'reply-submitted'])

// Tạo tranh minh họa Polaroid sắc nét dạng SVG Data URI làm ảnh mặc định (khi chưa gán imageUrl thật)
function createPolaroidArtwork(theme) {
  const palettes = {
    twilight: {
      sky1: '#1d2948',
      sky2: '#485983',
      glow: '#ffd285',
      accent: '#f48c9d',
      ground: '#d9e3f0',
      sil: '#161f38',
    },
    cocoa: {
      sky1: '#3b242a',
      sky2: '#7a4549',
      glow: '#ffcf87',
      accent: '#f7b29c',
      ground: '#efe2d6',
      sil: '#2b191d',
    },
    lanterns: {
      sky1: '#102826',
      sky2: '#23534c',
      glow: '#ffe08a',
      accent: '#e8a27c',
      ground: '#d9e8e4',
      sil: '#0c1c1a',
    },
  }
  const p = palettes[theme] || palettes.twilight
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 360">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${p.sky1}"/>
        <stop offset="68%" stop-color="${p.sky2}"/>
        <stop offset="100%" stop-color="${p.accent}" stop-opacity="0.72"/>
      </linearGradient>
      <radialGradient id="moon" cx="50%" cy="42%" r="48%">
        <stop offset="0%" stop-color="${p.glow}" stop-opacity="0.95"/>
        <stop offset="45%" stop-color="${p.glow}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${p.glow}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="320" height="360" fill="url(#bg)"/>
    <circle cx="160" cy="148" r="115" fill="url(#moon)"/>
    <circle cx="160" cy="128" r="24" fill="#fff7df" opacity="0.92"/>
    <g fill="#ffffff" opacity="0.78">
      <circle cx="54" cy="52" r="2.2"/><circle cx="96" cy="84" r="1.5"/><circle cx="246" cy="64" r="2.4"/>
      <circle cx="272" cy="112" r="1.6"/><circle cx="72" cy="140" r="1.8"/><circle cx="222" cy="148" r="1.4"/>
      <circle cx="128" cy="48" r="1.3"/><circle cx="198" cy="40" r="2.0"/><circle cx="42" cy="108" r="1.4"/>
    </g>
    <path d="M0 282 Q82 252 162 272 T320 264 L320 360 L0 360 Z" fill="${p.ground}" opacity="0.94"/>
    <g fill="${p.sil}" opacity="0.92">
      <polygon points="44,274 68,208 92,274"/>
      <polygon points="50,248 68,194 86,248"/>
      <polygon points="236,272 264,196 292,272"/>
      <polygon points="244,242 264,182 284,242"/>
      <circle cx="143" cy="226" r="15"/>
      <path d="M124 278 Q126 242 143 242 Q160 242 162 278 Z"/>
      <circle cx="177" cy="233" r="13.5"/>
      <path d="M161 278 Q163 248 177 248 Q191 248 193 278 Z"/>
    </g>
    <path d="M160 198 C160 192 151 190 151 197 C151 203 160 208 160 212 C160 208 169 203 169 197 C169 190 160 192 160 198 Z" fill="#f26b7a" opacity="0.95"/>
    <g fill="${p.glow}" opacity="0.85">
      <circle cx="68" cy="222" r="2.5"/><circle cx="60" cy="244" r="2"/><circle cx="78" cy="252" r="2.2"/>
      <circle cx="264" cy="214" r="2.6"/><circle cx="252" cy="238" r="2"/><circle cx="275" cy="248" r="2.3"/>
    </g>
  </svg>`
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

// ============================================================================
// TRẠNG THÁI CHÍNH & MÁY TRẠNG THÁI 7 GIAI ĐOẠN (8 TRẠNG THÁI)
// 'preview' -> 'flipping' -> 'breaking_seal' -> 'opening_flap' -> 'sliding_out' -> 'unfolding' -> 'writing' -> 'complete'
// ============================================================================
const stage = ref('preview')
const lang = ref('vi')
const themeMode = ref(props.initialTheme === 'christmas' ? 'christmas' : 'pastel')
const { isMusicPlaying, startMusic, toggleMusic } = useChristmasAudio()
const isMuted = computed(() => !isMusicPlaying.value)
const showMoreMenu = ref(false)
const showReplyModal = ref(false)
const customizerTab = ref('letter') // 'letter' | 'photos' | 'share'
const shareEntryMode = ref('tree') // 'tree' (chạm cây thông mở thư) | 'letter' (mở thẳng phong bì)
const copiedLink = ref(false)
const STORAGE_KEY = 'christmas_interactive_letter_custom_v2'

function createDefaultLetterData() {
  return {
    recipientName: props.initialRecipient?.trim() || LETTER_CONFIG.recipientName,
    senderName: props.initialSender?.trim() || LETTER_CONFIG.senderName,
    dateText: LETTER_CONFIG.dateText,
    dateTextEn: LETTER_CONFIG.dateTextEn,
    postmarkDate: LETTER_CONFIG.postmarkDate,
    paragraphs: props.initialMessage?.trim()
      ? props.initialMessage
          .trim()
          .split(/\n+/)
          .map((line) => line.trim())
          .filter(Boolean)
      : [...LETTER_CONFIG.paragraphs],
    paragraphsEn: [...LETTER_CONFIG.paragraphsEn],
    signature: LETTER_CONFIG.signature,
    signatureEn: LETTER_CONFIG.signatureEn,
    photos: LETTER_CONFIG.photos.map((photo) => ({
      ...photo,
      resolvedImage: photo.imageUrl || createPolaroidArtwork(photo.artTheme),
    })),
  }
}

// Dữ liệu bức thư có thể tùy chỉnh trực tiếp qua modal Tùy chỉnh, URL hoặc props
const letterData = ref(createDefaultLetterData())

// Biểu mẫu tùy chỉnh toàn bộ bức thư & ảnh Polaroid
const customForm = ref({
  recipient: '',
  sender: '',
  dateText: '',
  postmarkDate: '',
  body: '',
  signature: '',
  theme: 'pastel',
  photos: [],
})

// Cờ điều phối các chi tiết vật lý trong chuỗi hoạt ảnh
const sealShattered = ref(false)
const flapOpened = ref(false)
const flapBehindLetter = ref(false)
const letterEmerging = ref(false)
const letterPromoted = ref(false)
const envelopeDrifted = ref(false)
const sheetUnfolded = ref(false)
const foldCompleted = ref(false)

// Bộ đếm ký tự viết bằng bút lông & tọa độ ngòi bút khóa theo pixel thật
const revealedCount = ref(0)
const quillVisible = ref(false)
const quillLeaving = ref(false)
const quillPos = ref({ x: 320, y: 20, tilt: 0, lift: 0 })

// Tham chiếu DOM và Canvas
const rootStageRef = ref(null)
const particleCanvasRef = ref(null)
const bgCanvasRef = ref(null)
const waxSealRef = ref(null)
const letterPaperRef = ref(null)
const charSpanRefs = new Map()

// Trạng thái khung nhìn kéo ngang có quán tính & xấp ảnh Polaroid bên trái
const panX = ref(0)
const isPanning = ref(false)
const activePhotoIdx = ref(0)
const isFrontPhotoFlipped = ref(false)
const isDeckCycling = ref(false)

// Quản lý toàn bộ timer / RAF / âm thanh để dọn sạch trong onUnmounted
const activeTimers = new Set()
let writingRafId = null
let particleRafId = null
let panInertiaRafId = null

// ============================================================================
// TÍNH TOÁN NỘI DUNG & CHUỖI KÝ TỰ UNICODE TIẾNG VIỆT (KHÔNG TÁCH DẤU)
// ============================================================================
const uiText = computed(() =>
  lang.value === 'vi'
    ? {
        titlePrefix: 'Thư gửi',
        fromPrefix: 'từ',
        viewAll: 'Xem toàn bộ',
        customizeBtn: 'Tùy chỉnh',
        tapToOpen: 'Chạm vào phong bì để mở thư',
        reply: 'Tùy chỉnh & Gửi',
        panHint: 'Kéo khung nhìn để xem ảnh bên cạnh · Chạm ảnh để lật',
        replay: 'Xem lại từ đầu',
        openCustomizer: 'Tùy chỉnh thư & ảnh',
        switchTheme: themeMode.value === 'pastel' ? 'Giao diện Đêm Giáng Sinh' : 'Giao diện Sương Mai Pastel',
        copyShare: copiedLink.value ? 'Đã sao chép liên kết!' : 'Sao chép liên kết',
        backToTree: 'Quay lại cây thông 3D',
        tapNextPhoto: 'Chạm lại để xem ảnh tiếp theo',
        replyTitle: 'Tùy chỉnh thư & gửi bạn bè',
        tabLetter: 'Nội dung',
        tabPhotos: 'Ảnh Polaroid',
        tabShare: 'Tạo link gửi',
        replyRecipient: 'Người nhận',
        replySender: 'Người gửi',
        dateLabel: 'Ngày trên thư',
        postmarkLabel: 'Ngày dấu bưu điện',
        replyMessage: 'Nội dung bức thư (xuống dòng để tách đoạn)',
        replySignature: 'Chữ ký cuối thư',
        themeLabel: 'Phong cách phong bì & nền',
        themePastel: 'Sương Mai Pastel',
        themeChristmas: 'Đêm Giáng Sinh',
        uploadPhoto: 'Chọn ảnh từ máy',
        photoUrlPlaceholder: 'Hoặc dán link ảnh công khai (https://...)',
        photoTitleLabel: 'Tiêu đề ảnh',
        photoDateLabel: 'Ngày kỷ niệm',
        photoNoteLabel: 'Lời nhắn mặt sau ảnh',
        addPhoto: '+ Thêm ảnh kỷ niệm',
        removePhoto: 'Xóa',
        shareModeTree: 'Mở từ cây thông 3D',
        shareModeLetter: 'Mở thẳng phong bì thư',
        shareLocalNote: 'Lưu ý: Ảnh tải từ máy được lưu cục bộ trên trình duyệt này. Để người nhận ở máy khác cũng thấy ảnh riêng qua link, hãy dán link ảnh công khai (https://...) ở tab Ảnh Polaroid.',
        resetDefault: 'Mặc định',
        saveApply: 'Lưu & xem ngay',
        replySubmit: 'Lưu & phát mở thư',
        replyCancel: 'Đóng',
      }
    : {
        titlePrefix: 'Letter to',
        fromPrefix: 'from',
        viewAll: 'Skip to end',
        customizeBtn: 'Customize',
        tapToOpen: 'Tap the envelope to open',
        reply: 'Customize & Send',
        panHint: 'Drag view to see photos beside · Tap photo to flip',
        replay: 'Replay animation',
        openCustomizer: 'Customize letter & photos',
        switchTheme: themeMode.value === 'pastel' ? 'Switch to Christmas Midnight' : 'Switch to Misty Pastel',
        copyShare: copiedLink.value ? 'Link copied!' : 'Copy share link',
        backToTree: 'Back to 3D Christmas Tree',
        tapNextPhoto: 'Tap again for next photo',
        replyTitle: 'Customize Letter & Share',
        tabLetter: 'Letter',
        tabPhotos: 'Polaroids',
        tabShare: 'Share Link',
        replyRecipient: 'Recipient',
        replySender: 'Sender',
        dateLabel: 'Letter date',
        postmarkLabel: 'Postmark date',
        replyMessage: 'Letter body (line breaks create paragraphs)',
        replySignature: 'Signature',
        themeLabel: 'Envelope & backdrop theme',
        themePastel: 'Misty Pastel',
        themeChristmas: 'Christmas Midnight',
        uploadPhoto: 'Upload image',
        photoUrlPlaceholder: 'Or paste public image URL (https://...)',
        photoTitleLabel: 'Photo title',
        photoDateLabel: 'Date',
        photoNoteLabel: 'Back memory note',
        addPhoto: '+ Add Polaroid photo',
        removePhoto: 'Remove',
        shareModeTree: 'Start at 3D Christmas Tree',
        shareModeLetter: 'Open envelope directly',
        shareLocalNote: 'Note: Uploaded local photos are saved on this device. To share custom photos via link with someone else, paste public image URLs (https://...) in the Polaroids tab.',
        resetDefault: 'Reset default',
        saveApply: 'Save & view',
        replySubmit: 'Save & play opening',
        replyCancel: 'Close',
      }
)

const activeDateText = computed(() =>
  lang.value === 'vi' ? letterData.value.dateText : letterData.value.dateTextEn
)
const activeGreeting = computed(() => {
  const name = (letterData.value.recipientName || '').trim()
  if (!name) return ''
  return lang.value === 'vi' ? `Gửi ${name},` : `Dear ${name},`
})
const activeParagraphs = computed(() =>
  lang.value === 'vi' ? letterData.value.paragraphs : letterData.value.paragraphsEn
)
const activeSignature = computed(() =>
  lang.value === 'vi' ? letterData.value.signature : letterData.value.signatureEn
)
const activeSenderName = computed(() => {
  const sender = (letterData.value.senderName || '').trim()
  const sig = (activeSignature.value || '').trim()
  if (!sender || sender.toLowerCase() === sig.toLowerCase()) return ''
  return sender
})

// Chia bức thư thành các phần tử ký tự nguyên vẹn (Array.from) kèm chỉ số toàn cục để đo tọa độ chính xác
const tokenizedLetter = computed(() => {
  let cursor = 0
  const dateChars = Array.from(activeDateText.value).map((char) => ({
    char,
    idx: cursor++,
    section: 'date',
  }))

  const greetingChars = Array.from(activeGreeting.value).map((char) => ({
    char,
    idx: cursor++,
    section: 'greeting',
  }))

  const paragraphBlocks = activeParagraphs.value.map((text, pIdx) => ({
    id: `p-${pIdx}`,
    chars: Array.from(text).map((char) => ({
      char,
      idx: cursor++,
      section: `p-${pIdx}`,
    })),
  }))

  const signatureChars = Array.from(activeSignature.value).map((char) => ({
    char,
    idx: cursor++,
    section: 'signature',
  }))

  const senderChars = Array.from(activeSenderName.value).map((char) => ({
    char,
    idx: cursor++,
    section: 'sender',
  }))

  return {
    dateChars,
    greetingChars,
    paragraphBlocks,
    signatureChars,
    senderChars,
    total: cursor,
  }
})

const orderedPhotos = computed(() => {
  const list = letterData.value.photos
  if (!list.length) return []
  const front = list[activePhotoIdx.value % list.length]
  const back = list[(activePhotoIdx.value + 1) % list.length]
  return { front, back, total: list.length }
})

const stageIndex = computed(() => {
  const order = [
    'preview',
    'flipping',
    'breaking_seal',
    'opening_flap',
    'sliding_out',
    'unfolding',
    'writing',
    'complete',
  ]
  return order.indexOf(stage.value)
})

function setCharRef(idx, el) {
  if (el) {
    charSpanRefs.set(idx, el)
  } else {
    charSpanRefs.delete(idx)
  }
}

function scheduleTimer(fn, delay) {
  const id = window.setTimeout(() => {
    activeTimers.delete(id)
    fn()
  }, delay)
  activeTimers.add(id)
  return id
}

function clearAllTimers() {
  activeTimers.forEach((id) => clearTimeout(id))
  activeTimers.clear()
  if (writingRafId) {
    cancelAnimationFrame(writingRafId)
    writingRafId = null
  }
}

// ============================================================================
// HỆ THỐNG ÂM THANH NỀN (DÙNG CHUNG YOUTUBE IFRAME PLAYER TỪ 1:25)
// ============================================================================
function startAmbientAudio() {
  startMusic(false)
}

function toggleMute() {
  toggleMusic()
}

// ============================================================================
// HỆ THỐNG HẠT CANVAS 60FPS: MẢNH SÁP VỠ THEO TRỌNG LỰC + HOA TUYẾT MỜ TRÊN GIẤY
// ============================================================================
const waxShards = []
const paperFlakes = []
const ambientFlakes = []
const bgStars = []
const bgDomeDots = []
const bgSnowDots = []
let lastParticleTs = 0

// Trạng thái hiệu ứng nổ cây thông hạt -> gom thành phong bì khi mở thẳng ?view=letter
const introBurstActive = ref(false)
const envelopeRevealReady = ref(!props.playIntroBurst)
const INTRO_BURST_DURATION = 2.48
let introBurstElapsed = 0
const introParticles = []

function buildIntroBurstParticles() {
  const vw = window.innerWidth || 1280
  const vh = window.innerHeight || 720
  const cx = vw * 0.5
  const cy = vh * 0.5

  // Khớp đúng kích thước phong bì thật (--env-w = min(84vw, 396px), --env-h = envW * 0.68)
  const envW = Math.min(vw * 0.84, 396)
  const envH = envW * 0.68
  const treeH = Math.min(vh * 0.44, 320)
  const treeMaxR = treeH * 0.42
  const treeBaseY = cy + treeH * 0.46

  const isXmas = themeMode.value === 'christmas'
  const treePalette = isXmas
    ? ['#fff8eb', '#f6d365', '#f5b3a0', '#ffcfd6']
    : ['#ffffff', '#c7e9fb', '#ffd9ec', '#e9f6ff']
  const envBorderColor = isXmas ? '#f6d365' : '#e6f5ff'
  const envBodyColor = isXmas ? '#c93a44' : '#9ad0eb'
  const waxColor = isXmas ? '#ffd36b' : '#2fb4de'

  const count = vw < 640 ? 480 : 720
  introParticles.length = 0

  for (let i = 0; i < count; i++) {
    // 1. Tọa độ cây thông hạt 12 tầng mềm mại ở trung tâm
    const u = Math.random()
    const hNorm = Math.pow(u, 0.86) // dày hơn ở phần tán dưới
    const tierWave = 0.82 + 0.18 * Math.pow(Math.abs(Math.sin(hNorm * Math.PI * 11)), 0.7)
    const maxRAtH = treeMaxR * (1 - hNorm * 0.96) * tierWave
    const radFrac = Math.pow(Math.random(), 0.55)
    const ang = Math.random() * Math.PI * 2
    let tx = cx + Math.cos(ang) * maxRAtH * radFrac
    let ty = treeBaseY - hNorm * treeH + Math.sin(ang) * maxRAtH * radFrac * 0.08
    let tColor = treePalette[i % treePalette.length]
    // Một ít hạt tạo điểm nhấn ngôi sao/nơ trên đỉnh
    if (i < 24) {
      const sa = (i / 24) * Math.PI * 2
      const sr = (i % 2 === 0 ? 15 : 6.5) * (0.85 + Math.random() * 0.25)
      tx = cx + Math.cos(sa - Math.PI / 2) * sr
      ty = treeBaseY - treeH - 12 + Math.sin(sa - Math.PI / 2) * sr
      tColor = isXmas ? '#ffe18c' : '#ffcee6'
    }

    // 2. Hướng nổ bung tỏa tròn 3D kèm chút ngẫu nhiên tự nhiên
    const dx = tx - cx
    const dy = ty - (cy + 8)
    const len = Math.max(18, Math.hypot(dx, dy))
    const burstSpeed = Math.min(vw, vh) * (0.28 + Math.random() * 0.44)
    const ex = (dx / len) * burstSpeed + (Math.random() - 0.5) * 140
    const ey = (dy / len) * burstSpeed + (Math.random() - 0.5) * 140

    // 3. Tọa độ đích xếp khít thành hình phong bì thư (viền ngoài, nắp V, nếp gấp, dấu sáp giữa)
    let px = cx
    let py = cy
    let pColor = envBodyColor
    const role = Math.random()

    if (role < 0.34) {
      // Viền chữ nhật ngoài của phong bì
      const edge = Math.floor(Math.random() * 4)
      const f = Math.random() - 0.5
      if (edge === 0) { px = cx + f * envW; py = cy - envH * 0.5 }
      else if (edge === 1) { px = cx + f * envW; py = cy + envH * 0.5 }
      else if (edge === 2) { px = cx - envW * 0.5; py = cy + f * envH }
      else { px = cx + envW * 0.5; py = cy + f * envH }
      pColor = envBorderColor
    } else if (role < 0.54) {
      // Nắp tam giác chữ V từ 2 góc trên xuống giữa
      const side = Math.random() < 0.5 ? -1 : 1
      const s = Math.random()
      px = cx + side * envW * 0.5 * s
      py = cy + 0.04 * envH - s * envH * 0.54
      pColor = envBorderColor
    } else if (role < 0.66) {
      // Hai đường chéo nếp gấp dưới
      const side = Math.random() < 0.5 ? -1 : 1
      const s = Math.random()
      px = cx + side * envW * 0.5 * (0.2 + s * 0.8)
      py = cy + 0.08 * envH + s * envH * 0.42
      pColor = envBorderColor
    } else if (role < 0.74) {
      // Dấu sáp phát sáng tròn chính giữa phong bì
      const wa = Math.random() * Math.PI * 2
      const wr = Math.sqrt(Math.random()) * Math.min(envW, envH) * 0.095
      px = cx + Math.cos(wa) * wr
      py = cy + 0.04 * envH + Math.sin(wa) * wr
      pColor = waxColor
    } else {
      // Hạt bụi sao phủ đều bên trong thân phong bì
      px = cx + (Math.random() - 0.5) * envW * 0.94
      py = cy + (Math.random() - 0.5) * envH * 0.92
      pColor = Math.random() < 0.25 ? '#ffffff' : envBodyColor
    }

    introParticles.push({
      tx,
      ty,
      ex,
      ey,
      px,
      py,
      size: 1.4 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
      tColor,
      pColor,
    })
  }
}

function startIntroBurst() {
  buildIntroBurstParticles()
  introBurstElapsed = 0
  introBurstActive.value = true
  envelopeRevealReady.value = false
}

function scheduleAutoOpen(delayMs = 700) {
  scheduleTimer(() => {
    if (stage.value === 'preview' && !showReplyModal.value && !introBurstActive.value) {
      startOpeningSequence()
    }
  }, delayMs)
}

function skipIntroBurst(autoOpenAfter = false) {
  if (!introBurstActive.value) return
  introBurstActive.value = false
  envelopeRevealReady.value = true
  introParticles.length = 0
  if (autoOpenAfter) {
    scheduleAutoOpen(2200)
  }
}

function renderIntroBurst(ctx, vw, vh, dt, elapsedSec) {
  if (!introBurstActive.value) return
  introBurstElapsed += dt
  const t = introBurstElapsed
  const cx = vw * 0.5
  const cy = vh * 0.5
  const isXmas = themeMode.value === 'christmas'

  // Mở dần phong bì thật & thẻ thông tin ở nhịp cuối (1.98–2.48s)
  if (t >= 1.98 && !envelopeRevealReady.value) {
    envelopeRevealReady.value = true
  }

  // Vẽ vòng sóng xung kích dịu lúc vừa nổ (0.85–1.52s)
  if (t >= 0.85 && t < 1.52) {
    const rp = (t - 0.85) / 0.67
    const r = 18 + rp * Math.min(vw, vh) * 0.44
    ctx.save()
    ctx.globalAlpha = Math.max(0, (1 - rp) * 0.55)
    ctx.strokeStyle = isXmas ? '#ffe29c' : '#d8f1ff'
    ctx.lineWidth = 2.2 * (1 - rp * 0.6)
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  const fadeOut = t >= 2.02 ? Math.max(0, 1 - (t - 2.02) / 0.46) : 1
  const appear = Math.min(1, t / 0.35)

  ctx.save()
  ctx.globalCompositeOperation = 'lighter'

  for (let i = 0; i < introParticles.length; i++) {
    const p = introParticles[i]
    let x = p.tx
    let y = p.ty
    let color = p.tColor
    let scale = 1

    if (t < 0.65) {
      // Nhịp 1: Cây thông hạt lấp lánh hiện lên
      const e = 1 - Math.pow(1 - Math.min(1, t / 0.55), 3)
      x = cx + (p.tx - cx) * (0.84 + 0.16 * e)
      y = cy + (p.ty - cy) * (0.84 + 0.16 * e)
      scale = 0.85 + 0.25 * Math.sin(elapsedSec * 7 + p.phase)
    } else if (t < 0.85) {
      // Nhịp 2: Co nhẹ vào tâm lấy đà
      const sq = 1 - ((t - 0.65) / 0.2) * 0.18
      x = cx + (p.tx - cx) * sq
      y = cy + (p.ty - cy) * sq
      scale = 1.05
    } else if (t < 1.42) {
      // Nhịp 3: Nổ bung toàn bộ hạt ra không gian
      const bp = (t - 0.85) / 0.57
      const easeOut = 1 - Math.pow(1 - bp, 3)
      const sx = cx + (p.tx - cx) * 0.82
      const sy = cy + (p.ty - cy) * 0.82
      x = sx + p.ex * easeOut
      y = sy + p.ey * easeOut
      color = Math.sin(bp * Math.PI) > 0.55 ? '#ffffff' : p.tColor
      scale = 1.15 - bp * 0.15
    } else {
      // Nhịp 4: Xoáy hút ngược gom khít thành hình phong bì thư tay
      const gp = Math.min(1, (t - 1.42) / 0.62)
      const easeInOut = gp < 0.5 ? 4 * gp * gp * gp : 1 - Math.pow(-2 * gp + 2, 3) / 2
      const sx = cx + (p.tx - cx) * 0.82 + p.ex
      const sy = cy + (p.ty - cy) * 0.82 + p.ey
      const swirl = (1 - easeInOut) * 0.72
      const ang = swirl * (i % 2 === 0 ? 1 : -1)
      const dx = sx + (p.px - sx) * easeInOut - cx
      const dy = sy + (p.py - sy) * easeInOut - cy
      x = cx + dx * Math.cos(ang) - dy * Math.sin(ang) * 0.45
      y = cy + dx * Math.sin(ang) * 0.45 + dy * Math.cos(ang)
      color = gp > 0.35 ? p.pColor : p.tColor
      scale = 0.92 + Math.sin(gp * Math.PI) * 0.25
    }

    const alpha = appear * fadeOut * (0.68 + 0.32 * Math.sin(elapsedSec * 9 + p.phase))
    if (alpha <= 0.02) continue
    ctx.globalAlpha = Math.min(1, alpha)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, Math.max(0.8, p.size * scale), 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()

  if (t >= INTRO_BURST_DURATION) {
    skipIntroBurst(true)
  }
}

function initStarryBackground() {
  const w = window.innerWidth || 1280
  const h = window.innerHeight || 720

  // 1. Bầu trời sao lấp lánh phía sau (đồng bộ tông rose_stardust với sân khấu cây thông 3D)
  const starPalette = ['#ffffff', '#ffe6f2', '#fff1d4', '#e8dcff']
  const starCount = Math.min(200, Math.max(95, Math.round((w * h) / 7200)))
  bgStars.length = 0
  for (let i = 0; i < starCount; i++) {
    bgStars.push({
      x: Math.random() * w,
      y: Math.random() * h * 0.88,
      r: 0.55 + Math.pow(Math.random(), 2.2) * 1.45,
      alpha: 0.22 + Math.random() * 0.68,
      phase: Math.random() * Math.PI * 2,
      freq: 0.6 + Math.random() * 1.6,
      color: starPalette[i % starPalette.length],
    })
  }

  // 2. Vòm bụi sao cong ở phía đáy màn hình (giống đồi bụi sao dưới chân cây thông hạt)
  const domeCount = Math.min(360, Math.max(180, Math.round(w / 3.8)))
  bgDomeDots.length = 0
  for (let i = 0; i < domeCount; i++) {
    const u = Math.random() // 0..1 ngang màn hình
    const depth = Math.pow(Math.random(), 1.55) // tụ dày sát đường chân trời cong rồi thưa dần xuống dưới
    const nx = (u - 0.5) * 2
    const horizonY = h * (0.81 + nx * nx * 0.085)
    const y = horizonY + depth * (h - horizonY + 12)
    bgDomeDots.push({
      x: u * w,
      y,
      r: (0.65 + Math.random() * 1.15) * (1 - depth * 0.28),
      alpha: (0.18 + Math.random() * 0.62) * (1 - depth * 0.55),
      phase: Math.random() * Math.PI * 2,
      freq: 0.8 + Math.random() * 1.5,
      color: i % 5 === 0 ? '#ffd6e8' : i % 7 === 0 ? '#fff0d2' : '#f4f6ff',
    })
  }

  // 3. Tuyết chấm nhỏ rơi nền phía sau phong bì
  const snowCount = Math.min(95, Math.max(45, Math.round(w / 14)))
  bgSnowDots.length = 0
  for (let i = 0; i < snowCount; i++) {
    bgSnowDots.push({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.8 + Math.random() * 1.45,
      vy: 14 + Math.random() * 24,
      swayAmp: 6 + Math.random() * 14,
      swayFreq: 0.45 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.22 + Math.random() * 0.52,
    })
  }
}

function renderStarryBackground(ctx, vw, vh, dt, elapsedSec) {
  ctx.clearRect(0, 0, vw, vh)

  // Ánh sáng chân trời mảnh dịu ôm theo vòm bụi sao cong
  const glowGrad = ctx.createRadialGradient(vw * 0.5, vh * 1.08, vw * 0.05, vw * 0.5, vh * 0.96, Math.max(vw * 0.62, 320))
  glowGrad.addColorStop(0, 'rgba(255, 198, 224, 0.08)')
  glowGrad.addColorStop(0.5, 'rgba(128, 108, 168, 0.04)')
  glowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)')
  ctx.fillStyle = glowGrad
  ctx.fillRect(0, 0, vw, vh)

  // Vẽ bầu trời sao lấp lánh
  for (let i = 0; i < bgStars.length; i++) {
    const s = bgStars[i]
    const tw = 0.58 + 0.42 * Math.sin(elapsedSec * s.freq + s.phase)
    ctx.globalAlpha = s.alpha * tw
    ctx.fillStyle = s.color
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Vẽ vòm bụi sao cong ở phía dưới
  for (let i = 0; i < bgDomeDots.length; i++) {
    const d = bgDomeDots[i]
    const tw = 0.62 + 0.38 * Math.sin(elapsedSec * d.freq + d.phase)
    ctx.globalAlpha = d.alpha * tw
    ctx.fillStyle = d.color
    ctx.beginPath()
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Vẽ các chấm tuyết nhỏ rơi dịu phía sau phong bì
  ctx.fillStyle = '#f4f8ff'
  for (let i = 0; i < bgSnowDots.length; i++) {
    const n = bgSnowDots[i]
    n.x += Math.sin(elapsedSec * n.swayFreq + n.phase) * n.swayAmp * dt
    n.y += n.vy * dt
    if (n.y > vh + 8) {
      n.y = -8
      n.x = Math.random() * vw
    }
    if (n.x > vw + 8) n.x = -8
    if (n.x < -8) n.x = vw + 8
    ctx.globalAlpha = n.alpha
    ctx.beginPath()
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.globalAlpha = 1
}

function createAmbientFlake(randomY = false) {
  const w = window.innerWidth || 430
  const h = window.innerHeight || 900
  const meltsMidAir = Math.random() < 0.38
  return {
    x: Math.random() * w,
    y: randomY ? Math.random() * h : -14 - Math.random() * 60,
    vy: 24 + Math.random() * 34,
    swayAmp: 12 + Math.random() * 22,
    swayFreq: 0.75 + Math.random() * 1.1,
    phase: Math.random() * Math.PI * 2,
    size: 4 + Math.random() * 5.2,
    rot: Math.random() * Math.PI * 2,
    vRot: (Math.random() < 0.5 ? -1 : 1) * (0.35 + Math.random() * 0.75),
    baseAlpha: 0.36 + Math.random() * 0.42,
    meltY: meltsMidAir ? h * (0.36 + Math.random() * 0.48) : h * (0.82 + Math.random() * 0.17),
    melting: false,
    meltProgress: 0,
    meltDuration: 0.75 + Math.random() * 0.45,
  }
}

function initAmbientFlakes() {
  const w = window.innerWidth || 430
  const targetCount = Math.min(34, Math.max(18, Math.round(w / 40)))
  ambientFlakes.length = 0
  for (let i = 0; i < targetCount; i++) {
    ambientFlakes.push(createAmbientFlake(true))
  }
}

function resizeParticleCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const w = window.innerWidth
  const h = window.innerHeight
  ;[particleCanvasRef.value, bgCanvasRef.value].forEach((canvas) => {
    if (!canvas) return
    canvas.width = Math.floor(w * dpr)
    canvas.height = Math.floor(h * dpr)
    canvas.style.width = `${w}px`
    canvas.style.height = `${h}px`
    const ctx = canvas.getContext('2d')
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  })
  initStarryBackground()
}

function spawnWaxShatterParticles() {
  let cx = window.innerWidth / 2
  let cy = window.innerHeight / 2
  if (waxSealRef.value) {
    const r = waxSealRef.value.getBoundingClientRect()
    cx = r.left + r.width / 2
    cy = r.top + r.height / 2
  }

  const colors =
    themeMode.value === 'christmas'
      ? ['#e4ba64', '#cfa042', '#b38126', '#f2d48f']
      : ['#1b93c2', '#1377a0', '#3db1da', '#0d5f83']

  const count = 16
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * 0.92 + (i / (count - 1)) * Math.PI * 1.12 + (Math.random() - 0.5) * 0.25
    const speed = 55 + Math.random() * 145
    const size = 2.8 + Math.random() * 5.2
    // Tạo đa giác mảnh sáp bất đối xứng
    const sides = 4 + Math.floor(Math.random() * 3)
    const verts = []
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2
      const rad = size * (0.65 + Math.random() * 0.45)
      verts.push({ x: Math.cos(a) * rad, y: Math.sin(a) * rad })
    }
    waxShards.push({
      x: cx + (Math.random() - 0.5) * 26,
      y: cy + (Math.random() - 0.5) * 16,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 45 - Math.random() * 65,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 11,
      alpha: 1,
      life: 0,
      maxLife: 0.72 + Math.random() * 0.36,
      color: colors[i % colors.length],
      verts,
    })
  }
}

function spawnPaperSnowflake() {
  if (!letterPaperRef.value) return
  const r = letterPaperRef.value.getBoundingClientRect()
  if (r.width < 20 || r.height < 20) return
  paperFlakes.push({
    x: r.left + 22 + Math.random() * (r.width - 44),
    y: r.top + 36 + Math.random() * (r.height - 72),
    vx: (Math.random() - 0.5) * 10,
    vy: 9 + Math.random() * 13,
    size: 5 + Math.random() * 5.5,
    rot: Math.random() * Math.PI,
    vRot: (Math.random() - 0.5) * 0.85,
    life: 0,
    maxLife: 1.9 + Math.random() * 1.4,
  })
}

function drawSnowflakeGlyph(ctx, x, y, size, rot, alpha) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.strokeStyle =
    themeMode.value === 'christmas'
      ? `rgba(255, 240, 200, ${alpha})`
      : `rgba(255, 255, 255, ${alpha})`
  ctx.lineWidth = 1.45
  ctx.lineCap = 'round'
  for (let i = 0; i < 3; i++) {
    ctx.rotate(Math.PI / 3)
    ctx.beginPath()
    ctx.moveTo(-size, 0)
    ctx.lineTo(size, 0)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(size * 0.55, -size * 0.25)
    ctx.lineTo(size * 0.8, 0)
    ctx.lineTo(size * 0.55, size * 0.25)
    ctx.moveTo(-size * 0.55, -size * 0.25)
    ctx.lineTo(-size * 0.8, 0)
    ctx.lineTo(-size * 0.55, size * 0.25)
    ctx.stroke()
  }
  ctx.restore()
}

function stepParticles(ts) {
  particleRafId = requestAnimationFrame(stepParticles)
  const canvas = particleCanvasRef.value
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const dt = lastParticleTs ? Math.min((ts - lastParticleTs) / 1000, 0.05) : 0.016
  lastParticleTs = ts
  const elapsedSec = ts / 1000
  const vw = window.innerWidth
  const vh = window.innerHeight

  // Vẽ bầu trời sao, vòm bụi sao cong và tuyết nhỏ nền sau (z-0)
  const bgCtx = bgCanvasRef.value?.getContext('2d')
  if (bgCtx) {
    renderStarryBackground(bgCtx, vw, vh, dt, elapsedSec)
  }

  ctx.clearRect(0, 0, vw, vh)

  // Cập nhật hiệu ứng nổ cây thông -> gom thành phong bì & bông tuyết 6 cánh tan chảy
  renderIntroBurst(ctx, vw, vh, dt, elapsedSec)
  for (let i = 0; i < ambientFlakes.length; i++) {
    const f = ambientFlakes[i]
    if (!f.melting) {
      f.x += (8 + Math.sin(elapsedSec * f.swayFreq + f.phase) * f.swayAmp) * dt
      f.y += f.vy * dt
      f.rot += f.vRot * dt

      if (f.x > vw + 18) f.x = -18
      if (f.x < -18) f.x = vw + 18

      const fadeIn = Math.min(1, Math.max(0, (f.y + 12) / 56))
      drawSnowflakeGlyph(ctx, f.x, f.y, f.size, f.rot, f.baseAlpha * fadeIn)

      if (f.y >= f.meltY || f.y >= vh - 8) {
        f.melting = true
        f.meltProgress = 0
      }
    } else {
      f.meltProgress += dt / f.meltDuration
      const p = Math.min(1, f.meltProgress)
      f.y += f.vy * 0.16 * (1 - p) * dt
      f.rot += f.vRot * 0.4 * (1 - p) * dt

      // Nhịp nở nhẹ rồi thu nhỏ tan biến kèm quầng sương mỏng
      const scale = p < 0.2 ? 1 + (p / 0.2) * 0.12 : 1.12 * Math.pow(1 - (p - 0.2) / 0.8, 0.9)
      const alpha = f.baseAlpha * Math.pow(1 - p, 1.45)

      if (alpha > 0.01) {
        drawSnowflakeGlyph(ctx, f.x, f.y, Math.max(0.8, f.size * scale), f.rot, alpha)
      }

      const mistAlpha = Math.sin(p * Math.PI) * f.baseAlpha * 0.38
      if (mistAlpha > 0.01) {
        const mistR = f.size * (0.7 + p * 1.4)
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, mistR)
        g.addColorStop(0, `rgba(255, 255, 255, ${mistAlpha})`)
        g.addColorStop(1, 'rgba(255, 255, 255, 0)')
        ctx.fillStyle = g
        ctx.beginPath()
        ctx.arc(f.x, f.y, mistR, 0, Math.PI * 2)
        ctx.fill()
      }

      if (p >= 1) {
        ambientFlakes[i] = createAmbientFlake(false)
      }
    }
  }

  // Cập nhật các mảnh sáp vỡ bay ra và rơi theo trọng lực
  for (let i = waxShards.length - 1; i >= 0; i--) {
    const s = waxShards[i]
    s.life += dt
    if (s.life >= s.maxLife) {
      waxShards.splice(i, 1)
      continue
    }
    s.vy += 620 * dt
    s.vx *= 0.992
    s.x += s.vx * dt
    s.y += s.vy * dt
    s.rot += s.vRot * dt
    s.alpha = Math.max(0, 1 - Math.pow(s.life / s.maxLife, 1.45))

    ctx.save()
    ctx.globalAlpha = s.alpha
    ctx.translate(s.x, s.y)
    ctx.rotate(s.rot)
    ctx.fillStyle = s.color
    ctx.beginPath()
    s.verts.forEach((v, idx) => {
      if (idx === 0) ctx.moveTo(v.x, v.y)
      else ctx.lineTo(v.x, v.y)
    })
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }

  // Cập nhật các bông tuyết / ánh sao trắng mờ lướt nhẹ trên trang giấy khi viết
  for (let i = paperFlakes.length - 1; i >= 0; i--) {
    const f = paperFlakes[i]
    f.life += dt
    if (f.life >= f.maxLife) {
      paperFlakes.splice(i, 1)
      continue
    }
    f.x += f.vx * dt
    f.y += f.vy * dt
    f.rot += f.vRot * dt
    const p = f.life / f.maxLife
    const alpha = p < 0.25 ? (p / 0.25) * 0.78 : (1 - (p - 0.25) / 0.75) * 0.78
    drawSnowflakeGlyph(ctx, f.x, f.y, f.size, f.rot, Math.max(0, alpha))
  }
}

// ============================================================================
// ĐỒNG BỘ NGÒI BÚT LÔNG NGỖNG CHÍNH XÁC TỪNG PIXEL KÝ TỰ (KHÔNG GIẢ LẬP SIN)
// ============================================================================
function measureCharCaret(charIndex) {
  const paperEl = letterPaperRef.value
  const spanEl = charSpanRefs.get(charIndex)
  if (!paperEl || !spanEl) return null

  const paperRect = paperEl.getBoundingClientRect()
  const charRect = spanEl.getBoundingClientRect()
  if (paperRect.width === 0 || paperRect.height === 0) return null

  const scaleX = paperRect.width / (paperEl.offsetWidth || 1)
  const scaleY = paperRect.height / (paperEl.offsetHeight || 1)

  return {
    x: (charRect.right - paperRect.left) / scaleX,
    y: (charRect.bottom - paperRect.top) / scaleY - Math.max(4, charRect.height * 0.22),
    leftX: (charRect.left - paperRect.left) / scaleX,
  }
}

function startQuillWriting() {
  foldCompleted.value = true
  stage.value = 'writing'
  revealedCount.value = 0
  quillLeaving.value = false

  nextTick(() => {
    const total = tokenizedLetter.value.total
    if (total === 0) {
      finishWritingPhase()
      return
    }

    const firstCaret = measureCharCaret(0)
    const paperW = letterPaperRef.value?.offsetWidth || 360
    let curX = paperW + 46
    let curY = firstCaret ? Math.max(12, firstCaret.y - 42) : 28
    let targetX = firstCaret ? firstCaret.leftX : paperW * 0.6
    let targetY = firstCaret ? firstCaret.y : 42
    let lastCaretY = targetY
    let lastCaretX = targetX
    let strokeLift = 1
    let entering = true
    let enterStart = 0
    let nextCharAt = 0
    let lastFlakeAt = 0
    let activeCharObj = null

    quillPos.value = { x: curX, y: curY, tilt: -6, lift: 1 }
    quillVisible.value = true

    const flatChars = [
      ...tokenizedLetter.value.dateChars,
      ...tokenizedLetter.value.greetingChars,
      ...tokenizedLetter.value.paragraphBlocks.flatMap((b) => b.chars),
      ...tokenizedLetter.value.signatureChars,
      ...tokenizedLetter.value.senderChars,
    ]

    const tick = (now) => {
      if (stage.value !== 'writing') return

      if (entering) {
        if (!enterStart) enterStart = now
        const p = Math.min(1, (now - enterStart) / 420)
        const ease = 1 - Math.pow(1 - p, 3)
        curX = (paperW + 46) + (targetX - (paperW + 46)) * ease
        curY = (targetY - 42) + 42 * ease
        strokeLift = 1 - ease
        quillPos.value = { x: curX, y: curY, tilt: -6 * (1 - ease), lift: strokeLift }
        if (p >= 1) {
          entering = false
          nextCharAt = now + 45
          lastFlakeAt = now + 380
        }
        writingRafId = requestAnimationFrame(tick)
        return
      }

      // Thỉnh thoảng sinh 1 bông tuyết trắng mờ trôi nhẹ qua trang giấy trong lúc viết
      if (now >= lastFlakeAt) {
        spawnPaperSnowflake()
        lastFlakeAt = now + 920 + Math.random() * 880
      }

      // Hiện từng ký tự đúng nhịp tự nhiên và cập nhật tọa độ đích từ getBoundingClientRect()
      if (now >= nextCharAt && revealedCount.value < total) {
        const idx = revealedCount.value
        const prevSection = idx > 0 ? flatChars[idx - 1].section : flatChars[0].section
        activeCharObj = flatChars[idx]
        const nextSection = activeCharObj.section
        const caret = measureCharCaret(idx)

        revealedCount.value = idx + 1

        if (caret) {
          const isLineWrap = Math.abs(caret.y - lastCaretY) > 12 || caret.x < lastCaretX - 28
          const isSectionJump = prevSection !== nextSection
          targetX = caret.x
          targetY = caret.y

          if (isSectionJump) {
            strokeLift = 1
            nextCharAt = now + 260
          } else if (isLineWrap) {
            strokeLift = 0.85
            nextCharAt = now + 150
          } else if (activeCharObj.char === ' ') {
            nextCharAt = now + 24
          } else if (/[.,!?;:]/.test(activeCharObj.char)) {
            nextCharAt = now + 135
          } else {
            nextCharAt = now + 32 + Math.random() * 14
          }

          lastCaretX = caret.x
          lastCaretY = caret.y
        } else {
          nextCharAt = now + 32
        }
      }

      // Nội suy mượt ngòi bút bám sát đúng tọa độ ký tự đang viết + nhịp rung micro-bobbing (±1.5px)
      const dx = targetX - curX
      const dy = targetY - curY
      const dist = Math.hypot(dx, dy)
      const followFactor = dist > 48 ? 0.24 : 0.46
      curX += dx * followFactor
      curY += dy * followFactor
      strokeLift = Math.max(0, strokeLift - 0.085)

      const isInkingStroke = activeCharObj && activeCharObj.char !== ' ' && dist < 18 && strokeLift < 0.25
      const microBobY = isInkingStroke ? Math.sin(now * 0.048) * 1.45 : 0
      const microTilt = isInkingStroke ? Math.sin(now * 0.036) * 2.2 : -strokeLift * 5

      quillPos.value = {
        x: curX,
        y: curY + microBobY,
        tilt: microTilt,
        lift: strokeLift,
      }

      if (revealedCount.value >= total && dist < 2.2) {
        finishWritingPhase()
        return
      }

      writingRafId = requestAnimationFrame(tick)
    }

    writingRafId = requestAnimationFrame(tick)
  })
}

function finishWritingPhase() {
  if (writingRafId) {
    cancelAnimationFrame(writingRafId)
    writingRafId = null
  }
  quillLeaving.value = true
  scheduleTimer(() => {
    quillVisible.value = false
    quillLeaving.value = false
    stage.value = 'complete'
  }, 460)
}

// ============================================================================
// ĐIỀU PHỐI 7 GIAI ĐOẠN MỞ THƯ LIỀN MẠCH
// ============================================================================
function startOpeningSequence() {
  if (stage.value !== 'preview') return
  clearAllTimers()
  startAmbientAudio()

  // Giai đoạn 2: Lật phong bì 180° quanh trục Y (0.9s)
  stage.value = 'flipping'

  // Giai đoạn 3: Nứt & vỡ mảnh sáp niêm phong (0.8s)
  scheduleTimer(() => {
    stage.value = 'breaking_seal'
    scheduleTimer(() => {
      sealShattered.value = true
      spawnWaxShatterParticles()
    }, 150)
  }, 900)

  // Giai đoạn 4: Mở nắp tam giác 3D lên 180°, chuyển z-index nắp ra sau lá thư ngay khi vượt 90° (0.8s)
  scheduleTimer(() => {
    stage.value = 'opening_flap'
    flapOpened.value = true
    scheduleTimer(() => {
      flapBehindLetter.value = true
    }, 360)
  }, 1700)

  // Giai đoạn 5: Tờ thư gập đôi trượt thẳng ra khỏi túi + lộ nhẹ góc ảnh Polaroid + phong bì trôi nghiêng xuống làm nền (1.2s)
  scheduleTimer(() => {
    stage.value = 'sliding_out'
    letterEmerging.value = true

    scheduleTimer(() => {
      letterPromoted.value = true
      envelopeDrifted.value = true
    }, 680)
  }, 2500)

  // Giai đoạn 6: Mở bung nửa dưới tờ giấy lấm tấm 3D quanh nếp gấp giữa (0.9s)
  scheduleTimer(() => {
    stage.value = 'unfolding'
    sheetUnfolded.value = true
    scheduleTimer(() => {
      foldCompleted.value = true
    }, 840)
  }, 3700)

  // Giai đoạn 7: Bút lông ngỗng bay vào và viết trực tiếp từng ký tự
  scheduleTimer(() => {
    startQuillWriting()
  }, 4600)
}

// Bấm "Xem toàn bộ": nhảy thẳng sang trạng thái hoàn tất ngay lập tức
function skipToComplete() {
  clearAllTimers()
  skipIntroBurst()
  showMoreMenu.value = false
  if (!isMuted.value) {
    startAmbientAudio()
  }
  sealShattered.value = true
  flapOpened.value = true
  flapBehindLetter.value = true
  letterEmerging.value = true
  letterPromoted.value = true
  envelopeDrifted.value = true
  sheetUnfolded.value = true
  foldCompleted.value = true
  quillVisible.value = false
  quillLeaving.value = false
  revealedCount.value = tokenizedLetter.value.total
  panX.value = 0
  stage.value = 'complete'
}

// Xem lại từ đầu (trong menu "...")
function replayLetter() {
  clearAllTimers()
  showMoreMenu.value = false
  sealShattered.value = false
  flapOpened.value = false
  flapBehindLetter.value = false
  letterEmerging.value = false
  letterPromoted.value = false
  envelopeDrifted.value = false
  sheetUnfolded.value = false
  foldCompleted.value = false
  quillVisible.value = false
  quillLeaving.value = false
  revealedCount.value = 0
  panX.value = 0
  isFrontPhotoFlipped.value = false
  stage.value = 'preview'
}

// ============================================================================
// KHUNG NHÌN KÉO NGANG CÓ QUÁN TÍNH (DRAGGABLE HORIZONTAL VIEWPORT) & LẬT ẢNH
// ============================================================================
let dragPointerId = null
let dragStartX = 0
let dragStartPanX = 0
let dragLastX = 0
let dragLastTs = 0
let dragVelocity = 0
let dragMovedDist = 0

function getPanBounds() {
  const vw = window.innerWidth
  if (vw >= 960) {
    return { min: -70, max: 210 }
  }
  // Trên màn hình dọc điện thoại: cho phép kéo sang phải đủ xa để thấy trọn cặp ảnh Polaroid bên trái
  return { min: -35, max: Math.min(300, Math.max(230, vw * 0.68)) }
}

function stopPanInertia() {
  if (panInertiaRafId) {
    cancelAnimationFrame(panInertiaRafId)
    panInertiaRafId = null
  }
}

function handleViewportPointerDown(e) {
  if (stage.value !== 'complete' || showReplyModal.value) return
  if (e.target.closest('button, a, input, textarea, [data-no-pan="true"]')) return
  stopPanInertia()
  dragPointerId = e.pointerId
  dragStartX = e.clientX
  dragStartPanX = panX.value
  dragLastX = e.clientX
  dragLastTs = performance.now()
  dragVelocity = 0
  dragMovedDist = 0
  isPanning.value = true
}

function handleViewportPointerMove(e) {
  if (!isPanning.value || e.pointerId !== dragPointerId) return
  const now = performance.now()
  const dxFromStart = e.clientX - dragStartX
  dragMovedDist = Math.max(dragMovedDist, Math.abs(dxFromStart))

  const dt = Math.max(1, now - dragLastTs)
  const instVel = ((e.clientX - dragLastX) / dt) * 16.67
  dragVelocity = dragVelocity * 0.55 + instVel * 0.45
  dragLastX = e.clientX
  dragLastTs = now

  const { min, max } = getPanBounds()
  let nextX = dragStartPanX + dxFromStart
  // Kháng đàn hồi mềm ở 2 biên
  if (nextX < min) nextX = min + (nextX - min) * 0.28
  if (nextX > max) nextX = max + (nextX - max) * 0.28
  panX.value = nextX
}

function handleViewportPointerUp(e) {
  if (!isPanning.value || e.pointerId !== dragPointerId) return
  isPanning.value = false
  dragPointerId = null

  const { min, max } = getPanBounds()
  const runInertia = () => {
    let x = panX.value + dragVelocity
    dragVelocity *= 0.91

    if (x < min) {
      x += (min - x) * 0.22
      dragVelocity *= 0.6
    } else if (x > max) {
      x += (max - x) * 0.22
      dragVelocity *= 0.6
    }

    panX.value = x
    const outOfBounds = x < min - 0.5 || x > max + 0.5
    if (Math.abs(dragVelocity) > 0.25 || outOfBounds) {
      panInertiaRafId = requestAnimationFrame(runInertia)
    } else {
      panX.value = Math.min(max, Math.max(min, x))
      panInertiaRafId = null
    }
  }
  panInertiaRafId = requestAnimationFrame(runInertia)
}

function handleWheelHorizontal(e) {
  if (stage.value !== 'complete' || showReplyModal.value) return
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
    stopPanInertia()
    const { min, max } = getPanBounds()
    const delta = Math.abs(e.deltaX) > 0 ? -e.deltaX : -e.deltaY
    panX.value = Math.min(max, Math.max(min, panX.value + delta * 0.65))
  }
}

// Chạm ảnh trước: lật 3D xem lời nhắn kỷ niệm mặt sau; chạm lần nữa sẽ lật lại & xoay sang ảnh tiếp theo
function handleFrontPhotoTap() {
  if (dragMovedDist > 8 || isDeckCycling.value) return
  if (!isFrontPhotoFlipped.value) {
    isFrontPhotoFlipped.value = true
  } else {
    isFrontPhotoFlipped.value = false
    isDeckCycling.value = true
    scheduleTimer(() => {
      activePhotoIdx.value = (activePhotoIdx.value + 1) % letterData.value.photos.length
      isDeckCycling.value = false
    }, 340)
  }
}

function handleBackPhotoTap() {
  if (dragMovedDist > 8 || isDeckCycling.value) return
  isFrontPhotoFlipped.value = false
  isDeckCycling.value = true
  scheduleTimer(() => {
    activePhotoIdx.value = (activePhotoIdx.value + 1) % letterData.value.photos.length
    isDeckCycling.value = false
  }, 220)
}

// ============================================================================
// CHUYỂN NGÔN NGỮ, MENU "..." & MODAL "VIẾT HỒI ÂM"
// ============================================================================
function setLanguage(code) {
  if (lang.value === code) return
  lang.value = code
  if (stage.value === 'complete') {
    nextTick(() => {
      revealedCount.value = tokenizedLetter.value.total
    })
  } else if (stage.value === 'writing') {
    // Khởi động lại pha viết cho mượt theo đúng số ký tự ngôn ngữ mới
    clearAllTimers()
    startQuillWriting()
  }
}

function toggleTheme() {
  themeMode.value = themeMode.value === 'pastel' ? 'christmas' : 'pastel'
  showMoreMenu.value = false
  saveDraftToStorage()
}

const SHARE_DEFAULTS = {
  recipientName: LETTER_CONFIG.recipientName,
  senderName: LETTER_CONFIG.senderName,
  dateText: LETTER_CONFIG.dateText,
  postmarkDate: LETTER_CONFIG.postmarkDate,
  msgText: LETTER_CONFIG.paragraphs.join('\n'),
  signature: LETTER_CONFIG.signature,
}

const generatedShareUrl = ref('')
const shortenedUrl = ref('')
const isShortening = ref(false)
const shortenError = ref('')
const displayedShareUrl = computed(() => shortenedUrl.value || generatedShareUrl.value)
let shareEncodeSeq = 0

function getCurrentShareSource() {
  return showReplyModal.value
    ? {
        recipientName: customForm.value.recipient.trim() || letterData.value.recipientName,
        senderName: customForm.value.sender.trim() || letterData.value.senderName,
        dateText: customForm.value.dateText.trim() || letterData.value.dateText,
        postmarkDate: customForm.value.postmarkDate.trim() || letterData.value.postmarkDate,
        msgText: customForm.value.body.trim() || letterData.value.paragraphs.join('\n'),
        signature: customForm.value.signature.trim() || letterData.value.signature,
        theme: customForm.value.theme,
        photos: customForm.value.photos,
      }
    : {
        recipientName: letterData.value.recipientName,
        senderName: letterData.value.senderName,
        dateText: letterData.value.dateText,
        postmarkDate: letterData.value.postmarkDate,
        msgText: letterData.value.paragraphs.join('\n'),
        signature: letterData.value.signature,
        theme: themeMode.value,
        photos: letterData.value.photos,
      }
}

async function refreshGeneratedShareUrl() {
  const seq = ++shareEncodeSeq
  const url = new URL(`${window.location.origin}${window.location.pathname}`)
  if (shareEntryMode.value === 'letter') {
    url.searchParams.set('view', 'letter')
  }
  const payload = buildCompactSharePayload(getCurrentShareSource(), SHARE_DEFAULTS)
  const encoded = await encodeSharePayload(payload)
  if (seq !== shareEncodeSeq) return
  if (encoded) {
    url.searchParams.set('d', encoded)
  }
  const nextUrl = url.toString()
  if (nextUrl !== generatedShareUrl.value) {
    shortenedUrl.value = ''
    shortenError.value = ''
  }
  generatedShareUrl.value = nextUrl
}

watch(
  () => [
    showReplyModal.value,
    shareEntryMode.value,
    themeMode.value,
    customForm.value,
    letterData.value,
  ],
  () => {
    refreshGeneratedShareUrl()
  },
  { deep: true }
)

const hasLocalUploadedPhotos = computed(() =>
  (showReplyModal.value ? customForm.value.photos : letterData.value.photos).some(
    (p) => typeof p.imageUrl === 'string' && p.imageUrl.startsWith('data:image/')
  )
)

async function writeTextToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
}

async function copyShareLink(useRawUrl = false) {
  if (!generatedShareUrl.value) {
    await refreshGeneratedShareUrl()
  }
  const shareUrl = useRawUrl ? generatedShareUrl.value : displayedShareUrl.value
  await writeTextToClipboard(shareUrl)
  copiedLink.value = true
  scheduleTimer(() => {
    copiedLink.value = false
  }, 2200)
}

async function shortenAndCopyShareLink() {
  if (!generatedShareUrl.value) {
    await refreshGeneratedShareUrl()
  }
  if (shortenedUrl.value) {
    await writeTextToClipboard(shortenedUrl.value)
    copiedLink.value = true
    scheduleTimer(() => {
      copiedLink.value = false
    }, 2200)
    return
  }

  shortenError.value = ''
  const targetUrl = generatedShareUrl.value
  try {
    const parsed = new URL(targetUrl)
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      shortenError.value =
        lang.value === 'vi'
          ? 'Link localhost không rút gọn qua is.gd được — hãy dùng trên https://tao-thiep.vercel.app nhé.'
          : 'Localhost links cannot be shortened — please use https://tao-thiep.vercel.app.'
      return
    }
  } catch {
    // Tiếp tục thử gọi is.gd
  }

  isShortening.value = true
  try {
    const api = `https://is.gd/create.php?format=json&url=${encodeURIComponent(targetUrl)}`
    const res = await fetch(api)
    const data = await res.json()
    if (!res.ok || !data?.shorturl) {
      throw new Error(data?.errormessage || 'shorten_failed')
    }
    if (generatedShareUrl.value === targetUrl) {
      shortenedUrl.value = data.shorturl
      await writeTextToClipboard(data.shorturl)
      copiedLink.value = true
      scheduleTimer(() => {
        copiedLink.value = false
      }, 2400)
    }
  } catch {
    shortenError.value =
      lang.value === 'vi'
        ? 'Không kết nối được is.gd lúc này — bạn vẫn có thể bấm "Sao chép link gốc" bên dưới.'
        : 'Could not reach is.gd right now — you can still copy the direct link below.'
  } finally {
    isShortening.value = false
  }
}

function saveDraftToStorage() {
  try {
    const payload = {
      theme: themeMode.value,
      recipientName: letterData.value.recipientName,
      senderName: letterData.value.senderName,
      dateText: letterData.value.dateText,
      dateTextEn: letterData.value.dateTextEn,
      postmarkDate: letterData.value.postmarkDate,
      paragraphs: letterData.value.paragraphs,
      paragraphsEn: letterData.value.paragraphsEn,
      signature: letterData.value.signature,
      signatureEn: letterData.value.signatureEn,
      photos: letterData.value.photos.map((p) => ({
        id: p.id,
        title: p.title,
        titleEn: p.titleEn,
        date: p.date,
        note: p.note,
        noteEn: p.noteEn,
        imageUrl: p.imageUrl || '',
        artTheme: p.artTheme || 'twilight',
      })),
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch {
    // Bỏ qua nếu bộ nhớ trình duyệt đầy hoặc bị chặn ở chế độ ẩn danh
  }
}

function applyParsedShareFields(fields) {
  const next = createDefaultLetterData()
  if (fields.to) next.recipientName = fields.to
  if (fields.from) next.senderName = fields.from
  if (fields.date) {
    next.dateText = fields.date
    next.dateTextEn = fields.date
  }
  if (fields.pm) next.postmarkDate = fields.pm
  if (fields.msg) {
    const lines = fields.msg
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean)
    if (lines.length) {
      next.paragraphs = lines
      next.paragraphsEn = lines
    }
  }
  if (fields.sig === 1 && fields.from) {
    next.signature = fields.from
    next.signatureEn = fields.from
  } else if (typeof fields.sig === 'string' && fields.sig) {
    next.signature = fields.sig
    next.signatureEn = fields.sig
  }
  if (fields.theme === 'christmas' || fields.theme === 'pastel') {
    themeMode.value = fields.theme
  }
  if (Array.isArray(fields.photos) && fields.photos.length) {
    next.photos = fields.photos.slice(0, 6).map((item, idx) => ({
      id: Date.now() + idx,
      title: item.t || `Kỷ niệm ${idx + 1}`,
      titleEn: item.t || `Memory ${idx + 1}`,
      date: item.d || next.postmarkDate,
      note: item.n || '',
      noteEn: item.n || '',
      imageUrl: item.u || '',
      artTheme: ['twilight', 'cocoa', 'lanterns'][idx % 3],
      resolvedImage:
        (item.u || '').trim() || createPolaroidArtwork(['twilight', 'cocoa', 'lanterns'][idx % 3]),
    }))
  }
  letterData.value = next
}

async function hydrateLetterFromUrlOrStorage() {
  const params = new URLSearchParams(window.location.search)
  const packedToken = params.get('d')?.trim()
  if (packedToken) {
    const data = await decodeSharePayload(packedToken)
    if (data && typeof data === 'object') {
      applyParsedShareFields({
        to: data.t?.trim?.(),
        from: data.f?.trim?.(),
        date: data.d?.trim?.(),
        pm: data.p?.trim?.(),
        msg: data.m?.trim?.(),
        sig: data.s === 1 ? 1 : data.s?.trim?.(),
        theme: data.h?.trim?.(),
        photos: data.i,
      })
      return
    }
  }

  const hasCustomUrl = ['to', 'from', 'date', 'pm', 'msg', 'sig', 'theme', 'photos'].some((k) =>
    params.has(k)
  )

  if (hasCustomUrl) {
    const next = createDefaultLetterData()
    const toP = params.get('to')?.trim()
    const fromP = params.get('from')?.trim()
    const dateP = params.get('date')?.trim()
    const pmP = params.get('pm')?.trim()
    const msgP = params.get('msg')?.trim()
    const sigP = params.get('sig')?.trim()
    const themeP = params.get('theme')?.trim()
    const photosP = params.get('photos')?.trim()

    if (toP) next.recipientName = toP
    if (fromP) next.senderName = fromP
    if (dateP) {
      next.dateText = dateP
      next.dateTextEn = dateP
    }
    if (pmP) next.postmarkDate = pmP
    if (msgP) {
      const lines = msgP
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean)
      if (lines.length) {
        next.paragraphs = lines
        next.paragraphsEn = lines
      }
    }
    if (sigP) {
      next.signature = sigP
      next.signatureEn = sigP
    }
    if (themeP === 'christmas' || themeP === 'pastel') {
      themeMode.value = themeP
    }
    if (photosP) {
      try {
        const parsed = JSON.parse(photosP)
        if (Array.isArray(parsed) && parsed.length) {
          next.photos = parsed.slice(0, 6).map((item, idx) => ({
            id: Date.now() + idx,
            title: item.t || `Kỷ niệm ${idx + 1}`,
            titleEn: item.t || `Memory ${idx + 1}`,
            date: item.d || next.postmarkDate,
            note: item.n || '',
            noteEn: item.n || '',
            imageUrl: item.u || '',
            artTheme: ['twilight', 'cocoa', 'lanterns'][idx % 3],
            resolvedImage: item.u || createPolaroidArtwork(['twilight', 'cocoa', 'lanterns'][idx % 3]),
          }))
        }
      } catch {
        // Bỏ qua nếu tham số photos không hợp lệ
      }
    }
    letterData.value = next
    return
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const saved = JSON.parse(raw)
    if (!saved || typeof saved !== 'object') return
    if (saved.theme === 'christmas' || saved.theme === 'pastel') {
      themeMode.value = saved.theme
    }
    const base = createDefaultLetterData()
    letterData.value = {
      ...base,
      recipientName: saved.recipientName || base.recipientName,
      senderName: saved.senderName || base.senderName,
      dateText: saved.dateText || base.dateText,
      dateTextEn: saved.dateTextEn || saved.dateText || base.dateTextEn,
      postmarkDate: saved.postmarkDate || base.postmarkDate,
      paragraphs: Array.isArray(saved.paragraphs) && saved.paragraphs.length ? saved.paragraphs : base.paragraphs,
      paragraphsEn:
        Array.isArray(saved.paragraphsEn) && saved.paragraphsEn.length
          ? saved.paragraphsEn
          : Array.isArray(saved.paragraphs) && saved.paragraphs.length
            ? saved.paragraphs
            : base.paragraphsEn,
      signature: saved.signature || base.signature,
      signatureEn: saved.signatureEn || saved.signature || base.signatureEn,
      photos:
        Array.isArray(saved.photos) && saved.photos.length
          ? saved.photos.map((p, idx) => ({
              ...p,
              artTheme: p.artTheme || ['twilight', 'cocoa', 'lanterns'][idx % 3],
              resolvedImage: p.imageUrl || createPolaroidArtwork(p.artTheme || ['twilight', 'cocoa', 'lanterns'][idx % 3]),
            }))
          : base.photos,
    }
  } catch {
    // Bỏ qua nếu dữ liệu lưu cục bộ lỗi
  }
}

function openReplyModal(initialTab = 'letter') {
  showMoreMenu.value = false
  customizerTab.value = initialTab
  customForm.value = {
    recipient: letterData.value.recipientName,
    sender: letterData.value.senderName,
    dateText: letterData.value.dateText,
    postmarkDate: letterData.value.postmarkDate,
    body: letterData.value.paragraphs.join('\n\n'),
    signature: letterData.value.signature,
    theme: themeMode.value,
    photos: letterData.value.photos.map((p) => ({
      id: p.id,
      title: p.title,
      date: p.date,
      note: p.note,
      imageUrl: p.imageUrl || '',
      artTheme: p.artTheme || 'twilight',
      resolvedImage: p.resolvedImage,
    })),
  }
  showReplyModal.value = true
}

// Nén & thu nhỏ ảnh tải từ máy về tối đa 720px JPEG để hoạt ảnh mượt 60fps và lưu được trong localStorage
function compressUploadedImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const maxSide = 720
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const c = document.createElement('canvas')
        c.width = w
        c.height = h
        const ctx = c.getContext('2d')
        ctx.drawImage(img, 0, 0, w, h)
        resolve(c.toDataURL('image/jpeg', 0.82))
      }
      img.onerror = reject
      img.src = reader.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

async function handlePhotoFileChange(index, event) {
  const file = event.target?.files?.[0]
  if (!file) return
  try {
    const dataUrl = await compressUploadedImage(file)
    const target = customForm.value.photos[index]
    if (target) {
      target.imageUrl = dataUrl
      target.resolvedImage = dataUrl
    }
  } catch {
    // Bỏ qua nếu file ảnh không đọc được
  } finally {
    if (event.target) event.target.value = ''
  }
}

function handlePhotoUrlInput(index) {
  const target = customForm.value.photos[index]
  if (!target) return
  const trimmed = (target.imageUrl || '').trim()
  target.resolvedImage = trimmed || createPolaroidArtwork(target.artTheme || 'twilight')
}

function addCustomPhoto() {
  if (customForm.value.photos.length >= 6) return
  const artTheme = ['twilight', 'cocoa', 'lanterns'][customForm.value.photos.length % 3]
  customForm.value.photos.push({
    id: Date.now(),
    title: `Kỷ niệm ${customForm.value.photos.length + 1}`,
    date: customForm.value.postmarkDate || '24 · 12 · 2026',
    note: 'Một khoảnh khắc thật đẹp muốn giữ mãi bên nhau.',
    imageUrl: '',
    artTheme,
    resolvedImage: createPolaroidArtwork(artTheme),
  })
}

function removeCustomPhoto(index) {
  if (customForm.value.photos.length <= 1) return
  customForm.value.photos.splice(index, 1)
}

async function syncAddressBarWithLetter(clearParams = false) {
  const url = new URL(window.location.href)
  ;['d', 'to', 'from', 'date', 'pm', 'msg', 'sig', 'theme', 'photos'].forEach((k) =>
    url.searchParams.delete(k)
  )
  if (!clearParams) {
    const payload = buildCompactSharePayload(
      {
        recipientName: letterData.value.recipientName,
        senderName: letterData.value.senderName,
        dateText: letterData.value.dateText,
        postmarkDate: letterData.value.postmarkDate,
        msgText: letterData.value.paragraphs.join('\n'),
        signature: letterData.value.signature,
        theme: themeMode.value,
        photos: letterData.value.photos,
      },
      SHARE_DEFAULTS
    )
    const encoded = await encodeSharePayload(payload)
    if (encoded) {
      url.searchParams.set('d', encoded)
    }
  }
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
}

function applyCustomForm(replayAnimation = true) {
  const bodyLines = customForm.value.body
    .trim()
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean)

  const sanitizedPhotos = customForm.value.photos.length
    ? customForm.value.photos.map((p, idx) => {
        const artTheme = p.artTheme || ['twilight', 'cocoa', 'lanterns'][idx % 3]
        const cleanUrl = (p.imageUrl || '').trim()
        return {
          id: p.id || Date.now() + idx,
          title: p.title?.trim() || `Kỷ niệm ${idx + 1}`,
          titleEn: p.title?.trim() || `Memory ${idx + 1}`,
          date: p.date?.trim() || customForm.value.postmarkDate || '24 · 12 · 2026',
          note: p.note?.trim() || '',
          noteEn: p.note?.trim() || '',
          imageUrl: cleanUrl,
          artTheme,
          resolvedImage: cleanUrl || createPolaroidArtwork(artTheme),
        }
      })
    : letterData.value.photos

  themeMode.value = customForm.value.theme === 'christmas' ? 'christmas' : 'pastel'
  letterData.value = {
    ...letterData.value,
    recipientName: customForm.value.recipient.trim() || letterData.value.recipientName,
    senderName: customForm.value.sender.trim() || letterData.value.senderName,
    dateText: customForm.value.dateText.trim() || letterData.value.dateText,
    dateTextEn: customForm.value.dateText.trim() || letterData.value.dateTextEn,
    postmarkDate: customForm.value.postmarkDate.trim() || letterData.value.postmarkDate,
    paragraphs: bodyLines.length ? bodyLines : letterData.value.paragraphs,
    paragraphsEn: bodyLines.length ? bodyLines : letterData.value.paragraphsEn,
    signature: customForm.value.signature.trim() || letterData.value.signature,
    signatureEn: customForm.value.signature.trim() || letterData.value.signatureEn,
    photos: sanitizedPhotos,
  }
  activePhotoIdx.value = 0
  isFrontPhotoFlipped.value = false
  saveDraftToStorage()
  syncAddressBarWithLetter(false)
  showReplyModal.value = false
  emit('reply-submitted', letterData.value)

  if (replayAnimation) {
    replayLetter()
    nextTick(() => {
      scheduleTimer(() => {
        startOpeningSequence()
      }, 240)
    })
  } else if (stage.value === 'complete') {
    nextTick(() => {
      revealedCount.value = tokenizedLetter.value.total
    })
  }
}

function resetToDefaultConfig() {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Bỏ qua
  }
  themeMode.value = props.initialTheme === 'christmas' ? 'christmas' : 'pastel'
  letterData.value = createDefaultLetterData()
  activePhotoIdx.value = 0
  isFrontPhotoFlipped.value = false
  syncAddressBarWithLetter(true)
  openReplyModal(customizerTab.value)
}

function submitReply() {
  applyCustomForm(true)
}

watch(
  () => [props.initialRecipient, props.initialMessage],
  ([newTo, newMsg]) => {
    if (newTo?.trim()) {
      letterData.value.recipientName = newTo.trim()
    }
    if (newMsg?.trim()) {
      const lines = newMsg
        .trim()
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean)
      if (lines.length) {
        letterData.value.paragraphs = lines
      }
    }
  }
)

onMounted(async () => {
  await hydrateLetterFromUrlOrStorage()
  refreshGeneratedShareUrl()
  resizeParticleCanvas()
  initAmbientFlakes()
  if (props.playIntroBurst) {
    startIntroBurst()
  } else {
    envelopeRevealReady.value = true
    scheduleAutoOpen(2200)
  }
  window.addEventListener('resize', resizeParticleCanvas)
  particleRafId = requestAnimationFrame(stepParticles)
})

onUnmounted(() => {
  clearAllTimers()
  stopPanInertia()
  window.removeEventListener('resize', resizeParticleCanvas)
  if (particleRafId) {
    cancelAnimationFrame(particleRafId)
    particleRafId = null
  }
})
</script>

<template>
  <section
    ref="rootStageRef"
    class="letter-experience relative h-dvh w-full overflow-hidden select-none font-vietUI"
    :class="[
      themeMode === 'christmas' ? 'theme-christmas' : 'theme-pastel',
      stage === 'complete' ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : '',
    ]"
    @pointerdown="handleViewportPointerDown"
    @pointermove="handleViewportPointerMove"
    @pointerup="handleViewportPointerUp"
    @pointercancel="handleViewportPointerUp"
    @click="introBurstActive ? skipIntroBurst() : null"
    @wheel.passive="handleWheelHorizontal"
  >
    <!-- NỀN ĐÊM BỤI SAO & VÒM CHÂN TRỜI ĐỒNG BỘ VỚI CÂY THÔNG HẠT 3D BÊN NGOÀI -->
    <canvas
      ref="bgCanvasRef"
      class="pointer-events-none absolute inset-0 z-0 h-full w-full"
    />

    <!-- LỚP HẠT CANVAS NHẸ: MẢNH SÁP VỠ THEO TRỌNG LỰC & HOA TUYẾT MỜ TRÊN GIẤY -->
    <canvas
      ref="particleCanvasRef"
      class="pointer-events-none fixed inset-0 z-40 h-full w-full"
    />

    <!-- BỘ LỌC NHIỄU GIẤY THỦ CÔNG SVG (KHÔNG HIỂN THỊ TRỰC TIẾP) -->
    <svg class="pointer-events-none fixed h-0 w-0" aria-hidden="true">
      <defs>
        <filter id="handmade-paper-grain" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.72" numOctaves="3" stitchTiles="stitch" result="noise" />
          <feColorMatrix type="saturate" values="0" in="noise" result="mono" />
          <feComponentTransfer in="mono" result="soft">
            <feFuncA type="linear" slope="0.065" />
          </feComponentTransfer>
        </filter>
      </defs>
    </svg>

    <!-- GÓC TRÊN BÊN TRÁI: HUY HIỆU MONOGRAM / CHỮ "Dear" KHI HOÀN TẤT -->
    <div class="fixed top-4 left-4 sm:top-6 sm:left-6 z-30 flex items-center gap-2.5">
      <button
        type="button"
        @click="showBackButton ? emit('close') : replayLetter()"
        :title="showBackButton ? uiText.backToTree : uiText.replay"
        class="letter-monogram w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shadow-md transition hover:scale-105 active:scale-95"
      >
        <span class="font-serifDisplay italic font-bold text-base sm:text-lg leading-none">D</span>
      </button>

      <transition name="fade-slide">
        <span
          v-if="stage === 'complete'"
          class="letter-brand-word font-serifDisplay italic text-xl sm:text-2xl tracking-tight"
        >
          Dear
        </span>
      </transition>
    </div>

    <!-- GÓC TRÊN BÊN PHẢI: CÁC NÚT PILL NỔI TINH GỌN (KHÔNG THANH HEADER) -->
    <div class="fixed top-4 right-4 sm:top-6 sm:right-6 z-30 flex items-center gap-2">
      <!-- Giai đoạn trước khi hoàn tất: Tùy chỉnh + Xem toàn bộ + Âm thanh + VI | EN -->
      <template v-if="stage !== 'complete'">
        <button
          type="button"
          @click="openReplyModal('letter')"
          class="letter-pill h-9 sm:h-10 px-3 sm:px-3.5 rounded-full text-xs sm:text-[13px] font-medium transition hover:scale-[1.02] active:scale-95"
        >
          {{ uiText.customizeBtn }}
        </button>

        <button
          type="button"
          @click="skipToComplete"
          class="letter-pill h-9 sm:h-10 px-3.5 sm:px-4 rounded-full text-xs sm:text-[13px] font-medium transition hover:scale-[1.02] active:scale-95"
        >
          {{ uiText.viewAll }}
        </button>

        <button
          type="button"
          @click="toggleMute"
          :aria-label="isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'"
          class="letter-pill w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition hover:scale-105 active:scale-95"
        >
          <svg
            v-if="!isMuted"
            viewBox="0 0 24 24"
            class="w-4 h-4"
            fill="none"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
            <path d="M18.9 5.1a9.5 9.5 0 0 1 0 13.8" />
          </svg>
          <svg
            v-else
            viewBox="0 0 24 24"
            class="w-4 h-4 opacity-65"
            fill="none"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            <line x1="22" y1="9" x2="16" y2="15" />
            <line x1="16" y1="9" x2="22" y2="15" />
          </svg>
        </button>

        <div class="letter-pill h-9 sm:h-10 p-1 rounded-full flex items-center text-[11px] sm:text-xs font-semibold">
          <button
            type="button"
            @click="setLanguage('vi')"
            class="px-2.5 h-full rounded-full transition"
            :class="lang === 'vi' ? 'letter-lang-active' : 'opacity-60 hover:opacity-100'"
          >
            VI
          </button>
          <button
            type="button"
            @click="setLanguage('en')"
            class="px-2.5 h-full rounded-full transition"
            :class="lang === 'en' ? 'letter-lang-active' : 'opacity-60 hover:opacity-100'"
          >
            EN
          </button>
        </div>
      </template>

      <!-- Giai đoạn hoàn tất: Âm thanh + "..." + "Viết hồi âm" -->
      <template v-else>
        <button
          type="button"
          @click="toggleMute"
          :aria-label="isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'"
          class="letter-pill w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition hover:scale-105 active:scale-95"
        >
          <svg
            v-if="!isMuted"
            viewBox="0 0 24 24"
            class="w-4 h-4"
            fill="none"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
          </svg>
          <svg
            v-else
            viewBox="0 0 24 24"
            class="w-4 h-4 opacity-65"
            fill="none"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M11 5L6 9H2v6h4l5 4V5z" />
            <line x1="22" y1="9" x2="16" y2="15" />
            <line x1="16" y1="9" x2="22" y2="15" />
          </svg>
        </button>

        <div class="relative">
          <button
            type="button"
            @click="showMoreMenu = !showMoreMenu"
            aria-label="Tùy chọn thêm"
            class="letter-pill w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-base font-bold tracking-widest transition hover:scale-105 active:scale-95"
          >
            ···
          </button>

          <transition name="fade-slide">
            <div
              v-if="showMoreMenu"
              data-no-pan="true"
              class="letter-menu-popover absolute right-0 mt-2 w-56 rounded-2xl p-1.5 shadow-2xl z-50"
            >
              <button
                type="button"
                @click="openReplyModal('letter')"
                class="letter-menu-item w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold transition"
              >
                {{ uiText.openCustomizer }}
              </button>
              <button
                type="button"
                @click="replayLetter"
                class="letter-menu-item w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium transition"
              >
                {{ uiText.replay }}
              </button>
              <button
                type="button"
                @click="toggleTheme"
                class="letter-menu-item w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium transition"
              >
                {{ uiText.switchTheme }}
              </button>
              <button
                type="button"
                @click="setLanguage(lang === 'vi' ? 'en' : 'vi'); showMoreMenu = false"
                class="letter-menu-item w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium transition"
              >
                {{ lang === 'vi' ? 'Switch to English (EN)' : 'Chuyển sang Tiếng Việt (VI)' }}
              </button>
              <button
                type="button"
                @click="copyShareLink(false)"
                class="letter-menu-item w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-medium transition"
              >
                {{ uiText.copyShare }}
              </button>
              <button
                v-if="showBackButton"
                type="button"
                @click="showMoreMenu = false; emit('close')"
                class="letter-menu-item w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold transition border-t border-black/10 mt-1 pt-2.5"
              >
                {{ uiText.backToTree }}
              </button>
            </div>
          </transition>
        </div>

        <button
          type="button"
          @click="openReplyModal('letter')"
          class="letter-primary-pill h-9 sm:h-10 px-4 sm:px-5 rounded-full text-xs sm:text-[13px] font-semibold transition hover:scale-[1.03] active:scale-95"
        >
          {{ uiText.reply }}
        </button>
      </template>
    </div>

    <!-- SÂN KHẤU CHÍNH CÓ KHUNG NHÌN KÉO NGANG (DRAGGABLE HORIZONTAL TRACK) -->
    <div
      class="relative z-10 h-full w-full flex items-center justify-center"
      @click="showMoreMenu = false"
    >
      <div
        class="pan-track relative flex items-center justify-center"
        :style="{
          transform: `translate3d(${panX}px, 0, 0)`,
        }"
      >
        <!-- 1. THẺ THÔNG TIN KÍNH MỜ NỔI PHÍA TRÊN PHONG BÌ (GIAI ĐOẠN PREVIEW) -->
        <transition name="info-card-fade">
          <div
            v-if="stage === 'preview'"
            class="letter-info-card letter-burst-reveal absolute bottom-[calc(50%+var(--env-h)*0.5+22px)] left-1/2 -translate-x-1/2 w-[var(--env-w)] rounded-2xl px-5 py-4 sm:px-6 sm:py-5 z-20"
            :class="{ 'is-waiting': !envelopeRevealReady }"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <h2 class="letter-info-title text-base sm:text-lg font-semibold truncate">
                  {{ uiText.titlePrefix }} {{ letterData.recipientName }}
                </h2>
                <p class="letter-info-sub text-xs sm:text-[13px] mt-0.5 truncate">
                  {{ uiText.fromPrefix }} {{ letterData.senderName }}
                </p>
              </div>
              <!-- Biểu tượng lá cờ đánh dấu nhỏ giống mẫu -->
              <svg
                viewBox="0 0 24 24"
                class="w-4 h-4 shrink-0 mt-1 opacity-45"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M5 4v16" />
                <path d="M5 5h11l-2.5 4L16 13H5" />
              </svg>
            </div>
            <div class="letter-info-divider my-3 h-px w-full" />
            <p class="letter-info-date text-xs sm:text-[13px]">
              {{ activeDateText }}
            </p>
          </div>
        </transition>

        <!-- 2. CỤM PHONG BÌ 3D (LẬT 180°, VỠ SÁP, MỞ NẮP GINGHAM, TRƯỢT THƯ & TRÔI LÀM NỀN) -->
        <div
          class="envelope-stage-wrapper letter-burst-reveal"
          :class="{
            'is-preview': stage === 'preview',
            'is-drifted': envelopeDrifted,
            'is-waiting': !envelopeRevealReady,
          }"
          @click="stage === 'preview' ? (introBurstActive ? skipIntroBurst() : startOpeningSequence()) : null"
        >
          <div
            class="envelope-3d-shell"
            :class="{
              'is-flipped': stageIndex >= 1,
            }"
          >
            <!-- MẶT TRƯỚC PHONG BÌ: GIẤY MỜ PASTEL, CHỮ VIẾT TAY, TEM TRÁI TIM & DẤU BƯU ĐIỆN -->
            <div class="envelope-face envelope-front">
              <div class="paper-matte-grain" />

              <!-- Dấu tròn bưu điện kèm ngày & trái tim nhỏ ở góc trên bên trái -->
              <div class="absolute top-3.5 left-4 sm:top-4 sm:left-5 pointer-events-none">
                <div class="postmark-stamp flex flex-col items-center justify-center">
                  <span class="postmark-date">{{ letterData.postmarkDate }}</span>
                  <svg viewBox="0 0 24 24" class="w-3 h-3 mt-0.5" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M12 20.4l-1.2-1.1C6.2 15.2 3.2 12.5 3.2 9.1 3.2 6.4 5.3 4.4 7.9 4.4c1.5 0 3 .7 4.1 1.9 1.1-1.2 2.6-1.9 4.1-1.9 2.6 0 4.7 2 4.7 4.7 0 3.4-3 6.1-7.6 10.2L12 20.4z" />
                  </svg>
                </div>
              </div>

              <!-- Tem thư sọc hồng có răng cưa & trái tim đỏ ở góc trên bên phải -->
              <div class="absolute top-3.5 right-4 sm:top-4 sm:right-5 pointer-events-none">
                <div class="heart-stamp">
                  <div class="heart-stamp-inner flex items-center justify-center">
                    <svg viewBox="0 0 24 24" class="w-4 h-4 sm:w-5 sm:h-5 drop-shadow-sm" fill="#c9364e">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                  </div>
                </div>
              </div>

              <!-- Tên người nhận viết tay lớn ở chính giữa + người gửi nhỏ bên dưới -->
              <div class="relative z-10 h-full w-full flex flex-col items-center justify-center px-6 pt-5 text-center">
                <p class="envelope-recipient font-handwriting text-3xl sm:text-[38px] leading-snug">
                  {{ letterData.recipientName }}
                </p>
                <p class="envelope-sender font-handwriting text-sm sm:text-base mt-1.5 opacity-85">
                  {{ letterData.senderName }}
                </p>
              </div>
            </div>

            <!-- MẶT SAU PHONG BÌ: NẾP GẤP TAM GIÁC, LỚP LÓT GINGHAM MINT, TÚI ẢNH & CON DẤU SÁP 3D -->
            <div class="envelope-face envelope-back">
              <!-- Lót trong kẻ caro gingham bạc hà - trắng -->
              <div class="envelope-inner-lining" />
              <div class="envelope-inner-shadow" />

              <!-- Góc ảnh Polaroid nghiêng lấp ló trong túi phong bì khi lá thư vừa trượt ra -->
              <div
                class="tucked-photo-peek"
                :class="{ 'is-glimpsed': letterEmerging && !envelopeDrifted }"
              >
                <img
                  v-if="orderedPhotos.front"
                  :src="orderedPhotos.front.resolvedImage"
                  alt=""
                  class="h-full w-full object-cover"
                />
              </div>

              <!-- Tờ thư gập đôi nằm bên trong túi và trượt thẳng lên trên (ẩn đi ngay khi promote lên tầng trên) -->
              <div v-if="!letterPromoted" class="pocket-letter-clipper">
                <div
                  class="pocket-folded-sheet"
                  :class="{ 'is-sliding-up': letterEmerging }"
                >
                  <div class="speckled-paper-texture" />
                </div>
              </div>

              <!-- Các nếp gấp tam giác trái, phải và túi dưới tạo khe chữ V chân thực -->
              <div class="envelope-fold-left" />
              <div class="envelope-fold-right" />
              <div class="envelope-fold-bottom" />

              <!-- Nửa dưới con dấu sáp bị nứt răng cưa — luôn bám lại trên túi phong bì sau khi vỡ -->
              <div
                ref="waxSealRef"
                class="wax-seal-anchor"
                :class="{ 'is-shaking': stage === 'breaking_seal' && !sealShattered }"
              >
                <svg viewBox="0 0 80 80" class="wax-seal-svg wax-bottom-half" :class="{ 'is-cracked': sealShattered }">
                  <defs>
                    <radialGradient id="waxGradBot" cx="38%" cy="32%" r="65%">
                      <stop offset="0%" stop-color="var(--wax-hi)" />
                      <stop offset="55%" stop-color="var(--wax-main)" />
                      <stop offset="100%" stop-color="var(--wax-deep)" />
                    </radialGradient>
                  </defs>
                  <path
                    d="M40 7 C52 6 65 13 70 25 C75 37 73 53 64 63 C55 72 41 75 28 71 C16 67 8 56 7 43 C6 29 14 15 26 10 C31 8 35 7 40 7 Z"
                    fill="url(#waxGradBot)"
                  />
                  <circle cx="40" cy="40" r="21" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2" />
                </svg>
              </div>

              <!-- Nắp tam giác trên 3D xoay bản lề top center (0° -> 180°), tự hạ z-index xuống sau lá thư khi vượt 90° -->
              <div
                class="envelope-top-flap"
                :class="{
                  'is-open': flapOpened,
                  'is-behind': flapBehindLetter,
                }"
              >
                <!-- Mặt ngoài nắp màu xanh pastel + nửa trên con dấu sáp (vỡ tan trong pha breaking_seal) -->
                <div class="top-flap-outer">
                  <div class="top-flap-triangle-outer" />
                  <div
                    v-if="!sealShattered"
                    class="wax-seal-top-overlay"
                    :class="{ 'is-shaking': stage === 'breaking_seal' }"
                  >
                    <svg viewBox="0 0 80 80" class="wax-seal-svg wax-top-half">
                      <defs>
                        <radialGradient id="waxGradTop" cx="36%" cy="30%" r="65%">
                          <stop offset="0%" stop-color="var(--wax-hi)" />
                          <stop offset="52%" stop-color="var(--wax-main)" />
                          <stop offset="100%" stop-color="var(--wax-deep)" />
                        </radialGradient>
                      </defs>
                      <path
                        d="M40 7 C52 6 65 13 70 25 C75 37 73 53 64 63 C55 72 41 75 28 71 C16 67 8 56 7 43 C6 29 14 15 26 10 C31 8 35 7 40 7 Z"
                        fill="url(#waxGradTop)"
                      />
                      <circle cx="40" cy="40" r="21" fill="none" stroke="rgba(255,255,255,0.26)" stroke-width="2" />
                      <ellipse cx="31" cy="28" rx="9" ry="5" transform="rotate(-24 31 28)" fill="rgba(255,255,255,0.28)" />
                    </svg>
                  </div>
                </div>

                <!-- Mặt trong nắp lót kẻ caro gingham bạc hà - trắng -->
                <div class="top-flap-inner">
                  <div class="top-flap-triangle-inner" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Gợi ý nhỏ dưới phong bì trong pha preview -->
        <transition name="fade-slide">
          <p
            v-if="stage === 'preview'"
            class="letter-tap-hint letter-burst-reveal absolute top-[calc(50%+var(--env-h)*0.5+24px)] left-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-medium tracking-wide"
            :class="{ 'is-waiting': !envelopeRevealReady }"
          >
            {{ uiText.tapToOpen }}
          </p>
        </transition>

        <!-- 3. TỜ THƯ THỦ CÔNG MỞ BUNG 3D + BÚT LÔNG NGỖNG VIẾT TRỰC TIẾP + CẶP ẢNH POLAROID BÊN TRÁI -->
        <div
          v-if="letterPromoted"
          class="promoted-letter-anchor"
        >
          <!-- CẶP ẢNH KỶ NIỆM POLAROID XẾP CHỒNG NGHIÊNG BÊN TRÁI LÁ THƯ (MỞ KHÓA KHI COMPLETE) -->
          <transition name="polaroids-reveal">
            <div
              v-if="stage === 'complete' && orderedPhotos.front"
              class="polaroid-stack-rail"
            >
              <!-- Tấm ảnh thứ 2 xếp hơi lệch phía sau -->
              <button
                v-if="orderedPhotos.back && orderedPhotos.total > 1"
                type="button"
                class="polaroid-card polaroid-card-back"
                @click.stop="handleBackPhotoTap"
              >
                <div class="polaroid-frame">
                  <div class="polaroid-photo-box">
                    <img
                      :src="orderedPhotos.back.resolvedImage"
                      :alt="orderedPhotos.back.title"
                      draggable="false"
                      class="h-full w-full object-cover"
                    />
                  </div>
                  <p class="polaroid-caption font-letterInk">
                    {{ lang === 'vi' ? orderedPhotos.back.title : orderedPhotos.back.titleEn }}
                  </p>
                </div>
              </button>

              <!-- Tấm ảnh chính phía trước — chạm để lật 3D xem kỷ niệm mặt sau / xoay sang ảnh tiếp -->
              <div
                class="polaroid-card polaroid-card-front"
                :class="{
                  'is-flipped': isFrontPhotoFlipped,
                  'is-cycling': isDeckCycling,
                }"
                @click.stop="handleFrontPhotoTap"
              >
                <div class="polaroid-flipper">
                  <!-- Mặt trước ảnh Polaroid -->
                  <div class="polaroid-face polaroid-face-front polaroid-frame">
                    <div class="polaroid-photo-box">
                      <img
                        :src="orderedPhotos.front.resolvedImage"
                        :alt="orderedPhotos.front.title"
                        draggable="false"
                        class="h-full w-full object-cover"
                      />
                    </div>
                    <div class="flex items-center justify-between gap-2 mt-2 px-0.5">
                      <p class="polaroid-caption font-letterInk truncate">
                        {{ lang === 'vi' ? orderedPhotos.front.title : orderedPhotos.front.titleEn }}
                      </p>
                      <span class="text-[10px] opacity-45 font-medium shrink-0">
                        {{ (activePhotoIdx % orderedPhotos.total) + 1 }}/{{ orderedPhotos.total }}
                      </span>
                    </div>
                  </div>

                  <!-- Mặt sau ảnh Polaroid: lời nhắn kỷ niệm viết tay -->
                  <div class="polaroid-face polaroid-face-back polaroid-frame flex flex-col justify-between text-left">
                    <div>
                      <div class="flex items-center justify-between text-[11px] opacity-55 mb-2">
                        <span>{{ orderedPhotos.front.date }}</span>
                        <span>♥</span>
                      </div>
                      <h4 class="font-letterInk text-base font-semibold text-[#1e2d4d] mb-2">
                        {{ lang === 'vi' ? orderedPhotos.front.title : orderedPhotos.front.titleEn }}
                      </h4>
                      <p class="font-letterInk text-[15px] leading-relaxed text-[#2c3b5c]">
                        {{ lang === 'vi' ? orderedPhotos.front.note : orderedPhotos.front.noteEn }}
                      </p>
                    </div>
                    <p class="text-[10px] text-[#6d7a94] text-center pt-2 border-t border-black/10">
                      {{ uiText.tapNextPhoto }}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </transition>

          <!-- GIAI ĐOẠN ĐANG MỞ GẤP 3D (NỬA DƯỚI XOAY -180° -> 0° QUANH NẾP GẤP NGANG GIỮA) -->
          <div v-if="!foldCompleted" class="unfolding-sheet-3d">
            <!-- Nửa trên đứng cố định -->
            <div class="sheet-half sheet-half-top">
              <div class="speckled-paper-texture" />
            </div>
            <!-- Nửa dưới bản lề ở giữa, mở bung xuống dưới kèm đổ bóng nếp gấp động -->
            <div
              class="sheet-half sheet-half-bottom"
              :class="{ 'is-unfolded': sheetUnfolded }"
            >
              <div class="sheet-half-face sheet-half-inner">
                <div class="speckled-paper-texture" />
                <div class="crease-dynamic-shade" />
              </div>
              <div class="sheet-half-face sheet-half-outer">
                <div class="speckled-paper-texture" />
              </div>
            </div>
          </div>

          <!-- TỜ THƯ HOÀN CHỈNH SAU KHI MỞ GẤP: GIẤY THỦ CÔNG LẤM TẤM, MÉP TỰ NHIÊN, NẾP GẤP NGANG & NỘI DUNG -->
          <article
            v-else
            ref="letterPaperRef"
            class="open-letter-paper"
          >
            <!-- Nền giấy thủ công lấm tấm sợi bông + viền deckled hữu cơ -->
            <div class="letter-paper-surface">
              <div class="speckled-paper-texture" />
              <div class="paper-horizontal-crease" />
            </div>

            <!-- NỘI DUNG CHỮ VIẾT TAY (MỖI KÝ TỰ LÀ 1 SPAN ĐỂ KHÓA CHÍNH XÁC TỌA ĐỘ NGÒI BÚT) -->
            <div class="letter-ink-body relative z-10 flex flex-col justify-between h-full">
              <!-- 1. Ngày tháng căn lề trên bên phải -->
              <div class="text-right mb-2.5 sm:mb-3">
                <span class="font-letterInk text-[15px] sm:text-[17px] tracking-wide">
                  <span
                    v-for="ch in tokenizedLetter.dateChars"
                    :key="ch.idx"
                    :ref="(el) => setCharRef(ch.idx, el)"
                    class="ink-char"
                    :class="ch.idx < revealedCount ? 'is-inked' : 'is-pending'"
                  >{{ ch.char }}</span>
                </span>
              </div>

              <!-- 1b. Lời chào người nhận căn lề trái -->
              <p
                v-if="tokenizedLetter.greetingChars.length"
                class="font-letterInk text-[19px] sm:text-[21px] text-left mb-2 sm:mb-2.5"
              >
                <span
                  v-for="ch in tokenizedLetter.greetingChars"
                  :key="ch.idx"
                  :ref="(el) => setCharRef(ch.idx, el)"
                  class="ink-char"
                  :class="ch.idx < revealedCount ? 'is-inked' : 'is-pending'"
                >{{ ch.char }}</span>
              </p>

              <!-- 2. Các đoạn nội dung chính căn trái -->
              <div class="space-y-2.5 sm:space-y-3 flex-1">
                <p
                  v-for="block in tokenizedLetter.paragraphBlocks"
                  :key="block.id"
                  class="font-letterInk text-[18px] sm:text-[20px] leading-[1.48] text-left"
                >
                  <span
                    v-for="ch in block.chars"
                    :key="ch.idx"
                    :ref="(el) => setCharRef(ch.idx, el)"
                    class="ink-char"
                    :class="ch.idx < revealedCount ? 'is-inked' : 'is-pending'"
                  >{{ ch.char }}</span>
                </p>
              </div>

              <!-- 3. Chữ ký & tên người gửi căn lề dưới bên phải -->
              <div class="text-right mt-4 sm:mt-5 pt-1">
                <div class="font-letterInk text-[18px] sm:text-[20px]">
                  <span
                    v-for="ch in tokenizedLetter.signatureChars"
                    :key="ch.idx"
                    :ref="(el) => setCharRef(ch.idx, el)"
                    class="ink-char"
                    :class="ch.idx < revealedCount ? 'is-inked' : 'is-pending'"
                  >{{ ch.char }}</span>
                </div>
                <div
                  v-if="tokenizedLetter.senderChars.length"
                  class="font-letterInk text-[20px] sm:text-[23px] mt-0.5"
                >
                  <span
                    v-for="ch in tokenizedLetter.senderChars"
                    :key="ch.idx"
                    :ref="(el) => setCharRef(ch.idx, el)"
                    class="ink-char"
                    :class="ch.idx < revealedCount ? 'is-inked' : 'is-pending'"
                  >{{ ch.char }}</span>
                </div>
              </div>
            </div>

            <!-- BÚT LÔNG NGỖNG TRẮNG + BÓNG ĐỔ CHÉO MỀM TRỰC TIẾP TRÊN MẶT GIẤY -->
            <div
              v-if="quillVisible"
              class="quill-pen-anchor"
              :class="{ 'is-leaving': quillLeaving }"
              :style="{
                transform: `translate3d(${quillPos.x}px, ${quillPos.y}px, 0) rotate(${quillPos.tilt}deg)`,
              }"
            >
              <!-- Bóng đổ chéo mềm xuống góc dưới bên phải mặt giấy -->
              <svg
                viewBox="0 0 240 160"
                class="quill-cast-shadow"
                :style="{
                  transform: `translate3d(${6 + quillPos.lift * 9}px, ${7 + quillPos.lift * 10}px, 0) scale(${1 + quillPos.lift * 0.04})`,
                  opacity: Math.max(0.12, 0.34 - quillPos.lift * 0.14),
                }"
              >
                <path
                  d="M4 146 L24 134 C58 108 118 58 228 16 C188 54 140 94 76 124 L20 142 Z"
                  fill="#232c3d"
                />
              </svg>

              <!-- Thân bút lông ngỗng trắng thanh mảnh + ngòi thép mảnh chạm chính xác tại (4, 146) -->
              <svg viewBox="0 0 240 160" class="quill-feather-svg">
                <defs>
                  <linearGradient id="featherBody" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#f3f5f8" stop-opacity="0.96" />
                    <stop offset="52%" stop-color="#ffffff" stop-opacity="0.92" />
                    <stop offset="100%" stop-color="#eef2f7" stop-opacity="0.72" />
                  </linearGradient>
                  <linearGradient id="nibMetal" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#1b2434" />
                    <stop offset="55%" stop-color="#4e5c72" />
                    <stop offset="100%" stop-color="#9ca7b8" />
                  </linearGradient>
                </defs>
                <!-- Phiến lông trắng mềm với vết khía tơ tự nhiên -->
                <path
                  d="M44 120 C72 86 126 42 228 12 C214 28 198 40 184 50 L191 49 C174 66 154 80 135 90 L141 91 C116 106 86 118 52 124 Z"
                  fill="url(#featherBody)"
                  stroke="rgba(210,218,230,0.65)"
                  stroke-width="0.9"
                />
                <!-- Sống lông mảnh chạy dọc từ ngòi lên chóp -->
                <path
                  d="M22 135 Q116 74 224 14"
                  fill="none"
                  stroke="#e3e8f0"
                  stroke-width="2.1"
                  stroke-linecap="round"
                />
                <!-- Các đường gân lông mảnh nhẹ -->
                <g stroke="rgba(180,192,208,0.42)" stroke-width="0.75" fill="none">
                  <path d="M78 102 L108 72" />
                  <path d="M108 82 L144 50" />
                  <path d="M138 62 L176 32" />
                  <path d="M168 44 L202 22" />
                </g>
                <!-- Cổ ngòi kim loại và đầu ngòi nhọn chấm đúng điểm (4, 146) -->
                <path
                  d="M4 146 L20 132 L27 137 L8 148 Z"
                  fill="url(#nibMetal)"
                />
                <line x1="4" y1="146" x2="19" y2="136" stroke="#0d1320" stroke-width="0.9" />
                <circle cx="15" cy="139" r="1.2" fill="#e5ebf5" />
              </svg>
            </div>
          </article>
        </div>
      </div>
    </div>

    <!-- DÒNG GỢI Ý NỔI PHÍA DƯỚI KHI HOÀN TẤT (KHÔNG THANH FOOTER) -->
    <transition name="fade-slide">
      <div
        v-if="stage === 'complete'"
        class="pointer-events-none fixed bottom-4 sm:bottom-6 inset-x-4 z-30 flex justify-center"
      >
        <div class="letter-bottom-hint flex items-center gap-2 px-4 py-1.5 rounded-full text-[11px] sm:text-xs font-medium text-center">
          <span class="hint-pulse-dot h-2 w-2 rounded-full shrink-0" />
          <span>{{ uiText.panHint }}</span>
        </div>
      </div>
    </transition>

    <!-- MODAL TÙY CHỈNH THƯ, ẢNH POLAROID & TẠO LINK GỬI BẠN BÈ -->
    <transition name="fade-slide">
      <div
        v-if="showReplyModal"
        data-no-pan="true"
        class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-sm"
        @click.self="showReplyModal = false"
      >
        <div class="letter-reply-modal w-full max-w-lg max-h-[88dvh] flex flex-col rounded-3xl p-4 sm:p-6 shadow-2xl">
          <!-- Tiêu đề + Nút đóng -->
          <div class="flex items-center justify-between gap-2 mb-3">
            <h3 class="text-base sm:text-lg font-semibold">{{ uiText.replyTitle }}</h3>
            <button
              type="button"
              @click="showReplyModal = false"
              class="w-8 h-8 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-black/10 transition"
            >
              ✕
            </button>
          </div>

          <!-- Thanh chuyển 3 tab: Nội dung / Ảnh Polaroid / Tạo link gửi -->
          <div class="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-black/10 mb-4 text-xs font-semibold">
            <button
              type="button"
              @click="customizerTab = 'letter'"
              class="py-2 rounded-xl transition"
              :class="customizerTab === 'letter' ? 'letter-primary-pill shadow-sm' : 'opacity-70 hover:opacity-100'"
            >
              {{ uiText.tabLetter }}
            </button>
            <button
              type="button"
              @click="customizerTab = 'photos'"
              class="py-2 rounded-xl transition"
              :class="customizerTab === 'photos' ? 'letter-primary-pill shadow-sm' : 'opacity-70 hover:opacity-100'"
            >
              {{ uiText.tabPhotos }} ({{ customForm.photos.length }})
            </button>
            <button
              type="button"
              @click="customizerTab = 'share'"
              class="py-2 rounded-xl transition"
              :class="customizerTab === 'share' ? 'letter-primary-pill shadow-sm' : 'opacity-70 hover:opacity-100'"
            >
              {{ uiText.tabShare }}
            </button>
          </div>

          <!-- Vùng nội dung cuộn mượt bên trong modal -->
          <div class="overflow-y-auto pr-1 space-y-3 flex-1">
            <!-- TAB 1: NỘI DUNG BỨC THƯ & PHONG CÁCH PHONG BÌ -->
            <template v-if="customizerTab === 'letter'">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-medium opacity-70 mb-1">{{ uiText.replyRecipient }}</label>
                  <input
                    v-model="customForm.recipient"
                    type="text"
                    maxlength="48"
                    class="letter-input w-full rounded-xl px-3 py-2 text-xs sm:text-sm outline-none"
                  />
                </div>
                <div>
                  <label class="block text-[11px] font-medium opacity-70 mb-1">{{ uiText.replySender }}</label>
                  <input
                    v-model="customForm.sender"
                    type="text"
                    maxlength="48"
                    class="letter-input w-full rounded-xl px-3 py-2 text-xs sm:text-sm outline-none"
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-medium opacity-70 mb-1">{{ uiText.dateLabel }}</label>
                  <input
                    v-model="customForm.dateText"
                    type="text"
                    maxlength="40"
                    class="letter-input w-full rounded-xl px-3 py-2 text-xs sm:text-sm outline-none"
                  />
                </div>
                <div>
                  <label class="block text-[11px] font-medium opacity-70 mb-1">{{ uiText.postmarkLabel }}</label>
                  <input
                    v-model="customForm.postmarkDate"
                    type="text"
                    maxlength="16"
                    placeholder="24.12.2026"
                    class="letter-input w-full rounded-xl px-3 py-2 text-xs sm:text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label class="block text-[11px] font-medium opacity-70 mb-1">{{ uiText.replyMessage }}</label>
                <textarea
                  v-model="customForm.body"
                  rows="5"
                  placeholder="Viết những dòng lời chúc thật ấm áp..."
                  class="letter-input w-full rounded-xl px-3 py-2.5 text-xs sm:text-sm outline-none resize-y"
                />
              </div>

              <div>
                <label class="block text-[11px] font-medium opacity-70 mb-1">{{ uiText.replySignature }}</label>
                <input
                  v-model="customForm.signature"
                  type="text"
                  maxlength="48"
                  class="letter-input w-full rounded-xl px-3 py-2 text-xs sm:text-sm outline-none"
                />
              </div>

              <div>
                <label class="block text-[11px] font-medium opacity-70 mb-1.5">{{ uiText.themeLabel }}</label>
                <div class="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    @click="customForm.theme = 'pastel'"
                    class="flex items-center gap-2.5 px-3 py-2.5 rounded-2xl border text-left text-xs font-medium transition"
                    :class="
                      customForm.theme === 'pastel'
                        ? 'border-sky-500 bg-sky-500/15 ring-1 ring-sky-400/50'
                        : 'border-black/15 opacity-75 hover:opacity-100'
                    "
                  >
                    <span class="w-5 h-5 rounded-full shrink-0 bg-gradient-to-br from-[#b6d9ea] to-[#188db8] border border-white/60" />
                    <span>{{ uiText.themePastel }}</span>
                  </button>
                  <button
                    type="button"
                    @click="customForm.theme = 'christmas'"
                    class="flex items-center gap-2.5 px-3 py-2.5 rounded-2xl border text-left text-xs font-medium transition"
                    :class="
                      customForm.theme === 'christmas'
                        ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/50'
                        : 'border-black/15 opacity-75 hover:opacity-100'
                    "
                  >
                    <span class="w-5 h-5 rounded-full shrink-0 bg-gradient-to-br from-[#8b1e24] to-[#e5c17b] border border-white/50" />
                    <span>{{ uiText.themeChristmas }}</span>
                  </button>
                </div>
              </div>
            </template>

            <!-- TAB 2: TÙY CHỈNH ẢNH POLAROID (TẢI TỪ MÁY HOẶC DÁN LINK) -->
            <template v-else-if="customizerTab === 'photos'">
              <div
                v-for="(photo, pIdx) in customForm.photos"
                :key="photo.id"
                class="rounded-2xl border border-black/10 p-3 space-y-2.5 bg-black/5"
              >
                <div class="flex items-start gap-3">
                  <img
                    :src="photo.resolvedImage"
                    alt=""
                    class="w-16 h-20 rounded-lg object-cover shrink-0 bg-black/10 border border-white/40 shadow-sm"
                  />
                  <div class="flex-1 min-w-0 space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <label class="letter-pill inline-flex items-center px-3 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer hover:scale-[1.02] transition">
                        <span>{{ uiText.uploadPhoto }}</span>
                        <input
                          type="file"
                          accept="image/*"
                          class="hidden"
                          @change="handlePhotoFileChange(pIdx, $event)"
                        />
                      </label>

                      <button
                        v-if="customForm.photos.length > 1"
                        type="button"
                        @click="removeCustomPhoto(pIdx)"
                        class="text-[11px] font-medium text-rose-500 hover:underline px-2 py-1"
                      >
                        {{ uiText.removePhoto }}
                      </button>
                    </div>

                    <input
                      v-model="photo.imageUrl"
                      type="url"
                      :placeholder="uiText.photoUrlPlaceholder"
                      class="letter-input w-full rounded-xl px-2.5 py-1.5 text-[11px] outline-none"
                      @input="handlePhotoUrlInput(pIdx)"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-2">
                  <input
                    v-model="photo.title"
                    type="text"
                    maxlength="40"
                    :placeholder="uiText.photoTitleLabel"
                    class="letter-input w-full rounded-xl px-2.5 py-1.5 text-xs outline-none"
                  />
                  <input
                    v-model="photo.date"
                    type="text"
                    maxlength="24"
                    :placeholder="uiText.photoDateLabel"
                    class="letter-input w-full rounded-xl px-2.5 py-1.5 text-xs outline-none"
                  />
                </div>

                <textarea
                  v-model="photo.note"
                  rows="2"
                  :placeholder="uiText.photoNoteLabel"
                  class="letter-input w-full rounded-xl px-2.5 py-1.5 text-xs outline-none resize-none"
                />
              </div>

              <button
                v-if="customForm.photos.length < 6"
                type="button"
                @click="addCustomPhoto"
                class="letter-pill w-full py-2.5 rounded-2xl text-xs font-semibold transition hover:scale-[1.01]"
              >
                {{ uiText.addPhoto }}
              </button>
            </template>

            <!-- TAB 3: TẠO LINK CHIA SẺ GỬI BẠN BÈ -->
            <template v-else>
              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  @click="shareEntryMode = 'tree'"
                  class="px-3 py-2.5 rounded-2xl border text-xs font-medium transition"
                  :class="
                    shareEntryMode === 'tree'
                      ? 'border-emerald-500 bg-emerald-500/15'
                      : 'border-black/15 opacity-70 hover:opacity-100'
                  "
                >
                  {{ uiText.shareModeTree }}
                </button>
                <button
                  type="button"
                  @click="shareEntryMode = 'letter'"
                  class="px-3 py-2.5 rounded-2xl border text-xs font-medium transition"
                  :class="
                    shareEntryMode === 'letter'
                      ? 'border-sky-500 bg-sky-500/15'
                      : 'border-black/15 opacity-70 hover:opacity-100'
                  "
                >
                  {{ uiText.shareModeLetter }}
                </button>
              </div>

              <div class="space-y-2">
                <textarea
                  :value="displayedShareUrl"
                  readonly
                  rows="3"
                  class="letter-input w-full rounded-2xl px-3 py-2.5 text-[11px] leading-relaxed outline-none resize-none select-all"
                />
                <div class="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    :disabled="isShortening"
                    @click="shortenAndCopyShareLink"
                    class="letter-primary-pill flex-1 py-2.5 px-4 rounded-full text-xs font-semibold transition hover:scale-[1.01] active:scale-95 disabled:opacity-60"
                  >
                    {{
                      isShortening
                        ? lang === 'vi'
                          ? 'Đang rút gọn...'
                          : 'Shortening...'
                        : shortenedUrl
                          ? copiedLink
                            ? lang === 'vi'
                              ? 'Đã rút gọn & sao chép!'
                              : 'Shortened & copied!'
                            : lang === 'vi'
                              ? 'Sao chép link ngắn'
                              : 'Copy short link'
                          : lang === 'vi'
                            ? 'Rút gọn & sao chép (~20 ký tự)'
                            : 'Shorten & copy (~20 chars)'
                    }}
                  </button>
                  <button
                    type="button"
                    @click="copyShareLink(true)"
                    class="letter-pill py-2.5 px-3.5 rounded-full text-[11px] font-medium whitespace-nowrap transition hover:scale-[1.01] active:scale-95"
                  >
                    {{
                      copiedLink && !shortenedUrl
                        ? lang === 'vi'
                          ? 'Đã sao chép!'
                          : 'Copied!'
                        : lang === 'vi'
                          ? 'Sao chép link gốc'
                          : 'Copy direct link'
                    }}
                  </button>
                </div>
                <p
                  v-if="shortenError"
                  class="text-[11px] leading-relaxed bg-amber-500/12 border border-amber-500/30 rounded-xl px-3 py-2"
                  :class="themeMode === 'christmas' ? 'text-amber-200' : 'text-amber-900'"
                >
                  {{ shortenError }}
                </p>
              </div>

              <p
                v-if="hasLocalUploadedPhotos"
                class="text-[11px] leading-relaxed opacity-75 rounded-xl bg-amber-500/10 border border-amber-500/25 px-3 py-2"
              >
                {{ uiText.shareLocalNote }}
              </p>
            </template>
          </div>

          <!-- Thanh hành động cố định dưới cùng modal -->
          <div class="flex flex-wrap items-center justify-between gap-2 pt-3 mt-3 border-t border-black/10">
            <button
              type="button"
              @click="resetToDefaultConfig"
              class="text-xs font-medium opacity-65 hover:opacity-100 px-2 py-1.5 transition"
            >
              {{ uiText.resetDefault }}
            </button>

            <div class="flex items-center gap-2">
              <button
                type="button"
                @click="applyCustomForm(false)"
                class="letter-pill px-3.5 py-2 rounded-full text-xs font-medium transition hover:scale-[1.02] active:scale-95"
              >
                {{ uiText.saveApply }}
              </button>
              <button
                type="button"
                @click="submitReply"
                class="letter-primary-pill px-4 py-2 rounded-full text-xs font-semibold transition hover:scale-[1.02] active:scale-95"
              >
                {{ uiText.replySubmit }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>
  </section>
</template>

<style scoped>
/* ============================================================================
   BIẾN CSS DỄ ĐỔI GIAO DIỆN (SƯƠNG MAI PASTEL MẶC ĐỊNH / ĐÊM GIÁNG SINH)
   ============================================================================ */
.theme-pastel {
  --letter-bg: radial-gradient(ellipse at 50% 34%, #f7f6fb 0%, #edeaf5 52%, #e3e0ee 100%);
  --ui-text: #1c2230;
  --pill-bg: rgba(255, 255, 255, 0.88);
  --pill-border: rgba(20, 28, 46, 0.08);
  --pill-shadow: 0 8px 24px rgba(32, 41, 66, 0.08);
  --primary-bg: #14171f;
  --primary-text: #ffffff;
  --monogram-bg: #9f1b2b;
  --monogram-text: #fff8f2;

  --env-paper: #b6d9ea;
  --env-paper-light: #c4e2f0;
  --env-paper-mid: #a7cfe3;
  --env-paper-deep: #94c0d8;
  --env-ink: #1e2d48;
  --gingham-a: rgba(169, 207, 198, 0.72);
  --gingham-b: #f6faf8;
  --wax-hi: #48b9df;
  --wax-main: #188db8;
  --wax-deep: #0b5d7f;

  --sheet-bg: #dfe0e4;
  --sheet-bg-dark: #d1d3d9;
  --sheet-ink: #1b2847;
  --hint-dot: #e06b6b;
  --hint-text: rgba(28, 34, 48, 0.72);
}

.theme-christmas {
  --letter-bg: radial-gradient(ellipse at 50% 32%, #13362a 0%, #092019 56%, #04100c 100%);
  --ui-text: #fdf8ee;
  --pill-bg: rgba(255, 255, 255, 0.12);
  --pill-border: rgba(229, 193, 123, 0.32);
  --pill-shadow: 0 10px 28px rgba(0, 0, 0, 0.36);
  --primary-bg: #e5c17b;
  --primary-text: #14221c;
  --monogram-bg: #8b1e24;
  --monogram-text: #fdf8ee;

  --env-paper: #8b1e24;
  --env-paper-light: #9e272e;
  --env-paper-mid: #78171d;
  --env-paper-deep: #5e1015;
  --env-ink: #fdf3dc;
  --gingham-a: rgba(212, 169, 94, 0.42);
  --gingham-b: #f6ecd7;
  --wax-hi: #f6d365;
  --wax-main: #cfa042;
  --wax-deep: #8c6318;

  --sheet-bg: #f1e8d8;
  --sheet-bg-dark: #e2d5bf;
  --sheet-ink: #341b1e;
  --hint-dot: #f6d365;
  --hint-text: rgba(253, 248, 238, 0.8);
}

/* Kích thước responsive thống nhất cho phong bì và lá thư trên cả điện thoại (375px) và desktop */
.letter-experience {
  background: radial-gradient(ellipse at 50% 41%, #100c18 0%, #07060c 48%, #030306 100%);
  color: var(--ui-text);
  touch-action: pan-y;
  --env-w: min(84vw, 396px);
  --env-h: calc(var(--env-w) * 0.68);
  --sheet-w: min(84vw, 372px);
  --sheet-half-h: clamp(210px, 30vh, 256px);
}

.pan-track {
  will-change: transform;
  width: 100%;
  height: 100%;
}

/* ============================================================================
   CÁC NÚT PILL NỔI & MENU KÍNH MỜ
   ============================================================================ */
.letter-monogram {
  background: var(--monogram-bg);
  color: var(--monogram-text);
  border: 1px solid rgba(255, 255, 255, 0.25);
}

.letter-brand-word {
  color: #f8fbff;
  text-shadow: 0 2px 12px rgba(4, 10, 26, 0.55);
}

.letter-pill {
  background: var(--pill-bg);
  color: var(--ui-text);
  border: 1px solid var(--pill-border);
  box-shadow: var(--pill-shadow);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
}

.letter-primary-pill {
  background: var(--primary-bg);
  color: var(--primary-text);
  box-shadow: 0 10px 26px rgba(0, 0, 0, 0.16);
}

.letter-lang-active {
  background: var(--ui-text);
  color: #ffffff;
}

.theme-christmas .letter-lang-active {
  background: #e5c17b;
  color: #10201a;
}

.letter-menu-popover {
  background: var(--pill-bg);
  border: 1px solid var(--pill-border);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}

.letter-menu-item:hover {
  background: rgba(128, 128, 150, 0.14);
}

/* ============================================================================
   THẺ THÔNG TIN KÍNH MỜ PHÍA TRÊN PHONG BÌ (PREVIEW)
   ============================================================================ */
.letter-info-card {
  background: var(--pill-bg);
  border: 1px solid var(--pill-border);
  box-shadow: 0 14px 36px rgba(32, 41, 66, 0.08);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}

.letter-info-sub,
.letter-info-date {
  opacity: 0.64;
}

.letter-info-divider {
  background: currentColor;
  opacity: 0.1;
}

.letter-tap-hint {
  color: #f3f7ff;
  text-shadow: 0 2px 10px rgba(4, 10, 26, 0.68);
  animation: gentlePulse 2.4s ease-in-out infinite;
}

.letter-burst-reveal {
  transition: opacity 0.55s ease, transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
}

.letter-burst-reveal.is-waiting {
  opacity: 0 !important;
  pointer-events: none;
  animation: none !important;
  transform: scale(0.95);
}

.letter-info-card.letter-burst-reveal.is-waiting {
  transform: translate(-50%, 10px) scale(0.96);
}

.letter-tap-hint.letter-burst-reveal.is-waiting {
  transform: translate(-50%, 6px);
}

/* ============================================================================
   SÂN KHẤU PHONG BÌ 3D (PERSPECTIVE 1200PX)
   ============================================================================ */
.envelope-stage-wrapper {
  position: absolute;
  left: 50%;
  top: 50%;
  width: var(--env-w);
  height: var(--env-h);
  margin-left: calc(var(--env-w) * -0.5);
  margin-top: calc(var(--env-h) * -0.5);
  perspective: 1200px;
  z-index: 15;
  transition: transform 0.95s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.8s ease;
  will-change: transform;
}

.envelope-stage-wrapper.is-preview {
  cursor: pointer;
  animation: envelopeFloat 4.8s ease-in-out infinite;
}

.envelope-stage-wrapper.is-preview:hover {
  filter: drop-shadow(0 24px 36px rgba(24, 42, 72, 0.18));
}

.envelope-stage-wrapper.is-drifted {
  z-index: 8;
  transform: translate3d(38px, calc(var(--sheet-half-h) * 0.72), 0) scale(0.84) rotateZ(-10deg);
  pointer-events: none;
}

.envelope-3d-shell {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.9s cubic-bezier(0.42, 0.04, 0.24, 1);
  will-change: transform;
}

.envelope-3d-shell.is-flipped {
  transform: rotateY(180deg);
}

.envelope-face {
  position: absolute;
  inset: 0;
  border-radius: 3px;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  box-shadow:
    0 20px 44px rgba(24, 38, 62, 0.16),
    0 4px 12px rgba(24, 38, 62, 0.08);
}

/* MẶT TRƯỚC PHONG BÌ */
.envelope-front {
  transform: translateZ(2px);
  background: linear-gradient(155deg, var(--env-paper-light) 0%, var(--env-paper) 58%, var(--env-paper-mid) 100%);
  overflow: hidden;
}

.paper-matte-grain {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.42;
  background-image: radial-gradient(rgba(255, 255, 255, 0.32) 0.5px, transparent 0.5px),
    radial-gradient(rgba(18, 30, 50, 0.08) 0.5px, transparent 0.5px);
  background-size: 9px 9px;
  background-position: 0 0, 4px 4px;
}

.envelope-recipient,
.envelope-sender {
  color: var(--env-ink);
}

/* Tem thư sọc hồng có viền răng cưa & trái tim đỏ */
.heart-stamp {
  width: 44px;
  height: 52px;
  padding: 4px;
  background: #ffffff;
  box-shadow: 0 2px 6px rgba(20, 32, 52, 0.15);
  background-image: radial-gradient(circle at 0 4px, transparent 2px, #ffffff 2.4px);
  border-radius: 2px;
  border: 1.5px dashed rgba(180, 195, 210, 0.72);
}

.heart-stamp-inner {
  width: 100%;
  height: 100%;
  background: repeating-linear-gradient(
    0deg,
    #f9d6df 0px,
    #f9d6df 4px,
    #fff7f9 4px,
    #fff7f9 8px
  );
}

/* Dấu tròn bưu điện 2 vòng mảnh rõ nét, chừa đủ khoảng cho đủ ngày.tháng.năm */
.postmark-stamp {
  position: relative;
  width: 58px;
  height: 58px;
  border-radius: 9999px;
  border: 1.15px solid var(--env-ink);
  color: var(--env-ink);
  opacity: 0.56;
  transform: rotate(-11deg);
  z-index: 2;
}

.postmark-stamp::after {
  content: '';
  position: absolute;
  inset: 3px;
  border-radius: 9999px;
  border: 0.9px solid var(--env-ink);
  pointer-events: none;
}

.postmark-date {
  font-size: 7px;
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1;
  white-space: nowrap;
}

/* MẶT SAU PHONG BÌ (XOAY SẴN 180° ĐỂ HIỆN RA KHI LẬT) */
.envelope-back {
  transform: rotateY(180deg);
  transform-style: preserve-3d;
  background: var(--env-paper-deep);
}

/* Ẩn mặt lưng cho toàn bộ lớp con trong preserve-3d để lớp lót caro không bao giờ xuyên ra mặt trước phong bì */
.envelope-back > * {
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

/* Lớp lót trong gingham bạc hà - trắng */
.envelope-inner-lining {
  position: absolute;
  inset: 0;
  z-index: 2;
  transform: translateZ(0px);
  background-color: var(--gingham-b);
  background-image:
    linear-gradient(90deg, var(--gingham-a) 50%, transparent 50%),
    linear-gradient(0deg, var(--gingham-a) 50%, transparent 50%);
  background-size: 20px 20px;
}

.envelope-inner-shadow {
  position: absolute;
  inset: 0;
  z-index: 2;
  transform: translateZ(0.5px);
  background: linear-gradient(180deg, rgba(16, 30, 44, 0.14) 0%, rgba(16, 30, 44, 0.03) 45%, rgba(16, 30, 44, 0.18) 100%);
  pointer-events: none;
}

/* Ảnh Polaroid nhỏ nghiêng ẩn bên trong túi phong bì, lấp ló qua khe chữ V */
.tucked-photo-peek {
  position: absolute;
  left: 50%;
  bottom: 18%;
  width: 34%;
  aspect-ratio: 1 / 1.05;
  transform: translateX(-52%) rotate(-7deg) translateY(16px) translateZ(1px);
  background: #ffffff;
  padding: 5px 5px 14px;
  box-shadow: 0 4px 12px rgba(15, 25, 40, 0.2);
  z-index: 3;
  opacity: 0;
  transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease;
}

.tucked-photo-peek.is-glimpsed {
  opacity: 1;
  transform: translateX(-52%) rotate(-6deg) translateY(-10px) translateZ(1px);
}

/* Khoang cắt gọn để lá thư gập đôi trượt thẳng từ BÊN TRONG túi ra ngoài */
.pocket-letter-clipper {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  top: -135%;
  overflow: hidden;
  z-index: 5;
  transform: translateZ(2px);
  pointer-events: none;
}

.pocket-folded-sheet {
  position: absolute;
  left: 50%;
  bottom: 10px;
  width: var(--sheet-w);
  height: var(--sheet-half-h);
  margin-left: calc(var(--sheet-w) * -0.5);
  background: var(--sheet-bg);
  box-shadow: 0 6px 20px rgba(22, 30, 48, 0.14);
  transform: translate3d(0, 0, 0);
  transition: transform 0.68s cubic-bezier(0.24, 0.9, 0.32, 1);
  will-change: transform;
  clip-path: polygon(
    0% 1%, 6% 0%, 15% 1.2%, 28% 0.2%, 44% 1.1%, 60% 0.1%, 76% 1.1%, 91% 0.3%, 100% 1%,
    99.5% 50%, 100% 99.5%, 0% 99.5%, 0.4% 48%
  );
}

.pocket-folded-sheet.is-sliding-up {
  transform: translate3d(0, calc(var(--env-h) * -0.5 + 10px), 0);
}

/* 3 nếp gấp giấy mặt sau phong bì (trái, phải, dưới) có bóng đổ đường gấp sắc nét */
.envelope-fold-left,
.envelope-fold-right,
.envelope-fold-bottom {
  position: absolute;
  inset: 0;
  z-index: 8;
  transform: translateZ(4px);
  pointer-events: none;
}

.envelope-fold-left {
  background: linear-gradient(125deg, var(--env-paper-light) 0%, var(--env-paper) 75%, var(--env-paper-deep) 100%);
  clip-path: polygon(0 0, 52% 52%, 0 100%);
  filter: drop-shadow(2px 0 3px rgba(18, 34, 54, 0.13));
}

.envelope-fold-right {
  background: linear-gradient(235deg, var(--env-paper-light) 0%, var(--env-paper) 75%, var(--env-paper-deep) 100%);
  clip-path: polygon(100% 0, 48% 52%, 100% 100%);
  filter: drop-shadow(-2px 0 3px rgba(18, 34, 54, 0.13));
}

.envelope-fold-bottom {
  background: linear-gradient(0deg, var(--env-paper-mid) 0%, var(--env-paper-light) 78%, var(--env-paper) 100%);
  clip-path: polygon(0 100%, 44% 47%, 56% 47%, 100% 100%);
  filter: drop-shadow(0 -3px 5px rgba(18, 34, 54, 0.14));
}

/* NẮP TAM GIÁC TRÊN 3D (BẢN LỀ TOP CENTER, XOAY 0° -> 180°) */
.envelope-top-flap {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 58%;
  transform-origin: top center;
  transform-style: preserve-3d;
  transform: translateZ(6px) rotateX(0deg);
  z-index: 20;
  transition: transform 0.8s cubic-bezier(0.4, 0.02, 0.2, 1);
  will-change: transform;
}

.envelope-top-flap.is-open {
  transform: translateZ(6px) rotateX(180deg);
}

.envelope-top-flap.is-behind {
  z-index: 1;
  transform: translateZ(-2px) rotateX(180deg);
}

.top-flap-outer,
.top-flap-inner {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.top-flap-triangle-outer {
  width: 100%;
  height: 100%;
  background: linear-gradient(180deg, var(--env-paper-light) 0%, var(--env-paper) 68%, var(--env-paper-mid) 100%);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
  filter: drop-shadow(0 5px 8px rgba(16, 32, 52, 0.18));
}

.top-flap-inner {
  transform: rotateX(180deg);
}

.top-flap-triangle-inner {
  width: 100%;
  height: 100%;
  clip-path: polygon(50% 0%, 0% 100%, 100% 100%);
  background-color: var(--gingham-b);
  background-image:
    linear-gradient(90deg, var(--gingham-a) 50%, transparent 50%),
    linear-gradient(0deg, var(--gingham-a) 50%, transparent 50%);
  background-size: 20px 20px;
  box-shadow: inset 0 -10px 18px rgba(18, 34, 52, 0.1);
}

/* CON DẤU SÁP 3D (CHIA 2 NỬA RĂNG CƯA: NỬA DƯỚI DÍNH LẠI TRÊN TÚI, NỬA TRÊN VỠ MẢNH) */
.wax-seal-anchor {
  position: absolute;
  left: 50%;
  top: 56%;
  width: 58px;
  height: 58px;
  transform: translate(-50%, -50%) translateZ(5px);
  z-index: 12;
  pointer-events: none;
}

.wax-seal-top-overlay {
  position: absolute;
  left: 50%;
  bottom: -26px;
  width: 58px;
  height: 58px;
  transform: translateX(-50%);
  z-index: 25;
  pointer-events: none;
}

.wax-seal-svg {
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 4px 6px rgba(10, 32, 48, 0.28));
}

.wax-bottom-half {
  clip-path: polygon(0 54%, 18% 49%, 34% 58%, 51% 48%, 68% 57%, 84% 50%, 100% 55%, 100% 100%, 0 100%);
}

.wax-top-half {
  clip-path: polygon(0 0, 100% 0, 100% 56%, 84% 51%, 68% 58%, 51% 49%, 34% 59%, 18% 50%, 0 55%);
}

.is-shaking {
  animation: sealCrackShake 0.16s linear infinite;
}

/* ============================================================================
   TỜ THƯ THỦ CÔNG MỞ BUNG 3D & BỀ MẶT GIẤY LẤM TẤM SỢI BÔNG
   ============================================================================ */
.promoted-letter-anchor {
  position: absolute;
  left: 50%;
  top: 50%;
  width: var(--sheet-w);
  min-height: calc(var(--sheet-half-h) * 2);
  transform: translate(-50%, -50%);
  z-index: 25;
  perspective: 1400px;
}

.unfolding-sheet-3d {
  position: relative;
  width: 100%;
  height: calc(var(--sheet-half-h) * 2);
  transform-style: preserve-3d;
}

.sheet-half {
  position: absolute;
  left: 0;
  width: 100%;
  height: 50%;
}

.sheet-half-top {
  top: 0;
  background: var(--sheet-bg);
  box-shadow: 0 14px 36px rgba(24, 34, 54, 0.14);
  clip-path: polygon(
    0% 1%, 7% 0%, 18% 1.1%, 33% 0.2%, 49% 1%, 66% 0.2%, 82% 1%, 94% 0.3%, 100% 1.1%,
    99.6% 100%, 0.4% 100%
  );
}

.sheet-half-bottom {
  top: 50%;
  transform-origin: top center;
  transform-style: preserve-3d;
  transform: rotateX(176deg);
  transition: transform 0.88s cubic-bezier(0.28, 0.84, 0.34, 1);
  will-change: transform;
}

.sheet-half-bottom.is-unfolded {
  transform: rotateX(0deg);
}

.sheet-half-face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  background: var(--sheet-bg);
  box-shadow: 0 18px 40px rgba(24, 34, 54, 0.14);
}

.sheet-half-inner {
  clip-path: polygon(
    0.4% 0%, 99.6% 0%,
    100% 98.8%, 92% 99.8%, 77% 98.9%, 61% 99.7%, 45% 98.8%, 28% 99.8%, 12% 99%, 0% 99.6%
  );
}

.sheet-half-outer {
  transform: rotateX(180deg);
  background: var(--sheet-bg-dark);
}

.crease-dynamic-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(20, 28, 44, 0.2) 0%, rgba(20, 28, 44, 0.04) 24%, transparent 65%);
  transition: opacity 0.85s ease;
}

.sheet-half-bottom.is-unfolded .crease-dynamic-shade {
  opacity: 0.38;
}

/* Tờ thư mở hoàn chỉnh */
.open-letter-paper {
  position: relative;
  width: 100%;
  min-height: 100%;
  padding: 26px 26px 28px;
  color: var(--sheet-ink);
  filter: drop-shadow(0 20px 38px rgba(22, 32, 52, 0.15));
}

@media (min-width: 640px) {
  .open-letter-paper {
    padding: 32px 34px 34px;
  }
}

.letter-paper-surface {
  position: absolute;
  inset: 0;
  background: var(--sheet-bg);
  overflow: hidden;
  /* Viền mép giấy thủ công hơi gợn tự nhiên (organic deckled edges) */
  clip-path: polygon(
    0.3% 0.6%, 6% 0.1%, 15% 0.7%, 27% 0.1%, 41% 0.6%, 56% 0.2%, 71% 0.7%, 85% 0.2%, 95% 0.6%, 99.6% 0.3%,
    99.9% 14%, 99.4% 31%, 99.9% 50%, 99.5% 69%, 99.9% 86%, 99.5% 99.4%,
    91% 99.9%, 78% 99.3%, 63% 99.9%, 47% 99.4%, 31% 99.9%, 16% 99.3%, 5% 99.8%, 0.3% 99.4%,
    0.1% 83%, 0.5% 65%, 0.1% 49%, 0.5% 32%, 0.1% 16%
  );
}

/* Hạt sợi bông lấm tấm đặc trưng của giấy tái chế thủ công */
.speckled-paper-texture {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background-image:
    radial-gradient(circle at 14% 18%, rgba(112, 92, 68, 0.52) 1.1px, transparent 1.5px),
    radial-gradient(circle at 78% 12%, rgba(86, 74, 62, 0.45) 0.9px, transparent 1.4px),
    radial-gradient(circle at 36% 42%, rgba(124, 96, 68, 0.46) 1.2px, transparent 1.7px),
    radial-gradient(circle at 88% 58%, rgba(74, 64, 54, 0.5) 1.1px, transparent 1.6px),
    radial-gradient(circle at 22% 76%, rgba(120, 92, 66, 0.48) 1px, transparent 1.5px),
    radial-gradient(circle at 64% 86%, rgba(84, 72, 60, 0.44) 1.2px, transparent 1.7px),
    radial-gradient(circle at 48% 28%, rgba(255, 255, 255, 0.48) 0.8px, transparent 1.3px),
    radial-gradient(circle at 68% 46%, rgba(116, 94, 72, 0.38) 0.9px, transparent 1.3px),
    radial-gradient(circle at 12% 60%, rgba(72, 62, 54, 0.42) 0.9px, transparent 1.3px);
  background-size: 165px 165px;
}

.speckled-paper-texture::after {
  content: '';
  position: absolute;
  inset: 0;
  filter: url(#handmade-paper-grain);
  background: rgba(120, 114, 106, 0.2);
  opacity: 0.45;
}

/* Nếp gấp ngang mờ ngay chính giữa trang thư */
.paper-horizontal-crease {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 16px;
  transform: translateY(-50%);
  pointer-events: none;
  background: linear-gradient(
    180deg,
    transparent 0%,
    rgba(20, 28, 44, 0.085) 45%,
    rgba(255, 255, 255, 0.24) 52%,
    transparent 100%
  );
}

/* Ký tự viết tay hiện lần lượt không làm xô lệch bố cục */
.ink-char {
  display: inline;
  transition: opacity 0.08s ease-out;
}

.ink-char.is-pending {
  opacity: 0;
  visibility: hidden;
}

.ink-char.is-inked {
  opacity: 1;
  visibility: visible;
}

/* ============================================================================
   BÚT LÔNG NGỖNG TRẮNG & BÓNG ĐỔ CHÉO MỀM TRÊN GIẤY
   ============================================================================ */
.quill-pen-anchor {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  z-index: 40;
  pointer-events: none;
  will-change: transform, opacity;
  transition: opacity 0.44s ease;
}

.quill-pen-anchor.is-leaving {
  opacity: 0;
}

.quill-feather-svg,
.quill-cast-shadow {
  position: absolute;
  width: 224px;
  height: 150px;
  /* Khóa điểm ngòi (4, 146) trong viewBox 240x160 về đúng tọa độ (0, 0) */
  left: -3.7px;
  top: -136.9px;
  overflow: visible;
}

.quill-cast-shadow {
  filter: blur(5.5px);
  pointer-events: none;
}

/* ============================================================================
   XẤP ẢNH POLAROID BÊN TRÁI LÁ THƯ (LẬT 3D & CHUYỂN ẢNH KHI CHẠM)
   ============================================================================ */
.polaroid-stack-rail {
  position: absolute;
  right: calc(100% + 26px);
  top: 50%;
  transform: translateY(-50%);
  width: 196px;
  height: 256px;
  perspective: 1100px;
  z-index: 22;
}

@media (min-width: 640px) {
  .polaroid-stack-rail {
    right: calc(100% + 34px);
    width: 214px;
    height: 274px;
  }
}

.polaroid-card {
  position: absolute;
  inset: 0;
  cursor: pointer;
  transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease;
  will-change: transform;
}

.polaroid-card-back {
  transform: translate3d(-12px, 14px, 0) rotate(-9deg) scale(0.96);
  z-index: 1;
  border: 0;
  padding: 0;
  background: transparent;
}

.polaroid-card-back:hover {
  transform: translate3d(-16px, 10px, 0) rotate(-11deg) scale(0.98);
}

.polaroid-card-front {
  transform: translate3d(6px, -6px, 0) rotate(3deg);
  z-index: 2;
}

.polaroid-card-front:hover {
  transform: translate3d(6px, -10px, 0) rotate(1.5deg) scale(1.02);
}

.polaroid-card-front.is-cycling {
  transform: translate3d(-18px, -14px, 0) rotate(-6deg) scale(0.94);
  opacity: 0.72;
}

.polaroid-flipper {
  position: relative;
  width: 100%;
  height: 100%;
  transform-style: preserve-3d;
  transition: transform 0.65s cubic-bezier(0.32, 0.08, 0.24, 1);
}

.polaroid-card-front.is-flipped .polaroid-flipper {
  transform: rotateY(180deg);
}

.polaroid-face {
  position: absolute;
  inset: 0;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}

.polaroid-face-back {
  transform: rotateY(180deg);
}

.polaroid-frame {
  width: 100%;
  height: 100%;
  background: #fbfaf7;
  padding: 10px 10px 16px;
  border-radius: 3px;
  box-shadow:
    0 16px 34px rgba(18, 28, 46, 0.18),
    0 3px 8px rgba(18, 28, 46, 0.08);
  color: #202d47;
}

.polaroid-photo-box {
  width: 100%;
  height: calc(100% - 30px);
  overflow: hidden;
  background: #e6e8ee;
  border-radius: 1px;
}

.polaroid-caption {
  font-size: 14px;
  line-height: 1.25;
  color: #243352;
  margin-top: 6px;
  text-align: left;
}

/* ============================================================================
   DÒNG GỢI Ý DƯỚI ĐÁY & MODAL VIẾT HỒI ÂM
   ============================================================================ */
.letter-bottom-hint {
  color: var(--hint-text);
  background: var(--pill-bg);
  border: 1px solid var(--pill-border);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.hint-pulse-dot {
  background: var(--hint-dot);
  box-shadow: 0 0 0 0 rgba(224, 107, 107, 0.55);
  animation: dotPulse 2s ease-out infinite;
}

.letter-reply-modal {
  background: var(--pill-bg);
  color: var(--ui-text);
  border: 1px solid var(--pill-border);
  backdrop-filter: blur(22px);
  -webkit-backdrop-filter: blur(22px);
}

.theme-pastel .letter-reply-modal {
  background: rgba(252, 251, 255, 0.96);
}

.theme-christmas .letter-reply-modal {
  background: rgba(12, 34, 26, 0.94);
}

.letter-input {
  background: rgba(128, 134, 152, 0.1);
  border: 1px solid var(--pill-border);
  color: var(--ui-text);
}

.letter-input:focus {
  border-color: var(--wax-main);
}

/* ============================================================================
   CHUYỂN CẢNH & KEYFRAMES
   ============================================================================ */
@keyframes envelopeFloat {
  0%,
  100% {
    transform: translate3d(0, 0px, 0);
  }
  50% {
    transform: translate3d(0, -7px, 0);
  }
}

@keyframes sealCrackShake {
  0% {
    transform: translate(-50%, -50%) rotate(0deg);
  }
  25% {
    transform: translate(calc(-50% - 1.5px), calc(-50% + 1px)) rotate(-3deg);
  }
  50% {
    transform: translate(calc(-50% + 1.5px), calc(-50% - 1px)) rotate(3deg);
  }
  75% {
    transform: translate(calc(-50% - 1px), calc(-50% - 1px)) rotate(-2deg);
  }
  100% {
    transform: translate(-50%, -50%) rotate(0deg);
  }
}

.wax-seal-top-overlay.is-shaking {
  animation: topSealShake 0.16s linear infinite;
}

@keyframes topSealShake {
  0% {
    transform: translateX(-50%) rotate(0deg);
  }
  25% {
    transform: translateX(calc(-50% + 2px)) rotate(4deg);
  }
  50% {
    transform: translateX(calc(-50% - 2px)) rotate(-4deg);
  }
  75% {
    transform: translateX(calc(-50% + 1px)) rotate(2deg);
  }
  100% {
    transform: translateX(-50%) rotate(0deg);
  }
}

@keyframes dotPulse {
  0% {
    box-shadow: 0 0 0 0 rgba(224, 107, 107, 0.55);
  }
  70% {
    box-shadow: 0 0 0 7px rgba(224, 107, 107, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(224, 107, 107, 0);
  }
}

@keyframes gentlePulse {
  0%,
  100% {
    opacity: 0.52;
  }
  50% {
    opacity: 0.92;
  }
}

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: opacity 0.35s ease, transform 0.35s cubic-bezier(0.22, 1, 0.36, 1);
}
.fade-slide-enter-from,
.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(8px);
}

.info-card-fade-enter-active,
.info-card-fade-leave-active {
  transition: opacity 0.45s ease, transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
}
.info-card-fade-enter-from,
.info-card-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, -14px) scale(0.97);
}

.polaroids-reveal-enter-active,
.polaroids-reveal-leave-active {
  transition: opacity 0.65s ease, transform 0.7s cubic-bezier(0.22, 1, 0.36, 1);
}
.polaroids-reveal-enter-from,
.polaroids-reveal-leave-to {
  opacity: 0;
  transform: translate(-28px, -50%) scale(0.94);
}
</style>
