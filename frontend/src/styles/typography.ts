export const TYPOGRAPHY = {
  // Heading styles (export as className strings)
  h1: 'text-6xl font-bold leading-tight',      // 48px, 700
  h2: 'text-3xl font-semibold leading-snug',   // 32px, 600
  h3: 'text-2xl font-semibold leading-snug',   // 24px, 600
  h4: 'text-xl font-semibold leading-normal',  // 18px, 600
  // Body styles
  bodyLarge: 'text-base font-normal leading-relaxed',    // 16px
  body: 'text-sm font-normal leading-relaxed',           // 14px
  small: 'text-xs font-normal leading-normal',           // 12px
  // Button text
  button: 'text-sm font-semibold leading-normal',        // 14px, 600
  // Links
  link: 'text-sm font-normal leading-relaxed',           // 14px
} as const;
