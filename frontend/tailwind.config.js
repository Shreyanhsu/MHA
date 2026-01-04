/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Primary Brand Colors
        teal: {
          50: '#F0F9F9',
          100: '#E1F3F4',
          400: '#4AAFB8',
          500: '#00A9A9',  // Main teal
          600: '#008B8B',  // Darker teal (hover)
          700: '#006666',  // Darkest teal (active)
        },
        // Accent Colors
        blue: {
          500: '#4A90E2',  // Soft blue
        },
        green: {
          500: '#27AE60',  // Success green
        },
        orange: {
          500: '#E67E22',  // Warning orange
        },
        purple: {
          500: '#9B59B6',  // Category purple
        },
        // Neutral Colors (grayscale)
        gray: {
          50: '#F9FAFB',
          100: '#F3F4F6',
          200: '#E5E7EB',
          300: '#D1D5DB',
          400: '#9CA3AF',  // Muted text
          500: '#6B7280',  // Secondary text
          600: '#4B5563',
          700: '#374151',
          800: '#1F2937',  // Primary text
          900: '#111827',
        },
        // Semantic colors
        white: '#FFFFFF',
        black: '#000000',
      },
      spacing: {
        // 8px base unit scale
        xs: '4px',
        sm: '8px',
        md: '16px',
        lg: '24px',
        xl: '32px',
        '2xl': '48px',
        '3xl': '64px',
        '4xl': '80px',
      },
      fontSize: {
        xs: ['12px', { lineHeight: '1.5', fontWeight: '400' }],
        sm: ['14px', { lineHeight: '1.6', fontWeight: '400' }],
        base: ['16px', { lineHeight: '1.6', fontWeight: '400' }],
        md: ['14px', { lineHeight: '1.6', fontWeight: '400' }],
        lg: ['16px', { lineHeight: '1.6', fontWeight: '400' }],
        xl: ['18px', { lineHeight: '1.5', fontWeight: '600' }],
        '2xl': ['20px', { lineHeight: '1.4', fontWeight: '600' }],
        '3xl': ['24px', { lineHeight: '1.4', fontWeight: '600' }],
        '4xl': ['32px', { lineHeight: '1.3', fontWeight: '700' }],
        '5xl': ['36px', { lineHeight: '1.3', fontWeight: '700' }],
        '6xl': ['48px', { lineHeight: '1.3', fontWeight: '700' }],
      },
      fontFamily: {
        sans: ['Segoe UI', 'Roboto', 'Open Sans', 'sans-serif'],
      },
      borderRadius: {
        none: '0',
        sm: '6px',
        base: '8px',
        md: '10px',
        lg: '12px',
        full: '9999px',
      },
      boxShadow: {
        none: 'none',
        xs: '0 1px 2px rgba(0, 0, 0, 0.05)',
        sm: '0 2px 8px rgba(0, 0, 0, 0.08)',
        md: '0 4px 12px rgba(0, 0, 0, 0.12)',
        lg: '0 8px 20px rgba(0, 0, 0, 0.15)',
        xl: '0 12px 28px rgba(0, 0, 0, 0.20)',
      },
      transitionDuration: {
        fast: '200ms',
        normal: '300ms',
        slow: '500ms',
      },
      transitionTimingFunction: {
        standard: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
    },
  },
  plugins: [],
}
