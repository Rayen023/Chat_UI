import {
  AlertTriangle,
  ArrowDown,
  Bot,
  Check,
  Copy,
  Loader2,
  Mail,
  Pencil,
  RotateCcw,
  User,
} from "lucide-react";
import { memo, type ReactNode, useEffect, useRef, useState } from "react";
import type { ChatErrorCode, ChatMessage, ChatPhase } from "../events";
import { MarkdownContent } from "./MarkdownContent";

export interface TranscriptLabels {
  thinking: string;
  retrieval: string;
  writing: string;
  verification?: string;
  copy: string;
  copied: string;
  retry: string;
  revise?: string;
  contact?: string;
  jumpToLatest: string;
  responseEmpty: string;
  responseFailed: string;
  interrupted: string;
  networkError: string;
}

interface TranscriptProps {
  messages: ChatMessage[];
  phase: ChatPhase | "idle";
  isStreaming: boolean;
  labels: TranscriptLabels;
  assistantAvatarSrc?: string;
  userAvatarSrc?: string;
  assistantName?: string;
  containerClassName?: string;
  onRetry: () => void;
  onRevise?: () => void;
  onContact?: () => void;
  renderMessageExtras?: (message: ChatMessage) => ReactNode;
  renderFeedbackAction?: (lastPair: ChatMessage[]) => ReactNode;
}

function getErrorText(code: ChatErrorCode | undefined, labels: TranscriptLabels): string {
  switch (code) {
    case "response_empty":
      return labels.responseEmpty;
    case "interrupted":
      return labels.interrupted;
    case "network_error":
      return labels.networkError;
    default:
      return labels.responseFailed;
  }
}

function getPhaseLabel(phase: ChatPhase | "idle", labels: TranscriptLabels): string {
  switch (phase) {
    case "retrieval":
      return labels.retrieval;
    case "writing":
      return labels.writing;
    default:
      return labels.thinking;
  }
}

const ACTION_BTN_CLASS =
  "inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] shadow-[var(--shadow-xs)] transition-[background-color,border-color,color,transform] duration-150 ease-out hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] active:scale-[0.96]";

interface MessageRowProps {
  message: ChatMessage;
  isLast: boolean;
  phase: ChatPhase | "idle";
  isStreaming: boolean;
  labels: TranscriptLabels;
  assistantAvatarSrc?: string;
  userAvatarSrc?: string;
  assistantName: string;
  onRetry: () => void;
  onRevise?: () => void;
  onContact?: () => void;
  extras?: ReactNode;
  feedbackAction?: ReactNode;
}

const MessageRow = memo(function MessageRow({
  message,
  isLast,
  phase,
  isStreaming,
  labels,
  assistantAvatarSrc,
  userAvatarSrc,
  assistantName,
  onRetry,
  onRevise,
  onContact,
  extras,
  feedbackAction,
}: MessageRowProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!message.content) return;
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  };

  if (message.role === "user") {
    return (
      <div className="chat-fade-in flex justify-end gap-3">
        <div className="max-w-[min(82%,60ch)] rounded-2xl rounded-br-sm bg-[var(--bg-user)] px-4 py-3 text-[0.95rem] leading-relaxed text-[var(--text-primary)] shadow-[var(--shadow-xs)]">
          <p className="whitespace-pre-wrap text-pretty">{message.content}</p>
        </div>
        {userAvatarSrc ? (
          <img
            src={userAvatarSrc}
            alt=""
            className="mt-1 h-8 w-8 shrink-0 object-contain"
            width={32}
            height={32}
          />
        ) : (
          <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
            <User className="h-4 w-4" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="chat-fade-in flex items-start gap-3">
      {assistantAvatarSrc ? (
        <img
          src={assistantAvatarSrc}
          alt={assistantName}
          className="mt-1 h-8 w-8 shrink-0 object-contain"
          width={32}
          height={32}
        />
      ) : (
        <div
          aria-label={assistantName}
          className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]"
        >
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div className="min-w-0 flex-1 space-y-2.5">
        {message.pending && (
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-border)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] shadow-[var(--shadow-xs)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
            <span>{getPhaseLabel(phase, labels)}</span>
          </div>
        )}

        {(message.content.trim().length > 0 || extras) && (
          <div className="rounded-2xl rounded-tl-sm bg-[var(--bg-surface)] px-5 py-4 shadow-[var(--shadow-sm)] ring-1 ring-[var(--border-subtle)]/70">
            {message.content.trim().length > 0 && (
              <div className="max-w-[68ch]">
                <MarkdownContent content={message.content} />
              </div>
            )}
            {extras && <div className={message.content.trim() ? "mt-4" : ""}>{extras}</div>}
            {!message.pending && !message.error && labels.verification && (
              <p className="mt-3.5 max-w-[68ch] border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--text-muted)]">
                {labels.verification}
              </p>
            )}
          </div>
        )}

        {message.error && (
          <div
            role="alert"
            className="flex max-w-[68ch] items-start gap-2.5 rounded-xl border border-[var(--warning-border)] bg-[var(--warning-bg)] px-3.5 py-2.5 text-sm text-[var(--warning-text)]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{getErrorText(message.errorCode, labels)}</span>
          </div>
        )}

        {isLast && !message.pending && !isStreaming && (
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {!message.error && message.content.trim().length > 0 && (
              <button
                type="button"
                onClick={handleCopy}
                className={ACTION_BTN_CLASS}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span>{copied ? labels.copied : labels.copy}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onRetry}
              className={ACTION_BTN_CLASS}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{labels.retry}</span>
            </button>

            {message.error ? (
              <>
                {onRevise && labels.revise && (
                  <button
                    type="button"
                    onClick={onRevise}
                    className={ACTION_BTN_CLASS}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>{labels.revise}</span>
                  </button>
                )}
                {onContact && labels.contact && (
                  <button
                    type="button"
                    onClick={onContact}
                    className={ACTION_BTN_CLASS}
                  >
                    <Mail className="h-3.5 w-3.5" />
                    <span>{labels.contact}</span>
                  </button>
                )}
              </>
            ) : (
              feedbackAction
            )}
          </div>
        )}
      </div>
    </div>
  );
});

export function Transcript({
  messages,
  phase,
  isStreaming,
  labels,
  assistantAvatarSrc,
  userAvatarSrc,
  assistantName = "Assistant",
  containerClassName = "max-w-3xl",
  onRetry,
  onRevise,
  onContact,
  renderMessageExtras,
  renderFeedbackAction,
}: TranscriptProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [nearBottom, setNearBottom] = useState(true);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setNearBottom(distance < 80);
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !nearBottom) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, phase, nearBottom]);

  const scrollToLatest = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setNearBottom(true);
  };

  const lastMessage = messages[messages.length - 1];
  const lastContent = lastMessage?.content ?? "";
  const lastPair = messages.slice(-2);

  return (
    <main className="relative min-h-0 flex-1">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="h-full overflow-y-auto px-4 py-6 sm:px-6"
      >
        <div className={`mx-auto flex flex-col gap-5 ${containerClassName}`}>
          {messages.map((message, index) => {
            const isLast = index === messages.length - 1;
            return (
              <MessageRow
                key={message.id}
                message={message}
                isLast={isLast}
                phase={isLast ? phase : "idle"}
                isStreaming={isLast ? isStreaming : false}
                labels={labels}
                assistantAvatarSrc={assistantAvatarSrc}
                userAvatarSrc={userAvatarSrc}
                assistantName={assistantName}
                onRetry={onRetry}
                onRevise={onRevise}
                onContact={onContact}
                extras={renderMessageExtras ? renderMessageExtras(message) : undefined}
                feedbackAction={
                  isLast && renderFeedbackAction ? renderFeedbackAction(lastPair) : undefined
                }
              />
            );
          })}
        </div>
      </div>

      {!nearBottom && lastContent !== undefined && messages.length > 0 && (
        <button
          type="button"
          onClick={scrollToLatest}
          className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-[var(--shadow-md)] transition-[background-color,transform] duration-150 ease-out hover:bg-[var(--bg-subtle)] active:scale-[0.96]"
        >
          <ArrowDown className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>{labels.jumpToLatest}</span>
        </button>
      )}
    </main>
  );
}
