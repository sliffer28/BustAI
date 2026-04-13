import { useMemo, useState, type ReactNode } from "react";

interface MessageContentProps {
  content: string;
}

interface ParsedBlock {
  type: "paragraph" | "heading" | "list" | "code";
  content?: string;
  level?: number;
  items?: string[];
  language?: string;
}

function parseBlocks(content: string): ParsedBlock[] {
  const normalized = content.replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");
  const blocks: ParsedBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    const trimmed = line.trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    if (trimmed.startsWith("```")) {
      const language = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      index += 1;

      while (index < lines.length && !lines[index].trim().startsWith("```")) {
        codeLines.push(lines[index]);
        index += 1;
      }

      if (index < lines.length && lines[index].trim().startsWith("```")) {
        index += 1;
      }

      blocks.push({
        type: "code",
        language,
        content: codeLines.join("\n"),
      });
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      blocks.push({
        type: "heading",
        level: headingMatch[1].length,
        content: headingMatch[2],
      });
      index += 1;
      continue;
    }

    if (/^[-*]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];

      while (index < lines.length) {
        const nextTrimmed = lines[index].trim();
        if (!nextTrimmed || (!/^[-*]\s+/.test(nextTrimmed) && !/^\d+\.\s+/.test(nextTrimmed))) {
          break;
        }

        items.push(nextTrimmed.replace(/^[-*]\s+/, "").replace(/^\d+\.\s+/, ""));
        index += 1;
      }

      blocks.push({ type: "list", items });
      continue;
    }

    const paragraphLines: string[] = [];
    while (index < lines.length) {
      const nextLine = lines[index];
      const nextTrimmed = nextLine.trim();
      if (
        !nextTrimmed ||
        nextTrimmed.startsWith("```") ||
        /^(#{1,3})\s+/.test(nextTrimmed) ||
        /^[-*]\s+/.test(nextTrimmed) ||
        /^\d+\.\s+/.test(nextTrimmed)
      ) {
        break;
      }

      paragraphLines.push(nextTrimmed);
      index += 1;
    }

    if (paragraphLines.length > 0) {
      blocks.push({ type: "paragraph", content: paragraphLines.join(" ") });
      continue;
    }

    index += 1;
  }

  return blocks;
}

function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("`")) {
      nodes.push(
        <code key={`${match.index}-code`} className="rounded-md bg-slate-900/8 px-1.5 py-0.5 font-mono text-[0.92em] dark-code-inline">
          {token.slice(1, -1)}
        </code>,
      );
    } else {
      nodes.push(
        <strong key={`${match.index}-strong`} className="font-semibold">
          {token.slice(2, -2)}
        </strong>,
      );
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function CopyButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/80 transition hover:bg-white/10"
    >
      {copied ? "Copied" : "Copy code"}
    </button>
  );
}

export default function MessageContent({ content }: MessageContentProps) {
  const blocks = useMemo(() => parseBlocks(content), [content]);

  return (
    <div className="message-markdown space-y-4">
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          const headingClassName =
            block.level === 1
              ? "text-xl font-semibold"
              : block.level === 2
                ? "text-lg font-semibold"
                : "text-base font-semibold";

          return (
            <h4 key={`heading-${index}`} className={headingClassName}>
              {renderInline(block.content ?? "")}
            </h4>
          );
        }

        if (block.type === "list") {
          return (
            <ul key={`list-${index}`} className="space-y-2 pl-5">
              {(block.items ?? []).map((item, itemIndex) => (
                <li key={`list-item-${index}-${itemIndex}`} className="list-disc">
                  {renderInline(item)}
                </li>
              ))}
            </ul>
          );
        }

        if (block.type === "code") {
          return (
            <section key={`code-${index}`} className="overflow-hidden rounded-2xl border border-slate-200/10 bg-[#0a1015]">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
                <span className="text-xs uppercase tracking-[0.2em] text-white/45">
                  {block.language || "code"}
                </span>
                <CopyButton code={block.content ?? ""} />
              </div>
              <pre className="overflow-x-auto px-4 py-4 text-sm leading-7 text-slate-100">
                <code>{block.content}</code>
              </pre>
            </section>
          );
        }

        return (
          <p key={`paragraph-${index}`} className="leading-7">
            {renderInline(block.content ?? "")}
          </p>
        );
      })}
    </div>
  );
}
