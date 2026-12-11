export function cleanName(s: unknown): string {
  return String(s ?? '').replace(/\s+/g, ' ').trim().toUpperCase();
}
