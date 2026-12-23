import { ref, onUnmounted } from 'vue'

/**
 * Composable tạo nhạc nền hộp nhạc Giáng Sinh êm dịu bằng Web Audio API
 * (Không phụ thuộc file MP3 bên ngoài, hoạt động mượt mà và xử lý tốt chính sách autoplay).
 */
export function useChristmasAudio() {
  const isMusicPlaying = ref(false)
  let audioCtx = null
  let masterGain = null
  let schedulerTimer = null
  let stepIndex = 0

  // Chuyển đổi tên nốt nhạc sang tần số Hz
  const NOTE_FREQ = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.0,
  }

  // Giai điệu hộp nhạc "Đêm Thánh Vô Cùng" (Silent Night) nhịp 3/8 chậm ấm áp
  // Mỗi phần tử: [nốt giai điệu, nốt bè trầm, độ dài (theo đơn vị beat)]
  const MELODY_SEQUENCE = [
    ['G4', 'C3', 1.5], ['A4', null, 0.5], ['G4', 'G3', 1], ['E4', 'C4', 3],
    ['G4', 'C3', 1.5], ['A4', null, 0.5], ['G4', 'G3', 1], ['E4', 'C4', 3],
    ['D5', 'G3', 2], ['D5', 'B3', 1], ['B4', 'G3', 3],
    ['C5', 'C3', 2], ['C5', 'G3', 1], ['G4', 'E3', 3],

    ['A4', 'F3', 2], ['A4', 'C4', 1], ['C5', 'F3', 1.5], ['B4', null, 0.5], ['A4', 'C4', 1],
    ['G4', 'C3', 1.5], ['A4', null, 0.5], ['G4', 'G3', 1], ['E4', 'C4', 3],
    ['A4', 'F3', 2], ['A4', 'C4', 1], ['C5', 'F3', 1.5], ['B4', null, 0.5], ['A4', 'C4', 1],
    ['G4', 'C3', 1.5], ['A4', null, 0.5], ['G4', 'G3', 1], ['E4', 'C4', 3],

    ['D5', 'G3', 2], ['D5', 'B3', 1], ['F5', 'G3', 1.5], ['D5', null, 0.5], ['B4', 'D4', 1],
    ['C5', 'C3', 3], ['E5', 'G3', 3],
    ['C5', 'C3', 1.5], ['G4', null, 0.5], ['E4', 'G3', 1],
    ['G4', 'G3', 1.5], ['F4', null, 0.5], ['D4', 'B3', 1], ['C4', 'C3', 4],
  ]

  function ensureContext() {
    if (!audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext
      audioCtx = new AudioContextClass()

      masterGain = audioCtx.createGain()
      masterGain.gain.value = 0.24

      // Bộ lọc ấm áp giảm độ gắt của tần số cao
      const warmFilter = audioCtx.createBiquadFilter()
      warmFilter.type = 'lowpass'
      warmFilter.frequency.value = 2600

      // Hiệu ứng vang không gian nhẹ như hộp nhạc giữa đêm đông
      const delayNode = audioCtx.createDelay(1.0)
      delayNode.delayTime.value = 0.36
      const delayFeedback = audioCtx.createGain()
      delayFeedback.gain.value = 0.28
      const delayWet = audioCtx.createGain()
      delayWet.gain.value = 0.3

      masterGain.connect(warmFilter)
      warmFilter.connect(audioCtx.destination)

      warmFilter.connect(delayNode)
      delayNode.connect(delayFeedback)
      delayFeedback.connect(delayNode)
      delayNode.connect(delayWet)
      delayWet.connect(audioCtx.destination)
    }

    if (audioCtx.state === 'suspended') {
      audioCtx.resume()
    }
  }

  // Phát một tiếng chuông hộp nhạc tinh tế
  function playMusicBoxNote(freq, startTime, duration, volume = 0.26, isBass = false) {
    if (!audioCtx || !masterGain) return

    const osc = audioCtx.createOscillator()
    const overtone = audioCtx.createOscillator()
    const noteGain = audioCtx.createGain()

    osc.type = isBass ? 'sine' : 'triangle'
    osc.frequency.setValueAtTime(freq, startTime)

    // Họa âm nhẹ tạo độ lấp lánh của hộp nhạc kim loại
    overtone.type = 'sine'
    overtone.frequency.setValueAtTime(freq * 2, startTime)

    const overtoneGain = audioCtx.createGain()
    overtoneGain.gain.setValueAtTime(isBass ? 0.02 : 0.08, startTime)
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.6)

    noteGain.gain.setValueAtTime(0.0001, startTime)
    noteGain.gain.linearRampToValueAtTime(volume, startTime + 0.02)
    noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)

    osc.connect(noteGain)
    overtone.connect(overtoneGain)
    overtoneGain.connect(noteGain)
    noteGain.connect(masterGain)

    osc.start(startTime)
    overtone.start(startTime)
    osc.stop(startTime + duration + 0.05)
    overtone.stop(startTime + duration + 0.05)
  }

  function scheduleNextStep() {
    if (!isMusicPlaying.value || !audioCtx) return

    const [melodyNote, bassNote, beats] = MELODY_SEQUENCE[stepIndex]
    const beatMs = 460
    const durationSec = (beats * beatMs) / 1000
    const now = audioCtx.currentTime + 0.03

    if (melodyNote && NOTE_FREQ[melodyNote]) {
      playMusicBoxNote(NOTE_FREQ[melodyNote], now, Math.max(durationSec * 1.4, 0.9), 0.28, false)
    }
    if (bassNote && NOTE_FREQ[bassNote]) {
      playMusicBoxNote(NOTE_FREQ[bassNote], now, Math.max(durationSec * 1.6, 1.3), 0.14, true)
    }

    stepIndex = (stepIndex + 1) % MELODY_SEQUENCE.length
    schedulerTimer = window.setTimeout(scheduleNextStep, beats * beatMs)
  }

  function startMusic() {
    ensureContext()
    if (isMusicPlaying.value) return
    isMusicPlaying.value = true
    scheduleNextStep()
  }

  function stopMusic() {
    isMusicPlaying.value = false
    if (schedulerTimer) {
      clearTimeout(schedulerTimer)
      schedulerTimer = null
    }
  }

  function toggleMusic() {
    if (isMusicPlaying.value) {
      stopMusic()
    } else {
      startMusic()
    }
  }

  // Hiệu ứng âm thanh lấp lánh khi chạm nhân vật hoặc mở quà
  function playSparkleChime() {
    try {
      ensureContext()
      const chimeNotes = ['C5', 'E5', 'G5', 'A5']
      const now = audioCtx.currentTime + 0.02
      chimeNotes.forEach((note, idx) => {
        playMusicBoxNote(NOTE_FREQ[note], now + idx * 0.075, 0.9, 0.18, false)
      })
    } catch {
      // Bỏ qua nếu trình duyệt chặn âm thanh trước tương tác
    }
  }

  // Hiệu ứng âm thanh "bùm" lễ hội ấm áp kèm chuông ngân khi chạm nổ cây thông
  function playBoomChime() {
    try {
      ensureContext()
      const now = audioCtx.currentTime + 0.01

      // Tiếng nổ trầm ấm mềm (sub-pop)
      const boomOsc = audioCtx.createOscillator()
      const boomGain = audioCtx.createGain()
      boomOsc.type = 'sine'
      boomOsc.frequency.setValueAtTime(155, now)
      boomOsc.frequency.exponentialRampToValueAtTime(38, now + 0.28)
      boomGain.gain.setValueAtTime(0.001, now)
      boomGain.gain.linearRampToValueAtTime(0.45, now + 0.02)
      boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36)
      boomOsc.connect(boomGain)
      boomGain.connect(masterGain)
      boomOsc.start(now)
      boomOsc.stop(now + 0.38)

      // Tiếng nổ lách tách nhẹ của pháo giấy (white noise qua bandpass)
      const bufSize = Math.floor(audioCtx.sampleRate * 0.22)
      const noiseBuf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate)
      const data = noiseBuf.getChannelData(0)
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.32))
      }
      const noiseSrc = audioCtx.createBufferSource()
      noiseSrc.buffer = noiseBuf
      const band = audioCtx.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = 1400
      const noiseGain = audioCtx.createGain()
      noiseGain.gain.setValueAtTime(0.32, now)
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22)
      noiseSrc.connect(band)
      band.connect(noiseGain)
      noiseGain.connect(masterGain)
      noiseSrc.start(now)

      // Chuỗi chuông lấp lánh ngân lên ngay sau tiếng nổ
      const fanfare = ['C4', 'G4', 'C5', 'E5', 'G5', 'A5']
      fanfare.forEach((note, idx) => {
        playMusicBoxNote(NOTE_FREQ[note], now + 0.06 + idx * 0.065, 1.15, 0.22, false)
      })
    } catch {
      // Bỏ qua nếu trình duyệt chặn âm thanh trước tương tác
    }
  }

  onUnmounted(() => {
    stopMusic()
    if (audioCtx && audioCtx.state !== 'closed') {
      audioCtx.close()
    }
  })

  return {
    isMusicPlaying,
    startMusic,
    stopMusic,
    toggleMusic,
    playSparkleChime,
    playBoomChime,
  }
}
