import { Moon, Plus, Sun } from "lucide-react";
import type { ThemeMode } from "../types/chat";
import { BrandMark } from "./BrandMark";

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNewChat: () => void;
  hasMessages: boolean;
}

export function Header({
  theme,
  onToggleTheme,
  onNewChat,
  hasMessages,
}: HeaderProps) {
  return (
    <header className="shrink-0 h-14 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-white/85 dark:bg-[#13161B]/90 backdrop-blur-md">
      <div className="h-full max-w-4xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandMark className="w-7 h-7 shrink-0" />
          <h1 className="text-base sm:text-lg font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 whitespace-nowrap shrink-0">
            Minha IA
          </h1>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"
            }
            title={
              theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"
            }
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800/70 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#5B8DEF]"
          >
            {theme === "dark" ? (
              <Sun className="w-[18px] h-[18px]" aria-hidden="true" />
            ) : (
              <Moon className="w-[18px] h-[18px]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onNewChat}
            disabled={!hasMessages}
            aria-label="Iniciar nova conversa"
            className="min-h-[44px] px-3.5 sm:px-4 inline-flex items-center gap-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 border border-zinc-200 dark:border-zinc-700/80 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 dark:bg-[#1B1F27] dark:hover:bg-[#232833] dark:text-zinc-100 disabled:opacity-45 disabled:cursor-not-allowed transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#5B8DEF]"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Nova conversa</span>
          </button>
        </div>
      </div>
    </header>
  );
}
