<script setup>
import { ref, computed, watch, onUnmounted } from 'vue'

const props = defineProps({
  show: {
    type: Boolean,
    default: false,
  },
  recipientName: {
    type: String,
    default: 'Người thương',
  },
  customMessage: {
    type: String,
    default: '',
  },
  isDefaultMessage: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['close', 'apply-share', 'voucher-reveal'])

// Chế độ hiển thị bên trong modal: 'card' (thiệp lời chúc + quà bí mật) hoặc 'share' (tạo link gửi bạn bè)
const activeTab = ref('card')

// Danh sách các voucher quà bí mật may mắn
const vouchers = [
  {
    code: 'NOEL-TEA-01',
    title: '1 Buổi Trà Chiều Ấm Áp',
    desc: 'Một buổi chiều thảnh thơi bên tách trà thơm, bánh ngọt mềm và những câu chuyện dịu dàng.',
  },
  {
    code: 'NOEL-PEACE-02',
    title: '1 Năm Bình An & Rực Rỡ',
    desc: 'Mọi dự định đều suôn sẻ, tâm luôn an nhiên và mỗi ngày đều có thêm niềm vui nhỏ ghé thăm.',
  },
  {
    code: 'NOEL-HUG-03',
    title: '1 Cái Ôm Thật Chặt Giữa Đêm Đông',
    desc: 'Sưởi ấm hết mọi mệt mỏi suốt một năm dài, giữ lại trọn vẹn sự dịu dàng bên bạn.',
  },
  {
    code: 'NOEL-COCOA-04',
    title: '1 Đêm Phim Hay & Cacao Nóng',
    desc: 'Chăn ấm, đèn vàng, một bộ phim Giáng Sinh kinh điển cùng tách cacao đầy marshmallow.',
  },
  {
    code: 'NOEL-WISH-05',
    title: '1 Điều Ước Thành Hiện Thực',
    desc: 'Hãy giữ một điều ước thật đẹp trong tim — phép màu đêm Giáng Sinh luôn lắng nghe bạn.',
  },
]

const currentVoucher = ref(null)
// Trạng thái 3 nhịp mở quà: 'idle' -> 'shaking' (rung tích lực) -> 'popped' (bật nắp) -> 'revealed' (bung thẻ)
const giftPhase = ref('idle')
const giftStageRef = ref(null)
const recipientInput = ref('')
const messageInput = ref('')
const copiedSuccess = ref(false)

let giftLidTimer = null
let giftRevealTimer = null

const isGiftAnimating = computed(() => giftPhase.value === 'shaking' || giftPhase.value === 'popped')

function clearGiftTimers() {
  if (giftLidTimer) {
    clearTimeout(giftLidTimer)
    giftLidTimer = null
  }
  if (giftRevealTimer) {
    clearTimeout(giftRevealTimer)
    giftRevealTimer = null
  }
}

watch(
  () => props.show,
  (visible) => {
    clearGiftTimers()
    giftPhase.value = 'idle'
    if (visible) {
      activeTab.value = 'card'
      currentVoucher.value = null
      recipientInput.value = props.recipientName === 'Người thương' ? '' : props.recipientName
      messageInput.value = props.isDefaultMessage ? '' : props.customMessage
      copiedSuccess.value = false
    }
  }
)

onUnmounted(() => {
  clearGiftTimers()
})

function drawLuckyVoucher() {
  if (isGiftAnimating.value) return
  clearGiftTimers()

  const pool = vouchers.filter((v) => v.title !== currentVoucher.value?.title)
  const picked = pool[Math.floor(Math.random() * pool.length)] || vouchers[0]

  currentVoucher.value = null
  giftPhase.value = 'shaking'

  giftLidTimer = window.setTimeout(() => {
    giftPhase.value = 'popped'
  }, 420)

  giftRevealTimer = window.setTimeout(() => {
    const rect = giftStageRef.value?.getBoundingClientRect()
    const coords = rect
      ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
      : { x: window.innerWidth / 2, y: window.innerHeight * 0.56 }

    currentVoucher.value = picked
    giftPhase.value = 'revealed'
    emit('voucher-reveal', coords)
  }, 630)
}

// Tạo đường dẫn chia sẻ chứa tham số ?to= và ?msg= đã mã hóa chuẩn URL
const generatedShareUrl = computed(() => {
  const baseUrl = `${window.location.origin}${window.location.pathname}`
  const params = new URLSearchParams()
  if (recipientInput.value.trim()) {
    params.set('to', recipientInput.value.trim())
  }
  if (messageInput.value.trim()) {
    params.set('msg', messageInput.value.trim())
  }
  const query = params.toString()
  return query ? `${baseUrl}?${query}` : baseUrl
})

async function copyShareUrl() {
  try {
    await navigator.clipboard.writeText(generatedShareUrl.value)
    copiedSuccess.value = true
  } catch {
    const textarea = document.createElement('textarea')
    textarea.value = generatedShareUrl.value
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    document.execCommand('copy')
    document.body.removeChild(textarea)
    copiedSuccess.value = true
  }

  window.setTimeout(() => {
    copiedSuccess.value = false
  }, 2600)
}

function applyPreview() {
  emit('apply-share', {
    to: recipientInput.value.trim() || 'Người thương',
    msg: messageInput.value.trim(),
    url: generatedShareUrl.value,
  })
  activeTab.value = 'card'
}
</script>

<template>
  <Transition
    enter-active-class="transition duration-300 ease-out"
    enter-from-class="opacity-0"
    enter-to-class="opacity-100"
    leave-active-class="transition duration-200 ease-in"
    leave-from-class="opacity-100"
    leave-to-class="opacity-0"
  >
    <div
      v-if="show"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030D09]/70 backdrop-blur-md"
      @click.self="emit('close')"
    >
      <!-- Khung ngoài kính mờ ánh vàng bật nảy ra từ tâm vụ nổ -->
      <div
        class="boom-card-pop relative w-full max-w-lg max-h-[90dvh] overflow-y-auto no-scrollbar rounded-[28px] p-2.5 bg-white/15 backdrop-blur-xl border border-[#E5C17B]/55 shadow-[0_0_55px_rgba(246,211,101,0.28),0_32px_80px_rgba(0,0,0,0.65)]"
      >
        <div
          class="relative rounded-[22px] bg-gradient-to-b from-[#FDF8EE] via-[#FAF1DE] to-[#F4E6C8] text-[#2A1B14] p-6 sm:p-8 border border-[#D8B46C]/65 shadow-inner"
        >
          <!-- Đường viền trang trí ép kim bên trong thiệp -->
          <div class="pointer-events-none absolute inset-2.5 rounded-[16px] border border-[#C99D4E]/35" />

          <!-- Nút đóng thiệp -->
          <button
            type="button"
            @click="emit('close')"
            aria-label="Đóng thiệp chúc mừng"
            class="absolute top-4 right-4 z-20 w-8 h-8 rounded-full flex items-center justify-center bg-[#8B1E24]/10 hover:bg-[#8B1E24]/20 text-[#8B1E24] font-semibold transition"
          >
            ✕
          </button>

          <!-- NỘI DUNG 1: THIỆP CHÚC MỪNG GIÁNG SINH & QUÀ BÍ MẬT -->
          <div v-if="activeTab === 'card'" class="relative z-10 text-center">
            <p class="text-[11px] uppercase tracking-[0.26em] text-[#8B1E24]/85 font-semibold">
              ✦ Đêm Giáng Sinh An Lành ✦
            </p>

            <h2 class="mt-2 font-script text-4xl sm:text-5xl text-[#8B1E24] leading-tight">
              Merry Christmas
            </h2>

            <div class="mt-2.5 inline-flex items-center justify-center gap-1.5 px-5 py-1.5 rounded-full bg-[#8B1E24] text-[#FDF8EE] shadow-md border border-[#E5C17B]/35 font-serifDisplay italic text-base sm:text-lg leading-[1.25]">
              <span class="font-medium text-[#F6D365]">Gửi:</span>
              <span class="font-semibold">{{ recipientName }}</span>
            </div>

            <p class="mt-5 font-serifDisplay lining-nums text-sm sm:text-base leading-relaxed text-[#3A271E] max-w-md mx-auto">
              “{{ customMessage }}”
            </p>

            <!-- Đường phân tách tinh tế -->
            <div class="my-5 flex items-center gap-3 max-w-xs mx-auto opacity-70">
              <span class="h-px flex-1 bg-gradient-to-r from-transparent to-[#B88B3B]" />
              <span class="text-[#8B1E24] text-xs">❄</span>
              <span class="h-px flex-1 bg-gradient-to-l from-transparent to-[#B88B3B]" />
            </div>

            <!-- Sân khấu hiệu ứng mở hộp quà bí mật 3 nhịp -->
            <div ref="giftStageRef" class="relative">
              <!-- Nhịp 1 & 2: Hộp quà đỏ nơ vàng rung lắc tích sáng rồi bật tung nắp -->
              <div
                v-if="giftPhase === 'shaking' || giftPhase === 'popped'"
                class="mb-5 py-4 flex flex-col items-center justify-center relative"
              >
                <div
                  class="pointer-events-none absolute w-28 h-28 rounded-full bg-radial-gift transition-all duration-300"
                  :class="giftPhase === 'popped' ? 'scale-150 opacity-95' : 'scale-100 opacity-75 animate-pulse'"
                />

                <div
                  class="relative flex flex-col items-center"
                  :class="giftPhase === 'shaking' ? 'gift-box-shake' : 'gift-box-pop'"
                >
                  <!-- Nắp hộp quà + nơ vàng -->
                  <div
                    class="relative z-20 flex flex-col items-center"
                    :class="giftPhase === 'popped' ? 'gift-lid-open' : ''"
                  >
                    <div class="flex items-end justify-center gap-0.5 -mb-1">
                      <span class="w-4 h-3 rounded-full border-[3px] border-[#F6D365] bg-[#E5C17B]/30 -rotate-[22deg]" />
                      <span class="w-2.5 h-2.5 rounded-full bg-[#F6D365] shadow-sm z-10" />
                      <span class="w-4 h-3 rounded-full border-[3px] border-[#F6D365] bg-[#E5C17B]/30 rotate-[22deg]" />
                    </div>
                    <div class="w-[76px] h-4 rounded-md bg-gradient-to-b from-[#B81D24] to-[#8B1E24] border border-[#F6D365]/45 shadow-md flex justify-center">
                      <div class="w-3.5 h-full bg-gradient-to-r from-[#E5C17B] via-[#FFF0B8] to-[#D4A64A]" />
                    </div>
                  </div>

                  <!-- Tia sáng vàng phụt ra khi nắp bật mở -->
                  <div
                    v-if="giftPhase === 'popped'"
                    class="pointer-events-none absolute top-3 w-12 h-10 bg-gradient-to-t from-[#FFF4C8] to-transparent blur-[4px] opacity-90 -translate-y-4"
                  />

                  <!-- Thân hộp quà -->
                  <div class="relative z-10 -mt-0.5 w-16 h-12 rounded-b-lg bg-gradient-to-b from-[#9E1920] to-[#6E1015] border-x border-b border-[#F6D365]/35 shadow-[0_12px_24px_rgba(139,30,36,0.38)] flex justify-center overflow-hidden">
                    <div class="w-3.5 h-full bg-gradient-to-r from-[#E5C17B] via-[#FFF0B8] to-[#D4A64A]" />
                  </div>
                </div>

                <span class="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#8B1E24]/85">
                  {{ giftPhase === 'popped' ? '✨ Quà đang bung nở...' : '🎁 Đang mở hộp quà bí mật...' }}
                </span>
              </div>

              <!-- Nhịp 3: Thẻ voucher bật nảy 3D + vệt ánh vàng lướt qua khi mở quà xong -->
              <div
                v-if="currentVoucher && giftPhase === 'revealed'"
                :key="currentVoucher.code"
                class="voucher-reveal-card voucher-shimmer relative overflow-hidden mb-5 rounded-2xl border border-[#D8A94E]/75 bg-gradient-to-br from-[#FFFDF8] via-[#FDF3DC] to-[#F6E2B3] p-4 shadow-[0_12px_28px_rgba(184,139,59,0.24)]"
              >
                <span class="pointer-events-none absolute top-2.5 left-3 text-xs text-[#E5A93B] voucher-sparkle">✦</span>
                <span class="pointer-events-none absolute top-2.5 right-3 text-xs text-[#E5A93B] voucher-sparkle delay-150">✦</span>

                <span class="inline-block px-3 py-0.5 rounded-full bg-[#B81D24]/15 border border-[#B81D24]/20 text-[#8B1E24] text-[10px] font-semibold uppercase tracking-widest">
                  🎁 Quà bí mật
                </span>
                <h3 class="mt-1.5 font-serifVoucher lining-nums text-lg sm:text-xl font-bold text-[#8B1E24]">
                  {{ currentVoucher.title }}
                </h3>
                <p class="mt-1 text-xs sm:text-sm text-[#4A3428] leading-relaxed">
                  {{ currentVoucher.desc }}
                </p>
              </div>
            </div>

            <!-- Hai nút hành động chính trong thiệp -->
            <div class="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                :disabled="isGiftAnimating"
                @click="drawLuckyVoucher"
                class="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#8B1E24] to-[#B81D24] text-[#FDF8EE] text-xs sm:text-sm font-semibold shadow-[0_8px_20px_rgba(139,30,36,0.35)] hover:brightness-110 active:scale-95 disabled:opacity-75 disabled:cursor-wait transition"
              >
                {{
                  isGiftAnimating
                    ? '✨ Đang mở hộp quà...'
                    : currentVoucher
                      ? '🎁 Bốc quà bí mật khác'
                      : '🎁 Mở Quà bí mật'
                }}
              </button>

              <button
                type="button"
                @click="activeTab = 'share'"
                class="px-5 py-2.5 rounded-full bg-[#143D29] hover:bg-[#1B5237] text-[#FDF8EE] text-xs sm:text-sm font-medium shadow-md active:scale-95 transition"
              >
                ✉️ Tạo link gửi bạn bè
              </button>
            </div>
          </div>

          <!-- NỘI DUNG 2: TẠO LINK CÁ NHÂN HÓA GỬI BẠN BÈ (?to=&msg=) -->
          <div v-else class="relative z-10 text-left">
            <button
              type="button"
              @click="activeTab = 'card'"
              class="inline-flex items-center gap-1 text-xs font-semibold text-[#8B1E24] hover:underline mb-2"
            >
              ← Quay lại tấm thiệp
            </button>

            <h3 class="font-serifDisplay text-2xl font-bold text-[#8B1E24]">
              Tạo link gửi bạn bè
            </h3>
            <p class="mt-1 text-xs sm:text-sm text-[#4A3428]/85">
              Nhập tên người nhận và lời chúc riêng để tạo đường dẫn Giáng Sinh cá nhân hóa.
            </p>

            <div class="mt-4 space-y-3.5">
              <div>
                <label for="share-to" class="block text-xs font-semibold text-[#5C3A28] mb-1">
                  Tên người nhận
                </label>
                <input
                  id="share-to"
                  v-model="recipientInput"
                  type="text"
                  maxlength="48"
                  placeholder="Ví dụ: Minh Anh, Gia đình nhỏ..."
                  class="w-full rounded-xl bg-white/85 border border-[#C99D4E]/55 px-3.5 py-2.5 text-sm text-[#2A1B14] placeholder-[#8A7562] focus:outline-none focus:border-[#8B1E24] focus:ring-1 focus:ring-[#8B1E24]/50"
                />
              </div>

              <div>
                <label for="share-msg" class="block text-xs font-semibold text-[#5C3A28] mb-1">
                  Lời chúc Giáng Sinh
                </label>
                <textarea
                  id="share-msg"
                  v-model="messageInput"
                  rows="3"
                  maxlength="280"
                  placeholder="Chúc bạn một mùa Giáng Sinh an lành, ấm áp bên những người thân yêu..."
                  class="w-full rounded-xl bg-white/85 border border-[#C99D4E]/55 px-3.5 py-2.5 text-sm text-[#2A1B14] placeholder-[#8A7562] focus:outline-none focus:border-[#8B1E24] focus:ring-1 focus:ring-[#8B1E24]/50 resize-none"
                />
              </div>

              <div class="rounded-xl bg-[#2A1B14]/5 border border-[#C99D4E]/40 p-3">
                <span class="block text-[11px] font-semibold text-[#8B1E24]/85 mb-1">
                  Đường dẫn chia sẻ tự động:
                </span>
                <p class="text-xs text-[#3A271E] font-mono break-all line-clamp-2">
                  {{ generatedShareUrl }}
                </p>
              </div>
            </div>

            <div class="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                @click="applyPreview"
                class="px-4 py-2.5 rounded-full border border-[#8B1E24]/35 text-[#8B1E24] hover:bg-[#8B1E24]/10 text-xs sm:text-sm font-semibold transition"
              >
                👀 Xem thử ngay
              </button>
              <button
                type="button"
                @click="copyShareUrl"
                class="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#8B1E24] to-[#B81D24] text-[#FDF8EE] text-xs sm:text-sm font-semibold shadow-md hover:brightness-110 active:scale-95 transition"
              >
                {{ copiedSuccess ? '✓ Đã sao chép liên kết!' : '📋 Sao chép link thiệp' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Transition>
</template>

<style scoped>
@keyframes boomCardPop {
  0% {
    opacity: 0;
    transform: scale(0.32) translateY(24px) rotate(-3deg);
    filter: brightness(1.5);
  }
  58% {
    opacity: 1;
    transform: scale(1.05) translateY(-4px) rotate(0.8deg);
    filter: brightness(1.08);
  }
  80% {
    transform: scale(0.985) translateY(1px) rotate(-0.3deg);
    filter: brightness(1);
  }
  100% {
    opacity: 1;
    transform: scale(1) translateY(0) rotate(0deg);
    filter: brightness(1);
  }
}

.boom-card-pop {
  animation: boomCardPop 0.56s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.bg-radial-gift {
  background: radial-gradient(circle, rgba(246, 211, 101, 0.58) 0%, rgba(229, 193, 123, 0.2) 50%, transparent 72%);
}

@keyframes giftBoxShake {
  0% { transform: scale(0.7) translateY(8px); }
  20% { transform: scale(1.06, 0.94) rotate(-6deg); }
  40% { transform: scale(0.95, 1.05) rotate(6deg); }
  60% { transform: scale(1.07, 0.92) rotate(-5deg); }
  80% { transform: scale(0.94, 1.06) rotate(4deg); }
  100% { transform: scale(1.08, 0.9) rotate(0deg); }
}

.gift-box-shake {
  animation: giftBoxShake 0.42s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
}

@keyframes giftBoxPop {
  0% { transform: scale(1.08, 0.9); }
  50% { transform: scale(1.12, 0.96); }
  100% { transform: scale(0.96, 1.04); opacity: 0.9; }
}

.gift-box-pop {
  animation: giftBoxPop 0.22s ease-out both;
}

@keyframes giftLidOpen {
  0% { transform: translateY(0) rotate(0deg); opacity: 1; }
  100% { transform: translateY(-26px) translateX(8px) rotate(18deg) scale(1.05); opacity: 0.15; }
}

.gift-lid-open {
  animation: giftLidOpen 0.22s cubic-bezier(0.22, 1, 0.36, 1) forwards;
}

@keyframes voucherRevealCard {
  0% {
    opacity: 0;
    transform: perspective(700px) rotateX(-24deg) scale(0.72) translateY(14px);
    filter: brightness(1.35);
  }
  58% {
    opacity: 1;
    transform: perspective(700px) rotateX(4deg) scale(1.035) translateY(-2px);
    filter: brightness(1.08);
  }
  100% {
    opacity: 1;
    transform: perspective(700px) rotateX(0deg) scale(1) translateY(0);
    filter: brightness(1);
  }
}

.voucher-reveal-card {
  animation: voucherRevealCard 0.48s cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes voucherSheen {
  0% { transform: translateX(-130%) skewX(-22deg); }
  100% { transform: translateX(230%) skewX(-22deg); }
}

.voucher-shimmer::after {
  content: '';
  position: absolute;
  inset: 0;
  width: 48%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.72), transparent);
  animation: voucherSheen 0.95s ease-out 0.12s both;
  pointer-events: none;
}

@keyframes voucherSparkleTwinkle {
  0%, 100% { transform: scale(0.85) rotate(0deg); opacity: 0.55; }
  50% { transform: scale(1.25) rotate(18deg); opacity: 1; }
}

.voucher-sparkle {
  animation: voucherSparkleTwinkle 1.8s ease-in-out infinite;
}
</style>
