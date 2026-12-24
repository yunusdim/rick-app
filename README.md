# Rick App

Instancia de RICK Runtime v9. Freeze 2026-12-24. El informe vigente confronta `edf34e5`, 2026-09-10.

El entorno arma el turno. El modelo solo genera texto. Cada quien trae su propia API key.

**Probar:** [rick-app-three.vercel.app](https://rick-app-three.vercel.app)  
**Informe:** Impieri, D. G. (2026). *Rick App: Fail-Closed Context Governance in the Browser*. Zenodo. [doi:10.5281/zenodo.22654842](https://doi.org/10.5281/zenodo.22654842) — concept DOI: resuelve siempre a la última versión.

Al abrir pide el **motor** y la **API key**. xAI, OpenAI, Anthropic, OpenRouter, Groq, Mistral, Gemini, o un endpoint OpenAI-compatible (`https://host/v1`). Queda en *tu* navegador. No gasta la cuota de nadie más.

Los 14 motores de RICK v9 PC vienen listos. La clave se guarda por proveedor.

| Proveedor | Motores |
|---|---|
| OpenAI | `gpt-6.2-sol` · `gpt-6.1-terra` (high, xhigh, low) · `gpt-6-luna` (xhigh, high, eco) |
| xAI | `grok-4.7` · `grok-4.3` |
| Anthropic | `claude-opus-5-6` · `claude-sonnet-5-6` · `claude-haiku-5-5` |
| OpenRouter | `qwen3.5-9b` · `qwen3.5-35b-a3b` (en la PC corren en Ollama) |

Todos los motores se pueden escuchar. Grok trae voz propia, y ahí se elige entre esa y la del navegador. Los demás se escuchan con la del navegador, que no usa la clave. La app dice siempre cuál es: no se finge una voz que el motor no tiene.

## Qué es

Una mesa. Identidad global, ejes de trabajo, canon verbatim, paquete de trece bloques con estatus epistémico. Anti-invención. Chequeo léxico, sin juez-LLM. `/olvidar` con confirmación y respaldo.

El hábitat vive adentro: Canon → hábitat. Dice dónde está el modelo y qué puede afirmar. El diseño completo está en el [informe](https://doi.org/10.5281/zenodo.22654842), que se lee en Zenodo: el repo no lleva copia.

Hasta `647a4af` ese hábitat llevaba además el texto de reconstrucción (5.909 bytes en cada turno), que es lo que describen las revisiones publicadas del informe.

## Cambios respecto del informe · 2026-12-23

El informe describe `edf34e5`. Estas reglas cambiaron después:

- **Eco y repetición:** se miden sobre el texto entero. Los umbrales son los mismos, 0,92 y 0,88.
- **Deriva:** cada turno es el mensaje del operador más la respuesta que tuvo; antes contaban solo los mensajes. `/drift` deja pasar el mensaje y la medición arranca de nuevo desde ahí, en ese eje. Lo que no salió no cuenta como hilo. Los umbrales no cambian.
- **Respuestas cortas:** con menos de 20 caracteres se admiten y no se miden como eco ni repetición. Antes se bloqueaban.
- **Contradicción con el canon:** avisa, no bloquea. La medida es parecido con el canon, y una respuesta fiel también se parece.
- **SESSION HISTORY:** lleva todo lo que el resumen todavía no cubre, hasta 9.600 bytes y con un mínimo de 5 mensajes. Lo que falta se declara. El control del resumen contra el canon sigue igual.
- **Admisión:** una respuesta sin cierre declarado no se admite. El informe ya lo decía; el código la dejaba pasar.
- **Una sola copia escribe:** la otra espera y toma el control sola cuando la primera se cierra, o cuando está en segundo plano y sin respuesta en curso. Antes quedaba lectora hasta recargar.
- **Mensaje bloqueado:** no entra al paquete y el texto queda en la caja.
- **Motor:** el mismo nombre con fecha de versión es el mismo motor. Con `openrouter/auto` no se compara.
- **Tope de uso:** 60 mensajes y 60 audios cada 10 minutos por clave, y 240 por dirección. Antes eran 16 y 8 por dirección.
- **Referentes:** una fecha o un porcentaje no son un punto de la lista.
- **Voz:** una respuesta larga se lee entera, en partes de hasta 900 caracteres.
- **Voz del navegador:** antes solo hablaban los motores con voz propia. Se busca una voz en castellano, primero la de acá, y las marcas de formato no se leen. La voz de OpenAI (`tts-1`) salió: OpenAI la da de baja el 2027-01-06.

## Cómo citar

Impieri, D. G. (2026). *Rick App: Fail-Closed Context Governance in the Browser*. Zenodo. https://doi.org/10.5281/zenodo.22654842

## Licencia

[AGPL-3.0](LICENSE). Copyright (C) 2026 Diego Gabriel Impieri. Podés usarlo, copiarlo y modificarlo. Si distribuís una versión modificada, o la ponés a funcionar en la web para otros, tenés que ofrecerles el código de esa versión bajo la misma licencia.

El informe de Zenodo tiene la suya: CC BY 4.0. Las carpetas de `.grok/skills` que traen su propio `LICENSE`, y los textos de terceros que contienen, conservan la de sus autores.

## Correr

```bash
npm install
npm run dev
```

No hace falta `XAI_API_KEY` en el servidor. La clave, el motor y el modelo viajan por `X-Rick-Key`, `X-Rick-Engine`, `X-Rick-Model`.

```bash
npm run build
npx tsx -e "import { runBank, bankScore } from './src/lib/rick/bank.ts'; console.log(bankScore(runBank()))"
```

Freeze vigente: `freeze-v9-2026-12-24c`. Los dos anteriores, `freeze-v9-2026-12-24` y `freeze-v9-2026-12-24b`, no tienen la voz del navegador.

Primer freeze: `freeze-v9-2026-09-08`, en `151d7f4`. El informe de ese freeze confronta `b1df8bb`, treinta y un minutos posterior al commit taggeado: no son el mismo objeto.

La revisión inglesa vigente confronta `edf34e5`, que enmienda admisión post-stream, integridad de canon, huella documental por bytes del cuerpo original, contrato de transporte declarado, retención por eje, réplica local, cápsula exportable, una sola pestaña escritora y declaración de capacidades sin fingir.

`main` siguió después. `053116e` saca la marca `actualizada` del header: la identificación visible del build ya no está, y su ausencia no significa que la pestaña esté vieja.

Las fotos citadas: `git checkout 151d7f4`, `b1df8bb`, `edf34e5`.
