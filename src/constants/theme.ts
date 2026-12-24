export const COLORS = {
  primary: '#1E6F5C',
  primaryDark: '#145244',
  primaryLight: '#E8F5F1',
  accent: '#E07A5F',
  background: '#F7F8FA',
  surface: '#FFFFFF',
  surfaceAlt: '#F0F2F5',
  border: '#DFE3E8',
  textPrimary: '#1A202C',
  textSecondary: '#4A5568',
  textMuted: '#718096',
  textOnPrimary: '#FFFFFF',
  success: '#2F855A',
  successLight: '#E6F4EA',
  warning: '#B7791F',
  warningLight: '#FEF3C7',
  error: '#C53030',
  errorLight: '#FDE8E8',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const RADII = {
  sm: 6,
  md: 10,
  lg: 14,
  pill: 999,
} as const;

export const TYPOGRAPHY = {
  title: {
    fontSize: 24,
    fontWeight: '700' as const,
    lineHeight: 30,
  },
  subtitle: {
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 22,
  },
  body: {
    fontSize: 15,
    fontWeight: '400' as const,
    lineHeight: 22,
  },
  caption: {
    fontSize: 13,
    fontWeight: '400' as const,
    lineHeight: 18,
  },
  label: {
    fontSize: 12,
    fontWeight: '600' as const,
    lineHeight: 16,
  },
} as const;
