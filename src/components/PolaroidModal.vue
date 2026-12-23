<script setup>
import { ref, watch, nextTick, onUnmounted } from 'vue'
import {
  subscribeOrnamentCanvas,
  unsubscribeOrnamentCanvas,
} from '../utils/ornament3dRenderer.js'

const props = defineProps({
  memory: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['close'])
const modalCanvasRef = ref(null)
let activeCanvas = null

function cleanupCanvas() {
  if (activeCanvas) {
    unsubscribeOrnamentCanvas(activeCanvas)
    activeCanvas = null
  }
}

watch(
  () => props.memory,
  async (mem) => {
    cleanupCanvas()
    if (mem) {
      await nextTick()
      if (modalCanvasRef.value) {
        activeCanvas = modalCanvasRef.value
        subscribeOrnamentCanvas(activeCanvas, mem.scene, 0.4)
      }
    }
  }
)

onUnmounted(() => {
  cleanupCanvas()
})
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
      v-if="memory"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#030C09]/80 backdrop-blur-md"
      @click.self="emit('close')"
    >
      <div
        class="relative w-full max-w-sm rounded-3xl p-6 glass-card border border-[#E5C17B]/45 shadow-[0_28px_70px_rgba(0,0,0,0.65)] text-center"
      >
        <button
          type="button"
          @click="emit('close')"
          aria-label="Đóng cửa sổ mô hình 3D"
          class="absolute top-3.5 right-3.5 w-8 h-8 rounded-full flex items-center justify-center bg-[#8B1E24] border border-[#E5C17B]/60 text-[#FDF8EE] shadow-lg hover:scale-105 transition"
        >
          ✕
        </button>

        <!-- Sân khấu mô hình 3D phóng lớn -->
        <div class="relative mx-auto w-48 h-48 flex items-center justify-center">
          <div
            class="pointer-events-none absolute inset-2 rounded-full blur-2xl"
            style="background: radial-gradient(circle, rgba(246, 211, 101, 0.36) 0%, rgba(229, 193, 123, 0.08) 55%, transparent 75%)"
          />
          <canvas
            ref="modalCanvasRef"
            width="260"
            height="260"
            class="relative z-10 w-44 h-44 drop-shadow-[0_18px_28px_rgba(0,0,0,0.55)]"
          />
        </div>

        <!-- Ghi chú viết tay phía dưới -->
        <div class="mt-2 px-1">
          <span class="text-[11px] uppercase tracking-[0.22em] text-[#E5C17B]/85">
            {{ memory.stamp }}
          </span>
          <h4 class="mt-1 font-handwriting text-2xl text-[#FDF8EE]">
            {{ memory.title }}
          </h4>
          <p class="mt-2 font-handwriting text-lg leading-snug text-[#FDF8EE]/85">
            “{{ memory.note }}”
          </p>
        </div>
      </div>
    </div>
  </Transition>
</template>
