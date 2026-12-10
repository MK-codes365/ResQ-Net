/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: [
    './index.html',
    './src/App.jsx',
    './src/components/Dashboard/**/*.{js,jsx,ts,tsx}',
    './src/components/DroneVisionModal.jsx',
  ],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#020817',
          900: '#0F172A',
          800: '#1E293B',
          700: '#1e2d4a',
          600: '#253352',
          500: '#2d3d5c',
        },
        emergency: {
          DEFAULT: '#DC2626',
          400: '#ff6b6b',
          500: '#ff3333',
          600: '#DC2626',
          700: '#b91c1c',
        },
        cyber: {
          blue: '#00D4FF',
          cyan: '#06FFF5',
          teal: '#00C9A7',
          green: '#00FF88',
          purple: '#8B5CF6',
          pink: '#EC4899',
        },
      },
      fontFamily: {
        orbitron: ['var(--font-orbitron)', 'monospace'],
        display: ['var(--font-orbitron)', 'monospace'],
        sora: ['var(--font-sora)', 'sans-serif'],
        body: ['var(--font-sora)', 'sans-serif'],
        mono: ['var(--font-jetbrains)', 'monospace'],
      },
      boxShadow: {
        cyber: '0 0 20px rgba(0, 212, 255, 0.3)',
        'cyber-lg': '0 0 40px rgba(0, 212, 255, 0.5)',
        'red-glow': '0 0 20px rgba(220, 38, 38, 0.4)',
        'green-glow': '0 0 20px rgba(0, 255, 136, 0.3)',
        glass: '0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255,255,255,0.1)',
      },
    },
  },
  plugins: [],
};
