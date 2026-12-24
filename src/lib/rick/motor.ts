export type MotorKind = "openai" | "anthropic";
/** Voz propia del motor. Sin voz propia se escucha con la del navegador. */
export type TtsKind = "xai" | "openai" | "none";
export type MotorGroup = "OpenAI" | "xAI" | "Anthropic" | "Qwen" | "Otros";

export type MotorPreset = {
  id: string;
  name: string;
  base: string;
  model: string;
  kind: MotorKind;
  tts: TtsKind;
  /** Grupo en la ventana. Sin grupo: preset viejo, no se ofrece pero sigue resolviendo. */
  group?: MotorGroup;
  /** Nombre del motor en el selector de RICK v9 PC. */
  v9?: string;
  /** Esfuerzo de razonamiento declarado. */
  effort?: string;
  /** Modo flex de OpenAI: más barato y más lento. */
  flex?: boolean;
};

const OPENAI = { base: "https://api.openai.com/v1", kind: "openai", tts: "openai", group: "OpenAI" } as const;
const XAI = { base: "https://api.x.ai/v1", kind: "openai", tts: "xai", group: "xAI" } as const;
const ANTHROPIC = { base: "https://api.anthropic.com/v1", kind: "anthropic", tts: "none", group: "Anthropic" } as const;
const QWEN = { base: "https://openrouter.ai/api/v1", kind: "openai", tts: "none", group: "Qwen", effort: "none" } as const;

/**
 * Los 14 motores del selector de RICK v9 PC (2026-12-22), con su esfuerzo y modo.
 * Allá los Qwen corren en Ollama; acá se piden los mismos modelos por OpenRouter.
 */
export const MOTOR_PRESETS: MotorPreset[] = [
  { id: "v9-sol", v9: "gpt-6.2-sol", name: "Sol", model: "gpt-6.2-sol", effort: "high", ...OPENAI },
  { id: "v9-terra", v9: "gpt-6.1-terra", name: "Terra", model: "gpt-6.1-terra", effort: "high", ...OPENAI },
  { id: "v9-terra-xhigh", v9: "gpt-6.1-terra-xhigh", name: "Terra xhigh", model: "gpt-6.1-terra", effort: "xhigh", ...OPENAI },
  { id: "v9-terra-web", v9: "gpt-6.1-terra-web", name: "Terra low", model: "gpt-6.1-terra", effort: "low", ...OPENAI },
  { id: "v9-luna", v9: "gpt-6-luna", name: "Luna", model: "gpt-6-luna", effort: "xhigh", ...OPENAI },
  { id: "v9-luna-alto", v9: "gpt-6-luna-alto", name: "Luna alto", model: "gpt-6-luna", effort: "high", ...OPENAI },
  { id: "v9-luna-eco", v9: "gpt-6-luna-eco", name: "Luna eco", model: "gpt-6-luna", effort: "low", flex: true, ...OPENAI },
  { id: "v9-grok-47", v9: "grok-4.7", name: "Grok 4.7", model: "grok-4.7", ...XAI },
  { id: "v9-grok-43", v9: "grok-4.3", name: "Grok 4.3", model: "grok-4.3", ...XAI },
  { id: "v9-opus", v9: "claude-opus-5-6", name: "Opus 5.6", model: "claude-opus-5-6", ...ANTHROPIC },
  { id: "v9-sonnet", v9: "claude-sonnet-5-6", name: "Sonnet 5.6", model: "claude-sonnet-5-6", ...ANTHROPIC },
  { id: "v9-haiku", v9: "claude-haiku-5-5", name: "Haiku 5.5", model: "claude-haiku-5-5", ...ANTHROPIC },
  { id: "v9-qwen-9b", v9: "qwen3.5:9b", name: "Qwen 9b", model: "qwen/qwen3.5-9b", ...QWEN },
  { id: "v9-qwen-35b", v9: "qwen3.5:35b-a3b", name: "Qwen 35b", model: "qwen/qwen3.5-35b-a3b", ...QWEN },
  { id: "openrouter", name: "OpenRouter", base: "https://openrouter.ai/api/v1", model: "openrouter/auto", kind: "openai", tts: "none", group: "Otros" },
  { id: "groq", name: "Groq", base: "https://api.groq.com/openai/v1", model: "openai/gpt-oss-120b", kind: "openai", tts: "none", group: "Otros", effort: "low" },
  { id: "mistral", name: "Mistral", base: "https://api.mistral.ai/v1", model: "mistral-large-4", kind: "openai", tts: "none", group: "Otros" },
  { id: "gemini", name: "Gemini", base: "https://generativelanguage.googleapis.com/v1beta/openai", model: "gemini-3.5-flash-lite", kind: "openai", tts: "none", group: "Otros" },
  { id: "custom", name: "Custom", base: "", model: "", kind: "openai", tts: "none", group: "Otros" },
  // Presets viejos: quien los guardó en su navegador sigue entrando con su modelo.
  { id: "xai", name: "xAI", base: XAI.base, model: "grok-4.5", kind: "openai", tts: "xai" },
  { id: "openai", name: "OpenAI", base: OPENAI.base, model: "gpt-6-luna", kind: "openai", tts: "openai" },
  { id: "anthropic", name: "Anthropic", base: ANTHROPIC.base, model: "claude-sonnet-5-6", kind: "anthropic", tts: "none" },
];

export const MOTOR_GROUPS: MotorGroup[] = ["OpenAI", "xAI", "Anthropic", "Qwen", "Otros"];
export const MOTOR_DEFAULT = "v9-grok-47";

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
  /** Campos propios del motor que se suman al pedido. */
  extra: Record<string, unknown>;
  /** false: el modelo rechaza o ignora la temperatura; no se manda. */
  temperature: boolean;
  timeoutMs: number;
};

/** Tope de salida. En los motores que razonan incluye el razonamiento. */
const OUT_DEFAULT = 800;
const OUT_REASONING = 16000;
/** El plan gratis de Groq descuenta el tope pedido de su cupo por minuto. */
const OUT_GROQ = 4000;
const TIMEOUT_DEFAULT = 28000;
const TIMEOUT_QWEN = 60000;
const TIMEOUT_REASONING = 280000;
/** Margen del navegador sobre la espera del servidor. */
export const CLIENT_MARGIN_MS = 12000;

export function motorTuning(m: { engine?: string; base: string; model: string }): MotorTuning {
  const host = hostOf(m.base);
  const preset = m.engine ? presetById(m.engine) : undefined;
  const own = preset && preset.model === m.model ? preset : undefined;
  const long = { timeoutMs: TIMEOUT_REASONING };

  if (host === "api.openai.com" && /^(gpt-([5-9]|\d{2,})|o\d)/.test(m.model)) {
    return {
      extra: {
        max_completion_tokens: OUT_REASONING,
        ...(own?.effort ? { reasoning_effort: own.effort } : {}),
        ...(own?.flex ? { service_tier: "flex" } : {}),
      },
      temperature: false,
      ...long,
    };
  }
  if (host === "api.anthropic.com") {
    return { extra: { max_tokens: OUT_REASONING }, temperature: false, ...long };
  }
  if (host === "api.x.ai" || host === "api.mistral.ai") {
    return { extra: { max_tokens: OUT_REASONING }, temperature: true, ...long };
  }
  if (host === "generativelanguage.googleapis.com") {
    return { extra: { max_tokens: OUT_REASONING }, temperature: false, ...long };
  }
  if (host === "api.groq.com" && m.model.startsWith("openai/gpt-oss-")) {
    return {
      extra: { max_completion_tokens: OUT_GROQ, reasoning_effort: "low", include_reasoning: false },
      temperature: true,
      ...long,
    };
  }
  if (host === "openrouter.ai" && m.model.startsWith("qwen/qwen3.5-")) {
    return {
      extra: { max_tokens: OUT_DEFAULT, reasoning: { effort: "none" } },
      temperature: true,
      timeoutMs: TIMEOUT_QWEN,
    };
  }
  return { extra: { max_tokens: OUT_DEFAULT }, temperature: true, timeoutMs: TIMEOUT_DEFAULT };
}

/** Cuánto espera el navegador con el motor elegido. Siempre más que el servidor. */
export function clientTimeoutMs(): number {
  const m = readMotor();
  const base = m ? savedBase(m) : "";
  return motorTuning({ engine: m?.id, base, model: m?.model ?? "" }).timeoutMs + CLIENT_MARGIN_MS;
}

const VERSION_SUFFIX = /^[-@](\d{4}-\d{2}-\d{2}|\d{8}|\d{4})$/;

function isVersionOf(name: string, dated: string): boolean {
  return dated.startsWith(name) && VERSION_SUFFIX.test(dated.slice(name.length));
}

/**
 * ¿Contestó el motor de referencia? El mismo nombre con la fecha de su versión es el mismo motor,
 * y esa versión queda como referencia: si después cambia, corta.
 * openrouter/auto elige modelo en cada turno: ahí no hay referencia contra qué comparar.
 */
export function motorMatch(ref: string, last: string): { same: boolean; ref: string } {
  if (ref === "openrouter/auto" || ref === last || isVersionOf(last, ref)) return { same: true, ref };
  if (isVersionOf(ref, last)) return { same: true, ref: last };
  return { same: false, ref };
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

/** OpenAI da de baja su voz (`tts-1`) ese día. Desde ahí sus motores quedan sin voz propia. */
export const OPENAI_VOICE_END = Date.UTC(2027, 0, 6);

/** Qué voz propia trae el motor en esa fecha. La del navegador se decide en `voice.ts`. */
export function motorVoice(id: string, now = Date.now()): TtsKind {
  const tts = presetById(id)?.tts ?? "none";
  return tts === "openai" && now >= OPENAI_VOICE_END ? "none" : tts;
}

export function motorCapLabel(id: string): string {
  return motorVoice(id) === "none" ? "" : "voz propia";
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
