/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Lexend', 'Inter', 'sans-serif'],
      },
      colors: {
        brand: {
          50:  'hsl(158, 60%, 96%)',
          100: 'hsl(158, 55%, 90%)',
          200: 'hsl(158, 50%, 78%)',
          300: 'hsl(158, 48%, 64%)',
          400: 'hsl(158, 46%, 50%)',
          500: 'hsl(158, 55%, 40%)',
          600: 'hsl(158, 60%, 32%)',
          700: 'hsl(158, 62%, 26%)',
          800: 'hsl(158, 64%, 20%)',
          900: 'hsl(158, 66%, 14%)',
        },
        warm: {
          50:  'hsl(36, 100%, 97%)',
          100: 'hsl(36, 90%, 92%)',
          200: 'hsl(36, 85%, 82%)',
          300: 'hsl(36, 80%, 68%)',
          400: 'hsl(36, 78%, 56%)',
          500: 'hsl(36, 82%, 46%)',
        },
        slate: {
          850: 'hsl(220, 25%, 14%)',
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
    },
  },
  plugins: [],
};
