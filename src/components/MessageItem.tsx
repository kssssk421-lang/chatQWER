import { useState } from "react";
import { AlertCircle, Check, Copy, RotateCcw } from "lucide-react";
import type { ChatMessage } from "../types/chat";
import { copyTextToClipboard } from "../utils/markdown";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface MessageItemProps {
  message: ChatMessage;
  onRetry?: (messageId: string) => void;
  isBusy: boolean;
}

export function MessageItem({ message, onRetry, isBusy }: MessageItemProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyResponse = async () => {
    const ok = await copyTextToClipboard(message.content);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-br-sm px-4 py-3 bg-[#E8ECF2] text-zinc-900 border border-zinc-300/60 dark:bg-[#242933] dark:text-zinc-50 dark:border-zinc-700/50">
          <p className="text-[15px] leading-[1.6] whitespace-pre-wrap break-words">
            {message.content}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div className="w-full max-w-[96%] sm:max-w-[88%] rounded-2xl rounded-bl-sm px-4 py-3.5 sm:px-5 sm:py-4 bg-white border border-zinc-200/80 dark:bg-[#161920] dark:border-zinc-800/80">
        {message.status === "thinking" && !message.content ? (
          <div
            className="flex items-center gap-2.5 py-0.5 text-sm text-zinc-500 dark:text-zinc-400"
            role="status"
            aria-live="polite"
          >
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              <span className="thinking-dot w-1.5 h-1.5 rounded-full bg-[#2563EB] dark:bg-[#5B8DEF]" />
              <span className="thinking-dot w-1.5 h-1.5 rounded-full bg-[#2563EB] dark:bg-[#5B8DEF]" />
              <span className="thinking-dot w-1.5 h-1.5 rounded-full bg-[#2563EB] dark:bg-[#5B8DEF]" />
            </span>
            <span>Pensando...</span>
          </div>
        ) : null}

        {message.content ? (
          <MarkdownRenderer content={message.content} />
        ) : null}

        {message.status === "streaming" ? (
          <div
            className="mt-2.5 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400"
            role="status"
            aria-live="polite"
          >
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              <span className="thinking-dot w-1.5 h-1.5 rounded-full bg-[#2563EB] dark:bg-[#5B8DEF]" />
              <span className="thinking-dot w-1.5 h-1.5 rounded-full bg-[#2563EB] dark:bg-[#5B8DEF]" />
              <span className="thinking-dot w-1.5 h-1.5 rounded-full bg-[#2563EB] dark:bg-[#5B8DEF]" />
            </span>
            <span>Gerando resposta...</span>
          </div>
        ) : null}

        {message.status === "error" ? (
          <div
            className={`${
              message.content ? "mt-3.5 pt-3 border-t border-zinc-200/80 dark:border-zinc-800/80" : ""
            } flex flex-col gap-3`}
            role="alert"
          >
            <div className="flex items-start gap-2.5 text-sm text-red-700 dark:text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="leading-relaxed">
                {message.errorMessage ||
                  "Não foi possível gerar a resposta. Verifique sua conexão e tente novamente."}
              </p>
            </div>
            {onRetry ? (
              <div>
                <button
                  type="button"
                  onClick={() => onRetry(message.id)}
                  disabled={isBusy}
                  className="min-h-[40px] px-3.5 py-2 inline-flex items-center gap-2 rounded-xl text-xs sm:text-sm font-medium border border-red-200 bg-red-50 hover:bg-red-100 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:hover:bg-red-950/70 dark:text-red-300 disabled:opacity-45 disabled:cursor-not-allowed transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Tentar novamente</span>
                </button>
              </div>
            ) : null}
          </div>
        ) : null}

        {message.status === "complete" && message.content ? (
          <div className="mt-3 pt-2.5 border-t border-zinc-100 dark:border-zinc-800/70 flex items-center justify-end">
            <button
              type="button"
              onClick={handleCopyResponse}
              aria-label="Copiar resposta completa"
              className="min-h-[36px] px-2.5 py-1.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800/80 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#5B8DEF]"
            >
              {copied ? (
                <>
                  <Check
                    className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span className="text-emerald-700 dark:text-emerald-400">
                    Copiado
                  </span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copiar resposta</span>
                </>
              )}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
