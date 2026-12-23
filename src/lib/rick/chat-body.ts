import { motorTuning } from "@/lib/rick/motor";

type Turn = { role: "user" | "assistant"; content: string };

/** Cuerpo de /chat/completions. Puro: el banco lo mira sin llamar a nadie. */
export function chatBody(
  motor: { base: string; model: string },
  input: { system: string; messages: Turn[]; temperature: number },
): Record<string, unknown> {
  const tuning = motorTuning(motor.base, motor.model);
  return {
    model: motor.model,
    stream: true,
    ...(tuning.temperature ? { temperature: input.temperature } : {}),
    ...tuning.extra,
    messages: [{ role: "system", content: input.system }, ...input.messages],
  };
}
