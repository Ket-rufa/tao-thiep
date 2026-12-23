<script setup>
import { ref, watch, nextTick } from 'vue'

const props = defineProps({
  show: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close', 'burst'])

// Danh sách các món quà / lời chúc ấm áp ngẫu nhiên
const vouchers = [
  {
    code: 'NOEL-WARM-01',
    title: '1 Buổi Trà Chiều Ấm Áp',
    desc: 'Một buổi chiều thảnh thơi bên tách trà nóng, bánh ngọt thơm lừng và những câu chuyện không vội vã.',
    badge: 'Đặc quyền mùa đông',
  },
  {
    code: 'NOEL-PEACE-02',
    title: '1 Năm Bình An & Rực Rỡ',
    desc: 'Chúc mọi dự định đều hanh thông, tâm luôn an yên và mỗi sáng thức dậy đều có lý do để mỉm cười.',
    badge: 'Lời chúc vàng',
  },
  {
    code: 'NOEL-HUG-03',
    title: '1 Cái Ôm Thật Chặt Giữa Đêm Đông',
    desc: 'Xua tan hết mọi mệt mỏi suốt một năm dài, giữ lại chỉ còn hơi ấm và sự dịu dàng trọn vẹn.',
    badge: 'Trái tim ấm',
  },
  {
    code: 'NOEL-COCOA-04',
    title: '1 Buổi Tối Phim Hay & Cacao Nóng',
    desc: 'Ánh đèn vàng dịu, chiếc chăn mềm, một bộ phim Giáng Sinh kinh điển và tách cacao đầy marshmallow.',
    badge: 'Đêm an lành',
  },
  {
    code: 'NOEL-WISH-05',
    title: '1 Điều Ước Thành Hiện Thực',
    desc: 'Hãy nhắm mắt và giữ một điều ước thật đẹp trong tim — phép màu đêm Giáng Sinh đang lắng nghe bạn.',
    badge: 'Phép màu nửa đêm',
  },
]

const isBoxOpened = ref(false)
const currentVoucher = ref(vouchers[0])
const giftBoxRef = ref(null)

function pickRandomVoucher(excludeTitle = null) {
  const pool = vouchers.filter((v) => v.title !== excludeTitle)
  return pool[Math.floor(Math.random() * pool.length)] || vouchers[0]
}

function openGiftSequence() {
  isBoxOpened.value = false
  currentVoucher.value = pickRandomVoucher(currentVoucher.value?.title)

  window.setTimeout(async () => {
    isBoxOpened.value = true
    await nextTick()
    if (giftBoxRef.value) {
      const rect = giftBoxRef.value.getBoundingClientRect()
      emit('burst', {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      })
    } else {
      emit('burst', {
        x: window.innerWidth / 2,
        y: window.innerHeight / 2,
      })
    }
  }, 340)
}

watch(
  () => props.show,
  (visible) => {
    if (visible) {
      openGiftSequence()
    } else {
      isBoxOpened.value = false
    }
  }
)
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
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030C09]/75 backdrop-blur-md"
      @click.self="emit('close')"
    >
      <div
        class="relative w-full max-w-md max-h-[90dvh] overflow-y-auto no-scrollbar rounded-3xl glass-card border border-[#E5C17B]/40 p-6 sm:p-7 text-center"
      >
        <!-- Nút đóng modal -->
        <button
          type="button"
          @click="emit('close')"
          aria-label="Đóng hộp quà bí mật"
          class="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 border border-white/15 text-[#FDF8EE]/80 transition"
        >
          ✕
        </button>

        <p class="text-[11px] uppercase tracking-[0.26em] text-[#E5C17B]/90 font-medium">
          Món Quà Bí Mật
        </p>
        <h3 class="mt-1 font-serifDisplay text-2xl sm:text-3xl text-gold-foil font-semibold">
          Điều Bất Ngờ Đêm Noel
        </h3>

        <!-- Hộp quà phát sáng với nắp bật mở -->
        <div
          ref="giftBoxRef"
          class="relative mx-auto mt-5 mb-4 w-28 h-24 flex items-center justify-center"
        >
          <div
            class="absolute inset-0 rounded-full blur-2xl transition-all duration-700"
            :class="isBoxOpened ? 'bg-[#F6D365]/40 scale-125' : 'bg-[#E5C17B]/15 scale-90'"
          />

          <!-- Nắp hộp quà -->
          <div
            class="absolute top-1 w-24 h-6 rounded-lg velvet-surface border border-[#E5C17B]/70 shadow-lg transition-all duration-700 ease-out z-20"
            :class="
              isBoxOpened
                ? '-translate-y-8 -rotate-12 opacity-0 scale-90'
                : 'translate-y-0 rotate-0 opacity-100'
            "
          >
            <!-- Nơ vàng trên nắp -->
            <div class="absolute -top-3 left-1/2 -translate-x-1/2 flex items-center gap-0.5">
              <span class="w-4 h-3 rounded-full border-2 border-[#F6D365] bg-[#E5C17B]/30 -rotate-12" />
              <span class="w-4 h-3 rounded-full border-2 border-[#F6D365] bg-[#E5C17B]/30 rotate-12" />
            </div>
            <div class="mx-auto w-4 h-full bg-gradient-to-b from-[#F6D365] to-[#E5C17B]" />
          </div>

          <!-- Thân hộp quà -->
          <div
            class="relative mt-5 w-20 h-16 rounded-b-xl velvet-surface border border-[#E5C17B]/60 shadow-2xl overflow-hidden transition-transform duration-500"
            :class="isBoxOpened ? 'scale-95 translate-y-2' : 'animate-bounce'"
          >
            <div class="mx-auto w-4 h-full bg-gradient-to-b from-[#F6D365] to-[#C89B45]" />
          </div>
        </div>

        <!-- Phiếu quà tặng / Lời chúc hiển thị khi hộp quà mở -->
        <Transition
          enter-active-class="transition duration-500 ease-out"
          enter-from-class="opacity-0 translate-y-4 scale-95"
          enter-to-class="opacity-100 translate-y-0 scale-100"
        >
          <div
            v-if="isBoxOpened"
            class="relative rounded-2xl border border-dashed border-[#F6D365]/65 bg-gradient-to-br from-[#8B1E24]/55 via-[#0B1F1A]/75 to-[#051410]/85 p-5 shadow-inner"
          >
            <span class="inline-block px-3 py-0.5 rounded-full text-[11px] font-medium tracking-wider uppercase bg-[#F6D365]/20 text-[#F6D365] border border-[#F6D365]/35">
              {{ currentVoucher.badge }}
            </span>

            <h4 class="mt-3 font-serifDisplay text-xl sm:text-2xl text-[#FDF8EE] font-semibold">
              {{ currentVoucher.title }}
            </h4>

            <p class="mt-2 text-sm text-[#FDF8EE]/80 leading-relaxed">
              {{ currentVoucher.desc }}
            </p>

            <p class="mt-3 text-[11px] tracking-[0.2em] text-[#E5C17B]/75 font-mono">
              MÃ QUÀ: {{ currentVoucher.code }}
            </p>
          </div>
        </Transition>

        <!-- Nút bốc quà khác hoặc đóng -->
        <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            @click="openGiftSequence"
            class="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#E5C17B] to-[#F6D365] text-[#051410] text-sm font-semibold shadow-[0_8px_24px_rgba(246,211,101,0.35)] hover:brightness-105 active:scale-95 transition"
          >
            ✨ Mở món quà khác
          </button>
          <button
            type="button"
            @click="emit('close')"
            class="px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[#FDF8EE] text-sm font-medium transition"
          >
            Giữ lấy lời chúc
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>
