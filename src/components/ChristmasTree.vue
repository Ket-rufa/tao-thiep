<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import {
  createRadialGlowTexture,
  buildSnowyBase,
  buildChristmasTree,
  buildMiniGifts,
  buildSantaClaus,
  buildElfBuddy,
  buildHandGiftBox,
  buildTreeSnowParticles,
  buildTreeSnowman,
} from '../utils/christmas3dScene.js'

const props = defineProps({
  // Trạng thái cây thông đã được thắp sáng hay chưa
  isLitUp: {
    type: Boolean,
    default: false,
  },
  // Trạng thái câu chúc đã bung ra hay chưa
  isWishRevealed: {
    type: Boolean,
    default: false,
  },
  // Đồng bộ trạng thái tuyết rơi 3D quanh cây
  snowActive: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['light-up', 'santa-jump'])

const containerRef = ref(null)
const isHoveringSanta = ref(false)

let renderer = null
let scene = null
let camera = null
let controls = null
let resizeObserver = null
let animFrameId = null

// Các tham chiếu 3D cần cập nhật mỗi khung hình
let turntableGroup = null
let treeBundle = null
let santaBundle = null
let elfBundle = null
let snowmanBundle = null
let handGiftBox = null
let treeSnowBundle = null
let starPointLight = null
let corePointLight = null
let glowTexture = null

// Trạng thái hoạt ảnh bật đèn và màn rượt đuổi tặng quà giữa Ông già Noel & Chú Lùn
let litStartTime = null
let santaAngle = 0.25
let elfAngle = 1.05
let santaBoostProgress = 0
let isSantaBoosting = false
let pointerDownPos = { x: 0, y: 0 }
let clingWriteIndex = 0
let lastClingElapsed = -1
const dummyObj = new THREE.Object3D()

const raycaster = new THREE.Raycaster()
const pointerNdc = new THREE.Vector2()

function initThreeScene() {
  const container = containerRef.value
  if (!container) return

  clingWriteIndex = 0
  lastClingElapsed = -1
  santaAngle = 0.25
  elfAngle = 1.05

  const width = Math.max(container.clientWidth, 240)
  const height = Math.max(container.clientHeight, 260)

  scene = new THREE.Scene()

  camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 30)
  camera.position.set(0, 1.82, 5.35)

  renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(width, height)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  container.appendChild(renderer.domElement)

  // Điều khiển kéo xoay 360 độ bằng chuột/chạm; tắt autoRotate camera để Người tuyết không bị xoay theo bàn xoay
  controls = new OrbitControls(camera, renderer.domElement)
  controls.target.set(0, 1.3, 0)
  controls.enableDamping = true
  controls.dampingFactor = 0.065
  controls.enablePan = false
  controls.enableZoom = false
  controls.autoRotate = false
  controls.minPolarAngle = Math.PI * 0.25
  controls.maxPolarAngle = Math.PI * 0.56
  controls.update()

  // Hệ thống ánh sáng dịu ấm giữa đêm đông
  const ambientLight = new THREE.AmbientLight(0x88bbaa, 0.65)
  const hemiLight = new THREE.HemisphereLight(0xfdf8ee, 0x051410, 0.85)
  const keyLight = new THREE.DirectionalLight(0xfff1d0, 1.45)
  keyLight.position.set(3.2, 5.2, 4.0)

  const rimLight = new THREE.DirectionalLight(0x3ab088, 0.72)
  rimLight.position.set(-3.5, 3.0, -3.5)

  // Đèn điểm bùng sáng khi người dùng thắp sáng cây thông
  starPointLight = new THREE.PointLight(0xf6d365, 0, 7)
  starPointLight.position.set(0, 2.85, 0)

  corePointLight = new THREE.PointLight(0xffbe55, 0, 5.5)
  corePointLight.position.set(0, 1.25, 0)

  scene.add(ambientLight, hemiLight, keyLight, rimLight, starPointLight, corePointLight)

  // Dựng các khối 3D chính của sân khấu
  glowTexture = createRadialGlowTexture()
  const worldStage = new THREE.Group()
  worldStage.add(buildSnowyBase())

  // Nhóm bàn xoay riêng cho cây thông và hộp quà dưới gốc
  turntableGroup = new THREE.Group()
  treeBundle = buildChristmasTree(glowTexture)
  turntableGroup.add(treeBundle.treeGroup)
  turntableGroup.add(buildMiniGifts())
  worldStage.add(turntableGroup)

  santaBundle = buildSantaClaus()
  santaBundle.group.position.set(Math.cos(santaAngle) * 1.18, 0.12, Math.sin(santaAngle) * 1.18)
  worldStage.add(santaBundle.group)

  elfBundle = buildElfBuddy()
  elfBundle.group.position.set(Math.cos(elfAngle) * 1.24, 0.12, Math.sin(elfAngle) * 1.24)
  worldStage.add(elfBundle.group)

  handGiftBox = buildHandGiftBox()
  worldStage.add(handGiftBox)

  snowmanBundle = buildTreeSnowman()
  snowmanBundle.group.position.set(1.62, 0.06, 0.48)
  snowmanBundle.group.rotation.y = -0.35
  worldStage.add(snowmanBundle.group)

  treeSnowBundle = buildTreeSnowParticles(glowTexture)
  worldStage.add(treeSnowBundle.points)

  scene.add(worldStage)

  // Theo dõi thay đổi kích thước khi co giãn màn hình
  resizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const w = Math.max(entry.contentRect.width, 220)
      const h = Math.max(entry.contentRect.height, 240)
      if (camera && renderer) {
        camera.aspect = w / h
        camera.updateProjectionMatrix()
        renderer.setSize(w, h)
      }
    }
  })
  resizeObserver.observe(container)
}

function updateChaseAndGiftAnimation(elapsed, dt) {
  if (!santaBundle || !elfBundle || !handGiftBox) return

  const cycle = elapsed % 9.6
  const santaRadius = 1.18
  const elfRadius = 1.22 + Math.sin(elapsed * 3.2) * 0.04

  let santaJump = 0
  let elfJump = 0
  let spinOffset = 0
  let giftLerp = 0 // 0 = trên tay Ông già Noel, 1 = trên tay Chú Lùn
  let showGift = true

  if (isSantaBoosting) {
    // Hai nhân vật cùng nhảy xoay vòng vui nhộn khi người dùng chạm vào
    santaBoostProgress += dt * 1.4
    if (santaBoostProgress >= 1) {
      isSantaBoosting = false
      santaBoostProgress = 0
    } else {
      const p = santaBoostProgress
      santaJump = Math.sin(p * Math.PI) * 0.5
      elfJump = Math.sin(p * Math.PI) * 0.56
      spinOffset = p * Math.PI * 2
      santaAngle += dt * 1.35
      elfAngle += dt * 1.35
    }
  } else if (cycle < 5.2) {
    // Nhịp 1: Chú Lùn chạy lượn sóng phía trước, Ông già Noel cầm quà đuổi theo sau
    const chaseSpeed = 1.05
    elfAngle += dt * chaseSpeed
    const desiredSanta = elfAngle - 0.78
    santaAngle += (desiredSanta - santaAngle) * Math.min(1, dt * 4.5)

    const strideS = elapsed * 10.5
    const strideE = elapsed * 12.0
    santaJump = Math.abs(Math.sin(strideS * 0.5)) * 0.08
    elfJump = Math.abs(Math.sin(strideE * 0.5)) * 0.11

    santaBundle.leftLeg.rotation.x = Math.sin(strideS) * 0.62
    santaBundle.rightLeg.rotation.x = -Math.sin(strideS) * 0.62
    santaBundle.leftArm.rotation.x = -Math.sin(strideS) * 0.45
    santaBundle.leftArm.rotation.z = 0.24
    // Tay phải Ông già Noel giơ nhẹ ra trước cầm hộp quà
    santaBundle.rightArm.rotation.x = -0.85
    santaBundle.rightArm.rotation.z = -0.18
    santaBundle.headGroup.rotation.y = 0

    elfBundle.leftLeg.rotation.x = Math.sin(strideE) * 0.7
    elfBundle.rightLeg.rotation.x = -Math.sin(strideE) * 0.7
    elfBundle.leftArm.rotation.x = -Math.sin(strideE) * 0.55
    elfBundle.rightArm.rotation.x = Math.sin(strideE) * 0.55
    elfBundle.leftArm.rotation.z = 0.3
    elfBundle.rightArm.rotation.z = -0.3
    // Chú Lùn thỉnh thoảng ngoái đầu lại trêu Ông già Noel
    elfBundle.headGroup.rotation.y = Math.sin(elapsed * 2.4) * 0.48
  } else if (cycle < 7.8) {
    // Nhịp 2: Ông già Noel bắt kịp, giơ hộp quà tung trao sang tay Chú Lùn
    const p = (cycle - 5.2) / 2.6
    const catchTarget = elfAngle - 0.34
    santaAngle += (catchTarget - santaAngle) * Math.min(1, dt * 5.2)

    santaBundle.leftLeg.rotation.x *= 0.82
    santaBundle.rightLeg.rotation.x *= 0.82
    elfBundle.leftLeg.rotation.x *= 0.82
    elfBundle.rightLeg.rotation.x *= 0.82

    if (p < 0.52) {
      // Tung hộp quà qua lại giữa hai nhân vật
      const handoffP = p / 0.52
      giftLerp = handoffP
      santaJump = Math.sin(handoffP * Math.PI) * 0.14
      elfJump = Math.sin(handoffP * Math.PI) * 0.18
      santaBundle.rightArm.rotation.x = -1.25
      santaBundle.leftArm.rotation.z = 0.45
      elfBundle.leftArm.rotation.x = -1.05
      elfBundle.rightArm.rotation.x = -1.05
    } else {
      // Nhận quà thành công: cả hai nhảy cẫng ăn mừng!
      giftLerp = 1
      const cheerP = (p - 0.52) / 0.48
      santaJump = Math.abs(Math.sin(cheerP * Math.PI * 2)) * 0.24
      elfJump = Math.abs(Math.sin(cheerP * Math.PI * 2 + 0.4)) * 0.3
      santaBundle.leftArm.rotation.z = 1.85
      santaBundle.rightArm.rotation.z = -1.85
      santaBundle.rightArm.rotation.x = 0
      elfBundle.leftArm.rotation.z = 1.6
      elfBundle.rightArm.rotation.z = -1.6
      elfBundle.leftArm.rotation.x = -0.4
      elfBundle.rightArm.rotation.x = -0.4
    }
  } else {
    // Nhịp 3: Chú Lùn ôm quà chạy vọt lên trước mở màn lượt đuổi mới
    const escapeP = (cycle - 7.8) / 1.8
    elfAngle += dt * 1.48
    santaAngle += dt * 0.82
    showGift = escapeP < 0.45
    giftLerp = 1

    const strideE = elapsed * 13
    const strideS = elapsed * 9.5
    elfJump = Math.abs(Math.sin(strideE * 0.5)) * 0.13
    santaJump = Math.abs(Math.sin(strideS * 0.5)) * 0.08

    elfBundle.leftLeg.rotation.x = Math.sin(strideE) * 0.72
    elfBundle.rightLeg.rotation.x = -Math.sin(strideE) * 0.72
    elfBundle.leftArm.rotation.x = -Math.sin(strideE) * 0.5
    elfBundle.rightArm.rotation.x = Math.sin(strideE) * 0.5
    elfBundle.leftArm.rotation.z = 0.28
    elfBundle.rightArm.rotation.z = -0.28
    elfBundle.headGroup.rotation.y = -0.35

    santaBundle.leftLeg.rotation.x = Math.sin(strideS) * 0.55
    santaBundle.rightLeg.rotation.x = -Math.sin(strideS) * 0.55
    santaBundle.rightArm.rotation.x = -0.75
    santaBundle.rightArm.rotation.z = -0.2
    santaBundle.leftArm.rotation.z = 0.28
  }

  // Cập nhật vị trí & hướng xoay của Ông già Noel
  const sx = Math.cos(santaAngle) * santaRadius
  const sz = Math.sin(santaAngle) * santaRadius
  santaBundle.group.position.set(sx, 0.12 + santaJump, sz)
  const sTangent = Math.atan2(-Math.sin(santaAngle), Math.cos(santaAngle))
  santaBundle.group.rotation.y = sTangent + spinOffset
  santaBundle.hatPivot.rotation.x = -0.32 - santaJump * 0.7 + Math.sin(elapsed * 8) * 0.06

  // Cập nhật vị trí & hướng xoay của Chú Lùn
  const ex = Math.cos(elfAngle) * elfRadius
  const ez = Math.sin(elfAngle) * elfRadius
  elfBundle.group.position.set(ex, 0.11 + elfJump, ez)
  const eTangent = Math.atan2(-Math.sin(elfAngle), Math.cos(elfAngle))
  // Khi đang nhận quà, Chú Lùn quay mặt lại đối diện Ông già Noel
  if (cycle >= 5.2 && cycle < 7.8 && !isSantaBoosting) {
    elfBundle.group.rotation.y = Math.atan2(sx - ex, sz - ez)
  } else {
    elfBundle.group.rotation.y = eTangent + spinOffset
  }
  elfBundle.hatPivot.rotation.x = -0.25 - elfJump * 0.8 + Math.sin(elapsed * 9) * 0.08

  // Cập nhật hộp quà bay theo vòng cung từ tay Ông già Noel sang trước ngực Chú Lùn
  handGiftBox.visible = showGift
  if (showGift) {
    const sHandX = sx + Math.sin(sTangent) * 0.24
    const sHandZ = sz + Math.cos(sTangent) * 0.24
    const sHandY = 0.42 + santaJump

    const dxToSanta = sx - ex
    const dzToSanta = sz - ez
    const distBetween = Math.max(0.01, Math.hypot(dxToSanta, dzToSanta))
    const eFacingX = cycle >= 5.2 && cycle < 7.8 ? dxToSanta / distBetween : Math.sin(eTangent)
    const eFacingZ = cycle >= 5.2 && cycle < 7.8 ? dzToSanta / distBetween : Math.cos(eTangent)

    const eHandX = ex + eFacingX * 0.17
    const eHandZ = ez + eFacingZ * 0.17
    const eHandY = 0.36 + elfJump

    const arcY = Math.sin(giftLerp * Math.PI) * 0.28
    handGiftBox.position.set(
      sHandX + (eHandX - sHandX) * giftLerp,
      sHandY + (eHandY - sHandY) * giftLerp + arcY,
      sHandZ + (eHandZ - sHandZ) * giftLerp
    )
    handGiftBox.rotation.y = elapsed * 2.5
  }
}

function updateTreeLights(nowMs, elapsed) {
  if (!treeBundle) return
  const { fairyLights, starGroup, starMat, starHalo, starHaloMat, garlandMat } = treeBundle

  // Xoay nhẹ ngôi sao trên đỉnh
  starGroup.rotation.y = elapsed * 0.85

  if (props.isLitUp) {
    if (litStartTime === null) {
      litStartTime = nowMs
    }
    const sinceLit = nowMs - litStartTime

    fairyLights.forEach((bulb) => {
      if (sinceLit >= bulb.delayMs) {
        const twinkle = 1.9 + Math.sin(elapsed * 3.4 + bulb.phase) * 0.7
        bulb.mat.emissiveIntensity += (twinkle - bulb.mat.emissiveIntensity) * 0.14
        bulb.haloMat.opacity += (0.85 - bulb.haloMat.opacity) * 0.12
      }
    })

    const pulse = 1 + Math.sin(elapsed * 3.0) * 0.1
    starMat.emissiveIntensity += (2.4 * pulse - starMat.emissiveIntensity) * 0.08
    starHaloMat.opacity += (0.92 - starHaloMat.opacity) * 0.08
    starHalo.scale.set(1.22 * pulse, 1.22 * pulse, 1)
    garlandMat.emissiveIntensity += (0.48 - garlandMat.emissiveIntensity) * 0.06

    if (starPointLight) {
      starPointLight.intensity += (3.8 * pulse - starPointLight.intensity) * 0.08
    }
    if (corePointLight) {
      corePointLight.intensity += (2.6 - corePointLight.intensity) * 0.06
    }
  } else {
    litStartTime = null
    fairyLights.forEach((bulb) => {
      bulb.mat.emissiveIntensity *= 0.9
      bulb.haloMat.opacity *= 0.9
    })
    starMat.emissiveIntensity += (0.18 - starMat.emissiveIntensity) * 0.1
    starHaloMat.opacity += (0.25 - starHaloMat.opacity) * 0.1
    starHalo.scale.set(0.9, 0.9, 1)
    garlandMat.emissiveIntensity += (0.15 - garlandMat.emissiveIntensity) * 0.1
    if (starPointLight) starPointLight.intensity *= 0.9
    if (corePointLight) corePointLight.intensity *= 0.9
  }
}

let prevTime = performance.now()
function animate(nowMs) {
  animFrameId = window.requestAnimationFrame(animate)
  const dt = Math.min((nowMs - prevTime) / 1000, 0.05)
  prevTime = nowMs
  const elapsed = nowMs / 1000

  updateChaseAndGiftAnimation(elapsed, dt)
  updateTreeLights(nowMs, elapsed)

  // Chỉ xoay nhẹ bàn xoay của cây thông, giữ Người tuyết đứng im bên cạnh
  if (turntableGroup) {
    turntableGroup.rotation.y += dt * 0.32
  }

  if (treeSnowBundle) {
    treeSnowBundle.points.visible = props.snowActive
    if (props.snowActive) {
      const posAttr = treeSnowBundle.geo.attributes.position
      const arr = posAttr.array
      const clingMesh = treeBundle?.clingingSnowMesh
      const maxCling = treeBundle?.maxClingSnow || 0
      let clingDirty = false

      for (let i = 0; i < treeSnowBundle.count; i++) {
        const idx = i * 3
        arr[idx] += 0.36 * dt
        arr[idx + 1] -= treeSnowBundle.speeds[i] * dt

        // Kiểm tra khi hạt tuyết 3D chạm đúng bề mặt tán thông thì bám lại dần lên cây
        const fx = arr[idx]
        const fy = arr[idx + 1]
        const fz = arr[idx + 2]
        if (
          clingMesh &&
          maxCling > 0 &&
          fy > 0.48 &&
          fy < 2.52 &&
          elapsed - lastClingElapsed > 0.35
        ) {
          const coneR = Math.max(0.08, ((2.65 - fy) / 2.27) * 1.02)
          const radialDist = Math.hypot(fx, fz)
          if (Math.abs(radialDist - coneR) < 0.075 && Math.random() < 0.045) {
            const worldAngle = Math.atan2(fz, fx)
            const localAngle = worldAngle - (turntableGroup ? turntableGroup.rotation.y : 0)
            const snapR = coneR * 0.97
            dummyObj.position.set(Math.cos(localAngle) * snapR, fy, Math.sin(localAngle) * snapR)
            dummyObj.rotation.set(0, -localAngle, -0.26)
            const s = 0.65 + Math.random() * 0.5
            dummyObj.scale.set(s, s, s)
            dummyObj.updateMatrix()

            clingMesh.setMatrixAt(clingWriteIndex % maxCling, dummyObj.matrix)
            clingWriteIndex++
            clingMesh.count = Math.min(maxCling, Math.max(clingMesh.count, clingWriteIndex))
            lastClingElapsed = elapsed
            clingDirty = true

            arr[idx + 1] = 3.25
            arr[idx] = (Math.random() - 0.5) * 3.4
            arr[idx + 2] = (Math.random() - 0.5) * 3.4
            continue
          }
        }

        if (arr[idx + 1] < 0.08) {
          arr[idx + 1] = 3.25
          arr[idx] = (Math.random() - 0.5) * 3.4
          arr[idx + 2] = (Math.random() - 0.5) * 3.4
        }
        if (arr[idx] > 1.75) arr[idx] = -1.75
      }

      if (clingDirty && clingMesh) {
        clingMesh.instanceMatrix.needsUpdate = true
      }
      posAttr.needsUpdate = true
    }
  }

  if (controls) {
    controls.update()
  }
  if (renderer && scene && camera) {
    renderer.render(scene, camera)
  }
}

function getPointerHits(clientX, clientY) {
  if (!renderer || !camera || !scene) return []
  const rect = renderer.domElement.getBoundingClientRect()
  pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1
  pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1
  raycaster.setFromCamera(pointerNdc, camera)
  return raycaster.intersectObjects(scene.children, true)
}

function handlePointerDown(e) {
  pointerDownPos = { x: e.clientX, y: e.clientY }
}

function handlePointerMove(e) {
  const hits = getPointerHits(e.clientX, e.clientY)
  isHoveringSanta.value = hits.some((h) => h.object?.userData?.isCharacter)
}

function handlePointerUp(e) {
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y)
  // Chỉ xử lý bấm chạm khi người dùng không đang kéo xoay 3D
  if (dist > 7) return

  const hits = getPointerHits(e.clientX, e.clientY)
  if (hits.length === 0) return

  const hitCharacter = hits.some((h) => h.object?.userData?.isCharacter)
  if (hitCharacter) {
    triggerSantaJump(e.clientX, e.clientY)
    return
  }

  handleTriggerLightUp(e.clientX, e.clientY)
}

function triggerSantaJump(x, y) {
  isSantaBoosting = true
  santaBoostProgress = 0
  let burstX = x
  let burstY = y
  if (burstX === undefined && containerRef.value) {
    const rect = containerRef.value.getBoundingClientRect()
    burstX = rect.left + rect.width / 2
    burstY = rect.top + rect.height * 0.65
  }
  emit('santa-jump', { x: burstX, y: burstY })
}

function handleTriggerLightUp(x, y) {
  let centerX = x
  let centerY = y
  if ((centerX === undefined || centerY === undefined) && containerRef.value) {
    const rect = containerRef.value.getBoundingClientRect()
    centerX = rect.left + rect.width / 2
    centerY = rect.top + rect.height * 0.45
  }
  isSantaBoosting = true
  santaBoostProgress = 0
  emit('light-up', { x: centerX, y: centerY })
}

watch(
  () => props.isLitUp,
  (lit) => {
    if (lit) {
      litStartTime = performance.now()
    }
  }
)

onMounted(() => {
  initThreeScene()
  if (props.isLitUp) {
    litStartTime = performance.now() - 2000
  }
  prevTime = performance.now()
  animFrameId = window.requestAnimationFrame(animate)
})

onUnmounted(() => {
  if (animFrameId) {
    window.cancelAnimationFrame(animFrameId)
  }
  if (resizeObserver) {
    resizeObserver.disconnect()
  }
  if (controls) {
    controls.dispose()
  }
  if (glowTexture) {
    glowTexture.dispose()
  }
  if (scene) {
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose()
      if (obj.material) {
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose())
        } else {
          obj.material.dispose()
        }
      }
    })
  }
  if (renderer) {
    renderer.dispose()
    renderer.domElement?.remove()
  }
})
</script>

<template>
  <div class="relative w-full flex flex-col items-center select-none">
    <!-- Quầng sáng ấm áp tỏa đều phía sau sân khấu 3D khi bật đèn -->
    <div
      class="pointer-events-none absolute -inset-10 rounded-full blur-3xl transition-all duration-1000"
      :class="isLitUp ? 'opacity-100 scale-105' : 'opacity-25 scale-90'"
      style="background: radial-gradient(circle, rgba(246,211,101,0.22) 0%, rgba(229,193,123,0.08) 44%, transparent 72%)"
    />

    <!-- Khung hiển thị WebGL 3D hỗ trợ kéo xoay 360° và chạm nhân vật -->
    <div
      ref="containerRef"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
      class="relative w-full touch-none transition-all duration-700"
      :class="[
        isHoveringSanta ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing',
        isWishRevealed
          ? 'h-[220px] sm:h-[275px] lg:h-[460px] xl:h-[min(66vh,550px)]'
          : 'h-[330px] sm:h-[420px] lg:h-[min(73vh,590px)] xl:h-[min(75vh,640px)]',
      ]"
    />

    <!-- Nhãn hướng dẫn xoay 3D & trêu Ông già Noel (nằm tách bạch bên dưới đĩa tuyết) -->
    <div class="mt-2 relative z-10 flex flex-wrap items-center justify-center gap-2 text-[11px] text-[#E5C17B]/85">
      <span class="px-2.5 py-0.5 rounded-full bg-white/5 border border-[#E5C17B]/25">
        🔄 Kéo để xoay 360°
      </span>
      <button
        type="button"
        @click="triggerSantaJump()"
        class="px-2.5 py-0.5 rounded-full bg-[#8B1E24]/45 hover:bg-[#8B1E24]/70 border border-[#E5C17B]/35 text-[#FDF8EE]/90 transition active:scale-95"
      >
        🎅 Chạm Ông già Noel & Chú Lùn
      </button>
    </div>

    <!-- Nút tương tác thắp sáng & bung lời chúc từ cây thông -->
    <button
      v-if="!isWishRevealed"
      type="button"
      @click="handleTriggerLightUp()"
      class="relative overflow-hidden shimmer-sweep mt-2.5 px-5 py-2.5 rounded-full border border-[#E5C17B]/65 bg-[#E5C17B]/18 hover:bg-[#E5C17B]/30 text-xs sm:text-sm font-medium text-[#FDF8EE] tracking-wide shadow-[0_0_26px_rgba(229,193,123,0.34)] transition-all duration-300 hover:scale-105 active:scale-95"
    >
      ✨ Chạm vào cây thông để bung lời chúc
    </button>
    <p
      v-else
      class="mt-2.5 text-xs sm:text-sm font-medium text-[#F6D365] tracking-wide drop-shadow-[0_0_12px_rgba(246,211,101,0.65)] transition-opacity duration-700"
    >
      ✨ Ánh sáng & lời chúc đã bừng lên
    </p>
  </div>
</template>
