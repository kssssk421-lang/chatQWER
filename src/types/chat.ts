export type ChatRole = "user" | "assistant";

export type MessageStatus = "thinking" | "streaming" | "complete" | "error";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  status: MessageStatus;
  errorMessage?: string;
}

export type ThemeMode = "dark" | "light";

export type StreamCallback = {
  onDelta: (chunk: string) => void;
  onDone: () => void;
  onError: (message: string) => void;
};
