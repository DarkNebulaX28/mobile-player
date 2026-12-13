export const COLORS = {
  bgVoid: '#050710',
  bgSurface: 'rgba(11, 15, 28, 0.88)',
  bgElevated: 'rgba(16, 22, 42, 0.94)',
  bgInset: 'rgba(4, 6, 14, 0.85)',
  cyan: '#00F2FE',
  cyanSoft: 'rgba(0, 242, 254, 0.14)',
  cyanBorder: 'rgba(0, 242, 254, 0.3)',
  purple: '#A855F7',
  purpleSoft: 'rgba(168, 85, 247, 0.14)',
  purpleBorder: 'rgba(168, 85, 247, 0.35)',
  success: '#10B981',
  successSoft: 'rgba(16, 185, 129, 0.14)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.14)',
  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.14)',
  textPrimary: '#FFFFFF',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  borderSubtle: 'rgba(255, 255, 255, 0.1)',
} as const;

export const FONTS = {
  regular: 'PlusJakartaSans_400Regular',
  semiBold: 'PlusJakartaSans_600SemiBold',
  interfaceBold: 'PlusJakartaSans_700Bold',
  bold: 'Orbitron_700Bold',
  extraBold: 'Orbitron_800ExtraBold',
  black: 'Orbitron_900Black',
} as const;

export const NEBULAX_PALETTE: { name: string; hex: string }[] = [
  { name: 'Rojo', hex: '#FF4D4F' },
  { name: 'Azul', hex: '#3B82F6' },
  { name: 'Verde', hex: '#10B981' },
  { name: 'Amarillo', hex: '#FACC15' },
  { name: 'Morado', hex: '#A855F7' },
  { name: 'Naranja', hex: '#F97316' },
];

export const getInitials = (name: string): string => {
  const chars = Array.from(name.trim());
  return chars.slice(0, 2).join('').toUpperCase() || '?';
};

export const cleanMentalTip = (tip?: string | null): string | null => {
  if (!tip) return null;
  const trimmed = tip.replace(/^💡\s*/, '').trim();
  return trimmed.length > 0 ? trimmed : null;
};

export const sanitizeUsername = (raw: string): string => {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trimStart()
    .slice(0, 12);
};

export const sanitizePin = (raw: string): string => {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4);
};
