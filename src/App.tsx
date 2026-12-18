import { useCallback, useEffect, useRef, useState } from "react";
import { ChatInput } from "./components/ChatInput";
import { EmptyState } from "./components/EmptyState";
import { Header } from "./components/Header";
import { MessageItem } from "./components/MessageItem";
import { streamChatCompletion } from "./services/chatApi";
import type { ChatMessage, ThemeMode } from "./types/chat";

const THEME_STORAGE_KEY = "minha-ia-theme";

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function getInitialTheme(): ThemeMode {
  if (typeof window === "undefined") return "dark";
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark") {
      return saved;
    }
  } catch {
    // Ignore storage read errors
  }
  return "dark";
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [conversationId, setConversationId] = useState<string>(() => createId());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null);
  const shouldAutoScrollRef = useRef(true);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  const scrollToBottom = useCallback((behavior: ScrollBehavior = "smooth") => {
    bottomAnchorRef.current?.scrollIntoView({ behavior, block: "end" });
  }, []);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 120;
  };

  useEffect(() => {
    if (messages.length === 0) return;
    if (shouldAutoScrollRef.current) {
      scrollToBottom(isGenerating ? "auto" : "smooth");
    }
  }, [messages, isGenerating, scrollToBottom]);

  const runAssistantTurn = useCallback(
    async (
      activeConversationId: string,
      historyBeforeAssistant: ChatMessage[],
      assistantMessageId: string
    ) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;
      setIsGenerating(true);

      await streamChatCompletion(
        activeConversationId,
        historyBeforeAssistant,
        {
          onDelta: (chunk) => {
            if (controller.signal.aborted) return;
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantMessageId
                  ? {
                      ...msg,
                      status: "streaming",
                      content: msg.content + chunk,
                    }
                  : msg
              )
            );
          },
          onDone: () => {
            if (controller.signal.aborted) return;
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantMessageId
                  ? { ...msg, status: "complete" }
                  : msg
              )
            );
            setIsGenerating(false);
          },
          onError: (errorMessage) => {
            if (controller.signal.aborted) return;
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantMessageId
                  ? {
                      ...msg,
                      status: "error",
                      errorMessage,
                    }
                  : msg
              )
            );
            setIsGenerating(false);
          },
        },
        controller.signal
      );

      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    },
    []
  );

  const handleSendMessage = useCallback(
    async (text: string) => {
      if (isGenerating) return;

      const userMessage: ChatMessage = {
        id: createId(),
        role: "user",
        content: text,
        status: "complete",
      };

      const assistantMessage: ChatMessage = {
        id: createId(),
        role: "assistant",
        content: "",
        status: "thinking",
      };

      shouldAutoScrollRef.current = true;
      const historyForApi = [...messages.filter((m) => m.status !== "error"), userMessage];

      setMessages((prev) => [...prev, userMessage, assistantMessage]);

      await runAssistantTurn(conversationId, historyForApi, assistantMessage.id);
    },
    [conversationId, isGenerating, messages, runAssistantTurn]
  );

  const handleRetry = useCallback(
    async (failedAssistantId: string) => {
      if (isGenerating) return;

      const failedIndex = messages.findIndex((m) => m.id === failedAssistantId);
      if (failedIndex === -1) return;

      const historyUpToPrompt = messages
        .slice(0, failedIndex)
        .filter((m) => m.status !== "error");

      if (
        historyUpToPrompt.length === 0 ||
        historyUpToPrompt[historyUpToPrompt.length - 1].role !== "user"
      ) {
        return;
      }

      shouldAutoScrollRef.current = true;
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === failedAssistantId
            ? {
                ...msg,
                content: "",
                status: "thinking",
                errorMessage: undefined,
              }
            : msg
        )
      );

      await runAssistantTurn(conversationId, historyUpToPrompt, failedAssistantId);
    },
    [conversationId, isGenerating, messages, runAssistantTurn]
  );

  const handleNewChat = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsGenerating(false);
    setMessages([]);
    setConversationId(createId());
    shouldAutoScrollRef.current = true;
  }, []);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  return (
    <div className="h-dvh w-full flex flex-col overflow-hidden bg-[#F7F8FA] text-zinc-900 dark:bg-[#0E1013] dark:text-zinc-100">
      <Header
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onNewChat={handleNewChat}
        hasMessages={messages.length > 0}
      />

      <main
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto overflow-x-hidden"
      >
        {messages.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="max-w-3xl mx-auto px-3 sm:px-6 py-5 sm:py-7 space-y-5">
            {messages.map((msg) => (
              <MessageItem
                key={msg.id}
                message={msg}
                onRetry={msg.status === "error" ? handleRetry : undefined}
                isBusy={isGenerating}
              />
            ))}
            <div ref={bottomAnchorRef} className="h-2" aria-hidden="true" />
          </div>
        )}
      </main>

      <ChatInput onSend={handleSendMessage} disabled={isGenerating} />
    </div>
  );
}
