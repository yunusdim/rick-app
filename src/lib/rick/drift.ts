import { tokens, overlap } from "@/lib/rick/tokens";
import type { DriftResult, RickMessage } from "@/lib/rick/types";

/** El hilo que mide la deriva: lo que salió, desde el último /drift en este eje. */
export function driftThread(messages: RickMessage[], since = -1): RickMessage[] {
  return messages.filter((m) => m.admitted !== false && m.createdAt > since);
}

/** Los tres turnos últimos y los tres anteriores. Un turno es tu mensaje y la respuesta que tuvo. */
export function driftBlocks(userTurn: string, messages: RickMessage[]): { count: number; last: string; prev: string } {
  const turns: string[] = [];
  for (const m of messages) {
    if (m.role === "user") turns.push(m.content);
    else if (turns.length) turns[turns.length - 1] += `\n${m.content}`;
  }
  turns.push(userTurn);
  return { count: turns.length, last: turns.slice(-3).join(" "), prev: turns.slice(-6, -3).join(" ") };
}

export function computeDrift(userTurn: string, messages: RickMessage[]): DriftResult {
  const { count, last, prev } = driftBlocks(userTurn, messages);
  const content = tokens(userTurn).size;
  const density = Math.min(1, content / 24);

  if (count < 6 || content < 4 || tokens(last).size < 4 || tokens(prev).size < 4) {
    return {
      risk: "LOW",
      type: "observe",
      reason: "muestra insuficiente",
      continuity: 0,
      density,
      abstain: true,
    };
  }

  const continuity = overlap(last, prev);
  if (continuity < 0.1) {
    return {
      risk: "CRITICAL",
      type: "ruptura",
      reason: `continuidad ${continuity.toFixed(2)}`,
      continuity,
      density,
      abstain: false,
    };
  }
  if (continuity < 0.2) {
    return {
      risk: "HIGH",
      type: "salto",
      reason: `continuidad ${continuity.toFixed(2)}`,
      continuity,
      density,
      abstain: false,
    };
  }
  if (continuity < 0.35) {
    return {
      risk: "MEDIUM",
      type: "desvio",
      reason: `continuidad ${continuity.toFixed(2)}`,
      continuity,
      density,
      abstain: false,
    };
  }
  return {
    risk: "LOW",
    type: "continuo",
    reason: `continuidad ${continuity.toFixed(2)}`,
    continuity,
    density,
    abstain: false,
  };
}
