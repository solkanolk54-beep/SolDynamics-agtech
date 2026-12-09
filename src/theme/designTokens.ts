export const DESIGN_TOKENS = {
  colors: {
    brandForest: '#0F3D2E',
    brandEmerald: '#1B7A4B',
    accentAmber: '#D9822B',
    accentAmberInk: '#9A5B1A',
    canvas: '#F7F9F8',
    surface: '#FFFFFF',
    surfaceSubtle: '#EEF3F0',
    ink: '#0F172A',
    mutedInk: '#475569',
    border: '#E2E8F0',
    borderStrong: '#CBD5E1',
  },
  spacing: {
    containerMaxWidth: '1240px',
    sectionY: 'py-14 lg:py-20',
    cardPadding: 'p-6 sm:p-8',
    tapTargetMinHeight: '44px',
  },
  radii: {
    sm: '0.5rem',
    md: '0.75rem',
    lg: '1rem',
  },
  typography: {
    displayFont: '"Outfit", "Cairo", sans-serif',
    bodyFont: '"Plus Jakarta Sans", "Cairo", sans-serif',
    monoFont: '"JetBrains Mono", monospace',
    arabicFont: '"Cairo", "Plus Jakarta Sans", sans-serif',
  },
  motion: {
    cardTransition: 'transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
  },
} as const;

export function getDirectionalProps(language: 'en' | 'fr' | 'ar'): {
  dir: 'ltr' | 'rtl';
  locale: string;
} {
  if (language === 'ar') return { dir: 'rtl', locale: 'ar-DZ' };
  if (language === 'fr') return { dir: 'ltr', locale: 'fr-FR' };
  return { dir: 'ltr', locale: 'en-US' };
}
