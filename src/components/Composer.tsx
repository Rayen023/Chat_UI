import { ArrowUp, Square } from "lucide-react";
import { type FormEvent, type KeyboardEvent } from "react";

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
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      submitDraft();
    }
  };

  const actionIcon = (
    <span
      aria-hidden="true"
      className="chat-action"
      data-streaming={isStreaming}
    >
      <ArrowUp className="h-4 w-4" />
      <Square className="h-4 w-4 fill-current" />
    </span>
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-end gap-2 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 shadow-[var(--shadow-sm)] transition-[border-color,box-shadow] duration-150 ease-out focus-within:border-[var(--accent)] focus-within:shadow-[0_0_0_3px_rgba(29,111,214,0.12)]"
    >
      <div className="chat-input min-w-0 flex-1">
        <span aria-hidden="true">{value} </span>
        <textarea
          name="message"
          autoComplete="off"
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          className="min-h-10 w-full min-w-0 resize-none bg-transparent px-2 py-2 text-base sm:px-3 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />
      </div>
      {isStreaming ? (
        <button
          type="button"
          onClick={(event) => {
            // React can turn this button into a submit button before the click finishes.
            event.preventDefault();
            onStop();
          }}
          aria-label={stopLabel}
          title={stopLabel}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded bg-[var(--text-primary)] text-white transition-[background-color,opacity,transform] duration-150 ease-out hover:opacity-90 motion-safe:active:scale-[0.96]"
        >
          {actionIcon}
        </button>
      ) : (
        <button
          type="submit"
          aria-label={sendLabel}
          title={sendLabel}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded bg-[var(--accent)] text-white shadow-[var(--shadow-xs)] transition-[background-color,opacity,transform] duration-150 ease-out hover:bg-[var(--accent-hover)] motion-safe:active:scale-[0.96]"
        >
          {actionIcon}
        </button>
      )}
    </form>
  );
}
