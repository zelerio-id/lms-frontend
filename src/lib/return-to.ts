/**
 * Where to go after signing in. The sign-in page carries the page the user
 * wanted as `?redirect=`; only paths inside this app are honoured, so a
 * crafted link cannot send a fresh session to another site.
 */
export function returnTo(value: unknown): string {
  if (typeof value !== 'string') return '/';
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/';
  const authPages = ['/sign-in', '/accept-invitation', '/forgot-password', '/reset-password'];
  if (authPages.some((page) => value.startsWith(page))) return '/';
  return value;
}
