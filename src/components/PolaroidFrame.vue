<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import {
  subscribeOrnamentCanvas,
  updateOrnamentInteraction,
  unsubscribeOrnamentCanvas,
} from '../utils/ornament3dRenderer.js'

const props = defineProps({
  // Dữ liệu mô hình 3D gồm id, scene, tiêu đề, tỷ lệ kích thước và lời nhắn
  memory: {
    type: Object,
    required: true,
  },
  baseRotate: {
    type: Number,
    default: 0,
  },
  sizeClass: {
    type: String,
    default: 'w-24 h-24 sm:w-28 sm:h-28',
  },
})

const emit = defineEmits(['select'])

const canvasRef = ref(null)
const isHovered = ref(false)
const tiltX = ref(0)
const tiltY = ref(0)

function handlePointerMove(e) {
  const rect = e.currentTarget.getBoundingClientRect()
  const clientX = e.touches ? e.touches[0].clientX : e.clientX
  const clientY = e.touches ? e.touches[0].clientY : e.clientY
  const relX = (clientX - rect.left) / rect.width - 0.5
  const relY = (clientY - rect.top) / rect.height - 0.5

  tiltX.value = -relY * 14
  tiltY.value = relX * 14
  isHovered.value = true

  if (canvasRef.value) {
    updateOrnamentInteraction(canvasRef.value, {
      hovered: true,
      tiltX: -relY * 1.4,
    })
  }
}

function resetTilt() {
  tiltX.value = 0
  tiltY.value = 0
  isHovered.value = false
  if (canvasRef.value) {
    updateOrnamentInteraction(canvasRef.value, {
      hovered: false,
      tiltX: 0,
    })
  }
}

onMounted(() => {
  if (canvasRef.value) {
    subscribeOrnamentCanvas(canvasRef.value, props.memory.scene, props.memory.id * 1.35)
  }
})

onUnmounted(() => {
  if (canvasRef.value) {
    unsubscribeOrnamentCanvas(canvasRef.value)
  }
})
</script>

<template>
  <!-- Mô hình đồ trang trí Giáng Sinh 3D bay lơ lửng không khung ảnh vuông -->
  <button
    type="button"
    @mousemove="handlePointerMove"
    @touchmove.passive="handlePointerMove"
    @mouseleave="resetTilt"
    @touchend="resetTilt"
    @click="emit('select', memory)"
    :aria-label="`Mở xem mô hình 3D ${memory.title}`"
    class="group relative flex flex-col items-center justify-center p-1 focus:outline-none transition-transform duration-300 ease-out cursor-pointer"
    :style="{
      transform: `perspective(700px) rotateX(${tiltX}deg) rotateY(${tiltY}deg) scale(${isHovered ? 1.14 : 1})`,
    }"
  >
    <!-- Quầng sáng vàng champagne dịu phía sau vật thể 3D -->
    <span
      class="pointer-events-none absolute inset-2 rounded-full blur-xl transition-opacity duration-300"
      :class="isHovered ? 'opacity-85' : 'opacity-40'"
      style="background: radial-gradient(circle, rgba(246, 211, 101, 0.34) 0%, rgba(229, 193, 123, 0.08) 55%, transparent 75%)"
    />

    <!-- Canvas hiển thị mô hình 3D xoay thời gian thực -->
    <canvas
      ref="canvasRef"
      width="240"
      height="240"
      class="relative z-10 drop-shadow-[0_14px_22px_rgba(0,0,0,0.55)]"
      :class="sizeClass"
    />

    <!-- Nhãn tên gọn: trên desktop ẩn nhẹ và hiện rõ khi di chuột để giữ bố cục thoáng, trên di động luôn hiển thị -->
    <span
      class="relative z-10 -mt-1 px-2.5 py-0.5 rounded-full bg-[#051410]/70 backdrop-blur-md border border-[#E5C17B]/35 font-handwriting text-xs sm:text-sm text-[#FDF8EE]/95 shadow-md transition-all duration-300 lg:opacity-0 lg:translate-y-1 lg:group-hover:opacity-100 lg:group-hover:translate-y-0 group-hover:border-[#F6D365]/75 group-hover:text-[#F6D365]"
    >
      {{ memory.title }}
    </span>
  </button>
</template>
