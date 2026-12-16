/**
 * Path yang boleh diakses tanpa login (Executive View, READ ONLY).
 * Daftar ini sengaja eksplisit; semua path lain tetap memerlukan sesi sekretaris.
 * Dipakai oleh proxy (runtime edge): jangan impor modul Node di sini.
 */
const PUBLIC_PREFIXES = ["/executive", "/api/executive"];
const PUBLIC_EXACT = ["/offline"];

export function isPublicPath(pathname: string): boolean {
  if (PUBLIC_EXACT.includes(pathname)) return true;
  return PUBLIC_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );
}
