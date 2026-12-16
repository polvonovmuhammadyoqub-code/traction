import { describe, it, expect } from 'vitest';
import { formatMoney } from '@/lib/utils';

describe('formatMoney', () => {
  it('formats UZS integers with space separators', () => {
    expect(formatMoney('18450000', 'UZS')).toBe('18 450 000 UZS');
  });

  it('formats USD with two decimal places', () => {
    expect(formatMoney('420.5', 'USD')).toBe('420.50 USD');
  });

  it('masks balance when hidden is true', () => {
    expect(formatMoney('18450000', 'UZS', true)).toBe('•••••• UZS');
  });

  it('handles negative amounts', () => {
    expect(formatMoney('-25000', 'UZS')).toBe('-25 000 UZS');
  });
});
