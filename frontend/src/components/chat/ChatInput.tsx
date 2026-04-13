import { useRef, useState } from "react";

interface ChatInputProps {
  disabled?: boolean;
  isStreaming: boolean;
  onSend: (content: string, files: File[]) => Promise<void>;
}

export default function ChatInput({ disabled = false, isStreaming, onSend }: ChatInputProps) {
  const [value, setValue] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function handleSubmit() {
    const trimmed = value.trim();
    if ((!trimmed && files.length === 0) || disabled || isStreaming) {
      return;
    }

    setValue("");
    const selectedFiles = [...files];
    setFiles([]);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    await onSend(trimmed, selectedFiles);
  }

  return (
    <section className="panel-surface px-3 py-3 sm:px-4 sm:py-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          multiple
          disabled={disabled || isStreaming}
          onChange={(event) => {
            const nextFiles = Array.from(event.target.files ?? []);
            setFiles(nextFiles);
          }}
          className="hidden"
          id="chat-file-upload"
        />
        <button
          type="button"
          disabled={disabled || isStreaming}
          onClick={() => inputRef.current?.click()}
          className="themed-control rounded-2xl px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-60"
        >
          Add files
        </button>
        <p className="text-xs text-slate-500">Images, text, code, CSV, JSON and other small files</p>
      </div>

      {files.length > 0 ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {files.map((file) => (
            <div key={`${file.name}-${file.lastModified}`} className="themed-control flex items-center gap-2 rounded-2xl px-3 py-2 text-xs">
              <span className="max-w-[180px] truncate">{file.name}</span>
              <button
                type="button"
                onClick={() =>
                  setFiles((previous) =>
                    previous.filter((entry) => entry.name !== file.name || entry.lastModified !== file.lastModified),
                  )
                }
                className="text-slate-500 transition hover:text-rose-500"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 md:flex-row md:items-end">
        <textarea
          value={value}
          disabled={disabled || isStreaming}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void handleSubmit();
            }
          }}
          placeholder="Message your local model..."
          rows={3}
          className="themed-input min-h-[84px] flex-1 resize-none rounded-3xl px-4 py-3 text-sm text-ink outline-none transition focus:border-lagoon/40 sm:min-h-[88px]"
        />

        <button
          type="button"
          disabled={disabled || isStreaming || (!value.trim() && files.length === 0)}
          onClick={() => void handleSubmit()}
          className="w-full rounded-3xl bg-gradient-to-r from-lagoon to-emerald-500 px-6 py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 md:w-auto"
        >
          {isStreaming ? "Streaming..." : "Send"}
        </button>
      </div>
    </section>
  );
}
