import { useEffect, useRef } from "react";

import type { Message } from "../../types";
import ChatMessageBubble from "./ChatMessageBubble";

interface ChatThreadProps {
  isStreaming: boolean;
  messages: Message[];
}

export default function ChatThread({ isStreaming, messages }: ChatThreadProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isStreaming]);

  if (messages.length === 0) {
    return (
      <section className="panel-surface flex flex-1 items-center justify-center p-6 sm:p-8">
        <div className="max-w-lg text-center">
          <p className="text-xs uppercase tracking-[0.3em] text-slate-400">Fresh thread</p>
          <h3 className="mt-3 text-2xl font-semibold text-ink sm:text-3xl">Ask anything running on your own machine.</h3>
          <p className="mt-4 text-sm leading-7 text-slate-600">
            BustAI stores chats locally in SQLite, authenticates users, and streams replies from your selected local model.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="panel-surface flex flex-1 flex-col gap-4 overflow-y-auto p-3 sm:p-4 md:p-6">
      {messages.map((message) => (
        <ChatMessageBubble key={message.id} message={message} />
      ))}

      {isStreaming ? (
        <div className="flex justify-start">
          <div className="rounded-full bg-lagoon/10 px-4 py-2 text-sm text-lagoon">BustAI is thinking...</div>
        </div>
      ) : null}

      <div ref={bottomRef} />
    </section>
  );
}
