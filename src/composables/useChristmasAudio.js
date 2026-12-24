import { ref } from 'vue'

/**
 * ============================================================================
 * CẤU HÌNH NHẠC NỀN YOUTUBE DÙNG CHUNG CHO CẢ CÂY THÔNG 3D & THƯ TAY
 * ============================================================================
 */
export const BACKGROUND_MUSIC_CONFIG = {
  youtubeVideoId: 'm6F06TdU51Y',
  startSeconds: 85, // 1:25
  volume: 75,
}

// Trạng thái singleton dùng chung giữa App.vue, ParticleChristmasTree và InteractiveLetter
const isMusicPlaying = ref(false)
let ytPlayer = null
let ytReady = false
let ytLoadingPromise = null
let ytDesiredPlaying = false
let userExplicitlyMuted = false
let sfxAudioCtx = null

function ensureYouTubeContainer() {
  let host = document.getElementById('yt-bg-music-host')
  if (!host) {
    host = document.createElement('div')
    host.id = 'yt-bg-music-host'
    host.setAttribute('aria-hidden', 'true')
    host.style.cssText =
      'position:fixed;width:1px;height:1px;left:-9999px;top:-9999px;overflow:hidden;pointer-events:none;opacity:0;'
    document.body.appendChild(host)
  }
  return host
}

function loadYouTubeIframeApi() {
  if (typeof window === 'undefined') return Promise.resolve(null)
  if (window.YT && typeof window.YT.Player === 'function') {
    return Promise.resolve(window.YT)
  }
  if (ytLoadingPromise) return ytLoadingPromise

  ytLoadingPromise = new Promise((resolve) => {
    const prevCallback = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevCallback === 'function') prevCallback()
      resolve(window.YT)
    }

    const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]')
    if (!existingScript) {
      const script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.async = true
      script.onerror = () => resolve(null)
      document.head.appendChild(script)
    }
  })

  return ytLoadingPromise
}

function playFromConfiguredStart() {
  if (!ytPlayer || !ytReady) return
  try {
    const current = typeof ytPlayer.getCurrentTime === 'function' ? ytPlayer.getCurrentTime() : 0
    if (current < BACKGROUND_MUSIC_CONFIG.startSeconds - 0.5) {
      ytPlayer.seekTo(BACKGROUND_MUSIC_CONFIG.startSeconds, true)
    }
    ytPlayer.setVolume(BACKGROUND_MUSIC_CONFIG.volume)
    if (typeof ytPlayer.unMute === 'function') ytPlayer.unMute()
    ytPlayer.playVideo()
  } catch {
    // Bỏ qua nếu trình duyệt chặn phát tự động trước tương tác người dùng
  }
}

function ensureYouTubePlayer() {
  if (ytPlayer) return
  const host = ensureYouTubeContainer()
  loadYouTubeIframeApi().then((YT) => {
    if (!YT || !YT.Player || ytPlayer) return
    ytPlayer = new YT.Player(host, {
      height: '1',
      width: '1',
      videoId: BACKGROUND_MUSIC_CONFIG.youtubeVideoId,
      playerVars: {
        autoplay: 0,
        controls: 0,
        disablekb: 1,
        fs: 0,
        modestbranding: 1,
        playsinline: 1,
        rel: 0,
        start: BACKGROUND_MUSIC_CONFIG.startSeconds,
      },
      events: {
        onReady: (event) => {
          ytReady = true
          try {
            event.target.setVolume(BACKGROUND_MUSIC_CONFIG.volume)
            event.target.seekTo(BACKGROUND_MUSIC_CONFIG.startSeconds, true)
          } catch {
            // Bỏ qua
          }
          if (ytDesiredPlaying && !userExplicitlyMuted) {
            playFromConfiguredStart()
          }
        },
        onStateChange: (event) => {
          const state = event.data
          if (state === YT.PlayerState.PLAYING) {
            isMusicPlaying.value = true
          } else if (state === YT.PlayerState.PAUSED) {
            isMusicPlaying.value = false
          } else if (state === YT.PlayerState.ENDED) {
            // Hết bài tự quay lại đúng đoạn 1:25 để phát lặp liền mạch
            if (ytDesiredPlaying && !userExplicitlyMuted) {
              try {
                event.target.seekTo(BACKGROUND_MUSIC_CONFIG.startSeconds, true)
                event.target.playVideo()
              } catch {
                // Bỏ qua
              }
            } else {
              isMusicPlaying.value = false
            }
          }
        },
      },
    })
  })
}

// ============================================================================
// HIỆU ỨNG ÂM THANH PHỤ (WEB AUDIO) ĐỂ GIỮ TƯƠNG THÍCH CHO CÁC COMPONENT KHÁC
// ============================================================================
const NOTE_FREQ = {
  C4: 261.63,
  G4: 392.0,
  A4: 440.0,
  C5: 523.25,
  E5: 659.25,
  G5: 783.99,
  A5: 880.0,
}

function ensureSfxContext() {
  if (!sfxAudioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    sfxAudioCtx = new AudioContextClass()
  }
  if (sfxAudioCtx.state === 'suspended') {
    sfxAudioCtx.resume()
  }
}

function playMusicBoxNote(freq, startTime, duration, volume = 0.2) {
  if (!sfxAudioCtx) return
  const osc = sfxAudioCtx.createOscillator()
  const gain = sfxAudioCtx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(freq, startTime)
  gain.gain.setValueAtTime(0.0001, startTime)
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.02)
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)
  osc.connect(gain)
  gain.connect(sfxAudioCtx.destination)
  osc.start(startTime)
  osc.stop(startTime + duration + 0.05)
}

export function useChristmasAudio() {
  function preloadMusic() {
    ensureYouTubePlayer()
  }

  function startMusic(forceUnmute = false) {
    if (forceUnmute) {
      userExplicitlyMuted = false
    } else if (userExplicitlyMuted) {
      return
    }
    ytDesiredPlaying = true
    isMusicPlaying.value = true
    ensureYouTubePlayer()
    if (ytReady) {
      playFromConfiguredStart()
    }
  }

  function stopMusic(isManualMute = false) {
    if (isManualMute) {
      userExplicitlyMuted = true
    }
    ytDesiredPlaying = false
    isMusicPlaying.value = false
    if (ytPlayer && ytReady && typeof ytPlayer.pauseVideo === 'function') {
      try {
        ytPlayer.pauseVideo()
      } catch {
        // Bỏ qua
      }
    }
  }

  function toggleMusic() {
    if (isMusicPlaying.value) {
      stopMusic(true)
    } else {
      startMusic(true)
    }
  }

  function playSparkleChime() {
    try {
      ensureSfxContext()
      const chimeNotes = ['C5', 'E5', 'G5', 'A5']
      const now = sfxAudioCtx.currentTime + 0.02
      chimeNotes.forEach((note, idx) => {
        playMusicBoxNote(NOTE_FREQ[note], now + idx * 0.075, 0.9, 0.14)
      })
    } catch {
      // Bỏ qua nếu trình duyệt chặn âm thanh
    }
  }

  function playBoomChime() {
    try {
      ensureSfxContext()
      const now = sfxAudioCtx.currentTime + 0.01
      const fanfare = ['C4', 'G4', 'C5', 'E5', 'G5', 'A5']
      fanfare.forEach((note, idx) => {
        playMusicBoxNote(NOTE_FREQ[note], now + 0.06 + idx * 0.065, 1.15, 0.18)
      })
    } catch {
      // Bỏ qua nếu trình duyệt chặn âm thanh
    }
  }

  return {
    isMusicPlaying,
    preloadMusic,
    startMusic,
    stopMusic,
    toggleMusic,
    playSparkleChime,
    playBoomChime,
  }
}
