/** Lo que el servidor acepta leer por pedido. */
export const SPEECH_CHUNK = 900;

/** Parte un texto largo para leerlo entero: corta en punto, si no en espacio. */
export function speechChunks(text: string, max = SPEECH_CHUNK): string[] {
  const out: string[] = [];
  let rest = text.replace(/\s+/g, " ").trim();
  while (rest.length > max) {
    const head = rest.slice(0, max);
    const stop = Math.max(head.lastIndexOf(". "), head.lastIndexOf("? "), head.lastIndexOf("! "));
    const space = head.lastIndexOf(" ");
    const cut = stop > max / 3 ? stop + 1 : space > 0 ? space : max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) out.push(rest);
  return out;
}
