export const COLORS = {
  bg: '#FFFFFF',
  subtle: '#F8FAFC',
  mutedBg: '#F1F5F9',
  brand: '#F97316',
  brandDark: '#EA580C',
  brandSoft: '#FFF7ED',
  brandBorder: '#FED7AA',
  ink: '#0F172A',
  inkSecondary: '#334155',
  inkMuted: '#64748B',
  border: '#E2E8F0',
  success: '#10B981',
  successSoft: '#ECFDF5',
  danger: '#EF4444',
  dangerSoft: '#FEF2F2',
  warning: '#F59E0B',
  warningSoft: '#FFFBEB',
  info: '#3B82F6',
  infoSoft: '#EFF6FF',
};

export function money(amount, currency = 'NGN') {
  const n = Number(amount || 0);
  const sym = currency === 'USD' ? '$' : currency === 'GBP' ? '£' : '₦';
  return `${sym}${n.toLocaleString('en-US')}`;
}
