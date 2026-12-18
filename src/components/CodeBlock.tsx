import { type ReactNode, useMemo, useState } from "react";
import hljs from "highlight.js";
import { Check, Copy } from "lucide-react";
import { copyTextToClipboard } from "../utils/markdown";

interface CodeBlockProps {
  language?: string;
  code: string;
}

function renderHighlightedHtmlToNodes(html: string): ReactNode[] {
  if (typeof DOMParser === "undefined") {
    return [html];
  }

  const doc = new DOMParser().parseFromString(html, "text/html");

  const convertNode = (node: ChildNode, keyPrefix: string): ReactNode => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      const children = Array.from(el.childNodes).map((child, idx) =>
        convertNode(child, `${keyPrefix}-${idx}`)
      );

      if (el.tagName.toLowerCase() === "span") {
        return (
          <span key={keyPrefix} className={el.className}>
            {children}
          </span>
        );
      }

      return <span key={keyPrefix}>{children}</span>;
    }

    return null;
  };

  return Array.from(doc.body.childNodes).map((node, idx) =>
    convertNode(node, `hljs-${idx}`)
  );
}

export function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const { highlightedNodes, displayLanguage } = useMemo(() => {
    const cleanLang = language?.trim().toLowerCase() || "";
    try {
      if (cleanLang && hljs.getLanguage(cleanLang)) {
        const result = hljs.highlight(code, {
          language: cleanLang,
          ignoreIllegals: true,
        });
        return {
          highlightedNodes: renderHighlightedHtmlToNodes(result.value),
          displayLanguage: cleanLang,
        };
      }

      if (code.trim().length > 0) {
        const auto = hljs.highlightAuto(code);
        return {
          highlightedNodes: renderHighlightedHtmlToNodes(auto.value),
          displayLanguage: cleanLang || auto.language || "código",
        };
      }
    } catch {
      // Fallback to plain text
    }

    return {
      highlightedNodes: [code],
      displayLanguage: cleanLang || "texto",
    };
  }, [code, language]);

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(code);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <div className="my-3.5 rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 bg-[#F3F5F8] dark:bg-[#0D1015]">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-zinc-200/80 dark:border-zinc-800/90 bg-zinc-100/80 dark:bg-[#141820]">
        <span className="text-xs font-mono text-zinc-600 dark:text-zinc-400 select-none">
          {displayLanguage}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copiar código"
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] dark:focus-visible:ring-[#5B8DEF]"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span className="text-emerald-700 dark:text-emerald-400">Copiado</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copiar</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto p-3.5 sm:p-4">
        <pre className="m-0 text-[13px] leading-[1.6] font-mono">
          <code className="hljs">{highlightedNodes}</code>
        </pre>
      </div>
    </div>
  );
}
