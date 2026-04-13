import type { Message } from "../../types";
import { resolveAssetUrl } from "../../lib/api";
import MessageContent from "./MessageContent";

interface ChatMessageBubbleProps {
  message: Message;
}

export default function ChatMessageBubble({ message }: ChatMessageBubbleProps) {
  const isUser = message.role === "user";
  const labelClassName = isUser ? "text-white/70" : "text-slate-500";
  const attachments = message.attachments ?? [];

  return (
    <div className={`stagger-fade flex ${isUser ? "justify-end" : "justify-start"}`}>
      <article
        className={`max-w-[88%] rounded-[24px] px-4 py-3 shadow-sm sm:max-w-[80%] sm:rounded-[28px] sm:px-5 sm:py-4 lg:max-w-3xl ${
          isUser
            ? "bg-slate-900 text-white"
            : "border border-white/70 bg-white/85 text-ink backdrop-blur"
        }`}
      >
        <p className={`mb-2 text-xs uppercase tracking-[0.25em] ${labelClassName}`}>
          {isUser ? "You" : "BustAI"}
        </p>
        {isUser ? (
          <div className="whitespace-pre-wrap text-sm leading-7">{message.content}</div>
        ) : (
          <MessageContent content={message.content} />
        )}
        {attachments.length > 0 ? (
          <div className="mt-4 grid gap-3">
            {attachments.map((attachment) => {
              const isImage = attachment.content_type?.startsWith("image/");
              const href = resolveAssetUrl(attachment.url_path);

              return (
                <a
                  key={attachment.id}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className={`rounded-2xl border px-3 py-3 transition ${
                    isUser
                      ? "border-white/10 bg-white/5 hover:bg-white/10"
                      : "border-slate-200/70 bg-slate-50/70 hover:bg-slate-100/80"
                  }`}
                >
                  {isImage ? (
                    <img
                      src={href}
                      alt={attachment.original_filename}
                      className="mb-3 max-h-56 w-full rounded-xl object-cover"
                    />
                  ) : null}
                  <p className="text-sm font-medium">{attachment.original_filename}</p>
                  <p className={`mt-1 text-xs ${isUser ? "text-white/60" : "text-slate-500"}`}>
                    {attachment.content_type ?? "file"} | {Math.max(1, Math.round(attachment.size_bytes / 1024))} KB
                  </p>
                </a>
              );
            })}
          </div>
        ) : null}
        {!isUser && message.model_name ? (
          <p className="mt-3 text-xs text-slate-500">Generated with {message.model_name}</p>
        ) : null}
      </article>
    </div>
  );
}
