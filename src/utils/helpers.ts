/**
 * Helper utility functions
 */

import { format, parseISO } from 'date-fns';

export const formatCurrency = (amount: number, currency: string = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
  }).format(amount || 0);
};

export const formatDate = (date: string | Date): string => {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, 'MMM dd, yyyy');
  } catch (error) {
    return date.toString();
  }
};

export const formatTime = (date: string | Date): string => {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, 'hh:mm a');
  } catch (error) {
    return date.toString();
  }
};

export const formatDateTime = (date: string | Date): string => {
  try {
    const dateObj = typeof date === 'string' ? parseISO(date) : date;
    return format(dateObj, 'MMM dd, yyyy hh:mm a');
  } catch (error) {
    return date.toString();
  }
};

export const formatPercentage = (value: number): string => {
  return `${value.toFixed(1)}%`;
};

export const getInitials = (name: string): string => {
  if (!name) return 'U';
  const parts = name.trim().split(' ');
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

export const truncateText = (text: string, maxLength: number): string => {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};

export const capitalizeFirst = (text: string): string => {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
};

/**
 * Parse payment/record dates from API (ISO, native Date, or common non-ISO strings).
 * `parseISO` alone fails for many legacy values, which made filters show zero rows.
 */
export const parseFlexibleDate = (
  date: string | Date | null | undefined
): Date | null => {
  if (date == null || date === '') return null;
  if (date instanceof Date) {
    return isNaN(date.getTime()) ? null : date;
  }
  const s = String(date).trim();
  if (!s) return null;

  let d = parseISO(s);
  if (!isNaN(d.getTime())) return d;

  d = new Date(s);
  if (!isNaN(d.getTime())) return d;

  // DD/MM/YYYY or MM/DD/YYYY with slashes or dashes (unambiguous when a part > 12)
  const parts = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/);
  if (parts) {
    const a = parseInt(parts[1], 10);
    const b = parseInt(parts[2], 10);
    let y = parseInt(parts[3], 10);
    if (y < 100) y += 2000;
    if (a > 12) {
      d = new Date(y, b - 1, a);
    } else if (b > 12) {
      d = new Date(y, a - 1, b);
    } else {
      // Ambiguous: assume day/month (common in Ghana / Commonwealth)
      d = new Date(y, b - 1, a);
    }
    if (!isNaN(d.getTime())) return d;
  }

  return null;
};

/**
 * Check if a date falls within a date range
 */
export const isDateInRange = (
  date: string | Date | null | undefined,
  startDate: Date | null,
  endDate: Date | null
): boolean => {
  if (!date) return false;
  if (!startDate || !endDate) return true; // If no range specified, include all dates

  try {
    const dateObj = typeof date === 'string' || date instanceof Date
      ? parseFlexibleDate(date)
      : null;
    if (!dateObj || isNaN(dateObj.getTime())) return false;
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(endDate);
    end.setHours(23, 59, 59, 999);

    return dateObj >= start && dateObj <= end;
  } catch (error) {
    return false;
  }
};
