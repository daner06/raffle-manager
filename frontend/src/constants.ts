export const defaultApiBaseUrl = 'http://localhost:8000/api';

export const apiBaseUrl =
  (import.meta.env.VITE_API_URL as string | undefined) ?? defaultApiBaseUrl;

export const apiOrigin = apiBaseUrl.replace(/\/api\/?$/, '');

/** Resolves API-relative paths (e.g. `/uploads/foo.jpg`) to absolute backend URLs. */
export const resolveMediaUrl = (url: string | null | undefined): string | undefined => {
  if (url == null || url === '') return undefined;
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('/')) return `${apiOrigin}${url}`;
  return `${apiOrigin}/${url}`;
};
