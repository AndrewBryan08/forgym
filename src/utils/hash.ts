export async function hashKataSandi(kataSandi: string): Promise<string> {
  const data = new TextEncoder().encode(kataSandi);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
