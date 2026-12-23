import { enforceMemoryUsage, type EnforcerDecision } from "@/lib/rick/enforcer";

export type TransportStop = "end_turn" | "max_tokens" | "error" | "abort" | "empty" | "unknown";

export type Admission =
  | { status: "admitted"; text: string; stop: TransportStop; enforcer: EnforcerDecision; reason: string }
  | { status: "rejected"; text: string; stop: TransportStop; reason: string };

/** Cómo terminó lo que llegó. Sin cierre declarado no se supone un final. */
export function finalStop(stop: TransportStop, text: string): TransportStop {
  return stop === "unknown" && !text.trim() ? "empty" : stop;
}

const STOP_TEXT: Partial<Record<TransportStop, string>> = {
  unknown: "la respuesta se cortó sin cierre",
  max_tokens: "la respuesta llegó al tope y quedó cortada",
};

const VALID_STOP: TransportStop[] = ["end_turn"];

export function admitReply(input: {
  text: string;
  stop: TransportStop;
  userTurn: string;
  lastAssistant: string;
}): Admission {
  const text = input.text;
  if (!VALID_STOP.includes(input.stop)) {
    return {
      status: "rejected",
      text,
      stop: input.stop,
      reason: STOP_TEXT[input.stop] ?? `terminación ${input.stop} — no admitida`,
    };
  }
  const enf = enforceMemoryUsage({
    userTurn: input.userTurn,
    reply: text,
    lastAssistant: input.lastAssistant,
  });
  if (enf.decision === "BLOCK") {
    return { status: "rejected", text, stop: input.stop, reason: `enforcer ${enf.reason}` };
  }
  return {
    status: "admitted",
    text,
    stop: input.stop,
    enforcer: enf.decision,
    reason: enf.reason,
  };
}
