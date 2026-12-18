import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";

interface ChatInputProps {
  onSend: (text: string) => void;
  disabled: boolean;
}

const MAX_TEXTAREA_HEIGHT = 180;

export function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const resizeTextarea = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    const nextHeight = Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT);
    el.style.height = `${nextHeight}px`;
  };

  useEffect(() => {
    resizeTextarea();
  }, [value]);

  const canSend = value.trim().length > 0 && !disabled;

  const submitMessage = () => {
    if (!canSend) return;
    const trimmed = value.trim();
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    onSend(trimmed);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submitMessage();
    }
  };

  return (
    <div className="shrink-0 px-3 sm:px-6 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[#F7F8FA] via-[#F7F8FA] to-transparent dark:from-[#0E1013] dark:via-[#0E1013]">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-end gap-2 rounded-2xl border border-zinc-200/90 dark:border-zinc-800/90 bg-white dark:bg-[#171A21] p-2 shadow-xs transition-colors duration-150 focus-within:border-[#2563EB]/70 dark:focus-within:border-[#5B8DEF]/70">
          <label htmlFor="chat-message-input" className="sr-only">
            Escreva sua mensagem
          </label>
          <textarea
            id="chat-message-input"
            ref={textareaRef}
            rows={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Escreva sua mensagem..."
            aria-label="Campo de mensagem"
            className="flex-1 min-h-[44px] max-h-[180px] resize-none bg-transparent px-2.5 py-2.5 text-base sm:text-[15px] leading-[1.5] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none overflow-y-auto"
          />
          <button
            type="button"
            onClick={submitMessage}
            disabled={!canSend}
            aria-label="Enviar mensagem"
            title="Enviar mensagem (Enter)"
            className="min-w-[44px] min-h-[44px] shrink-0 inline-flex items-center justify-center rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] dark:bg-[#5B8DEF] dark:hover:bg-[#4B7DE0] text-white disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:bg-[#2563EB] dark:disabled:hover:bg-[#5B8DEF] transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#5B8DEF] dark:focus-visible:ring-offset-[#171A21]"
          >
            <ArrowUp className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        <p className="hidden sm:block mt-1.5 text-center text-[11px] text-zinc-400 dark:text-zinc-500 select-none">
          Enter para enviar · Shift + Enter para quebrar linha
        </p>
      </div>
    </div>
  );
}
