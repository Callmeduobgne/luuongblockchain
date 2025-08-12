/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Dark theme colors
        dark: {
          50: '#1a1a1a',
          100: '#0d1117',
          200: '#161b22',
          300: '#21262d',
          400: '#30363d',
          500: '#484f58',
          600: '#6e7681',
          700: '#8b949e',
          800: '#b1bac4',
          900: '#f0f6fc',
        },
        // Gold theme colors
        gold: {
          50: '#fffdf7',
          100: '#fffbeb',
          200: '#fef3c7',
          300: '#fde68a',
          400: '#fcd34d',
          500: '#fbbf24',
          600: '#f59e0b',
          700: '#d97706',
          800: '#b45309',
          900: '#92400e',
        },
        primary: {
          DEFAULT: '#fbbf24',
          dark: '#d97706',
        }
      },
      animation: {
        'glow': 'glow 2s ease-in-out infinite alternate',
        'pulse-gold': 'pulse-gold 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'shimmer': 'shimmer 3s linear infinite',
        'float': 'float 3s ease-in-out infinite',
      },
      keyframes: {
        glow: {
          '0%': {
            boxShadow: '0 0 5px #fbbf24, 0 0 10px #fbbf24, 0 0 15px #fbbf24',
          },
          '100%': {
            boxShadow: '0 0 10px #fbbf24, 0 0 20px #fbbf24, 0 0 30px #fbbf24',
          }
        },
        'pulse-gold': {
          '0%, 100%': {
            opacity: 1,
            boxShadow: '0 0 0 0 rgba(251, 191, 36, 0.7)',
          },
          '50%': {
            opacity: 0.5,
            boxShadow: '0 0 0 10px rgba(251, 191, 36, 0)',
          },
        },
        shimmer: {
          '0%': {
            backgroundPosition: '-200% 0',
          },
          '100%': {
            backgroundPosition: '200% 0',
          },
        },
        float: {
          '0%, 100%': {
            transform: 'translateY(0px)',
          },
          '50%': {
            transform: 'translateY(-10px)',
          },
        },
      },
      backgroundImage: {
        'gradient-gold': 'linear-gradient(135deg, #fbbf24 0%, #f59e0b 50%, #d97706 100%)',
        'shimmer-gold': 'linear-gradient(90deg, transparent, rgba(251, 191, 36, 0.4), transparent)',
      }
    },
  },
  plugins: [],
}
