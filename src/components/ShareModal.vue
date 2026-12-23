<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  show: {
    type: Boolean,
    default: false,
  },
  initialTo: {
    type: String,
    default: '',
  },
  initialMsg: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['close', 'apply'])

const recipientInput = ref('')
const messageInput = ref('')
const copiedSuccess = ref(false)

watch(
  () => props.show,
  (visible) => {
    if (visible) {
      recipientInput.value = props.initialTo === 'Người thương' ? '' : props.initialTo
      messageInput.value = props.initialMsg
      copiedSuccess.value = false
    }
  }
)

// Tự động tạo đường dẫn thiệp cá nhân hóa với tham số ?to= và ?msg=
const generatedUrl = computed(() => {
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
    await navigator.clipboard.writeText(generatedUrl.value)
    copiedSuccess.value = true
  } catch {
    // Phương án dự phòng nếu trình duyệt hạn chế Clipboard API
    const textarea = document.createElement('textarea')
    textarea.value = generatedUrl.value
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

function previewOnCard() {
  emit('apply', {
    to: recipientInput.value.trim() || 'Người thương',
    msg: messageInput.value.trim(),
    url: generatedUrl.value,
  })
  emit('close')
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
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030C09]/75 backdrop-blur-md"
      @click.self="emit('close')"
    >
      <div
        class="relative w-full max-w-lg max-h-[90dvh] overflow-y-auto no-scrollbar rounded-3xl glass-card border border-[#E5C17B]/40 p-6 sm:p-7 text-left"
      >
        <button
          type="button"
          @click="emit('close')"
          aria-label="Đóng cửa sổ tạo thiệp"
          class="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 border border-white/15 text-[#FDF8EE]/80 transition"
        >
          ✕
        </button>

        <p class="text-[11px] uppercase tracking-[0.26em] text-[#E5C17B]/90 font-medium">
          Gửi Trao Yêu Thương
        </p>
        <h3 class="mt-1 font-serifDisplay text-2xl sm:text-3xl text-gold-foil font-semibold">
          Tạo Thiệp Gửi Bạn Bè
        </h3>
        <p class="mt-1.5 text-xs sm:text-sm text-[#FDF8EE]/75">
          Điền tên người nhận và lời chúc riêng để tạo đường dẫn thiệp Giáng Sinh độc nhất.
        </p>

        <!-- Biểu mẫu nhập thông tin cá nhân hóa -->
        <div class="mt-5 space-y-4">
          <div>
            <label for="recipient-name" class="block text-xs font-medium text-[#E5C17B] mb-1.5">
              Tên người nhận
            </label>
            <input
              id="recipient-name"
              v-model="recipientInput"
              type="text"
              maxlength="48"
              placeholder="Ví dụ: Minh Anh, Gia đình nhỏ..."
              class="w-full rounded-xl bg-[#051410]/70 border border-[#E5C17B]/35 px-4 py-2.5 text-sm text-[#FDF8EE] placeholder-[#FDF8EE]/35 focus:outline-none focus:border-[#F6D365] focus:ring-1 focus:ring-[#F6D365]/60 transition"
            />
          </div>

          <div>
            <label for="custom-wish" class="block text-xs font-medium text-[#E5C17B] mb-1.5">
              Lời chúc Giáng Sinh
            </label>
            <textarea
              id="custom-wish"
              v-model="messageInput"
              rows="3"
              maxlength="280"
              placeholder="Chúc bạn một mùa Giáng Sinh an lành, ấm áp bên những người thân yêu nhất..."
              class="w-full rounded-xl bg-[#051410]/70 border border-[#E5C17B]/35 px-4 py-2.5 text-sm text-[#FDF8EE] placeholder-[#FDF8EE]/35 focus:outline-none focus:border-[#F6D365] focus:ring-1 focus:ring-[#F6D365]/60 transition resize-none"
            />
          </div>

          <!-- Khung xem trước đường dẫn được tạo -->
          <div class="rounded-xl bg-black/30 border border-white/10 p-3">
            <span class="block text-[11px] text-[#E5C17B]/80 mb-1">
              Liên kết chia sẻ tự động:
            </span>
            <p class="text-xs text-[#FDF8EE]/80 break-all font-mono line-clamp-2">
              {{ generatedUrl }}
            </p>
          </div>
        </div>

        <!-- Các nút hành động -->
        <div class="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
          <button
            type="button"
            @click="previewOnCard"
            class="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[#FDF8EE] text-sm font-medium transition"
          >
            👀 Áp dụng xem thử
          </button>
          <button
            type="button"
            @click="copyShareUrl"
            class="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#E5C17B] to-[#F6D365] text-[#051410] text-sm font-semibold shadow-[0_8px_24px_rgba(246,211,101,0.35)] hover:brightness-105 active:scale-95 transition"
          >
            {{ copiedSuccess ? '✓ Đã sao chép liên kết!' : '📋 Sao chép đường dẫn thiệp' }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>
