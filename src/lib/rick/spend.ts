import { contentHash } from "@/lib/rick/hash";

/** Cada uno gasta con su clave: el tope es por clave. El de dirección solo frena abuso. */
export const SPEND_WINDOW_MS = 10 * 60 * 1000;
export const SPEND_KEY_MAX = 60;
export const SPEND_IP_MAX = 240;
const SWEEP_AT = 2000;

/** Contador de pedidos. La clave no se guarda: se cuenta por su huella. */
export function spendMeter() {
  const hits = new Map<string, number[]>();
  const recent = (id: string, now: number) => (hits.get(id) ?? []).filter((t) => now - t < SPEND_WINDOW_MS);

  return (who: { ip: string; key: string }, kind: "chat" | "speak", now = Date.now()): boolean => {
    if (hits.size > SWEEP_AT) {
      for (const id of [...hits.keys()]) if (!recent(id, now).length) hits.delete(id);
    }
    const byKey = `${kind}:k:${contentHash(who.key)}`;
    const byIp = `${kind}:ip:${who.ip}`;
    const k = recent(byKey, now);
    const i = recent(byIp, now);
    if (k.length >= SPEND_KEY_MAX || i.length >= SPEND_IP_MAX) return false;
    hits.set(byKey, [...k, now]);
    hits.set(byIp, [...i, now]);
    return true;
  };
}
