import { colors } from '../theme';
import type { DealStatus } from '../types';

/** Compact INR formatting: ₹1.2Cr, ₹3.4L, ₹12,000. */
export function formatINR(value?: number | null, opts: { compact?: boolean } = {}): string {
  const n = Number(value || 0);
  if (opts.compact !== false) {
    const abs = Math.abs(n);
    if (abs >= 1e7) return `₹${(n / 1e7).toFixed(2).replace(/\.00$/, '')}Cr`;
    if (abs >= 1e5) return `₹${(n / 1e5).toFixed(2).replace(/\.00$/, '')}L`;
    if (abs >= 1e3) return `₹${(n / 1e3).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return `₹${n.toLocaleString('en-IN')}`;
}

export function formatINRFull(value?: number | null): string {
  return `₹${Number(value || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateShort(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export function initials(name?: string | null): string {
  if (!name) return 'U';
  return name
    .trim()
    .split(/\s+/)
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export interface StatusStyle {
  label: string;
  fg: string;
  bg: string;
}

export function dealStatusStyle(status: DealStatus | string): StatusStyle {
  switch (status) {
    case 'win':
      return { label: 'Win', fg: colors.win, bg: colors.winSoft };
    case 'lose':
      return { label: 'Lose', fg: colors.lose, bg: colors.loseSoft };
    case 'pending':
    default:
      return { label: 'Pending', fg: colors.pending, bg: colors.pendingSoft };
  }
}

/** Basic email format check — matches the kind of address the backend's EmailStr accepts. */
export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function locationLabel(loc?: {
  area?: string | null;
  city?: string | null;
  state?: string | null;
} | null): string {
  if (!loc) return '';
  return [loc.area, loc.city, loc.state].filter(Boolean).join(', ');
}
