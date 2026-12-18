import type { Components } from "react-markdown";
import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { normalizeMathDelimiters } from "../utils/markdown";
import { CodeBlock } from "./CodeBlock";

interface MarkdownRendererProps {
  content: string;
}

const markdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 mt-5 mb-2.5 first:mt-0">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 mt-5 mb-2 first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-base sm:text-lg font-semibold text-zinc-900 dark:text-zinc-100 mt-4 mb-2 first:mt-0">
      {children}
    </h3>
  ),
  h4: ({ children }) => (
    <h4 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-zinc-100 mt-3.5 mb-1.5 first:mt-0">
      {children}
    </h4>
  ),
  p: ({ children }) => (
    <p className="text-[15px] leading-[1.7] text-zinc-800 dark:text-zinc-200 mb-3 last:mb-0">
      {children}
    </p>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold text-zinc-950 dark:text-white">
      {children}
    </strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  ul: ({ children }) => (
    <ul className="list-disc pl-5 sm:pl-6 mb-3.5 space-y-1.5 text-[15px] leading-[1.65] text-zinc-800 dark:text-zinc-200 last:mb-0">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-5 sm:pl-6 mb-3.5 space-y-1.5 text-[15px] leading-[1.65] text-zinc-800 dark:text-zinc-200 last:mb-0">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="pl-0.5">{children}</li>,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-[#2563EB] dark:text-[#7BA4F7] underline underline-offset-2 decoration-[#2563EB]/40 dark:decoration-[#7BA4F7]/40 hover:decoration-current transition-colors"
    >
      {children}
    </a>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-3.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#11141A] px-4 py-3 text-zinc-700 dark:text-zinc-300">
      {children}
    </blockquote>
  ),
  hr: () => (
    <hr className="my-5 border-0 border-t border-zinc-200 dark:border-zinc-800" />
  ),
  table: ({ children }) => (
    <div className="my-4 w-full overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
      <table className="w-full border-collapse text-left text-sm tabular-nums">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-zinc-100/90 dark:bg-[#131720] border-b border-zinc-200 dark:border-zinc-800">
      {children}
    </thead>
  ),
  th: ({ children }) => (
    <th className="px-3.5 py-2.5 font-semibold text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="px-3.5 py-2.5 text-zinc-700 dark:text-zinc-300 border-t border-zinc-200/70 dark:border-zinc-800/70">
      {children}
    </td>
  ),
  pre: ({ children }) => <>{children}</>,
  code: ({ className, children }) => {
    const match = /language-([\w-]+)/.exec(className || "");
    const rawCode = String(children).replace(/\n$/, "");
    const isBlock = Boolean(match) || rawCode.includes("\n");

    if (isBlock) {
      return <CodeBlock language={match?.[1]} code={rawCode} />;
    }

    return (
      <code className="px-1.5 py-0.5 rounded-md text-[13px] font-mono bg-zinc-200/70 dark:bg-zinc-800/90 text-zinc-900 dark:text-zinc-100">
        {children}
      </code>
    );
  },
};

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const prepared = normalizeMathDelimiters(content);

  return (
    <div className="min-w-0 break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={markdownComponents}
      >
        {prepared}
      </ReactMarkdown>
    </div>
  );
}
