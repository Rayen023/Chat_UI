import { ArrowUp, Square } from "lucide-react";
import { type FormEvent, type KeyboardEvent, useEffect, useRef } from "react";

interface ComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  onStop: () => void;
  isStreaming: boolean;
  placeholder: string;
  sendLabel: string;
  stopLabel: string;
}

export function Composer({
  value,
  onChange,
  onSubmit,
  onStop,
  isStreaming,
  placeholder,
  sendLabel,
  stopLabel,
}: ComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [value]);

  const submitDraft = () => {
    if (isStreaming) return;
    const trimmed = value.trim();
    if (!trimmed) return;
    onChange("");
    onSubmit(trimmed);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    submitDraft();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submitDraft();
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-end gap-2 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 shadow-[var(--shadow-sm)] transition-[border-color,box-shadow] duration-150 ease-out focus-within:border-[var(--accent)] focus-within:shadow-[0_0_0_3px_rgba(29,111,214,0.12)]"
    >
      <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={placeholder}
        className="max-h-44 min-h-[2.5rem] flex-1 resize-none bg-transparent px-3 py-2 text-[0.95rem] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
      />
      {isStreaming ? (
        <button
          type="button"
          onClick={onStop}
          aria-label={stopLabel}
          title={stopLabel}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--text-primary)] text-white transition-[background-color,opacity,transform] duration-150 ease-out hover:opacity-90 active:scale-[0.96]"
        >
          <Square className="h-4 w-4 fill-current" />
        </button>
      ) : (
        <button
          type="submit"
          disabled={!value.trim()}
          aria-label={sendLabel}
          title={sendLabel}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-white shadow-[var(--shadow-xs)] transition-[background-color,opacity,transform] duration-150 ease-out hover:bg-[var(--accent-hover)] active:scale-[0.96] disabled:opacity-40"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}
    </form>
  );
}
