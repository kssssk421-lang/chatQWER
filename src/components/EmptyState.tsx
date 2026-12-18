import { BrandMark } from "./BrandMark";

export function EmptyState() {
  return (
    <div className="h-full flex flex-col items-center justify-center px-4 py-10 text-center">
      <div className="w-12 h-12 rounded-2xl bg-white dark:bg-[#161920] border border-zinc-200/90 dark:border-zinc-800/90 flex items-center justify-center mb-5 shadow-xs">
        <BrandMark className="w-7 h-7" />
      </div>
      <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 max-w-md text-balance">
        Como posso ajudar hoje?
      </h2>
      <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400 max-w-md">
        Converse naturalmente, tire dúvidas, explore ideias, peça explicações,
        resolva cálculos ou escreva código.
      </p>
    </div>
  );
}
