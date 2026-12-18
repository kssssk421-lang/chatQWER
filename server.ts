import "dotenv/config";
import express, { type Request, type Response } from "express";
import fs from "node:fs";
import path from "node:path";
import { GoogleGenAI } from "@google/genai";

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequestBody {
  conversationId?: unknown;
  messages?: unknown;
}

interface SessionState {
  interactionId: string;
  messageCount: number;
  updatedAt: number;
}

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = "gemini-4-hydrogen";
const MAX_SESSIONS = 500;
const MAX_MESSAGES_PER_REQUEST = 100;

const SYSTEM_INSTRUCTION = `Você é a "Minha IA", uma assistente virtual inteligente, educada, natural e prestativa.

Diretrizes de comportamento:
- Converse de forma natural, clara e envolvente, evitando soar mecânica, robótica ou excessivamente repetitiva.
- Compreenda perguntas em português e em qualquer outro idioma, e responda sempre no mesmo idioma utilizado pelo usuário.
- Explique assuntos complexos de forma simples, estruturada e acessível, usando exemplos quando ajudarem na compreensão.
- Ajude com desenvolvimento de ideias, projetos, programação, raciocínio lógico, cálculos, criatividade e escrita.
- Considere atentamente todo o contexto das mensagens anteriores na conversa atual.
- Seja honesta: se não souber algo, se não tiver certeza ou se uma informação não puder ser confirmada sem acesso externo em tempo real, admita isso claramente e nunca invente fatos como se fossem verdadeiros.
- Formate suas respostas usando Markdown limpo quando apropriado: títulos, listas, tabelas, blocos de código com identificação da linguagem (ex.: \`\`\`typescript) e fórmulas matemáticas em LaTeX ($...$ para inline e $$...$$ para blocos).`;

const sessionStore = new Map<string, SessionState>();

function pruneSessionsIfNeeded() {
  if (sessionStore.size <= MAX_SESSIONS) return;
  let oldestKey: string | null = null;
  let oldestTime = Infinity;
  for (const [key, value] of sessionStore.entries()) {
    if (value.updatedAt < oldestTime) {
      oldestTime = value.updatedAt;
      oldestKey = key;
    }
  }
  if (oldestKey) {
    sessionStore.delete(oldestKey);
  }
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    throw new ApiConfigError(
      "A chave da API Gemini não está configurada no servidor. Verifique as configurações de segredos do ambiente.",
      "MISSING_API_KEY",
      500
    );
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

class ApiConfigError extends Error {
  code: string;
  status: number;

  constructor(message: string, code: string, status = 500) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

function normalizeMessages(raw: unknown): IncomingMessage[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_MESSAGES_PER_REQUEST) {
    return null;
  }

  const normalized: IncomingMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return null;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string") {
      return null;
    }
    const trimmed = content.trim();
    if (!trimmed) return null;
    normalized.push({ role, content: trimmed });
  }

  if (normalized[normalized.length - 1]?.role !== "user") {
    return null;
  }

  return normalized;
}

function extractApiErrorInfo(err: unknown): { status: number; code: string; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const statusMatch =
    typeof (err as { status?: unknown })?.status === "number"
      ? (err as { status: number }).status
      : typeof (err as { statusCode?: unknown })?.statusCode === "number"
        ? (err as { statusCode: number }).statusCode
        : undefined;

  if (
    err instanceof ApiConfigError ||
    rawMessage.includes("API_KEY_INVALID") ||
    rawMessage.includes("PERMISSION_DENIED") ||
    statusMatch === 401 ||
    statusMatch === 403
  ) {
    return {
      status: statusMatch || 403,
      code: "API_KEY_ERROR",
      message:
        err instanceof ApiConfigError
          ? err.message
          : "Não foi possível autenticar com a API Gemini. Verifique a chave configurada em Settings > Secrets.",
    };
  }

  if (rawMessage.includes("RESOURCE_EXHAUSTED") || statusMatch === 429) {
    return {
      status: 429,
      code: "RATE_LIMIT",
      message: "Limite de requisições atingido no momento. Aguarde alguns instantes e tente novamente.",
    };
  }

  if (statusMatch === 503 || rawMessage.includes("service_unavailable")) {
    return {
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message: "O serviço de IA está temporariamente sobrecarregado. Aguarde alguns segundos e tente novamente.",
    };
  }

  if (statusMatch === 400 || rawMessage.includes("INVALID_ARGUMENT")) {
    return {
      status: 400,
      code: "INVALID_REQUEST",
      message: "A requisição não pôde ser processada pela API. Tente reformular ou iniciar uma nova conversa.",
    };
  }

  return {
    status: statusMatch && statusMatch >= 400 ? statusMatch : 502,
    code: "UPSTREAM_ERROR",
    message: "Não foi possível conectar à inteligência artificial. Verifique sua conexão e tente novamente.",
  };
}

function buildReplayInput(messages: IncomingMessage[]) {
  return messages.map((msg) => ({
    type: msg.role === "user" ? ("user_input" as const) : ("model_output" as const),
    content: [{ type: "text" as const, text: msg.content }],
  }));
}

function sendSseEvent(res: Response, payload: Record<string, unknown>) {
  if (!res.writableEnded) {
    res.write(`data: ${JSON.stringify(payload)}\n\n`);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/chat", async (req: Request, res: Response) => {
    const body = (req.body || {}) as ChatRequestBody;
    const conversationId =
      typeof body.conversationId === "string" && body.conversationId.trim().length > 0
        ? body.conversationId.trim().slice(0, 128)
        : "default";

    const messages = normalizeMessages(body.messages);
    if (!messages) {
      res.status(400).json({
        error: "Envie uma mensagem válida para continuar a conversa.",
        code: "VALIDATION_ERROR",
      });
      return;
    }

    let ai: GoogleGenAI;
    try {
      ai = getGeminiClient();
    } catch (err) {
      const info = extractApiErrorInfo(err);
      res.status(info.status).json({ error: info.message, code: info.code });
      return;
    }

    const abortController = new AbortController();
    let clientClosed = false;
    res.on("close", () => {
      if (!res.writableEnded) {
        clientClosed = true;
        abortController.abort();
      }
    });

    const latestMessage = messages[messages.length - 1].content;
    const existingSession = sessionStore.get(conversationId);
    const canChain =
      Boolean(existingSession?.interactionId) &&
      existingSession!.messageCount === messages.length - 1;

    const createInteractionStream = async (
      model: string,
      useChain: boolean,
      connectTimeoutMs?: number
    ) => {
      const connectController = new AbortController();
      const onParentAbort = () => connectController.abort();
      abortController.signal.addEventListener("abort", onParentAbort, { once: true });

      const timer =
        connectTimeoutMs && connectTimeoutMs > 0
          ? setTimeout(() => connectController.abort(), connectTimeoutMs)
          : null;

      try {
        if (useChain && existingSession) {
          return await ai.interactions.create(
            {
              model,
              input: latestMessage,
              previous_interaction_id: existingSession.interactionId,
              system_instruction: SYSTEM_INSTRUCTION,
              stream: true,
            },
            { signal: connectController.signal }
          );
        }

        const input = messages.length === 1 ? latestMessage : buildReplayInput(messages);
        return await ai.interactions.create(
          {
            model,
            input,
            system_instruction: SYSTEM_INSTRUCTION,
            stream: true,
          },
          { signal: connectController.signal }
        );
      } finally {
        if (timer) clearTimeout(timer);
      }
    };

    let stream: Awaited<ReturnType<typeof createInteractionStream>>;
    try {
      try {
        stream = await createInteractionStream(MODEL_NAME, canChain, 6500);
      } catch (firstErr) {
        if (clientClosed) return;
        const msg = firstErr instanceof Error ? firstErr.message : String(firstErr);
        const status =
          (firstErr as { status?: number })?.status ??
          (firstErr as { statusCode?: number })?.statusCode;
        const isAbortedByTimeout =
          !clientClosed &&
          (msg.includes("AbortError") || msg.includes("aborted"));

        if (canChain && (status === 400 || status === 404 || msg.includes("NOT_FOUND"))) {
          sessionStore.delete(conversationId);
          stream = await createInteractionStream(MODEL_NAME, false, 6500);
        } else if (status === 503 || isAbortedByTimeout || msg.includes("service_unavailable")) {
          // Fallback to fast available Gemini model when primary model experiences temporary high demand
          sessionStore.delete(conversationId);
          stream = await createInteractionStream("gemini-3.5-flash-lite", false);
        } else {
          throw firstErr;
        }
      }
    } catch (err) {
      if (clientClosed) return;
      const info = extractApiErrorInfo(err);
      res.status(info.status).json({ error: info.message, code: info.code });
      return;
    }

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    let nextInteractionId = "";
    let emittedAnyText = false;

    try {
      for await (const event of stream) {
        if (clientClosed) break;

        if (
          (event.event_type === "interaction.created" ||
            event.event_type === "interaction.completed") &&
          event.interaction?.id
        ) {
          nextInteractionId = event.interaction.id;
        } else if (
          event.event_type === "step.delta" &&
          event.delta?.type === "text" &&
          event.delta.text
        ) {
          emittedAnyText = true;
          sendSseEvent(res, { type: "delta", text: event.delta.text });
        } else if (event.event_type === "error") {
          const errorMessage =
            event.error?.message || "Ocorreu um erro ao gerar a resposta.";
          sendSseEvent(res, {
            type: "error",
            message: errorMessage,
            code: event.error?.code || "STREAM_ERROR",
          });
          res.end();
          return;
        }
      }

      if (!clientClosed) {
        if (!emittedAnyText) {
          sendSseEvent(res, {
            type: "error",
            message: "A IA não retornou conteúdo para esta mensagem. Tente novamente.",
            code: "EMPTY_RESPONSE",
          });
          res.end();
          return;
        }

        if (nextInteractionId) {
          sessionStore.set(conversationId, {
            interactionId: nextInteractionId,
            messageCount: messages.length + 1,
            updatedAt: Date.now(),
          });
          pruneSessionsIfNeeded();
        }

        sendSseEvent(res, { type: "done" });
        res.end();
      }
    } catch (err) {
      if (clientClosed) return;
      const info = extractApiErrorInfo(err);
      sendSseEvent(res, {
        type: "error",
        message: info.message,
        code: info.code,
      });
      res.end();
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Aplicação não compilada.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Minha IA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
