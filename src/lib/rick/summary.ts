import { contradictionScore } from "@/lib/rick/contradiction";
import { tailLines } from "@/lib/rick/tokens";
import { CANON_WARN, SUMMARY_KEEP, SESSION_WINDOW, type RickMessage } from "@/lib/rick/types";

const CANDIDATE_MAX = 2400;
const STORED_MAX = 3500;

export type SummaryState = {
  text: string;
  cursor: string;
};

export function maybeSummarize(input: {
  messages: RickMessage[];
  previous: string;
  cursor?: string;
  canonText: string;
}): { summary: string; cursor: string; rejected: boolean; reason: string } {
  const live = input.messages.filter((m) => m.admitted !== false);
  if (live.length <= SESSION_WINDOW) {
    return { summary: input.previous, cursor: input.cursor ?? "", rejected: false, reason: "ventana viva" };
  }
  const cursorIdx = input.cursor ? live.findIndex((m) => m.id === input.cursor) : -1;
  const start = cursorIdx + 1;
  const end = live.length - SUMMARY_KEEP;
  if (end <= start) {
    return { summary: input.previous, cursor: input.cursor ?? "", rejected: false, reason: "idempotente" };
  }
  // Solo mensajes enteros hasta el techo. Los que no entran esperan: la frontera no los pasa.
  const interval: RickMessage[] = [];
  let candidate = "";
  for (const m of live.slice(start, end)) {
    const line = `${m.role === "user" ? "Operador" : "Sistema"}: ${m.content.replace(/\s+/g, " ").slice(0, 280)}`;
    const next = candidate ? `${candidate}\n${line}` : line;
    if (interval.length && next.length > CANDIDATE_MAX) break;
    candidate = next;
    interval.push(m);
  }

  if (!candidate.trim()) {
    return { summary: input.previous, cursor: input.cursor ?? "", rejected: false, reason: "vacío" };
  }

  const { score } = contradictionScore(candidate, input.canonText);
  if (score >= CANON_WARN) {
    return {
      summary: input.previous,
      cursor: input.cursor ?? "",
      rejected: true,
      reason: `léxico ${score.toFixed(2)} — frontera no avanza`,
    };
  }
  const next = input.previous ? tailLines(`${input.previous}\n${candidate}`, STORED_MAX).text : candidate;
  return {
    summary: next,
    cursor: interval[interval.length - 1]?.id ?? input.cursor ?? "",
    rejected: false,
    reason: "extractivo admitido (sin juez-LLM)",
  };
}
