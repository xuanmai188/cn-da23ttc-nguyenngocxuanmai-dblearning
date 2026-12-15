const API_ORIGIN = import.meta.env.VITE_API_ORIGIN || 'http://localhost:8000';

export const resolveStaticUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `${API_ORIGIN}${url}`;
};

export const parseUtcDate = (isoStr) => {
  if (!isoStr) return new Date();
  const s = String(isoStr);
  return new Date(s.endsWith('Z') || s.includes('+') ? s : `${s}Z`);
};
