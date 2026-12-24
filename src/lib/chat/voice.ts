import { speechChunks } from "@/lib/chat/speech";
import { motorVoice, type TtsKind } from "@/lib/rick/motor";

/** De quién es la voz que se oye: la del motor o la que trae el navegador. */
export type VoiceSource = "motor" | "navegador";
/** Lo que eligió el operador, por cada voz propia. Sin elegir: Grok con la suya, el resto con la del navegador. */
export type VoiceChoice = Partial<Record<TtsKind, VoiceSource>>;

/** Orden en que se busca una voz en castellano. El mismo de RICK WEB. */
export const VOICE_LANGS = ["es-AR", "es-US", "es-MX", "es-ES", "es"] as const;
/** Largo de cada tramo de la voz del navegador: con tramos largos, Chrome puede cortarse. */
export const BROWSER_CHUNK = 220;
/** Si en este tiempo no empezó a hablar, el navegador no tiene voz. */
export const VOICE_START_MS = 8000;
/** Tope de una lectura, por si el navegador no avisa que terminó. */
export const VOICE_BASE_MS = 5000;
export const VOICE_PER_CHAR_MS = 120;

/** Voces que se pueden elegir con este motor en este navegador. */
export function voiceSources(motorId: string, browser: boolean, now = Date.now()): VoiceSource[] {
  const out: VoiceSource[] = [];
  if (motorVoice(motorId, now) !== "none") out.push("motor");
  if (browser) out.push("navegador");
  return out;
}

/** La que se usa: la elegida si está, si no la que haya. null: no hay ninguna. */
export function voiceSource(motorId: string, choice: VoiceChoice, browser: boolean, now = Date.now()): VoiceSource | null {
  const all = voiceSources(motorId, browser, now);
  const kind = motorVoice(motorId, now);
  const wanted = choice[kind] ?? (kind === "xai" ? "motor" : "navegador");
  return all.includes(wanted) ? wanted : (all[0] ?? null);
}

/** Primera voz en castellano según el orden declarado. null: la decide el navegador. */
export function pickVoice<V extends { lang: string }>(voices: readonly V[]): V | null {
  for (const lang of VOICE_LANGS) {
    const hit = voices.find((v) => (v.lang || "").replace("_", "-").startsWith(lang));
    if (hit) return hit;
  }
  return null;
}

/** Saca las marcas de formato: el navegador las lee en voz alta. No toca las palabras. */
function plain(line: string): string {
  return line
    .replace(/^\s*(?:#{1,6}|>|[-*•])\s+/, "")
    .replace(/\*\*|__|`/g, "")
    .replace(/(^|[\s(«"])\*(\S(?:[^*]*\S)?)\*(?=$|[\s).,;:!?»"])/g, "$1$2")
    .trim();
}

/** Tramos para la voz del navegador: un renglón por vez, y los largos en partes. */
export function browserChunks(text: string): string[] {
  return text
    .split(/\n+/)
    .map(plain)
    .filter((line) => /[\p{L}\p{N}]/u.test(line))
    .flatMap((line) => speechChunks(line, BROWSER_CHUNK));
}
