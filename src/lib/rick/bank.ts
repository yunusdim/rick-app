import { assemble, orderOk } from "@/lib/rick/assemble";
import { anaphoraContext } from "@/lib/rick/anaphora";
import { validateContract } from "@/lib/rick/contract";
import { canonNotice, contradictionScore, replyCanonScore } from "@/lib/rick/contradiction";
import { computeDrift, driftThread } from "@/lib/rick/drift";
import { enforceMemoryUsage } from "@/lib/rick/enforcer";
import { ABSENCE_PHRASE, isGenerative, isHomeAxis } from "@/lib/rick/factual";
import { nodeHash } from "@/lib/rick/hash";
import { normalizeContent } from "@/lib/rick/normalize";
import { pushRecorrido } from "@/lib/rick/recorrido";
import { maybeSummarize } from "@/lib/rick/summary";
import { FRAME_BODY, FRAME_CANON, FRAME_MAX_BYTES } from "@/lib/rick/blueprint";
import { chatBody, deltaText } from "@/lib/rick/chat-body";
import { CLIENT_MARGIN_MS, MOTOR_PRESETS, OPENAI_VOICE_END, motorMatch, motorTuning } from "@/lib/rick/motor";
import { REPORT_DOI } from "@/lib/rick/report";
import { RICK_BUILD } from "@/lib/rick/build";
import { turnMayCall } from "@/lib/rick/gates";
import { isStaleBuild } from "@/lib/rick/update";
import { acceptReceived, packCanon } from "@/lib/rick/integrity";
import { admitReply, finalStop } from "@/lib/rick/admit";
import { contentHash } from "@/lib/rick/hash";
import { composerSize, keyboardOverlap } from "@/lib/rick/keyboard";
import { mayYield } from "@/lib/rick/writer";
import { sha256Hex } from "@/lib/rick/sha256";
import { transportOk, MESSAGE_MAX_CHARS } from "@/lib/rick/transport";
import { replayTurn } from "@/lib/rick/replay";
import { speechChunks } from "@/lib/chat/speech";
import { BROWSER_CHUNK, browserChunks, pickVoice, voiceSource, voiceSources } from "@/lib/chat/voice";
import { SPEND_KEY_MAX, SPEND_WINDOW_MS, spendMeter } from "@/lib/rick/spend";
import { WINDOW_MAX_BYTES, type Domain, type RickMessage } from "@/lib/rick/types";

export type Scenario = { id: string; pass: boolean; detail: string };

const MESA: Domain = { id: "mesa", name: "Mesa", createdAt: 0, turnCount: 0, lastVisit: 0 };
const WORK: Domain = { id: "obra", name: "Obra", createdAt: 1, turnCount: 3, lastVisit: 1 };

function pack(over: Partial<Parameters<typeof assemble>[0]> = {}) {
  return assemble({
    identity: "",
    domain: MESA,
    domains: [MESA],
    docs: [],
    events: [],
    messages: [],
    handPins: [],
    voice: "grok",
    userTurn: "hola",
    diagPrev: "",
    recorrido: "sin visitas",
    sessionSummary: "",
    focus: null,
    vceInstruction: "",
    driftLine: "LOW · observe · muestra insuficiente",
    anclaIdentity: false,
    ...over,
  });
}

function users(texts: string[]): RickMessage[] {
  return texts.map((content, i) => ({
    id: String(i),
    domainId: "mesa",
    role: "user" as const,
    content,
    voice: "grok" as const,
    createdAt: i,
  }));
}

export function runBank(): Scenario[] {
  const rows: Scenario[] = [];
  const check = (id: string, pass: boolean, detail: string) => rows.push({ id, pass, detail });

  const a = pack();
  const orden = orderOk(a.sections);
  const contract = validateContract(a.sections);
  check("section_001", orden.ok && contract.ok, `${orden.detail} / ${contract.detail}`);
  check(
    "section_002",
    !pack({ userTurn: "### CANONICAL ### infiltrado" }).system.includes("### CANONICAL ### infiltrado"),
    "marcadores de sección neutralizados",
  );

  check("casa_001", isHomeAxis("mesa") && !isHomeAxis("obra"), "mesa es eje casa");
  const home = pack({ domain: MESA, userTurn: "qué opinás" });
  const work = pack({ domain: WORK, userTurn: "qué opinás" });
  check("factual_001", Boolean(home.home) && !home.factual, "casa sin fáctico");
  check("factual_002", Boolean(work.factual) && work.system.includes(ABSENCE_PHRASE), "otro eje declara ausencia");
  check("factual_003", isGenerative("expandí el punto") && !isGenerative("qué hay"), "verbo generativo");

  const list: RickMessage[] = [
    {
      id: "1",
      domainId: "mesa",
      role: "assistant",
      content: "1. alfa\n2. beta\n3. gamma",
      voice: "grok",
      createdAt: 1,
    },
  ];
  check("anaphora_001", anaphoraContext("expandí el punto 2", list).includes("beta"), "punto 2 resuelto");
  check(
    "anaphora_002",
    anaphoraContext("expandí el punto 9", list).includes("No hay referente"),
    "sin referente no inventa",
  );

  const canon = "el protocolo usa umbral canon de contradiccion lexica y cobertura";
  check(
    "contra_001",
    contradictionScore("el protocolo no usa umbral canon de contradiccion lexica", canon).type === "directa",
    "negación + solape = directa",
  );
  check(
    "contra_002",
    contradictionScore("el umbral es 0.4", canon).type === "ninguna",
    "sin marcador no hay contradicción",
  );

  check("enforcer_001", enforceMemoryUsage({ userTurn: "hola", reply: "", lastAssistant: "" }).decision === "BLOCK", "vacía");
  const larga =
    "El canon entra entero en el paquete del turno. Si un documento no cabe, la app lo declara y no lo recorta. La biblioteca, en cambio, entra por solape.";
  const enf = (userTurn: string, reply: string, lastAssistant = "") => {
    const r = enforceMemoryUsage({ userTurn, reply, lastAssistant });
    return `${r.decision} ${r.reason}`;
  };
  check(
    "enforcer_004",
    [
      enf("hola", "Hola, acá estoy. ¿Qué querés que miremos?"),
      enf("gracias", "Gracias a vos, seguimos cuando quieras."),
      enf("¿Qué es el canon?", "El canon es el texto que vos cargás y que la app respeta tal cual."),
      enf("¿El canon entra entero?", "Sí, el canon entra entero."),
    ].every((r) => r === "PASS limpia"),
    "contestar con las palabras de la pregunta no es eco",
  );
  check(
    "enforcer_005",
    enf(larga, larga) === "BLOCK eco del input" && enf(larga, `Dijiste: ${larga}`) === "BLOCK eco del input",
    "devolver el mensaje entero sí es eco",
  );
  check(
    "enforcer_006",
    enf("¿entonces?", "Sí: el canon entra entero o la app lo declara.", larga) === "PASS limpia" &&
      enf("¿entonces?", larga, larga) === "BLOCK repetida",
    "una aclaración corta no es repetir; volver a decir lo mismo sí",
  );
  check(
    "enforcer_002",
    enforceMemoryUsage({ userTurn: "hola che, cómo va todo", reply: "Hola che, cómo va todo.", lastAssistant: "" }).decision === "BLOCK",
    "eco",
  );
  check(
    "enforcer_003",
    enforceMemoryUsage({
      userTurn: "contame el canon",
      reply: "El canon de este eje dice umbral 0.4 y 0.8 y no invento hechos.",
      lastAssistant: "",
    }).decision === "PASS",
    "limpia",
  );

  const sum = maybeSummarize({
    messages: users([
      "uno",
      "dos",
      "tres",
      "cuatro",
      "cinco",
      "seis",
      "siete",
      "ocho",
      "nueve",
      "diez",
      "once",
    ]),
    previous: "ok",
    canonText: "el protocolo usa umbral no reemplazar 0.4",
  });
  check("summary_001", typeof sum.summary === "string", "resumen extractivo o previo");
  check("summary_002", !sum.rejected || sum.summary === "ok", "rechazo conserva previo");

  const d1 = computeDrift("hola", []);
  check("drift_001", d1.abstain && d1.risk === "LOW", "observe sin muestra");
  const d2 = computeDrift(
    "ahora hablemos de cocina molecular y nubes de sal",
    users([
      "el canon del eje",
      "umbral de contradiccion lexica",
      "paquete de trece secciones",
      "recorrido sin contenido",
      "identidad transversal",
      "estatus epistemico",
    ]),
  );
  check("drift_002", d2.risk === "CRITICAL" || d2.risk === "HIGH", `ruptura ${d2.risk}`);

  check(
    "hash_001",
    nodeHash("mesa", "a", "Hola") === nodeHash("mesa", "a", "hola"),
    "hash sobre normalizado",
  );
  check(
    "hash_002",
    nodeHash("mesa", "a", "hola") !== nodeHash("obra", "a", "hola"),
    "el eje entra al hash",
  );
  check("norm_001", normalizeContent("Árbol ###") === "arbol", "normaliza");

  const seq = pushRecorrido([], MESA);
  const seq2 = pushRecorrido(seq, MESA);
  const seq3 = pushRecorrido(seq2, WORK);
  check("recorrido_001", seq2.length === 1 && seq2[0].turns === 2, "mismo eje suma turnos");
  check("recorrido_002", seq3.length === 2 && seq3[1].name === "Obra", "cambio de eje nuevo paso");
  check(
    "recorrido_003",
    !JSON.stringify(seq3).includes("canon"),
    "cero contenido en el trayecto",
  );

  const ident = pack({ identity: "soy quien escribe estos textos", anclaIdentity: true });
  check(
    "ancla_001",
    ident.sections.some((s) => s.name === "IDENTIDAD" && s.body.includes("soy quien escribe")),
    "identidad llegó al paquete",
  );

  const withDiag = pack({ diagPrev: "Foco: s/d\nDeriva: LOW" });
  check(
    "ctx2_001",
    withDiag.sections.some((s) => s.name === "CONTEXTO 2"),
    "CONTEXTO 2 presente si hay diagnóstico",
  );

  check("alerta_001", !turnMayCall({
    driftRisk: "CRITICAL",
    driftBlocked: false,
    contractOk: true,
    canonIntegral: true,
    motorBlocked: false,
  }).call, "CRITICAL no llama al motor");
  check("alerta_002", !turnMayCall({
    driftRisk: "LOW",
    driftBlocked: true,
    contractOk: true,
    canonIntegral: true,
    motorBlocked: false,
  }).call, "recargar no reconoce: el bloqueo persiste");
  check("alerta_003", turnMayCall({
    driftRisk: "LOW",
    driftBlocked: false,
    contractOk: true,
    canonIntegral: true,
    motorBlocked: false,
  }).call, "sin corte se llama");
  check("limits_001", ABSENCE_PHRASE === "no lo tengo en el canon de este eje", "frase de ausencia fija");

  const framed = pack({ docs: [FRAME_CANON] });
  check(
    "frame_001",
    framed.system.includes("No reconstruyas el diseño de memoria.") &&
      framed.system.includes("[CANONICAL · hábitat · Rick App — instancia v9]"),
    "el frame de fábrica entra entero a CANONICAL como hábitat",
  );
  const framedWork = pack({ domain: WORK, docs: [] });
  check(
    "frame_002",
    framedWork.system.includes("[CANONICAL · hábitat · Rick App — instancia v9]") &&
      framedWork.system.includes("ABSTENCION"),
    "en otro eje el hábitat sigue y el tema vacío declara abstención",
  );

  const frameBytes = new TextEncoder().encode(FRAME_BODY).length;
  check(
    "habitat_001",
    frameBytes <= FRAME_MAX_BYTES,
    `el hábitat pesa ${frameBytes} de ${FRAME_MAX_BYTES} bytes`,
  );
  check(
    "habitat_002",
    framed.system.includes(REPORT_DOI) && !FRAME_BODY.includes("alzar otra instancia"),
    "el hábitat remite al informe y no lleva el plano",
  );

  const bodyOf = (id: string) => {
    const p = MOTOR_PRESETS.find((x) => x.id === id)!;
    return chatBody(
      { engine: p.id, base: p.base, model: p.model, kind: p.kind },
      { system: "s", messages: [{ role: "user", content: "hola" }], temperature: 0.8 },
    );
  };
  const v9 = MOTOR_PRESETS.filter((p) => p.v9);
  check(
    "motor_v9_001",
    v9.map((p) => p.v9).join(" ") ===
      "gpt-6.2-sol gpt-6.1-terra gpt-6.1-terra-xhigh gpt-6.1-terra-web gpt-6-luna gpt-6-luna-alto gpt-6-luna-eco " +
        "grok-4.7 grok-4.3 claude-opus-5-6 claude-sonnet-5-6 claude-haiku-5-5 qwen3.5:9b qwen3.5:35b-a3b",
    "los 14 motores del selector de RICK v9 PC",
  );
  const pedidos = [
    ["v9-sol", "gpt-6.2-sol", "high"],
    ["v9-terra", "gpt-6.1-terra", "high"],
    ["v9-terra-xhigh", "gpt-6.1-terra", "xhigh"],
    ["v9-terra-web", "gpt-6.1-terra", "low"],
    ["v9-luna", "gpt-6-luna", "xhigh"],
    ["v9-luna-alto", "gpt-6-luna", "high"],
    ["v9-luna-eco", "gpt-6-luna", "low"],
  ];
  check(
    "motor_v9_002",
    pedidos.every(([id, model, effort]) => {
      const b = bodyOf(id);
      return (
        b.model === model &&
        b.reasoning_effort === effort &&
        b.max_completion_tokens === 16000 &&
        !("max_tokens" in b) &&
        !("temperature" in b) &&
        ("service_tier" in b) === (id === "v9-luna-eco")
      );
    }),
    "OpenAI: modelo, esfuerzo y tope de v9; solo el eco va en flex",
  );
  check(
    "motor_v9_003",
    ["v9-qwen-9b", "v9-qwen-35b"].every((id) => JSON.stringify(bodyOf(id).reasoning) === '{"effort":"none"}'),
    "Qwen va sin razonamiento, como en v9",
  );
  check(
    "motor_v9_004",
    ["v9-opus", "v9-sonnet", "v9-haiku"].every((id) => {
      const b = bodyOf(id);
      const messages = b.messages as { role: string }[];
      return b.system === "s" && b.max_tokens === 16000 && !("temperature" in b) && messages[0].role === "user";
    }),
    "Anthropic: system aparte, sin temperatura y con lugar para razonar",
  );
  check(
    "motor_005",
    MOTOR_PRESETS.every((p) => motorTuning({ engine: p.id, base: p.base, model: p.model }).timeoutMs <= 280000) &&
      CLIENT_MARGIN_MS > 0,
    "ningún motor espera más que el servidor, y el navegador espera más que los dos",
  );
  check(
    "motor_006",
    deltaText("hola") === "hola" &&
      deltaText([{ type: "thinking", thinking: [] }, { type: "text", text: "hola" }]) === "hola" &&
      deltaText([{ type: "thinking", thinking: [] }]) === undefined,
    "el razonamiento del motor no entra como respuesta",
  );

  const tail = "CLAUSULA_FINAL_NO_RECORTAR";
  const longBody = `${"alpha ".repeat(400)}${tail}`;
  const packedOne = pack({
    docs: [{ ...FRAME_CANON }, { id: "t", domainId: "mesa", title: "tema", kind: "canon" as const, createdAt: 1, body: longBody }],
  });
  check(
    "integra_001",
    packedOne.system.includes(tail) && !packedOne.system.includes("IMPOSIBILIDAD"),
    "la cláusula del final llega al paquete",
  );
  const tooBig = acceptReceived(`${"x".repeat(20001)}FIN`);
  check("integra_002", !tooBig.ok, "carga recortable se rechaza");
  const fit = packCanon([
    { title: "h", body: "habitat", habitat: true, domainName: "Obra" },
    { title: "grande", body: "y".repeat(24000) + "FINAL_GRANDE", habitat: false, domainName: "Obra" },
  ]);
  check(
    "integra_003",
    !fit.integral && fit.omitted.some((o) => o.title === "grande") && !fit.lines.join("").includes("FINAL_GRANDE"),
    "si no cabe, se declara y no se recorta",
  );

  check("update_001", isStaleBuild(null) === false && isStaleBuild(RICK_BUILD) === false, "mismo código no es stale");
  check("update_002", isStaleBuild("otro") === true, "código distinto declara stale");

  check("hash_sha_001", sha256Hex("abc") === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", "sha256 abc");
  check(
    "hash_doc_001",
    contentHash("x>0") !== contentHash("x<0") && nodeHash("obra", "t", "x>0") === nodeHash("obra", "t", "x<0"),
    "huella original distinta; léxico igual",
  );

  const aborted = admitReply({ text: "hola parcial", stop: "abort", userTurn: "hola", lastAssistant: "" });
  check("admit_001", aborted.status === "rejected", "abort no admite");
  const empty = admitReply({ text: "", stop: "end_turn", userTurn: "hola", lastAssistant: "" });
  check("admit_002", empty.status === "rejected", "vacía no admite");
  const okStop = admitReply({
    text: "una respuesta suficientemente larga y distinta del input",
    stop: "end_turn",
    userTurn: "otra cosa",
    lastAssistant: "",
  });
  check("admit_003", okStop.status === "admitted", "end_turn + enforcer PASS admite");

  const over = transportOk({ system: "x", messages: [{ content: "y".repeat(MESSAGE_MAX_CHARS + 1) }] });
  check("trans_001", !over.ok, "mensaje largo se rechaza antes del motor");

  const many = users(["a", "b", "c", "d", "e", "f", "g", "h", "i", "j", "k", "l"]);
  const s1 = maybeSummarize({ messages: many, previous: "", cursor: "", canonText: "canon" });
  const s2 = maybeSummarize({ messages: many, previous: s1.summary, cursor: s1.cursor, canonText: "canon" });
  check("summary_003", s2.reason === "idempotente" && s2.summary === s1.summary, "mismo intervalo no duplica");

  const packedDup = pack();
  const dupSections = [...packedDup.sections, packedDup.sections[0]];
  const dupContract = validateContract(dupSections);
  check("orden_001", !dupContract.ok && dupContract.detail.includes("duplicada"), "sección duplicada corta");

  const replayPartial = replayTurn({
    build: "x",
    at: 1,
    assembled: packedDup,
    userTurn: "hola",
    reply: "hola",
    stop: "end_turn",
    driftRisk: "LOW",
    driftBlocked: false,
    motorBlocked: false,
    lastAssistant: "",
    partial: true,
  });
  check("replay_001", !replayPartial.ok, "registro parcial no se presenta como exacto");

  // ---- 2026-12-23 · correcciones
  const viejo = users([
    "Quiero armar la lista de compras para el restaurante",
    "Faltan tomates, papas y cebollas para mañana",
    "¿Cuántos kilos de papas pedimos la semana pasada?",
    "Entonces pedí veinte kilos de papas y diez de tomates",
    "Agregá también zanahorias para la guarnición",
    "Che, cambiando: necesito escribir un mail reclamando la factura del hosting",
  ]);
  const salto = "La factura vino duplicada y nadie responde los tickets";
  check(
    "drift_003",
    computeDrift(salto, driftThread(viejo)).risk === "CRITICAL" &&
      computeDrift(salto, driftThread(viejo, viejo.length)).risk === "LOW",
    "un cambio de tema corta una vez; después de /drift el mensaje pasa",
  );
  check(
    "drift_004",
    driftThread([...viejo.slice(0, 2), { ...viejo[2], admitted: false }]).length === 2,
    "lo que no salió no cuenta como hilo",
  );

  const turnos = (pares: string[][]): RickMessage[] =>
    pares.flatMap(([q, r], i) => [
      { ...users([q])[0], id: `q${i}`, createdAt: i },
      { ...users([r])[0], id: `r${i}`, role: "assistant" as const, createdAt: i },
    ]);
  const mail = turnos([
    ["Necesito escribir un mail reclamando la factura del hosting", "Para armarlo necesito el número de la factura y qué está mal. Con eso te preparo un mail corto con el reclamo primero."],
    ["La factura vino duplicada y nadie responde los tickets", "Entonces el mail dice las dos cosas: que cobraron dos veces el mismo mes y que los tickets siguen sin respuesta."],
    ["Poné tono firme pero correcto, sin amenazas", "Queda así: recibimos dos facturas por el mismo período, abrimos tickets y no tuvimos respuesta. Pedimos la nota de crédito."],
    ["Mencioná que somos clientes desde hace cuatro años", "Lo sumé en la segunda oración del mail: somos clientes desde hace cuatro años y es la primera vez que nos pasa."],
    ["Cerrá pidiendo respuesta antes del viernes", "Cierre nuevo: necesitamos la nota de crédito o una respuesta antes del viernes."],
  ]);
  const pedido = "Sacá la segunda oración que quedó larga";
  const soloOperador = mail.filter((m) => m.role === "user");
  check(
    "drift_005",
    computeDrift(pedido, mail).risk !== "CRITICAL" && computeDrift(pedido, soloOperador).risk === "CRITICAL",
    "las respuestas cuentan: seguir con el mismo mail no es ruptura",
  );
  const otroTema = turnos([
    ["¿Qué diferencia hay entre canon y biblioteca?", "El canon gobierna lo que puedo afirmar y entra entero. La biblioteca es material de apoyo y entra por parecido."],
    ["¿Y si un documento no cabe?", "No se recorta. El sistema declara que no entra, porque un pedazo de canon no es el canon."],
  ]);
  check(
    "drift_006",
    computeDrift("O sea que ese control falla cerrado", [...mail, ...otroTema]).risk === "CRITICAL",
    "un cambio de tema de verdad sigue cortando",
  );
  check(
    "enforcer_007",
    enf("¿Cuánto es 2+2?", "Son 4.") === "PASS corta" &&
      enf("¿Y los viernes?", "Sí.", "Sí.") === "PASS corta" &&
      enf("hola", " ") === "BLOCK vacía",
    "una respuesta corta se admite, aunque sea igual a la anterior",
  );
  check(
    "escritor_001",
    mayYield({ holds: true, hidden: true, busy: false }) &&
      !mayYield({ holds: true, hidden: false, busy: false }) &&
      !mayYield({ holds: true, hidden: true, busy: true }) &&
      !mayYield({ holds: false, hidden: true, busy: false }),
    "la copia que se ve no suelta, ni una con respuesta en curso",
  );

  check(
    "teclado_001",
    keyboardOverlap({ inner: 520, height: 520, top: 0, scale: 1 }) === 0 &&
      keyboardOverlap({ inner: 900, height: 520, top: 0, scale: 1 }) === 380 &&
      keyboardOverlap({ inner: 900, height: 450, top: 0, scale: 2 }) === 0 &&
      composerSize(520).max < 200 &&
      composerSize(300).rows === 1,
    "página achicada, teclado encima, zoom y pantalla baja",
  );

  const reparto =
    "Los pedidos del Hotel Sur salen los martes y viernes a las seis. El responsable es Marcos. No se entrega los domingos.";
  const duda = contradictionScore("no me acuerdo quién es el responsable del reparto de pedidos", reparto).score;
  check(
    "contra_003",
    canonNotice(duda, replyCanonScore("El responsable es Marcos.", reparto)) &&
      !canonNotice(0, 1) &&
      admitReply({
        text: "El responsable es Marcos.",
        stop: "end_turn",
        userTurn: "no me acuerdo quién es el responsable del reparto de pedidos",
        lastAssistant: "",
      }).status === "admitted",
    "la respuesta fiel al canon se admite; el choque posible se avisa",
  );

  const charla = (n: number, canonText = "", largo = 1) => {
    let msgs: RickMessage[] = [];
    let summary = "";
    let cursor = "";
    for (let t = 1; t <= n; t += 1) {
      const row = (role: "user" | "assistant", content: string): RickMessage => ({
        id: `${role}${t}`,
        domainId: "mesa",
        role,
        content,
        voice: "grok",
        createdAt: t,
        admitted: true,
      });
      msgs = [...msgs, row("user", `P${t}. ${"no lleva umbral canon ".repeat(largo)}`), row("assistant", `R${t}. respuesta`)];
      const s = maybeSummarize({ messages: msgs, previous: summary, cursor, canonText });
      summary = s.summary;
      cursor = s.cursor;
    }
    const body = pack({ messages: msgs, sessionSummary: summary, summaryCursor: cursor }).sections.find(
      (s) => s.name === "SESSION HISTORY",
    )!.body;
    const seen: number[] = [];
    for (let t = 1; t <= n; t += 1) if (body.includes(`P${t}.`)) seen.push(t);
    return { body, seen, summary };
  };
  const seguido = (seen: number[], n: number) => seen.length > 0 && seen[seen.length - 1] - seen[0] === seen.length - 1 && seen[seen.length - 1] === n;
  check(
    "memoria_001",
    [1, 2, 3, 4, 5, 6, 8].every((n) => charla(n).seen.length === n),
    "hasta ocho idas y vueltas viajan todas",
  );
  check(
    "memoria_002",
    [12, 20, 40].every((n) => seguido(charla(n, "", 12).seen, n)) &&
      charla(40, "", 12).body.includes("Hubo charla anterior a esto que ya no entra"),
    "en charlas largas se cae lo más viejo, no el medio, y se declara",
  );
  const chocada = charla(12, "este eje lleva umbral canon y respuesta");
  const chocadaLarga = charla(30, "este eje lleva umbral canon y respuesta", 40);
  check(
    "memoria_003",
    chocada.summary === "" &&
      chocada.seen.length === 12 &&
      chocadaLarga.body.includes("mensajes que no entran en este paquete") &&
      new TextEncoder().encode(chocadaLarga.body).length < WINDOW_MAX_BYTES + 1000,
    "si el canon rechaza el resumen, los mensajes viajan enteros hasta el techo y lo que falta se declara",
  );

  check(
    "admit_004",
    finalStop("unknown", "El reparto sale los martes y hay que avisarle a") === "unknown" &&
      finalStop("unknown", " ") === "empty" &&
      admitReply({
        text: "El reparto sale los martes y hay que avisarle a",
        stop: finalStop("unknown", "El reparto sale los martes y hay que avisarle a"),
        userTurn: "¿cuándo sale?",
        lastAssistant: "",
      }).status === "rejected",
    "sin cierre declarado no hay final: no se admite",
  );
  check(
    "borrador_001",
    !pack({
      messages: [{ ...users(["TEXTO_QUE_NO_SALIO"])[0], admitted: false }],
    }).system.includes("TEXTO_QUE_NO_SALIO"),
    "un mensaje bloqueado no entra al paquete como si se hubiera dicho",
  );
  check(
    "motor_007",
    motorMatch("gpt-6-luna", "gpt-6-luna-2026-10-20").ref === "gpt-6-luna-2026-10-20" &&
      motorMatch("gpt-6-luna-2026-10-20", "gpt-6-luna").same &&
      !motorMatch("gpt-6-luna-2026-10-20", "gpt-6-luna-2026-12-01").same &&
      !motorMatch("claude-opus-5", "claude-opus-5-6").same &&
      !motorMatch("gpt-6-luna", "gpt-6.2-sol").same &&
      motorMatch("openrouter/auto", "qwen/qwen3.5-9b").same,
    "la fecha de versión no es otro motor; otra versión u otro modelo sí",
  );
  check(
    "trans_002",
    over.detail.includes(String(MESSAGE_MAX_CHARS)) && over.detail.includes("caracteres"),
    "el motivo dice cuánto mide y cuál es el máximo",
  );
  const lectura = `${"Una oración para leer en voz alta. ".repeat(90)}Final.`;
  const partes = speechChunks(lectura);
  check(
    "voz_001",
    partes.every((p) => p.length > 0 && p.length <= 900) && partes.join(" ") === lectura && speechChunks("x".repeat(2000)).join("").length === 2000,
    "una respuesta larga se lee entera, por partes",
  );
  const antes = OPENAI_VOICE_END - 1;
  const propias = (now: number) => MOTOR_PRESETS.filter((p) => p.v9 && voiceSources(p.id, true, now).includes("motor")).map((p) => p.group);
  check(
    "voz_002",
    MOTOR_PRESETS.every((p) => voiceSources(p.id, true, antes).includes("navegador")) &&
      propias(antes).filter((g) => g === "OpenAI").length === 7 &&
      propias(antes).filter((g) => g === "xAI").length === 2 &&
      propias(antes).length === 9,
    "todos hablan con la voz del navegador; Grok y OpenAI además traen la suya",
  );
  check(
    "voz_003",
    voiceSource("v9-grok-47", {}, true, antes) === "motor" &&
      voiceSource("v9-luna", {}, true, antes) === "navegador" &&
      voiceSource("v9-luna", { openai: "motor" }, true, antes) === "motor" &&
      voiceSource("v9-grok-47", { xai: "navegador" }, true, antes) === "navegador" &&
      voiceSource("v9-luna", { xai: "motor" }, true, antes) === "navegador" &&
      voiceSource("v9-opus", { openai: "motor", xai: "motor" }, true, antes) === "navegador" &&
      voiceSource("v9-grok-47", { xai: "navegador" }, false, antes) === "motor" &&
      voiceSource("v9-opus", {}, false, antes) === null,
    "sin elegir, Grok con su voz y el resto con la del navegador; lo elegido vale para ese proveedor",
  );
  check(
    "voz_006",
    propias(OPENAI_VOICE_END).join() === "xAI,xAI" && voiceSource("v9-luna", { openai: "motor" }, true, OPENAI_VOICE_END) === "navegador",
    "el día que OpenAI apaga su voz, sus motores pasan solos a la del navegador",
  );
  const dicho = browserChunks(`## Título\n\n- **uno** con *énfasis*\n- 2 * 3 = 6\n***\n${lectura}`);
  check(
    "voz_004",
    dicho.slice(0, 3).join("|") === "Título|uno con énfasis|2 * 3 = 6" &&
      dicho.every((p) => p.length <= BROWSER_CHUNK) &&
      dicho.slice(3).join(" ") === lectura,
    "el navegador lee todas las palabras y ninguna marca de formato",
  );
  check(
    "voz_005",
    pickVoice([{ lang: "en-US" }, { lang: "es_ES" }, { lang: "es_US" }])?.lang === "es_US" &&
      pickVoice([{ lang: "es-ES" }, { lang: "es-AR" }])?.lang === "es-AR" &&
      pickVoice([{ lang: "en-US" }]) === null,
    "primero la voz de acá, después el resto del castellano",
  );
  const allow = spendMeter();
  const mias = Array.from({ length: SPEND_KEY_MAX + 1 }, () => allow({ ip: "1", key: "a" }, "chat", 0));
  check(
    "tope_001",
    mias.filter(Boolean).length === SPEND_KEY_MAX &&
      allow({ ip: "1", key: "b" }, "chat", 0) &&
      allow({ ip: "1", key: "a" }, "chat", SPEND_WINDOW_MS + 1),
    "el tope es de cada clave, no de la red",
  );
  check(
    "anaphora_003",
    ["Nos vemos el 6 de enero", "¿Qué pasa el 15 de marzo?", "subimos del 3 al 4 por ciento", "el 3 por ciento", "hotel 2"].every(
      (t) => anaphoraContext(t, users(["1. uno\n2. dos\n3. tres\n4. cuatro\n5. cinco\n6. seis"])) === "",
    ) &&
      anaphoraContext("contame el 2", users(["1. uno\n2. dos"])).includes("dos") &&
      anaphoraContext("contame el 2", []) === "" &&
      anaphoraContext("desarrollá el punto 9", []).includes("No hay referente"),
    "una fecha o un porcentaje no son un punto de la lista",
  );

  return rows;
}

export function bankScore(rows: Scenario[]) {
  const pass = rows.filter((r) => r.pass).length;
  return { pass, total: rows.length, green: pass === rows.length };
}
