import { API_CONFIG } from './constants';

/** Thumbnail served by API (same as Shared Admin `studentPhotoUrl.js`). */
export function getStudentThumbnailUrl(student: { image?: string } | null | undefined): string | null {
  const img = student?.image;
  if (img == null || String(img).trim() === '') return null;
  const s = String(img).trim();
  if (/^https?:\/\//i.test(s)) return s;
  const name = s.replace(/^\/+/, '');
  return `${API_CONFIG.BASE_URL.replace(/\/$/, '')}/routes/thumbnail/${encodeURIComponent(name)}`;
}

export function getStudentFullImageUrl(student: { image?: string } | null | undefined): string | null {
  const img = student?.image;
  if (img == null || String(img).trim() === '') return null;
  const s = String(img).trim();
  if (/^https?:\/\//i.test(s)) return s;
  const name = s.replace(/^\/+/, '');
  return `${API_CONFIG.BASE_URL.replace(/\/$/, '')}/routes/uploads/${encodeURIComponent(name)}`;
}
