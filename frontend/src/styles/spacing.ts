export const SPACING = {
  // Container widths
  container: {
    mobile: '100%',      // Full width - 32px padding
    tablet: '600px',
    desktop: '1200px',
    ultrawide: '1400px',
  },
  // Padding/Margin scale
  xs: '4px',
  sm: '8px',
  md: '16px',
  lg: '24px',
  xl: '32px',
  '2xl': '48px',
  '3xl': '64px',
  '4xl': '80px',
  // Section spacing
  section: {
    mobile: '24px',      // Top/bottom padding
    tablet: '32px',
    desktop: '48px',
  },
  // Component spacing
  component: {
    padding: '24px',     // Card internal padding
    gap: '16px',         // Gap between items
  },
} as const;
