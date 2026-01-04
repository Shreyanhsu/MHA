export const COLORS = {
  // Primary
  primary: {
    light: '#E1F3F4',   // teal-100
    main: '#00A9A9',    // teal-500
    dark: '#008B8B',    // teal-600
    darker: '#006666',  // teal-700
  },
  // Accents
  secondary: {
    blue: '#4A90E2',
    green: '#27AE60',
    orange: '#E67E22',
    purple: '#9B59B6',
  },
  // Neutrals
  neutral: {
    white: '#FFFFFF',
    gray: {
      50: '#F9FAFB',
      100: '#F3F4F6',
      200: '#E5E7EB',
      300: '#D1D5DB',
      400: '#9CA3AF',
      500: '#6B7280',
      600: '#4B5563',
      700: '#374151',
      800: '#1F2937',
      900: '#111827',
    },
  },
  // Status
  status: {
    success: '#27AE60',
    warning: '#E67E22',
    error: '#DC2626',
    info: '#3B82F6',
  },
} as const;
