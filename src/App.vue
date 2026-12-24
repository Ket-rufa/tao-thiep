<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import ParticleChristmasTree from './components/ParticleChristmasTree.vue'
import InteractiveLetter from './components/InteractiveLetter.vue'
import { useChristmasAudio } from './composables/useChristmasAudio.js'
import { decodeSharePayload } from './utils/shareLinkCodec.js'

const DEFAULT_MESSAGE = ''

// Đọc ?view=letter ngay lúc khởi tạo để tránh cảnh 3D phía sau tự chạy intro/morph ngầm
const initialIsLetterView =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('view')?.trim() === 'letter'

// Trạng thái màn hình chính (Cây thông hạt 3D biến hình) & màn mở thư tay 7 giai đoạn
const showInteractiveLetter = ref(initialIsLetterView)
const shouldPlayLetterIntro = ref(initialIsLetterView)
const recipientName = ref('Bạn')
const customMessage = ref(DEFAULT_MESSAGE)
const hasUnlockedAudio = ref(false)
const particleTreeRef = ref(null)

// Âm thanh nền YouTube dùng chung toàn ứng dụng (bắt đầu từ 1:25)
const { isMusicPlaying, preloadMusic, startMusic, toggleMusic } = useChristmasAudio()

const isDefaultMessage = computed(() => !customMessage.value.trim())

async function parseUrlParams() {
  const params = new URLSearchParams(window.location.search)
  const viewParam = params.get('view')?.trim()
  const packedToken = params.get('d')?.trim()
  let toParam = params.get('to')?.trim()
  let msgParam = params.get('msg')?.trim()

  if (packedToken) {
    const data = await decodeSharePayload(packedToken)
    if (data && typeof data === 'object') {
      toParam = data.t?.trim?.() || toParam
      msgParam = data.m?.trim?.() || msgParam
    }
  }

  recipientName.value = toParam || 'Bạn'
  customMessage.value = msgParam || DEFAULT_MESSAGE
  const nextIsLetter = viewParam === 'letter'
  if (nextIsLetter && !showInteractiveLetter.value) {
    shouldPlayLetterIntro.value = true
  }
  showInteractiveLetter.value = nextIsLetter
}

function updateViewQueryParam(openLetter, pushHistory = true) {
  const url = new URL(window.location.href)
  if (openLetter) {
    url.searchParams.set('view', 'letter')
  } else {
    url.searchParams.delete('view')
  }
  const nextUrl = `${url.pathname}${url.search}${url.hash}`
  if (nextUrl !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
    if (pushHistory) {
      window.history.pushState({ view: openLetter ? 'letter' : 'tree' }, '', nextUrl)
    } else {
      window.history.replaceState({ view: openLetter ? 'letter' : 'tree' }, '', nextUrl)
    }
  }
}

function unlockAudioOnFirstGesture() {
  if (!hasUnlockedAudio.value) {
    hasUnlockedAudio.value = true
    startMusic()
  }
}

function handleToggleMusic() {
  hasUnlockedAudio.value = true
  toggleMusic()
}

function handleOpenHandwrittenLetter() {
  shouldPlayLetterIntro.value = false
  showInteractiveLetter.value = true
  updateViewQueryParam(true, true)
}

function handleCloseLetter() {
  showInteractiveLetter.value = false
  updateViewQueryParam(false, true)
  particleTreeRef.value?.restoreTreeView()
}

onMounted(() => {
  parseUrlParams()
  preloadMusic()
  window.addEventListener('popstate', parseUrlParams)
  window.addEventListener('pointerdown', unlockAudioOnFirstGesture, { once: true })
  window.addEventListener('keydown', unlockAudioOnFirstGesture, { once: true })
})

onUnmounted(() => {
  window.removeEventListener('popstate', parseUrlParams)
  window.removeEventListener('pointerdown', unlockAudioOnFirstGesture)
  window.removeEventListener('keydown', unlockAudioOnFirstGesture)
})
</script>

<template>
  <main class="relative h-dvh w-full overflow-hidden bg-[#040407] text-[#FDF8EE] select-none">
    <!-- SÂN KHẤU CÂY THÔNG HẠT 3D & BIẾN HÌNH (INTRO TRIỆU HỒI -> CÂY -> CHỮ -> TRÁI TIM 3D) -->
    <ParticleChristmasTree
      ref="particleTreeRef"
      :is-music-playing="isMusicPlaying"
      :paused="showInteractiveLetter"
      :recipient-name="recipientName === 'Bạn' ? '' : recipientName"
      :custom-message="customMessage"
      @first-interaction="unlockAudioOnFirstGesture"
      @toggle-music="handleToggleMusic"
      @open-handwritten-letter="handleOpenHandwrittenLetter"
    />

    <!-- TRẢI NGHIỆM MỞ THƯ TAY 3D 7 GIAI ĐOẠN TOÀN MÀN HÌNH -->
    <transition name="letter-overlay">
      <div v-if="showInteractiveLetter" class="fixed inset-0 z-50">
        <InteractiveLetter
          :initial-recipient="recipientName"
          :initial-message="isDefaultMessage ? '' : customMessage"
          initial-theme="pastel"
          :show-back-button="true"
          :play-intro-burst="shouldPlayLetterIntro"
          @close="handleCloseLetter"
        />
      </div>
    </transition>
  </main>
</template>

<style scoped>
.letter-overlay-enter-active,
.letter-overlay-leave-active {
  transition: opacity 0.45s ease;
}

.letter-overlay-enter-from,
.letter-overlay-leave-to {
  opacity: 0;
}
</style>
