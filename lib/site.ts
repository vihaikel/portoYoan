/** Alamat lengkap untuk gambar pratinjau. domain: VERCEL_PROJECT_PRODUCTION_URL, diisi Vercel saat membangun. */
export function siteUrl(domain: string | undefined): URL {
  return new URL(domain ? `https://${domain}` : 'http://localhost:3100');
}
