/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#111827',
          800: '#1F2937',
          700: '#374151',
        },
        emerald: {
          DEFAULT: '#10B981',
          dark: '#059669',
        },
        latar: '#F8FAFC',
        sekunder: '#64748B',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
