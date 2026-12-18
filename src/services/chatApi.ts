import type { ChatMessage, StreamCallback } from "../types/chat";

interface ApiPayloadMessage {
  role: "user" | "assistant";
  content: string;
}

export async function streamChatCompletion(
  conversationId: string,
  messages: ChatMessage[],
  callbacks: StreamCallback,
  signal?: AbortSignal
): Promise<void> {
  const payloadMessages: ApiPayloadMessage[] = messages
    .filter((m) => m.status !== "error" && m.content.trim().length > 0)
    .map((m) => ({
      role: m.role,
      content: m.content,
    }));

  let response: Response;
  try {
    response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId,
        messages: payloadMessages,
      }),
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return;
    }
    callbacks.onError(
      "Falha de conexão com o servidor. Verifique sua internet e tente novamente."
    );
    return;
  }

  if (!response.ok) {
    let errorMsg = "Não foi possível obter resposta da inteligência artificial.";
    try {
      const data = (await response.json()) as { error?: string };
      if (data?.error) errorMsg = data.error;
    } catch {
      // Keep default error message
    }
    callbacks.onError(errorMsg);
    return;
  }

  if (!response.body) {
    callbacks.onError("O servidor não retornou um fluxo de resposta válido.");
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let receivedDone = false;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data:")) continue;

        const jsonPart = line.slice(5).trim();
        if (!jsonPart) continue;

        let event: { type?: string; text?: string; message?: string };
        try {
          event = JSON.parse(jsonPart);
        } catch {
          continue;
        }

        if (event.type === "delta" && typeof event.text === "string") {
          callbacks.onDelta(event.text);
        } else if (event.type === "error") {
          callbacks.onError(
            event.message || "Ocorreu um erro durante a geração da resposta."
          );
          return;
        } else if (event.type === "done") {
          receivedDone = true;
          callbacks.onDone();
          return;
        }
      }
    }

    if (!receivedDone) {
      callbacks.onDone();
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return;
    }
    callbacks.onError(
      "A conexão foi interrompida antes do término da resposta. Tente novamente."
    );
  }
}
