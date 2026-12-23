import type { RickMessage } from "@/lib/rick/types";

/** Nombra un punto de una lista: si la lista no está, se declara. */
const REF = /(?<![\p{L}\d])(?:punto|[ií]tem|n[uú]mero|expand[ií]|desarroll[aá])\s+(?:el\s+)?(\d+)(?![\d.,]*\d)/iu;
/** «el 3» a secas: solo vale si hay una lista con ese punto y no es una fecha, una hora ni una medida. */
const BARE = /(?<![\p{L}\d])el\s+(\d+)(?![\d.,:/]*\d)(?!\s*(?:%|por\s+ciento|de\s+(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|sep?tiembre|octubre|noviembre|diciembre)))/iu;

export function anaphoraContext(userTurn: string, messages: RickMessage[]): string {
  const named = userTurn.match(REF);
  const hit = named ?? userTurn.match(BARE);
  if (!hit) return "";
  const n = Number(hit[1]);
  if (!Number.isFinite(n) || n < 1) return "";

  const last = [...messages].reverse().find((m) => numberedList(m.content).length >= n);
  if (!last) {
    return named ? `No hay referente para el punto ${n} en el hilo de este eje. No inventes la lista.` : "";
  }
  const items = numberedList(last.content);
  const item = items[n - 1];
  return `Punto ${n} del último listado numerado:\n${item}`;
}

function numberedList(text: string): string[] {
  const lines = text.split(/\n/);
  const items: string[] = [];
  for (const line of lines) {
    const m = line.trim().match(/^(?:[-*]|\d+[.)])\s+(.+)/);
    if (m) items.push(m[1].trim());
  }
  return items;
}
