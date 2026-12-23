<script setup>
import { ref, computed, onMounted } from 'vue'
import ChristmasDiorama from './components/ChristmasDiorama.vue'
import BoomConfettiCanvas from './components/BoomConfettiCanvas.vue'
import GreetingCardModal from './components/GreetingCardModal.vue'
import { useChristmasAudio } from './composables/useChristmasAudio.js'

const DEFAULT_MESSAGE =
  'Giữa đêm đông tĩnh lặng, chúc bạn một mùa Giáng Sinh thật bình an, ấm áp bên ánh nến vàng và những người bạn yêu thương nhất. Mong mọi điều dịu dàng sẽ luôn tìm đến bên bạn.'

// Trạng thái giao diện nổi và modal thiệp chúc mừng
const snowActive = ref(true)
const showGreetingModal = ref(false)
const recipientName = ref('Người thương')
const customMessage = ref(DEFAULT_MESSAGE)
const hasUnlockedAudio = ref(false)

const dioramaRef = ref(null)
const boomCanvasRef = ref(null)

// Âm thanh hộp nhạc Giáng Sinh tích hợp bằng Web Audio API
const { isMusicPlaying, startMusic, toggleMusic, playSparkleChime, playBoomChime } = useChristmasAudio()

const isDefaultMessage = computed(() => customMessage.value === DEFAULT_MESSAGE)

function parseUrlParams() {
  const params = new URLSearchParams(window.location.search)
  const toParam = params.get('to')?.trim()
  const msgParam = params.get('msg')?.trim()
  recipientName.value = toParam || 'Người thương'
  customMessage.value = msgParam || DEFAULT_MESSAGE
}

// Tự động mở khóa và phát nhạc hộp nhạc êm dịu trong tương tác đầu tiên của người dùng
function unlockAudioOnFirstGesture() {
  if (!hasUnlockedAudio.value) {
    hasUnlockedAudio.value = true
    startMusic()
  }
}

function handleCharacterInteract() {
  unlockAudioOnFirstGesture()
  playSparkleChime()
}

function handleTreeBoom(coords) {
  unlockAudioOnFirstGesture()
  playBoomChime()
  boomCanvasRef.value?.triggerBoom(coords?.x, coords?.y)
}

function handleVoucherReveal(coords) {
  unlockAudioOnFirstGesture()
  playSparkleChime()
  boomCanvasRef.value?.triggerGiftBurst(coords?.x, coords?.y)
}

function handleOpenWish() {
  unlockAudioOnFirstGesture()
  showGreetingModal.value = true
}

function handleResetCamera() {
  unlockAudioOnFirstGesture()
  dioramaRef.value?.resetCamera()
}

function handleCheerButton() {
  unlockAudioOnFirstGesture()
  dioramaRef.value?.triggerCharacterCheer('both')
}

function handleTreeWishButton() {
  unlockAudioOnFirstGesture()
  dioramaRef.value?.triggerTreeWishSurge()
}

function handleApplyShare({ to, msg, url }) {
  recipientName.value = to || 'Người thương'
  customMessage.value = msg || DEFAULT_MESSAGE
  if (url) {
    window.history.replaceState({}, '', url)
  }
}

onMounted(() => {
  parseUrlParams()
})
</script>

<template>
  <main class="relative h-dvh w-full overflow-hidden bg-[#04100C] text-[#FDF8EE] select-none">
    <!-- SÂN KHẤU DIORAMA 3D TRÀN VIỀN 100% (Three.js + RoomEnvironment + UnrealBloomPass + Soft Shadows) -->
    <ChristmasDiorama
      ref="dioramaRef"
      :snow-active="snowActive"
      @tree-boom="handleTreeBoom"
      @open-wish="handleOpenWish"
      @character-interact="handleCharacterInteract"
    />

    <!-- LỚP PHÁO GIẤY & SÓNG XUNG KÍCH NỔ BÙM TRÊN TOÀN MÀN HÌNH -->
    <BoomConfettiCanvas ref="boomCanvasRef" />

    <!-- CỤM NÚT KÍNH MỜ GÓC TRÊN BÊN PHẢI: BẬT/TẮT TUYẾT & NHẠC HỘP NHẠC -->
    <div class="fixed top-4 right-4 sm:top-6 sm:right-6 z-30 flex items-center gap-2">
      <button
        type="button"
        @click="snowActive = !snowActive"
        :title="snowActive ? 'Tạm dừng tuyết rơi' : 'Bật tuyết rơi'"
        :aria-label="snowActive ? 'Tạm dừng tuyết rơi' : 'Bật tuyết rơi'"
        class="h-9 sm:h-10 px-3.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-[#E5C17B]/35 text-xs font-medium text-[#FDF8EE] flex items-center gap-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition hover:border-[#F6D365]/75 active:scale-95"
      >
        <span :class="snowActive ? 'opacity-100' : 'opacity-45'">❄️</span>
        <span class="hidden sm:inline tracking-wide">Tuyết rơi</span>
      </button>

      <button
        type="button"
        @click="hasUnlockedAudio = true; toggleMusic()"
        :title="isMusicPlaying ? 'Tắt nhạc Giáng Sinh' : 'Bật nhạc Giáng Sinh'"
        :aria-label="isMusicPlaying ? 'Tắt nhạc Giáng Sinh' : 'Bật nhạc Giáng Sinh'"
        class="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-[#E5C17B]/35 text-[#F6D365] flex items-center justify-center shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition hover:border-[#F6D365]/75 active:scale-95"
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

    <!-- CỤM NÚT ĐIỀU KHIỂN KÍNH MỜ NỔI PHÍA DƯỚI GIỮA (Không thanh footer) -->
    <div class="pointer-events-none fixed bottom-4 sm:bottom-6 inset-x-3 z-30 flex flex-col items-center gap-2.5">
      <!-- Hàng trên: 2 nút nhỏ xoay 360° & tương tác nhân vật -->
      <div class="pointer-events-auto flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          @click="handleResetCamera"
          class="px-3.5 py-1.5 rounded-full bg-[#0A221A]/65 hover:bg-[#103528]/80 backdrop-blur-md border border-white/20 hover:border-[#E5C17B]/65 text-[11px] sm:text-xs font-medium text-[#FDF8EE]/90 shadow-[0_8px_24px_rgba(0,0,0,0.4)] transition active:scale-95"
        >
          🔄 Kéo để xoay 360°
        </button>

        <button
          type="button"
          @click="handleCheerButton"
          class="px-3.5 py-1.5 rounded-full bg-[#3A1619]/65 hover:bg-[#5E1A20]/80 backdrop-blur-md border border-[#E5C17B]/35 hover:border-[#F6D365]/75 text-[11px] sm:text-xs font-medium text-[#FDF8EE]/95 shadow-[0_8px_24px_rgba(0,0,0,0.4)] transition active:scale-95"
        >
          🎅 Chạm Ông già Noel &amp; Chú Lùn
        </button>
      </div>

      <!-- Hàng dưới: 1 nút viền vàng phát sáng bung lời chúc -->
      <button
        type="button"
        @click="handleTreeWishButton"
        class="pointer-events-auto relative overflow-hidden shimmer-sweep px-6 sm:px-8 py-2.5 sm:py-3 rounded-full bg-[#0B241B]/70 hover:bg-[#13382A]/85 backdrop-blur-md border border-[#E5C17B]/75 hover:border-[#F6D365] text-xs sm:text-sm font-medium text-[#FDF8EE] tracking-wide shadow-[0_0_28px_rgba(229,193,123,0.32),0_12px_30px_rgba(0,0,0,0.45)] transition-all duration-300 hover:scale-[1.03] active:scale-95"
      >
        ✨ Chạm vào cây thông để bung lời chúc
      </button>
    </div>

    <!-- MODAL THIỆP CHÚC MỪNG GIẤY KEM & KÍNH MỜ + QUÀ BÍ MẬT + TẠO LINK -->
    <GreetingCardModal
      :show="showGreetingModal"
      :recipient-name="recipientName"
      :custom-message="customMessage"
      :is-default-message="isDefaultMessage"
      @close="showGreetingModal = false"
      @apply-share="handleApplyShare"
      @voucher-reveal="handleVoucherReveal"
    />
  </main>
</template>
