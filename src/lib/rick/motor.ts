export type MotorKind = "openai" | "anthropic";
export type TtsKind = "xai" | "openai" | "groq" | "none" | "unknown";

export type MotorPreset = {
  id: string;
  name: string;
  base: string;
  model: string;
  kind: MotorKind;
  tts: TtsKind;
  /** Motor del selector de RICK v9 PC. */
  v9?: boolean;
};

export const MOTOR_PRESETS: MotorPreset[] = [
  { id: "v9-luna", name: "Luna", base: "https://api.openai.com/v1", model: "gpt-6-luna", kind: "openai", tts: "openai", v9: true },
  { id: "v9-sol", name: "Sol", base: "https://api.openai.com/v1", model: "gpt-6.2-sol", kind: "openai", tts: "openai", v9: true },
  { id: "v9-grok", name: "Grok v9", base: "https://api.x.ai/v1", model: "grok-4-fast-non-reasoning", kind: "openai", tts: "xai", v9: true },
  { id: "v9-qwen-9b", name: "Qwen 9b", base: "https://openrouter.ai/api/v1", model: "qwen/qwen3.5-9b", kind: "openai", tts: "none", v9: true },
  { id: "v9-qwen-35b", name: "Qwen 35b", base: "https://openrouter.ai/api/v1", model: "qwen/qwen3.5-35b-a3b", kind: "openai", tts: "none", v9: true },
  { id: "xai", name: "xAI", base: "https://api.x.ai/v1", model: "grok-4.5", kind: "openai", tts: "xai" },
  { id: "openai", name: "OpenAI", base: "https://api.openai.com/v1", model: "gpt-4.1", kind: "openai", tts: "openai" },
  { id: "anthropic", name: "Anthropic", base: "https://api.anthropic.com/v1", model: "claude-sonnet-4-5", kind: "anthropic", tts: "none" },
  { id: "openrouter", name: "OpenRouter", base: "https://openrouter.ai/api/v1", model: "openrouter/auto", kind: "openai", tts: "unknown" },
  { id: "groq", name: "Groq", base: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile", kind: "openai", tts: "groq" },
  { id: "mistral", name: "Mistral", base: "https://api.mistral.ai/v1", model: "mistral-large-latest", kind: "openai", tts: "none" },
  { id: "gemini", name: "Gemini", base: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-2.5-flash", kind: "openai", tts: "none" },
  { id: "custom", name: "Custom", base: "", model: "", kind: "openai", tts: "unknown" },
];

export type MotorSaved = {
  id: string;
  key: string;
  model: string;
  base: string;
};

const PROVIDERS: Record<string, string> = {
  "api.openai.com": "OpenAI",
  "api.x.ai": "xAI",
  "openrouter.ai": "OpenRouter",
  "api.anthropic.com": "Anthropic",
  "api.groq.com": "Groq",
  "api.mistral.ai": "Mistral",
  "generativelanguage.googleapis.com": "Google",
};

function hostOf(base: string): string {
  try {
    return new URL(base).hostname.toLowerCase();
  } catch {
    return "";
  }
}

/** De quién es la clave que pide este motor. */
export function providerName(base: string): string {
  const host = hostOf(base);
  return PROVIDERS[host] ?? host;
}

export type MotorTuning = {
  /** Campos propios del modelo que se suman al pedido. */
  extra: Record<string, unknown>;
  /** false: el modelo rechaza una temperatura distinta de la suya. */
  temperature: boolean;
  timeoutMs: number;
};

const OUT_DEFAULT = 800;
const OUT_REASONING = 16000;
const TIMEOUT_DEFAULT = 28000;
const TIMEOUT_QWEN = 60000;
const TIMEOUT_REASONING = 280000;

/** Esfuerzo declarado por modelo. Mismos valores que RICK v9 PC (2026-12-02). */
const EFFORT: Record<string, string> = {
  "gpt-6-luna": "xhigh",
  "gpt-6.2-sol": "high",
};

export function motorTuning(base: string, model: string): MotorTuning {
  const host = hostOf(base);
  if (host === "api.openai.com" && /^(gpt-([5-9]|\d{2,})|o\d)/.test(model)) {
    const effort = EFFORT[model];
    return {
      extra: { max_completion_tokens: OUT_REASONING, ...(effort ? { reasoning_effort: effort } : {}) },
      temperature: false,
      timeoutMs: TIMEOUT_REASONING,
    };
  }
  if (host === "openrouter.ai" && model.startsWith("qwen/qwen3.5-")) {
    return {
      extra: { max_tokens: OUT_DEFAULT, reasoning: { effort: "none" } },
      temperature: true,
      timeoutMs: TIMEOUT_QWEN,
    };
  }
  return { extra: { max_tokens: OUT_DEFAULT }, temperature: true, timeoutMs: TIMEOUT_DEFAULT };
}

const STORAGE = "rick-motor-v1";
const KEYS = "rick-motor-keys-v1";
const LEGACY = "rick-xai-owner-key";

export function isKeyShape(value: string): boolean {
  const t = value.trim();
  if (t.length < 16 || t.length > 400) return false;
  if (/\s/.test(t)) return false;
  return true;
}

export function presetById(id: string): MotorPreset | undefined {
  return MOTOR_PRESETS.find((p) => p.id === id);
}

export function readMotor(): MotorSaved | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MotorSaved>;
      if (parsed.key && isKeyShape(parsed.key) && parsed.model) {
        return {
          id: parsed.id || "custom",
          key: parsed.key.trim(),
          model: String(parsed.model).slice(0, 80),
          base: String(parsed.base ?? ""),
        };
      }
    }
    const legacy = localStorage.getItem(LEGACY)?.trim() ?? "";
    if (legacy && isKeyShape(legacy)) {
      const xai = presetById("xai")!;
      return { id: "xai", key: legacy, model: xai.model, base: xai.base };
    }
  } catch {
    /* ignore */
  }
  return null;
}

function readKeys(): Record<string, string> {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEYS) ?? "{}") as unknown;
    return parsed && typeof parsed === "object" ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function savedBase(m: MotorSaved): string {
  return m.id === "custom" ? m.base : (presetById(m.id)?.base ?? m.base);
}

/** Clave guardada para el proveedor de esa dirección. Nunca la de otro. */
export function keyForBase(base: string): string {
  if (typeof window === "undefined") return "";
  const host = hostOf(base);
  if (!host) return "";
  const stored = readKeys()[host];
  if (typeof stored === "string" && isKeyShape(stored)) return stored.trim();
  const m = readMotor();
  return m && hostOf(savedBase(m)) === host ? m.key : "";
}

export function writeMotor(saved: MotorSaved): boolean {
  if (!isKeyShape(saved.key) || !saved.model.trim()) return false;
  const keys = readKeys();
  const prev = readMotor();
  if (prev) {
    const prevHost = hostOf(savedBase(prev));
    if (prevHost && !keys[prevHost]) keys[prevHost] = prev.key;
  }
  const host = hostOf(savedBase(saved));
  if (host) keys[host] = saved.key.trim();
  localStorage.setItem(KEYS, JSON.stringify(keys));
  localStorage.setItem(
    STORAGE,
    JSON.stringify({
      id: saved.id,
      key: saved.key.trim(),
      model: saved.model.trim().slice(0, 80),
      base: saved.base.trim(),
    }),
  );
  try {
    localStorage.removeItem(LEGACY);
  } catch {
    /* ignore */
  }
  return true;
}

export function hasMotor(): boolean {
  return Boolean(readMotor()?.key);
}

export function motorHasVoice(id?: string): boolean {
  const engine = id || readMotor()?.id || "";
  const p = presetById(engine);
  return Boolean(p && (p.tts === "xai" || p.tts === "openai" || p.tts === "groq"));
}

export function motorCapLabel(id: string): string {
  const p = presetById(id);
  if (!p) return "chat";
  if (p.tts === "unknown") return "chat · voz ?";
  return motorHasVoice(id) ? "chat · voz" : "chat";
}

export function motorHeaders(): HeadersInit {
  const m = readMotor();
  if (!m) return {};
  const h: Record<string, string> = {
    "X-Rick-Key": m.key,
    "X-Rick-Engine": m.id,
    "X-Rick-Model": m.model,
  };
  if (m.id === "custom" && m.base) h["X-Rick-Base"] = m.base;
  return h;
}

/** @deprecated alias — has a key in this browser */
export function readOwnerKey(): string {
  return readMotor()?.key ?? "";
}

export function ownerKeyHeaders(): HeadersInit {
  return motorHeaders();
}
