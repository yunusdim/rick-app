function plain(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

export function tokens(text: string): Set<string> {
  return new Set(plain(text).match(/[a-z0-9]{3,}/g) ?? []);
}

export function overlap(a: string, b: string): number {
  const A = tokens(a);
  const B = tokens(b);
  if (A.size === 0 || B.size === 0) return 0;
  let n = 0;
  for (const t of A) if (B.has(t)) n += 1;
  return n / Math.min(A.size, B.size);
}

/**
 * Cuánto se parecen dos textos enteros: palabras en común sobre el que tiene más.
 * Da 1 solo si dicen lo mismo; que uno contenga al otro no alcanza.
 */
export function sameness(a: string, b: string): number {
  const A = new Set(plain(a).match(/[a-z0-9]+/g) ?? []);
  const B = new Set(plain(b).match(/[a-z0-9]+/g) ?? []);
  if (A.size === 0 || B.size === 0) return 0;
  let n = 0;
  for (const t of A) if (B.has(t)) n += 1;
  return n / Math.max(A.size, B.size);
}

/** Conserva el final del texto, en renglones enteros. */
export function tailLines(text: string, max: number): { text: string; cut: boolean } {
  if (text.length <= max) return { text, cut: false };
  const tail = text.slice(-max);
  const nl = tail.indexOf("\n");
  return { text: nl < 0 ? tail : tail.slice(nl + 1), cut: true };
}

export function clip(text: string, max: number) {
  const t = text.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1).trim()}…`;
}
