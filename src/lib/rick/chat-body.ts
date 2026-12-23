import { motorTuning, type MotorKind } from "@/lib/rick/motor";

type Turn = { role: "user" | "assistant"; content: string };

/** Cuerpo del pedido al motor. Puro: el banco lo mira sin llamar a nadie. */
export function chatBody(
  motor: { engine?: string; base: string; model: string; kind: MotorKind },
  input: { system: string; messages: Turn[]; temperature: number },
): Record<string, unknown> {
  const tuning = motorTuning(motor);
  const common = {
    model: motor.model,
    stream: true,
    ...(tuning.temperature ? { temperature: input.temperature } : {}),
    ...tuning.extra,
  };
  if (motor.kind === "anthropic") return { ...common, system: input.system, messages: input.messages };
  return { ...common, messages: [{ role: "system", content: input.system }, ...input.messages] };
}

/** Texto de un fragmento. Mistral manda listas mientras razona: solo cuenta lo que es texto. */
export function deltaText(content: unknown): string | undefined {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return undefined;
  const text = content
    .map((c: { type?: string; text?: unknown }) => (c?.type === "text" && typeof c.text === "string" ? c.text : ""))
    .join("");
  return text || undefined;
}
