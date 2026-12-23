<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const canvasRef = ref(null)
let ctx = null
let width = 0
let height = 0
let dpr = 1
let animId = null

let particles = []
let rings = []
let flashAlpha = 0

function resize() {
  const c = canvasRef.value
  if (!c) return
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  width = window.innerWidth
  height = window.innerHeight
  c.width = Math.floor(width * dpr)
  c.height = Math.floor(height * dpr)
  c.style.width = `${width}px`
  c.style.height = `${height}px`
  ctx = c.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function renderLoop() {
  if (!ctx) return
  ctx.clearRect(0, 0, width, height)

  // Lóe sáng vàng ấm chớp nhanh ngay thời điểm nổ bùm
  if (flashAlpha > 0.005) {
    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      10,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.6
    )
    grad.addColorStop(0, `rgba(255, 245, 200, ${flashAlpha})`)
    grad.addColorStop(0.38, `rgba(246, 211, 101, ${flashAlpha * 0.55})`)
    grad.addColorStop(1, 'rgba(246, 211, 101, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, width, height)
    flashAlpha *= 0.86
  }

  // Hai vòng sóng xung kích lan rộng từ tâm vụ nổ
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i]
    r.radius += (r.maxRadius - r.radius) * 0.14 + 9
    r.alpha *= 0.91
    r.lineWidth *= 0.95
    if (r.alpha <= 0.02) {
      rings.splice(i, 1)
      continue
    }
    ctx.save()
    ctx.globalAlpha = r.alpha
    ctx.strokeStyle = r.color
    ctx.lineWidth = Math.max(1, r.lineWidth)
    ctx.shadowColor = '#FFCF5C'
    ctx.shadowBlur = 18
    ctx.beginPath()
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // Pháo giấy màu lễ hội & các tia sáng vàng bắn tung ra
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]
    p.vx *= p.drag
    p.vy = p.vy * p.drag + p.gravity
    p.x += p.vx
    p.y += p.vy
    p.rot += p.vRot
    p.tilt += p.vTilt
    p.alpha -= p.decay

    if (p.alpha <= 0) {
      particles.splice(i, 1)
      continue
    }

    ctx.save()
    ctx.globalAlpha = Math.max(0, p.alpha)
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rot)

    if (p.kind === 'ribbon') {
      ctx.scale(1, Math.cos(p.tilt))
      ctx.fillStyle = p.color
      ctx.fillRect(-p.size, -p.size * 0.42, p.size * 2, p.size * 0.84)
    } else if (p.kind === 'star') {
      ctx.fillStyle = p.color
      ctx.shadowColor = p.color
      ctx.shadowBlur = 12
      ctx.beginPath()
      for (let s = 0; s < 8; s++) {
        const rad = s % 2 === 0 ? p.size : p.size * 0.36
        const ang = (s * Math.PI) / 4
        if (s === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad)
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad)
      }
      ctx.closePath()
      ctx.fill()
    } else {
      ctx.fillStyle = p.color
      ctx.shadowColor = p.color
      ctx.shadowBlur = 10
      ctx.beginPath()
      ctx.arc(0, 0, p.size, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  if (particles.length > 0 || rings.length > 0 || flashAlpha > 0.005) {
    animId = window.requestAnimationFrame(renderLoop)
  } else {
    animId = null
  }
}

function spawnBurstParticles(cx, cy, total, minSpeed, maxSpeed, liftY) {
  const palette = ['#F6D365', '#E5C17B', '#FFF5D6', '#B81D24', '#E63946', '#2D936C', '#FDF8EE']
  for (let i = 0; i < total; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = minSpeed + Math.random() * (maxSpeed - minSpeed)
    const rPick = Math.random()
    const kind = rPick < 0.52 ? 'ribbon' : rPick < 0.82 ? 'star' : 'dot'

    particles.push({
      x: cx + (Math.random() - 0.5) * 20,
      y: cy + (Math.random() - 0.5) * 20,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - liftY,
      gravity: kind === 'ribbon' ? 0.14 : 0.08,
      drag: kind === 'ribbon' ? 0.965 : 0.955,
      size: kind === 'ribbon' ? 4.5 + Math.random() * 4.5 : kind === 'star' ? 4 + Math.random() * 4 : 2 + Math.random() * 3,
      color: palette[Math.floor(Math.random() * palette.length)],
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25,
      tilt: Math.random() * Math.PI * 2,
      vTilt: 0.12 + Math.random() * 0.18,
      alpha: 1,
      decay: 0.008 + Math.random() * 0.009,
      kind,
    })
  }
}

/**
 * Kích hoạt vụ nổ pháo giấy + sóng xung kích toàn màn hình tại tọa độ (cx, cy)
 */
function triggerBoom(cx = window.innerWidth / 2, cy = window.innerHeight * 0.48) {
  flashAlpha = 0.55

  const maxR = Math.hypot(width, height) * 0.58
  rings.push(
    { x: cx, y: cy, radius: 18, maxRadius: maxR, alpha: 0.95, lineWidth: 7, color: '#FFF3C4' },
    { x: cx, y: cy, radius: 6, maxRadius: maxR * 0.78, alpha: 0.8, lineWidth: 4, color: '#F6D365' }
  )

  spawnBurstParticles(cx, cy, 150, 4.5, 19.0, 3.2)

  if (!animId) {
    animId = window.requestAnimationFrame(renderLoop)
  }
}

/**
 * Bung pháo giấy và ánh sao vàng lấp lánh ngay tại hộp quà bí mật khi bật mở
 */
function triggerGiftBurst(cx = window.innerWidth / 2, cy = window.innerHeight * 0.54) {
  flashAlpha = Math.max(flashAlpha, 0.22)

  const maxR = Math.min(width, height) * 0.44
  rings.push(
    { x: cx, y: cy, radius: 12, maxRadius: maxR, alpha: 0.82, lineWidth: 5, color: '#F6D365' },
    { x: cx, y: cy, radius: 4, maxRadius: maxR * 0.65, alpha: 0.68, lineWidth: 3, color: '#FFF5D6' }
  )

  spawnBurstParticles(cx, cy, 90, 3.2, 13.5, 4.2)

  if (!animId) {
    animId = window.requestAnimationFrame(renderLoop)
  }
}

onMounted(() => {
  resize()
  window.addEventListener('resize', resize)
})

onUnmounted(() => {
  if (animId) window.cancelAnimationFrame(animId)
  window.removeEventListener('resize', resize)
})

defineExpose({
  triggerBoom,
  triggerGiftBurst,
})
</script>

<template>
  <!-- Lớp pháo giấy và sóng xung kích nổi trên cả modal khi cây thông nổ bùm -->
  <canvas
    ref="canvasRef"
    class="pointer-events-none fixed inset-0 z-[60]"
    aria-hidden="true"
  />
</template>
