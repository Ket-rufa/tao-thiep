<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  // Trạng thái bật/tắt hiệu ứng tuyết rơi
  snowActive: {
    type: Boolean,
    default: true,
  },
  // Khóa theo dõi chuyển đổi phong bì <-> thiệp để làm mới lớp tuyết bám khi đổi bề mặt
  sceneKey: {
    type: Boolean,
    default: false,
  },
})

const canvasRef = ref(null)

let ctx = null
let width = 0
let height = 0
let dpr = 1
let animFrameId = null

// Vận tốc gió mặc định nghiêng nhẹ sang phải để tuyết rơi từ trên xuống theo hướng chéo
const BASE_WIND = 0.9
let targetWind = BASE_WIND
let currentWind = BASE_WIND
let pointerX = -9999
let pointerY = -9999
let lastPointerX = null

// Các mảng hạt hiệu ứng
let snowFlakes = []
let embers = []
let burstParticles = []
let morphParticles = []
let shockwaves = []
let settledFlakes = []
let cachedSurfaces = []
let surfaceRefreshTick = 0

// Sprite vẽ sẵn để hiển thị bông tuyết mờ tiền cảnh ở 60fps mượt mà
let softFlakeSprite = null
let goldGlowSprite = null

function createSoftSprites() {
  // Bông tuyết mờ tiền cảnh
  const flakeCanvas = document.createElement('canvas')
  flakeCanvas.width = 64
  flakeCanvas.height = 64
  const fCtx = flakeCanvas.getContext('2d')
  const fGrad = fCtx.createRadialGradient(32, 32, 2, 32, 32, 30)
  fGrad.addColorStop(0, 'rgba(253, 248, 238, 0.92)')
  fGrad.addColorStop(0.42, 'rgba(253, 248, 238, 0.42)')
  fGrad.addColorStop(1, 'rgba(253, 248, 238, 0)')
  fCtx.fillStyle = fGrad
  fCtx.fillRect(0, 0, 64, 64)
  softFlakeSprite = flakeCanvas

  // Hạt bụi vàng champagne phát sáng
  const goldCanvas = document.createElement('canvas')
  goldCanvas.width = 48
  goldCanvas.height = 48
  const gCtx = goldCanvas.getContext('2d')
  const gGrad = gCtx.createRadialGradient(24, 24, 1, 24, 24, 22)
  gGrad.addColorStop(0, 'rgba(255, 247, 214, 1)')
  gGrad.addColorStop(0.3, 'rgba(246, 211, 101, 0.72)')
  gGrad.addColorStop(1, 'rgba(229, 193, 123, 0)')
  gCtx.fillStyle = gGrad
  gCtx.fillRect(0, 0, 48, 48)
  goldGlowSprite = goldCanvas
}

function initParticles() {
  const isMobile = width < 768
  const densityScale = isMobile ? 0.68 : 1

  snowFlakes = []
  // Lớp 0: Tuyết nền xa nhỏ li ti rơi chéo nhẹ (vừa phải, không quá dày)
  const bgCount = Math.round(165 * densityScale)
  for (let i = 0; i < bgCount; i++) {
    snowFlakes.push({
      layer: 0,
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 1.15,
      vy: 0.78 + Math.random() * 0.5,
      windFactor: 0.42,
      phase: Math.random() * Math.PI * 2,
      swayAmp: 0.12 + Math.random() * 0.15,
      alpha: 0.25 + Math.random() * 0.32,
    })
  }

  // Lớp 1: Tuyết trung cảnh rõ nét rơi từ trên xuống chéo phải
  const midCount = Math.round(98 * densityScale)
  for (let i = 0; i < midCount; i++) {
    snowFlakes.push({
      layer: 1,
      x: Math.random() * width,
      y: Math.random() * height,
      r: 2.0 + Math.random() * 1.9,
      vy: 1.5 + Math.random() * 0.8,
      windFactor: 0.78,
      phase: Math.random() * Math.PI * 2,
      swayAmp: 0.22 + Math.random() * 0.25,
      alpha: 0.5 + Math.random() * 0.35,
    })
  }

  // Lớp 2: Tuyết tiền cảnh lớn mờ ảo rơi nhanh hơn tạo chiều sâu
  const fgCount = Math.round(34 * densityScale)
  for (let i = 0; i < fgCount; i++) {
    snowFlakes.push({
      layer: 2,
      x: Math.random() * width,
      y: Math.random() * height,
      r: 6.0 + Math.random() * 5.2,
      vy: 2.25 + Math.random() * 0.95,
      windFactor: 1.18,
      phase: Math.random() * Math.PI * 2,
      swayAmp: 0.32 + Math.random() * 0.35,
      alpha: 0.38 + Math.random() * 0.32,
    })
  }

  // Bụi vàng lấp lánh trôi nhẹ từ trên xuống cùng chiều tuyết rơi
  embers = []
  const emberCount = Math.round(54 * densityScale)
  for (let i = 0; i < emberCount; i++) {
    embers.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 4 + Math.random() * 7,
      vy: 0.32 + Math.random() * 0.48,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.02 + Math.random() * 0.035,
      alpha: 0.3 + Math.random() * 0.58,
    })
  }
}

function resizeCanvas() {
  const canvas = canvasRef.value
  if (!canvas) return
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  width = window.innerWidth
  height = window.innerHeight
  canvas.width = Math.floor(width * dpr)
  canvas.height = Math.floor(height * dpr)
  canvas.style.width = `${width}px`
  canvas.style.height = `${height}px`
  ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

  if (snowFlakes.length === 0) {
    initParticles()
  }
}

/**
 * Kích hoạt vụ nổ hạt lấp lánh / pháo giấy tại tọa độ (originX, originY)
 */
function triggerBurst(originX, originY, type = 'envelope') {
  const palette =
    type === 'tree'
      ? ['#FFF6D6', '#F6D365', '#E5C17B', '#FDE68A']
      : ['#F6D365', '#E5C17B', '#FDF8EE', '#B82931', '#FDE68A']

  const count = type === 'tree' ? 68 : 82
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed =
      type === 'tree'
        ? 1.8 + Math.random() * 5.2
        : 2.6 + Math.random() * 7.2
    const isRibbon = type !== 'tree' && Math.random() > 0.55

    burstParticles.push({
      x: originX + (Math.random() - 0.5) * 24,
      y: originY + (Math.random() - 0.5) * 24,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (type === 'envelope' ? 2.4 : 1.5),
      gravity: type === 'tree' ? 0.04 : 0.09,
      drag: 0.975,
      size: isRibbon ? 4 + Math.random() * 4 : 2.2 + Math.random() * 3.5,
      color: palette[Math.floor(Math.random() * palette.length)],
      alpha: 1,
      decay: 0.01 + Math.random() * 0.012,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.22,
      isRibbon,
    })
  }
}

/**
 * Kích hoạt vụ nổ từ cây thông và điều hướng hàng trăm hạt ánh vàng bay sang ghép thành dòng chữ chúc mừng
 */
function triggerWishAssembly(originX, originY, targetRect, text = 'Merry Christmas') {
  morphParticles = []

  // Tạo vòng sóng xung kích ánh vàng lan tỏa từ tâm cây thông
  shockwaves.push({
    x: originX,
    y: originY,
    r: 14,
    maxR: Math.max(width, height) * 0.34,
    alpha: 0.85,
  })

  // Pháo sáng nổ bùng ban đầu quanh cây
  triggerBurst(originX, originY, 'tree')

  if (!targetRect || targetRect.width < 20) return

  // Vẽ chữ lên canvas ẩn để lấy mẫu tọa độ các điểm sáng tạo thành câu chữ
  const sampleW = Math.min(640, Math.max(260, Math.round(targetRect.width)))
  const sampleH = Math.min(180, Math.max(70, Math.round(targetRect.height)))
  const off = document.createElement('canvas')
  off.width = sampleW
  off.height = sampleH
  const oCtx = off.getContext('2d')
  const fontSize = Math.max(30, Math.min(68, Math.round(sampleH * 0.66)))
  oCtx.font = `700 ${fontSize}px "Dancing Script", "Playfair Display", cursive`
  oCtx.textAlign = 'center'
  oCtx.textBaseline = 'middle'
  oCtx.fillStyle = '#FFFFFF'
  oCtx.fillText(text, sampleW / 2, sampleH / 2)

  const imgData = oCtx.getImageData(0, 0, sampleW, sampleH).data
  const targets = []
  const step = sampleW < 360 ? 3 : 4
  for (let py = 0; py < sampleH; py += step) {
    for (let px = 0; px < sampleW; px += step) {
      const alphaIdx = (py * sampleW + px) * 4 + 3
      if (imgData[alphaIdx] > 125) {
        targets.push({
          tx: targetRect.left + (px / sampleW) * targetRect.width,
          ty: targetRect.top + (py / sampleH) * targetRect.height,
        })
      }
    }
  }

  // Giới hạn số lượng hạt ghép chữ để chuyển động mượt 60fps
  const maxParticles = 320
  const stride = Math.max(1, Math.floor(targets.length / maxParticles))
  const palette = ['#FFF8DF', '#F6D365', '#E5C17B', '#FDF8EE']
  const now = performance.now()

  for (let i = 0; i < targets.length && morphParticles.length < maxParticles; i += stride) {
    const { tx, ty } = targets[i]
    const burstAngle = Math.random() * Math.PI * 2
    const burstSpeed = 4 + Math.random() * 8.5

    morphParticles.push({
      x: originX + (Math.random() - 0.5) * 32,
      y: originY + (Math.random() - 0.5) * 32,
      vx: Math.cos(burstAngle) * burstSpeed,
      vy: Math.sin(burstAngle) * burstSpeed,
      tx,
      ty,
      size: 1.6 + Math.random() * 1.9,
      color: palette[morphParticles.length % palette.length],
      bornAt: now,
      alpha: 1,
    })
  }
}

function handlePointerMove(e) {
  const clientX = e.touches ? e.touches[0].clientX : e.clientX
  const clientY = e.touches ? e.touches[0].clientY : e.clientY
  pointerX = clientX
  pointerY = clientY

  if (lastPointerX !== null) {
    const deltaX = clientX - lastPointerX
    // Tác động nhẹ vào tốc độ gió nhưng luôn giữ hướng rơi từ trên xuống chéo sang phải
    const offset = ((clientX / Math.max(width, 1)) - 0.5) * 0.5
    targetWind = Math.max(0.42, Math.min(1.95, BASE_WIND + offset + deltaX * 0.025))
  }
  lastPointerX = clientX
}

function handlePointerLeave() {
  pointerX = -9999
  pointerY = -9999
  lastPointerX = null
  targetWind = BASE_WIND
}

function renderLoop() {
  if (!ctx) return
  ctx.clearRect(0, 0, width, height)

  // Làm mượt hướng gió dần trở về gió chéo nhẹ sang phải
  targetWind += (BASE_WIND - targetWind) * 0.012
  currentWind += (targetWind - currentWind) * 0.05

  // Cập nhật định kỳ tọa độ mép trên của phong bì / tấm thiệp để tuyết bám nhẹ vào viền
  surfaceRefreshTick++
  if (surfaceRefreshTick % 18 === 1) {
    const els = document.querySelectorAll('[data-snow-surface]')
    cachedSurfaces = Array.from(els).map((el) => el.getBoundingClientRect())
  }

  // 1. Vẽ 3 lớp tuyết rơi khi snowActive được bật
  if (props.snowActive) {
    for (let i = 0; i < snowFlakes.length; i++) {
      const f = snowFlakes[i]
      f.phase += 0.018
      const prevY = f.y
      f.x += currentWind * f.windFactor + Math.sin(f.phase) * f.swayAmp
      f.y += f.vy

      // Kiểm tra hạt tuyết lớp trung chạm mép trên phong bì / thiệp để bám đọng lại dần
      if (f.layer === 1 && cachedSurfaces.length > 0) {
        for (let s = 0; s < cachedSurfaces.length; s++) {
          const rect = cachedSurfaces[s]
          if (
            rect.width > 0 &&
            f.x > rect.left + 8 &&
            f.x < rect.right - 8 &&
            prevY <= rect.top + 3 &&
            f.y >= rect.top - 1 &&
            Math.random() < 0.36
          ) {
            if (settledFlakes.length >= 160) {
              settledFlakes.shift()
            }
            settledFlakes.push({
              x: f.x,
              y: rect.top + (Math.random() - 0.45) * 3.5,
              r: f.r * (0.9 + Math.random() * 0.45),
              alpha: 0.94,
              decay: 0.0012 + Math.random() * 0.0012,
            })
            f.y = -20
            f.x = Math.random() * (width + 180) - 180
            break
          }
        }
      }

      // Vòng lặp từ mép trên và mép trái để tuyết chéo phủ đều toàn màn hình
      if (f.y > height + 20) {
        f.y = -20
        f.x = Math.random() * (width + 180) - 180
      }
      if (f.x > width + 24) {
        f.x = -24
        f.y = Math.random() * height
      }
      if (f.x < -200) f.x = width + 20

      if (f.layer === 2 && softFlakeSprite) {
        ctx.globalAlpha = f.alpha
        const drawSize = f.r * 3.1
        ctx.drawImage(softFlakeSprite, f.x - drawSize / 2, f.y - drawSize / 2, drawSize, drawSize)
      } else {
        ctx.globalAlpha = f.alpha
        ctx.fillStyle = '#FDF8EE'
        ctx.beginPath()
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  // Vẽ các bông tuyết đang bám đọng và tan dần trên mép phong bì / tấm thiệp
  for (let i = settledFlakes.length - 1; i >= 0; i--) {
    const sf = settledFlakes[i]
    sf.alpha -= sf.decay
    if (sf.alpha <= 0) {
      settledFlakes.splice(i, 1)
      continue
    }
    ctx.globalAlpha = sf.alpha
    ctx.fillStyle = '#FDF8EE'
    ctx.beginPath()
    ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2)
    ctx.fill()
  }

  // 2. Vẽ bụi vàng ấm áp trôi nhẹ từ trên xuống cùng hướng tuyết và xoáy nhẹ quanh con trỏ
  for (let i = 0; i < embers.length; i++) {
    const e = embers[i]
    e.phase += e.twinkleSpeed
    e.y += e.vy
    e.x += Math.sin(e.phase * 1.4) * 0.25 + currentWind * 0.42

    // Lực xoáy nhẹ nếu gần vị trí chuột hoặc ngón tay
    const dx = pointerX - e.x
    const dy = pointerY - e.y
    const distSq = dx * dx + dy * dy
    if (distSq < 26000 && distSq > 16) {
      const dist = Math.sqrt(distSq)
      const pull = (1 - dist / 160) * 0.55
      e.x += (-dy / dist) * pull * 1.1 + (dx / dist) * pull * 0.3
      e.y += (dx / dist) * pull * 1.1 + (dy / dist) * pull * 0.3
    }

    if (e.y > height + 25) {
      e.y = -20
      e.x = Math.random() * (width + 140) - 140
    }
    if (e.x > width + 20) {
      e.x = -20
      e.y = Math.random() * height
    }
    if (e.x < -160) e.x = width + 20

    const twinkle = 0.45 + 0.55 * Math.sin(e.phase * 2.2)
    ctx.globalAlpha = e.alpha * twinkle
    if (goldGlowSprite) {
      const s = e.size * 2.2
      ctx.drawImage(goldGlowSprite, e.x - s / 2, e.y - s / 2, s, s)
    }
  }

  // 3. Vẽ các hạt pháo giấy & tia sáng bùng nổ
  for (let i = burstParticles.length - 1; i >= 0; i--) {
    const p = burstParticles[i]
    p.vx *= p.drag
    p.vy = p.vy * p.drag + p.gravity
    p.x += p.vx
    p.y += p.vy
    p.rotation += p.vRot
    p.alpha -= p.decay

    if (p.alpha <= 0) {
      burstParticles.splice(i, 1)
      continue
    }

    ctx.save()
    ctx.globalAlpha = Math.max(0, p.alpha)
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rotation)
    ctx.fillStyle = p.color

    if (p.isRibbon) {
      ctx.fillRect(-p.size, -p.size * 0.4, p.size * 2, p.size * 0.8)
    } else {
      ctx.shadowColor = p.color
      ctx.shadowBlur = 10
      ctx.beginPath()
      ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  // 4. Vẽ vòng sóng xung kích ánh vàng khi nổ cây thông
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const sw = shockwaves[i]
    sw.r += (sw.maxR - sw.r) * 0.09 + 4
    sw.alpha *= 0.92
    if (sw.alpha <= 0.02) {
      shockwaves.splice(i, 1)
      continue
    }
    ctx.save()
    ctx.globalAlpha = sw.alpha
    ctx.strokeStyle = '#F6D365'
    ctx.lineWidth = 2.5
    ctx.shadowColor = '#F6D365'
    ctx.shadowBlur = 18
    ctx.beginPath()
    ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // 5. Vẽ các hạt ánh vàng nổ ra rồi bay hội tụ ghép thành câu chúc
  const nowMs = performance.now()
  for (let i = morphParticles.length - 1; i >= 0; i--) {
    const mp = morphParticles[i]
    const age = nowMs - mp.bornAt

    if (age < 240) {
      // Pha nổ bùng tỏa ra xung quanh
      mp.vx *= 0.94
      mp.vy *= 0.94
      mp.x += mp.vx
      mp.y += mp.vy
    } else if (age < 1380) {
      // Pha hút dần và ghép chặt vào đúng tọa độ từng nét chữ
      const pull = age < 700 ? 0.1 : 0.19
      mp.vx = mp.vx * 0.72 + (mp.tx - mp.x) * pull
      mp.vy = mp.vy * 0.72 + (mp.ty - mp.y) * pull
      mp.x += mp.vx
      mp.y += mp.vy
    } else {
      // Tan nhẹ thành bụi sao khi chữ DOM đã hiện rõ
      mp.alpha -= 0.035
      mp.y -= 0.35
      if (mp.alpha <= 0) {
        morphParticles.splice(i, 1)
        continue
      }
    }

    ctx.globalAlpha = Math.max(0, mp.alpha)
    ctx.fillStyle = mp.color
    ctx.beginPath()
    ctx.arc(mp.x, mp.y, mp.size, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.globalAlpha = 1
  animFrameId = window.requestAnimationFrame(renderLoop)
}

watch(
  () => props.sceneKey,
  () => {
    settledFlakes = []
    cachedSurfaces = []
    surfaceRefreshTick = 0
  }
)

onMounted(() => {
  createSoftSprites()
  resizeCanvas()
  window.addEventListener('resize', resizeCanvas)
  window.addEventListener('mousemove', handlePointerMove, { passive: true })
  window.addEventListener('touchmove', handlePointerMove, { passive: true })
  window.addEventListener('mouseleave', handlePointerLeave)
  animFrameId = window.requestAnimationFrame(renderLoop)
})

onUnmounted(() => {
  if (animFrameId) {
    window.cancelAnimationFrame(animFrameId)
  }
  window.removeEventListener('resize', resizeCanvas)
  window.removeEventListener('mousemove', handlePointerMove)
  window.removeEventListener('touchmove', handlePointerMove)
  window.removeEventListener('mouseleave', handlePointerLeave)
})

defineExpose({
  triggerBurst,
  triggerWishAssembly,
})
</script>

<template>
  <!-- Canvas toàn màn hình hiển thị 3 lớp tuyết rơi, bụi vàng và hiệu ứng bùng nổ -->
  <canvas
    ref="canvasRef"
    class="fixed inset-0 z-10 pointer-events-none"
    aria-hidden="true"
  />
</template>
