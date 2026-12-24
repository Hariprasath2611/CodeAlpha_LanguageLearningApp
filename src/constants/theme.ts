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
  textMuted: '#64748B',
  textOnPrimary: '#FFFFFF',
  success: '#276749',
  successLight: '#E6F4EA',
  warning: '#975A16',
  warningLight: '#FEF3C7',
  error: '#C53030',
  errorLight: '#FDE8E8',
} as const;

export type AppColors = { [K in keyof typeof COLORS]: string };

export const DARK_COLORS: AppColors = {
  primary: '#3BA99C',
  primaryDark: '#5EC4B6',
  primaryLight: '#1B3A36',
  accent: '#F09D82',
  background: '#11161A',
  surface: '#1A2228',
  surfaceAlt: '#243039',
  border: '#32414D',
  textPrimary: '#F1F5F9',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  textOnPrimary: '#0B1412',
  success: '#48BB78',
  successLight: '#163526',
  warning: '#ECC94B',
  warningLight: '#3D3014',
  error: '#FC8181',
  errorLight: '#3D1A1A',
};

export const TEXT_SCALE_MULTIPLIERS = {
  small: 0.9,
  normal: 1,
  large: 1.15,
} as const;

export const MIN_TOUCH_TARGET = 44;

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

export function getThemeColors(resolvedScheme: 'light' | 'dark'): AppColors {
  return resolvedScheme === 'dark' ? DARK_COLORS : COLORS;
}
