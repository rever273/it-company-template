const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Prefix an internal path with the deploy base. `url('/work/')` */
export function url(path: string): string {
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}
