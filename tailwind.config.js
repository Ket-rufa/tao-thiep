/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{vue,js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        emeraldDeep: '#0B1F1A',
        emeraldAbyss: '#051410',
        crimsonVelvet: '#8B1E24',
        crimsonDark: '#560F14',
        champagneGold: '#E5C17B',
        champagneBright: '#F6D365',
        holidayIvory: '#FDF8EE',
      },
      fontFamily: {
        serifDisplay: ['"Playfair Display"', 'Georgia', 'serif'],
        serifVoucher: ['"Lora"', '"Playfair Display"', 'Georgia', 'serif'],
        script: ['"Great Vibes"', '"Dancing Script"', 'cursive'],
        handwriting: ['"Dancing Script"', 'cursive'],
        letterInk: ['"Patrick Hand"', '"Dancing Script"', 'cursive'],
        vietUI: ['"Be Vietnam Pro"', '"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sansUI: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      animation: {
        'aurora-slow': 'auroraDrift 16s ease-in-out infinite alternate',
        'float-gentle': 'floatGentle 6s ease-in-out infinite',
        'pulse-gold': 'pulseGold 2.8s ease-in-out infinite',
        'ray-sweep': 'raySweep 14s ease-in-out infinite alternate',
      },
      keyframes: {
        auroraDrift: {
          '0%': { transform: 'translate3d(-4%, -2%, 0) scale(1)', opacity: '0.55' },
          '50%': { transform: 'translate3d(4%, 3%, 0) scale(1.08)', opacity: '0.8' },
          '100%': { transform: 'translate3d(-2%, 5%, 0) scale(1.02)', opacity: '0.6' },
        },
        floatGentle: {
          '0%, 100%': { transform: 'translate3d(0, 0px, 0)' },
          '50%': { transform: 'translate3d(0, -10px, 0)' },
        },
        pulseGold: {
          '0%, 100%': { boxShadow: '0 0 18px rgba(246, 211, 101, 0.35), 0 0 38px rgba(229, 193, 123, 0.18)' },
          '50%': { boxShadow: '0 0 30px rgba(246, 211, 101, 0.72), 0 0 65px rgba(229, 193, 123, 0.42)' },
        },
        raySweep: {
          '0%': { transform: 'rotate(-16deg) translateX(-4%)', opacity: '0.28' },
          '100%': { transform: 'rotate(-10deg) translateX(5%)', opacity: '0.46' },
        },
      },
    },
  },
  plugins: [],
}
