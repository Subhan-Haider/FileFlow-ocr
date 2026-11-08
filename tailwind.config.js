/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#EFF7F1',
          100: '#D6EFE0',
          200: '#B0E0C5',
          300: '#7EC9A2',
          400: '#46AE7F',
          500: '#16865B', // Primary green
          600: '#10553B', // Dark green
          700: '#0C432E',
          800: '#083222',
          900: '#052217',
          950: '#02120C',
        },
        surface: {
          bg: '#F7F9F8',
          card: '#FFFFFF',
          text: '#172B25',
          secondary: '#6B7771',
          border: '#E4EBE6',
          subtle: '#EFF7F1',
          error: '#C63D3D',
          warning: '#A66A12',
          // Dark mode surfaces
          darkBg: '#0D1411',
          darkCard: '#131D19',
          darkBorder: '#1E2D27',
          darkText: '#F0F5F2',
          darkSecondary: '#8CA095',
          darkSubtle: '#162E22',
          darkError: '#E05353',
          darkWarning: '#C4831D',
        },
      },
      borderRadius: {
        card: '16px',
        cardLg: '20px',
        btn: '10px',
        sm: '8px',
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 2px 8px -2px rgba(22, 134, 91, 0.05), 0 1px 4px -1px rgba(0, 0, 0, 0.04)',
        card: '0 4px 16px -4px rgba(23, 43, 37, 0.06), 0 2px 6px -2px rgba(23, 43, 37, 0.04)',
        elevated: '0 12px 32px -8px rgba(23, 43, 37, 0.12), 0 4px 12px -2px rgba(23, 43, 37, 0.06)',
      },
      transitionDuration: {
        DEFAULT: '150ms',
      },
      animation: {
        'fade-in': 'fadeIn 0.18s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(3px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
