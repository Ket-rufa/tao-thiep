import * as THREE from 'three'
import { getSnowHeight } from './dioramaTreeAndIsland.js'

/**
 * Tạo texture kẻ ngang đỏ trắng cho tất dài của Chú Lùn
 */
function createStripedStockingTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')
  for (let y = 0; y < 64; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? '#B81D24' : '#FDF8EE'
    ctx.fillRect(0, y, 64, 16)
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(1, 2)
  return tex
}

/**
 * Tạo mắt long lanh có điểm bắt sáng trắng cho nhân vật theo phong cách Pixar
 */
function createExpressiveEyes(radius = 0.017) {
  const group = new THREE.Group()
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: 0x121010,
    roughness: 0.08,
    clearcoat: 1.0,
  })
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff })
  const eyeGeo = new THREE.SphereGeometry(radius, 14, 14)
  const glintGeo = new THREE.SphereGeometry(radius * 0.34, 8, 8)

  ;[-1, 1].forEach((side) => {
    const eWrap = new THREE.Group()
    const eye = new THREE.Mesh(eyeGeo, eyeMat)
    const glint = new THREE.Mesh(glintGeo, glintMat)
    glint.position.set(radius * 0.28, radius * 0.32, radius * 0.8)
    eWrap.add(eye, glint)
    eWrap.position.x = side * radius * 2.4
    group.add(eWrap)
  })
  return group
}

/**
 * Tạo hộp quà nhỏ trên tay Ông già Noel / Chú Lùn
 */
function createTinyGift(boxColor, ribColor, scale = 1) {
  const g = new THREE.Group()
  const bMat = new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.32, metalness: 0.35 })
  const rMat = new THREE.MeshStandardMaterial({ color: ribColor, roughness: 0.2, metalness: 0.85 })
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.14), bMat)
  box.castShadow = true
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(0.148, 0.128, 0.028), rMat)
  const r2 = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.128, 0.148), rMat)
  const bow = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 8, 12), rMat)
  bow.position.y = 0.075
  g.add(box, r1, r2, bow)
  g.scale.setScalar(scale)
  return g
}

/**
 * Tạo hộp quà đỏ nơ vàng có nắp bản lề mở ngược và lõi ánh sáng vàng để 2 nhân vật cùng mở
 */
export function createPickupGiftProp() {
  const group = new THREE.Group()
  const boxMat = new THREE.MeshStandardMaterial({ color: 0xb81d24, roughness: 0.36, metalness: 0.2 })
  const ribMat = new THREE.MeshStandardMaterial({ color: 0xf6d365, roughness: 0.22, metalness: 0.85 })
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x3b0b0e, roughness: 0.9, side: THREE.BackSide })

  // Thân hộp quà có lòng hộp tối bên trong
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.24), boxMat)
  const innerBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.132, 0.22), innerMat)
  innerBox.position.y = 0.008
  const strapX = new THREE.Mesh(new THREE.BoxGeometry(0.248, 0.144, 0.04), ribMat)
  const strapZ = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.144, 0.248), ribMat)
  group.add(body, innerBox, strapX, strapZ)

  // Lõi ánh sáng vàng rực bên trong tỏa ra khi bật nắp
  const glowCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 14, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe484, toneMapped: false })
  )
  glowCore.position.y = 0.025
  glowCore.scale.setScalar(0.1)
  group.add(glowCore)

  // Bản lề nắp hộp đặt ở cạnh sau để quay lidGroup.rotation.x < 0 mở mượt về phía sau
  const lidGroup = new THREE.Group()
  lidGroup.position.set(0, 0.072, -0.12)

  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.262, 0.046, 0.262), boxMat)
  lid.position.set(0, 0.018, 0.12)
  const lidRibX = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.052, 0.042), ribMat)
  lidRibX.position.set(0, 0.018, 0.12)
  const lidRibZ = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.052, 0.27), ribMat)
  lidRibZ.position.set(0, 0.018, 0.12)
  lidGroup.add(lid, lidRibX, lidRibZ)

  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.01, 8, 12), ribMat)
    const ang = (i * Math.PI) / 2 + Math.PI / 4
    loop.position.set(Math.cos(ang) * 0.028, 0.062, 0.12 + Math.sin(ang) * 0.028)
    loop.rotation.y = -ang
    loop.rotation.x = 0.6
    lidGroup.add(loop)
  }
  group.add(lidGroup)

  group.traverse((child) => {
    if (child.isMesh && child !== glowCore) {
      child.castShadow = true
      child.receiveShadow = true
    }
  })

  return { group, lidGroup, glowCore }
}

/**
 * Dựng Ông già Noel 3D phong cách Pixar/Diorama: áo nhung đỏ, viền lông trắng dày,
 * râu xoăn bồng bềnh, túi quà sau lưng, một tay vẫy chào và một tay cầm hộp quà vàng.
 */
export function buildDioramaSanta() {
  const group = new THREE.Group()

  const velvetRed = new THREE.MeshStandardMaterial({
    color: 0xb81d24,
    roughness: 0.85,
    metalness: 0.02,
  })
  const furWhite = new THREE.MeshStandardMaterial({
    color: 0xf8f9fb,
    roughness: 0.94,
    metalness: 0.0,
  })
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffd0b0,
    roughness: 0.62,
  })
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x1c1716,
    roughness: 0.42,
    metalness: 0.22,
  })
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe5c17b,
    roughness: 0.2,
    metalness: 0.92,
  })
  const sackMat = new THREE.MeshStandardMaterial({
    color: 0x8b532c,
    roughness: 0.88,
  })
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xf07a7a,
    roughness: 0.72,
  })

  // Chân và đôi ủng da đen
  const createLeg = (side) => {
    const leg = new THREE.Group()
    leg.position.set(side * 0.088, 0.21, 0)
    const trouser = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.07, 10, 16), velvetRed)
    trouser.position.y = -0.05
    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.054, 0.1, 18), leatherMat)
    bootShaft.position.y = -0.14
    const bootToe = new THREE.Mesh(new THREE.SphereGeometry(0.06, 18, 14), leatherMat)
    bootToe.scale.set(1, 0.76, 1.38)
    bootToe.position.set(0, -0.175, 0.038)
    leg.add(trouser, bootShaft, bootToe)
    return leg
  }
  const leftLeg = createLeg(-1)
  const rightLeg = createLeg(1)
  group.add(leftLeg, rightLeg)

  // Thân áo nhung đỏ tròn trĩnh + vạt áo xòe nhẹ + viền lông trắng
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.225, 28, 24), velvetRed)
  torso.scale.set(1.02, 1.12, 0.98)
  torso.position.y = 0.37
  group.add(torso)

  const coatHem = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.044, 14, 32), furWhite)
  coatHem.rotation.x = Math.PI / 2
  coatHem.position.y = 0.215
  group.add(coatHem)

  const frontTrim = new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.26, 8, 12), furWhite)
  frontTrim.position.set(0, 0.37, 0.215)
  group.add(frontTrim)

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.028, 12, 32), leatherMat)
  belt.rotation.x = Math.PI / 2
  belt.position.y = 0.33
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.072, 0.028), goldMat)
  buckle.position.set(0, 0.33, 0.228)
  const buckleHole = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.036, 0.032), leatherMat)
  buckleHole.position.set(0, 0.33, 0.228)
  group.add(belt, buckle, buckleHole)

  // Tay trái (vẫy chào ấm áp) & Tay phải (cầm hộp quà vàng nhỏ)
  const createArm = (side) => {
    const armPivot = new THREE.Group()
    armPivot.position.set(side * 0.21, 0.48, 0.01)

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.14, 10, 16), velvetRed)
    sleeve.position.set(side * 0.04, -0.075, 0)
    sleeve.rotation.z = side * 0.35

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.024, 10, 20), furWhite)
    cuff.position.set(side * 0.075, -0.145, 0)
    cuff.rotation.x = Math.PI / 2
    cuff.rotation.y = side * 0.35

    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 14), velvetRed)
    mitten.position.set(side * 0.088, -0.185, 0.015)

    armPivot.add(sleeve, cuff, mitten)
    return armPivot
  }
  const leftArm = createArm(-1)
  const rightArm = createArm(1)

  // Gắn hộp quà vàng nhỏ vào tay phải Ông già Noel
  const heldGift = createTinyGift(0xe5c17b, 0xb81d24, 1.05)
  heldGift.position.set(0.11, -0.2, 0.11)
  rightArm.add(heldGift)
  rightArm.rotation.x = -0.78
  rightArm.rotation.z = -0.14

  // Hộp quà đỏ nơ vàng ẩn trên tay trái, chỉ hiện khi Ông già Noel nhặt quà lên
  const pickedGift = createTinyGift(0xb81d24, 0xf6d365, 1.12)
  pickedGift.position.set(-0.095, -0.21, 0.06)
  pickedGift.visible = false
  leftArm.add(pickedGift)

  group.add(leftArm, rightArm)

  // Đầu tròn ấm áp, má hồng, râu xoăn bồng bềnh và mũ nhung rủ
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 0.65, 0.01)

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 28, 24), skinMat)
  headGroup.add(head)

  const eyes = createExpressiveEyes(0.018)
  eyes.position.set(0, 0.025, 0.132)
  headGroup.add(eyes)

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 14), blushMat)
  nose.scale.set(1.1, 0.92, 1)
  nose.position.set(0, -0.004, 0.148)
  headGroup.add(nose)

  ;[-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 12), blushMat)
    cheek.scale.set(1, 0.72, 0.5)
    cheek.position.set(side * 0.082, -0.012, 0.118)
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.036, 6, 8), furWhite)
    brow.rotation.z = Math.PI / 2 - side * 0.18
    brow.position.set(side * 0.048, 0.064, 0.132)
    headGroup.add(cheek, brow)
  })

  // Bộ râu xoăn nhiều búi trắng mịn ôm gọn cằm và ria mép cong
  const beardClusters = [
    [0, -0.105, 0.105, 0.085],
    [-0.068, -0.075, 0.1, 0.064],
    [0.068, -0.075, 0.1, 0.064],
    [0, -0.165, 0.088, 0.062],
    [-0.048, -0.14, 0.09, 0.056],
    [0.048, -0.14, 0.09, 0.056],
    [-0.042, -0.035, 0.135, 0.044],
    [0.042, -0.035, 0.135, 0.044],
  ]
  beardClusters.forEach(([bx, by, bz, br]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(br, 14, 14), furWhite)
    puff.position.set(bx, by, bz)
    headGroup.add(puff)
  })

  // Mũ nhung đỏ cong rủ với viền lông trắng và quả bông đỉnh mũ
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.142, 0.038, 14, 28), furWhite)
  hatBrim.rotation.x = Math.PI / 2 - 0.15
  hatBrim.position.set(0, 0.096, -0.01)
  headGroup.add(hatBrim)

  const hatPivot = new THREE.Group()
  hatPivot.position.set(0, 0.11, -0.015)

  const hatPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.02, 0.14, -0.04),
    new THREE.Vector3(0.09, 0.24, -0.12),
    new THREE.Vector3(0.16, 0.18, -0.18),
  ])
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.26, 24), velvetRed)
  hatCone.position.set(0.02, 0.12, -0.035)
  hatCone.rotation.x = -0.35
  hatCone.rotation.z = -0.15

  const hatTail = new THREE.Mesh(new THREE.TubeGeometry(hatPath, 20, 0.042, 12, false), velvetRed)
  const hatPom = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), furWhite)
  hatPom.position.set(0.16, 0.18, -0.18)

  hatPivot.add(hatCone, hatTail, hatPom)
  headGroup.add(hatPivot)
  group.add(headGroup)

  // Túi quà nâu vải bố phồng tròn đeo sau lưng
  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.165, 22, 18), sackMat)
  sack.scale.set(0.95, 1.18, 0.85)
  sack.position.set(-0.11, 0.42, -0.22)
  const sackTie = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.016, 10, 18), goldMat)
  sackTie.rotation.x = Math.PI / 2
  sackTie.position.set(-0.11, 0.58, -0.22)
  group.add(sack, sackTie)

  // Gắn đổ bóng mềm và thẻ nhận diện raycaster
  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true
      child.receiveShadow = true
      child.userData.interactType = 'santa'
    }
  })

  // Đặt Ông già Noel ra phía trước-phải trên sân tuyết thoáng (+Z), hoàn toàn không bị tán cây che khuất
  const sx = 0.62
  const sz = 1.56
  const baseY = getSnowHeight(sx, sz)
  group.position.set(sx, baseY + 0.015, sz)
  group.rotation.y = -0.22
  group.scale.setScalar(0.8)

  return {
    group,
    baseY: baseY + 0.015,
    baseRotY: -0.22,
    baseScale: 0.8,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    headGroup,
    hatPivot,
    sack,
    pickedGift,
  }
}

/**
 * Dựng Chú Lùn Giáng Sinh 3D (đứng phía trước bên trái cây thông):
 * áo nhung xanh lục bảo, cổ áo răng cưa đỏ, tất sọc đỏ trắng, giày mũi cong chuông vàng và mũ nhọn.
 */
export function buildDioramaElf() {
  const group = new THREE.Group()

  const greenVelvet = new THREE.MeshStandardMaterial({
    color: 0x186e47,
    roughness: 0.82,
    metalness: 0.03,
  })
  const redVelvet = new THREE.MeshStandardMaterial({
    color: 0xb81d24,
    roughness: 0.82,
    metalness: 0.03,
  })
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffd5b8,
    roughness: 0.62,
  })
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xf28482,
    roughness: 0.72,
  })
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf6d365,
    roughness: 0.18,
    metalness: 0.92,
  })
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1a1514,
    roughness: 0.45,
  })
  const stockingMat = new THREE.MeshStandardMaterial({
    map: createStripedStockingTexture(),
    roughness: 0.75,
  })
  const furWhite = new THREE.MeshStandardMaterial({
    color: 0xf8f9fb,
    roughness: 0.94,
  })

  // Chân đi tất sọc đỏ trắng và giày mũi nhọn uốn cong gắn chuông vàng
  const createLeg = (side) => {
    const leg = new THREE.Group()
    leg.position.set(side * 0.068, 0.19, 0)

    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.13, 16), stockingMat)
    sock.position.y = -0.065

    const shoeBase = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 14), greenVelvet)
    shoeBase.scale.set(0.95, 0.72, 1.35)
    shoeBase.position.set(0, -0.145, 0.02)

    const curlTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.085, 12), greenVelvet)
    curlTip.position.set(0, -0.125, 0.09)
    curlTip.rotation.x = 0.85

    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), goldMat)
    bell.position.set(0, -0.095, 0.125)

    leg.add(sock, shoeBase, curlTip, bell)
    return leg
  }
  const leftLeg = createLeg(-1)
  const rightLeg = createLeg(1)
  group.add(leftLeg, rightLeg)

  // Áo dài nhung xanh lục bảo + cổ áo răng cưa đỏ + thắt lưng khóa vàng
  const tunic = new THREE.Mesh(new THREE.ConeGeometry(0.175, 0.34, 24), greenVelvet)
  tunic.position.y = 0.3
  group.add(tunic)

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.018, 10, 26), darkMat)
  belt.rotation.x = Math.PI / 2
  belt.position.y = 0.28
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.046, 0.02), goldMat)
  buckle.position.set(0, 0.28, 0.112)
  group.add(belt, buckle)

  // Cổ áo răng cưa đỏ xung quanh vai
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 6), redVelvet)
    petal.position.set(Math.cos(a) * 0.11, 0.43, Math.sin(a) * 0.11)
    petal.rotation.z = Math.cos(a) * 1.1
    petal.rotation.x = -Math.sin(a) * 1.1
    group.add(petal)
  }

  // Tay trái (vẫy tay) & tay phải (cầm hộp quà nhỏ)
  const createArm = (side) => {
    const armPivot = new THREE.Group()
    armPivot.position.set(side * 0.14, 0.41, 0.01)
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.11, 10, 14), greenVelvet)
    sleeve.position.set(side * 0.03, -0.055, 0)
    sleeve.rotation.z = side * 0.36
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.016, 8, 16), redVelvet)
    cuff.position.set(side * 0.056, -0.11, 0)
    cuff.rotation.x = Math.PI / 2
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 14), skinMat)
    hand.position.set(side * 0.065, -0.142, 0.012)
    armPivot.add(sleeve, cuff, hand)
    return armPivot
  }
  const leftArm = createArm(-1)
  const rightArm = createArm(1)
  const miniPresent = createTinyGift(0xb81d24, 0xf6d365, 0.78)
  miniPresent.position.set(0.075, -0.155, 0.08)
  rightArm.add(miniPresent)
  rightArm.rotation.x = -0.65
  group.add(leftArm, rightArm)

  // Đầu dễ thương, tai nhọn, má hồng và mũ đỏ-xanh gắn bông
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 0.56, 0.01)

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.122, 26, 22), skinMat)
  headGroup.add(head)

  const eyes = createExpressiveEyes(0.016)
  eyes.position.set(0, 0.02, 0.112)
  headGroup.add(eyes)

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 12), blushMat)
  nose.position.set(0, -0.005, 0.122)
  headGroup.add(nose)

  const earGeo = new THREE.ConeGeometry(0.028, 0.088, 10)
  ;[-1, 1].forEach((side) => {
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), blushMat)
    cheek.scale.set(1, 0.72, 0.5)
    cheek.position.set(side * 0.068, -0.012, 0.098)
    const ear = new THREE.Mesh(earGeo, skinMat)
    ear.rotation.z = -side * 1.15
    ear.position.set(side * 0.132, 0.01, 0)
    headGroup.add(cheek, ear)
  })

  // Mũ chóp Chú Lùn phối đỏ & xanh
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.028, 12, 24), redVelvet)
  hatBrim.rotation.x = Math.PI / 2 - 0.14
  hatBrim.position.set(0, 0.082, -0.008)
  headGroup.add(hatBrim)

  const hatPivot = new THREE.Group()
  hatPivot.position.set(0, 0.095, -0.01)
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.112, 0.28, 22), greenVelvet)
  hatCone.position.set(-0.02, 0.13, -0.03)
  hatCone.rotation.x = -0.25
  hatCone.rotation.z = 0.22
  const hatPom = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 14), furWhite)
  hatPom.position.set(-0.055, 0.26, -0.065)
  hatPivot.add(hatCone, hatPom)
  headGroup.add(hatPivot)

  group.add(headGroup)

  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true
      child.receiveShadow = true
      child.userData.interactType = 'elf'
    }
  })

  // Đặt Chú Lùn ra phía trước-trái trên sân tuyết thoáng (+Z), nổi bật rõ ràng trước tán thông
  const ex = -0.96
  const ez = 1.42
  const baseY = getSnowHeight(ex, ez)
  group.position.set(ex, baseY + 0.01, ez)
  group.rotation.y = 0.34
  group.scale.setScalar(1.12)

  return {
    group,
    baseY: baseY + 0.01,
    baseRotY: 0.34,
    baseScale: 1.12,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    headGroup,
    hatPivot,
  }
}

/**
 * Dựng Người tuyết 3D lấp lánh đứng trên mỏm tuyết bên phải đảo
 */
export function buildDioramaSnowman(snowMaps) {
  const group = new THREE.Group()

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xdce7ef,
    roughness: 0.88,
    metalness: 0.0,
    bumpMap: snowMaps.bumpMap,
    bumpScale: 0.016,
    roughnessMap: snowMaps.roughnessMap,
  })
  const feltHatMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e1f,
    roughness: 0.88,
    metalness: 0.05,
  })
  const scarfRedMat = new THREE.MeshStandardMaterial({
    color: 0xb81d24,
    roughness: 0.85,
    metalness: 0.02,
  })
  const carrotMat = new THREE.MeshStandardMaterial({
    color: 0xf27024,
    roughness: 0.5,
  })
  const coalMat = new THREE.MeshStandardMaterial({
    color: 0x161616,
    roughness: 0.32,
  })
  const twigMat = new THREE.MeshStandardMaterial({
    color: 0x4d2d18,
    roughness: 0.9,
  })

  const bottomBall = new THREE.Mesh(new THREE.SphereGeometry(0.24, 26, 22), snowMat)
  bottomBall.position.y = 0.21
  const midBall = new THREE.Mesh(new THREE.SphereGeometry(0.175, 26, 22), snowMat)
  midBall.position.y = 0.48
  const headBall = new THREE.Mesh(new THREE.SphereGeometry(0.132, 24, 20), snowMat)
  headBall.position.y = 0.71
  group.add(bottomBall, midBall, headBall)

  // Khăn len đỏ đan quanh cổ + dải khăn buông rủ
  const scarfNeck = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.036, 14, 28), scarfRedMat)
  scarfNeck.rotation.x = Math.PI / 2
  scarfNeck.position.y = 0.6
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.19, 0.03), scarfRedMat)
  scarfTail.position.set(0.105, 0.51, 0.105)
  scarfTail.rotation.z = -0.22
  scarfTail.rotation.y = 0.25
  group.add(scarfNeck, scarfTail)

  // Mũ cao dạ đen có dải ruy-băng đỏ
  const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.024, 28), feltHatMat)
  hatBrim.position.y = 0.825
  const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.122, 0.17, 24), feltHatMat)
  hatCrown.position.y = 0.915
  const hatRibbon = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.034, 24), scarfRedMat)
  hatRibbon.position.y = 0.85
  group.add(hatBrim, hatCrown, hatRibbon)

  // Mũi cà rốt, mắt than, nụ cười hạt than & cúc áo
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.12, 14), carrotMat)
  nose.rotation.x = Math.PI / 2
  nose.position.set(0, 0.705, 0.175)
  group.add(nose)

  const coalGeo = new THREE.SphereGeometry(0.017, 10, 10)
  const eyeL = new THREE.Mesh(coalGeo, coalMat)
  eyeL.position.set(-0.046, 0.742, 0.118)
  const eyeR = new THREE.Mesh(coalGeo, coalMat)
  eyeR.position.set(0.046, 0.742, 0.118)
  group.add(eyeL, eyeR)

  // Nụ cười 5 hạt than nhỏ
  for (let i = -2; i <= 2; i++) {
    const pebble = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), coalMat)
    const ang = i * 0.26
    pebble.position.set(Math.sin(ang) * 0.124, 0.665 + Math.abs(i) * 0.008, Math.cos(ang) * 0.124)
    group.add(pebble)
  }

  // 3 cúc áo than đen
  ;[0.53, 0.45, 0.37].forEach((by, idx) => {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), coalMat)
    btn.position.set(0, by, idx === 2 ? 0.185 : 0.172)
    group.add(btn)
  })

  // Hai cánh tay cành cây có nhánh nhỏ
  const createTwigArm = (side) => {
    const arm = new THREE.Group()
    arm.position.set(side * 0.155, 0.51, 0)
    const main = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.016, 0.28, 8), twigMat)
    main.position.set(side * 0.11, 0.06, 0)
    main.rotation.z = -side * 1.1
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.01, 0.09, 6), twigMat)
    fork.position.set(side * 0.21, 0.13, 0)
    fork.rotation.z = -side * 0.55
    arm.add(main, fork)
    return arm
  }
  const leftArm = createTwigArm(-1)
  const rightArm = createTwigArm(1)
  group.add(leftArm, rightArm)

  group.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true
      child.receiveShadow = true
      child.userData.interactType = 'snowman'
    }
  })

  group.position.set(2.16, 0.16, 0.34)
  group.rotation.y = -0.32

  return { group, leftArm, rightArm }
}

/**
 * Vẽ texture bông tuyết tinh thể 6 cánh sắc nét trên Canvas (2 kiểu nhánh tinh thể khác nhau)
 */
function createSnowflakeCrystalTexture(variant = 0) {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const cx = size / 2
  const cy = size / 2

  ctx.clearRect(0, 0, size, size)

  // Hào quang lạnh dịu bao quanh tâm bông tuyết
  const aura = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * 0.46)
  aura.addColorStop(0, 'rgba(255, 255, 255, 0.55)')
  aura.addColorStop(0.45, 'rgba(220, 238, 252, 0.16)')
  aura.addColorStop(1, 'rgba(220, 238, 252, 0)')
  ctx.fillStyle = aura
  ctx.fillRect(0, 0, size, size)

  ctx.save()
  ctx.translate(cx, cy)
  ctx.strokeStyle = 'rgba(248, 252, 255, 0.96)'
  ctx.fillStyle = 'rgba(248, 252, 255, 0.92)'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const armLen = size * 0.41
  for (let i = 0; i < 6; i++) {
    ctx.save()
    ctx.rotate((i * Math.PI) / 3)

    // Trục chính của 1 trong 6 nhánh bông tuyết
    ctx.lineWidth = variant === 0 ? 3.2 : 2.8
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -armLen)
    ctx.stroke()

    if (variant === 0) {
      // Kiểu 1: Bông tuyết nhánh xương cá (dendrite) cổ điển với 3 cặp nhánh phụ
      const branches = [
        { y: -armLen * 0.36, len: armLen * 0.28, w: 2.3 },
        { y: -armLen * 0.62, len: armLen * 0.24, w: 2.0 },
        { y: -armLen * 0.82, len: armLen * 0.15, w: 1.7 },
      ]
      branches.forEach((b) => {
        ctx.lineWidth = b.w
        ctx.beginPath()
        ctx.moveTo(0, b.y)
        ctx.lineTo(-b.len * 0.72, b.y - b.len * 0.72)
        ctx.moveTo(0, b.y)
        ctx.lineTo(b.len * 0.72, b.y - b.len * 0.72)
        ctx.stroke()
      })
    } else {
      // Kiểu 2: Bông tuyết tinh thể hình thoi + đầu sao
      ctx.lineWidth = 2.1
      ctx.beginPath()
      ctx.moveTo(0, -armLen * 0.42)
      ctx.lineTo(-armLen * 0.22, -armLen * 0.6)
      ctx.moveTo(0, -armLen * 0.42)
      ctx.lineTo(armLen * 0.22, -armLen * 0.6)
      ctx.moveTo(0, -armLen * 0.7)
      ctx.lineTo(-armLen * 0.14, -armLen * 0.84)
      ctx.moveTo(0, -armLen * 0.7)
      ctx.lineTo(armLen * 0.14, -armLen * 0.84)
      ctx.stroke()

      // Hạt kim cương ở đầu nhánh
      ctx.beginPath()
      ctx.moveTo(0, -armLen - 3)
      ctx.lineTo(4.2, -armLen + 4)
      ctx.lineTo(0, -armLen + 10)
      ctx.lineTo(-4.2, -armLen + 4)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
  }

  // Lõi lục giác nhỏ giữa tâm bông tuyết
  ctx.lineWidth = 2.0
  ctx.beginPath()
  const hexR = variant === 0 ? 8.5 : 11
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    const hx = Math.cos(a) * hexR
    const hy = Math.sin(a) * hexR
    if (i === 0) ctx.moveTo(hx, hy)
    else ctx.lineTo(hx, hy)
  }
  ctx.closePath()
  ctx.stroke()
  ctx.restore()

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.generateMipmaps = true
  return tex
}

/**
 * Hệ thống tuyết rơi 3D đa tầng (bokeh tròn mềm + bông tuyết tinh thể 6 cánh có hiệu ứng tan chảy) và hiệu ứng bùng nổ 3D
 */
export function buildSnowAndStardustSystem(bokehTex, glowTex, heartTex) {
  const root = new THREE.Group()

  // 1. Ba lớp tuyết rơi 3D bokeh mềm tạo chiều sâu điện ảnh
  const snowLayers = []
  const layerDefs = [
    { count: 190, size: 0.085, opacity: 0.55, speedMin: 0.35, speedMax: 0.65, spread: 12 },
    { count: 160, size: 0.16, opacity: 0.78, speedMin: 0.65, speedMax: 1.05, spread: 10 },
    { count: 65, size: 0.34, opacity: 0.42, speedMin: 0.95, speedMax: 1.4, spread: 9 },
  ]

  layerDefs.forEach((def) => {
    const positions = new Float32Array(def.count * 3)
    const speeds = new Float32Array(def.count)
    const phases = new Float32Array(def.count)

    for (let i = 0; i < def.count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * def.spread
      positions[i * 3 + 1] = -1.8 + Math.random() * 7.8
      positions[i * 3 + 2] = (Math.random() - 0.5) * def.spread
      speeds[i] = def.speedMin + Math.random() * (def.speedMax - def.speedMin)
      phases[i] = Math.random() * Math.PI * 2
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    const mat = new THREE.PointsMaterial({
      color: 0xf4f8fb,
      map: bokehTex,
      size: def.size,
      transparent: true,
      opacity: def.opacity,
      depthWrite: false,
      sizeAttenuation: true,
    })

    const points = new THREE.Points(geo, mat)
    root.add(points)
    snowLayers.push({ points, geo, speeds, phases, count: def.count, spread: def.spread })
  })

  // 2. Lớp 44 bông tuyết tinh thể 6 cánh rơi xoay nhẹ và có animation bị tan (thu nhỏ, dẹt mềm + vòng sương mờ)
  const crystalGroup = new THREE.Group()
  root.add(crystalGroup)
  const crystalTexA = createSnowflakeCrystalTexture(0)
  const crystalTexB = createSnowflakeCrystalTexture(1)
  const crystalFlakes = []
  const crystalCount = 44

  function resetCrystalFlake(flake, initialRandomY = false) {
    // 65% rơi quanh vùng sân khấu tiền cảnh / trên đảo tuyết để dễ thấy rõ cánh tinh thể và hiệu ứng tan
    const overIsland = Math.random() < 0.65
    if (overIsland) {
      const ang = Math.random() * Math.PI * 2
      const rad = Math.sqrt(Math.random()) * 2.45
      flake.x = Math.cos(ang) * rad + 0.15
      flake.z = Math.sin(ang) * rad * 0.85 + 0.2
    } else {
      flake.x = (Math.random() - 0.5) * 8.6
      flake.z = -1.8 + Math.random() * 4.1
    }

    flake.y = initialRandomY ? 0.35 + Math.random() * 5.2 : 4.5 + Math.random() * 1.9
    flake.speed = 0.42 + Math.random() * 0.46
    flake.swayAmp = 0.16 + Math.random() * 0.24
    flake.swayFreq = 0.7 + Math.random() * 0.9
    flake.phase = Math.random() * Math.PI * 2
    flake.spin = (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.95)
    flake.baseSize = 0.068 + Math.random() * 0.068
    flake.baseOpacity = 0.62 + Math.random() * 0.24
    // Độ cao bông tuyết bắt đầu tan khi rơi trong không khí ấm (nếu không chạm mặt đảo trước)
    flake.airMeltY = -0.85 + Math.random() * 2.15
    flake.state = 'falling' // 'falling' | 'melting'
    flake.meltProgress = 0
    flake.meltDuration = 0.85 + Math.random() * 0.45
    flake.landedOnSnow = false

    flake.sprite.position.set(flake.x, flake.y, flake.z)
    flake.sprite.scale.set(flake.baseSize, flake.baseSize, 1)
    flake.mat.opacity = initialRandomY ? flake.baseOpacity : 0
    flake.mat.rotation = Math.random() * Math.PI * 2
    flake.meltRing.visible = false
    flake.meltRingMat.opacity = 0
  }

  for (let i = 0; i < crystalCount; i++) {
    const mat = new THREE.SpriteMaterial({
      map: i % 2 === 0 ? crystalTexA : crystalTexB,
      color: 0xf2f8ff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    })
    const sprite = new THREE.Sprite(mat)
    crystalGroup.add(sprite)

    // Vòng sương tan nhẹ nở ra rồi mờ hẳn tại vị trí bông tuyết vừa tan
    const meltRingMat = new THREE.SpriteMaterial({
      map: bokehTex,
      color: 0xdff1ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    const meltRing = new THREE.Sprite(meltRingMat)
    meltRing.visible = false
    crystalGroup.add(meltRing)

    const flake = { sprite, mat, meltRing, meltRingMat }
    resetCrystalFlake(flake, true)
    crystalFlakes.push(flake)
  }

  // 3. Nhóm hạt nổ 3D (ánh sao vàng & trái tim nổi khi bấm nhân vật hoặc cây thông)
  const burstGroup = new THREE.Group()
  root.add(burstGroup)
  const activeBursts = []

  function spawnBurst(originVec3, mode = 'character') {
    const count = mode === 'boom' ? 90 : mode === 'tree' ? 48 : 22
    for (let i = 0; i < count; i++) {
      const isHeart = mode === 'character' && i % 3 === 0
      const colorHex =
        mode === 'boom'
          ? i % 4 === 0
            ? 0xff5a5f
            : i % 2 === 0
              ? 0xffd875
              : 0xfff5d6
          : isHeart
            ? 0xffffff
            : i % 2 === 0
              ? 0xffd875
              : 0xfff5d6

      const mat = new THREE.SpriteMaterial({
        map: isHeart ? heartTex : glowTex,
        color: colorHex,
        transparent: true,
        opacity: 1,
        blending: isHeart ? THREE.NormalBlending : THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
      const sprite = new THREE.Sprite(mat)
      const baseScale =
        mode === 'boom'
          ? 0.2 + Math.random() * 0.24
          : isHeart
            ? 0.22 + Math.random() * 0.1
            : 0.16 + Math.random() * 0.16
      sprite.scale.set(baseScale, baseScale, 1)
      sprite.position.copy(originVec3)

      const theta = Math.random() * Math.PI * 2
      const phi = (Math.random() - 0.5) * Math.PI * 0.7
      const speed =
        mode === 'boom'
          ? 2.4 + Math.random() * 4.2
          : mode === 'tree'
            ? 1.4 + Math.random() * 2.4
            : 0.7 + Math.random() * 1.2
      const vy =
        mode === 'boom'
          ? Math.sin(phi) * speed + 1.4
          : mode === 'tree'
            ? 0.8 + Math.random() * 2.2
            : 1.1 + Math.random() * 1.4

      burstGroup.add(sprite)
      activeBursts.push({
        sprite,
        mat,
        vx: Math.cos(theta) * Math.cos(phi) * speed,
        vy,
        vz: Math.sin(theta) * Math.cos(phi) * speed,
        life: 1.0,
        decay: mode === 'boom' ? 0.52 + Math.random() * 0.35 : mode === 'tree' ? 0.62 + Math.random() * 0.35 : 0.75 + Math.random() * 0.35,
      })
    }
  }

  function update(elapsed, dt, snowEnabled) {
    // Cập nhật 3 lớp tuyết rơi 3D với gió lượn nhẹ
    snowLayers.forEach((layer) => {
      layer.points.visible = snowEnabled
      if (!snowEnabled) return
      const arr = layer.geo.attributes.position.array
      for (let i = 0; i < layer.count; i++) {
        const idx = i * 3
        arr[idx] += (0.28 + Math.sin(elapsed * 0.8 + layer.phases[i]) * 0.18) * dt
        arr[idx + 1] -= layer.speeds[i] * dt
        arr[idx + 2] += Math.cos(elapsed * 0.6 + layer.phases[i]) * 0.12 * dt

        if (arr[idx + 1] < -1.9) {
          arr[idx + 1] = 5.9
          arr[idx] = (Math.random() - 0.5) * layer.spread
          arr[idx + 2] = (Math.random() - 0.5) * layer.spread
        }
        const half = layer.spread / 2
        if (arr[idx] > half) arr[idx] = -half
        if (arr[idx] < -half) arr[idx] = half
      }
      layer.geo.attributes.position.needsUpdate = true
    })

    // Cập nhật 44 bông tuyết tinh thể 6 cánh rơi xoay & chạy animation tan chảy
    crystalGroup.visible = snowEnabled
    if (snowEnabled) {
      for (let i = 0; i < crystalFlakes.length; i++) {
        const f = crystalFlakes[i]

        if (f.state === 'falling') {
          f.x += (0.2 + Math.sin(elapsed * f.swayFreq + f.phase) * f.swayAmp) * dt
          f.y -= f.speed * dt
          f.z += Math.cos(elapsed * (f.swayFreq * 0.8) + f.phase) * 0.11 * dt
          f.mat.rotation += f.spin * dt

          // Mờ dần hiện ra êm ái khi vừa xuất hiện ở đỉnh trời
          const fadeIn = Math.min(1, Math.max(0, (5.8 - f.y) / 0.85))
          f.mat.opacity = f.baseOpacity * fadeIn
          f.sprite.position.set(f.x, f.y, f.z)

          // Kiểm tra điều kiện bắt đầu tan: chạm bề mặt đảo tuyết / mỏm Người tuyết hoặc chạm ngưỡng tan ấm
          const rIsland = Math.hypot(f.x, f.z)
          const rSnowmanLedge = Math.hypot(f.x - 2.16, f.z - 0.34)
          const onIslandSurface = rIsland <= 1.98 || rSnowmanLedge <= 0.62
          const groundTouchY = onIslandSurface ? getSnowHeight(f.x, f.z) + 0.06 : -99

          if (onIslandSurface && f.y <= groundTouchY) {
            f.y = groundTouchY
            f.state = 'melting'
            f.landedOnSnow = true
            f.meltProgress = 0
            f.meltRing.visible = true
            f.meltRing.position.set(f.x, f.y, f.z)
          } else if (f.y <= f.airMeltY) {
            f.state = 'melting'
            f.landedOnSnow = false
            f.meltProgress = 0
            f.meltRing.visible = true
            f.meltRing.position.set(f.x, f.y, f.z)
          }
        } else {
          // Pha tan chảy: chậm dần, lóe mềm một nhịp rồi thu nhỏ / dẹt dần và tan thành vòng sương mờ
          f.meltProgress += dt / f.meltDuration
          const p = Math.min(1, f.meltProgress)

          if (!f.landedOnSnow) {
            f.y -= f.speed * 0.16 * (1 - p) * dt
            f.x += Math.sin(elapsed * f.swayFreq + f.phase) * 0.05 * (1 - p) * dt
          }
          f.mat.rotation += f.spin * (1 - p) * 0.45 * dt

          const swell = p < 0.18 ? 1 + (p / 0.18) * 0.14 : 1.14 * Math.pow(1 - (p - 0.18) / 0.82, 0.85)
          const sx = Math.max(0.015, f.baseSize * swell)
          const sy = f.landedOnSnow
            ? Math.max(0.008, f.baseSize * swell * (1 - p * 0.58))
            : sx

          f.sprite.position.set(f.x, f.y, f.z)
          f.sprite.scale.set(sx, sy, 1)
          f.mat.opacity = f.baseOpacity * Math.pow(1 - p, 1.45)

          // Vòng sương tan nở rộng nhẹ rồi mờ biến mất
          const ringScale = f.baseSize * (0.55 + p * 1.45)
          f.meltRing.position.set(f.x, f.y, f.z)
          f.meltRing.scale.set(ringScale, f.landedOnSnow ? ringScale * 0.55 : ringScale, 1)
          f.meltRingMat.opacity = Math.sin(p * Math.PI) * 0.42

          if (p >= 1) {
            resetCrystalFlake(f, false)
          }
        }
      }
    }

    // Cập nhật các hạt nổ ánh sáng & trái tim 3D
    for (let i = activeBursts.length - 1; i >= 0; i--) {
      const b = activeBursts[i]
      b.vx *= 0.96
      b.vz *= 0.96
      b.vy -= 1.2 * dt
      b.sprite.position.x += b.vx * dt
      b.sprite.position.y += b.vy * dt
      b.sprite.position.z += b.vz * dt
      b.life -= b.decay * dt
      b.mat.opacity = Math.max(0, b.life)

      if (b.life <= 0) {
        burstGroup.remove(b.sprite)
        b.mat.dispose()
        activeBursts.splice(i, 1)
      }
    }
  }

  return {
    root,
    spawnBurst,
    update,
  }
}
