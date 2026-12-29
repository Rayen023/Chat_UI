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

type MarkdownRenderer = typeof import("./MarkdownContent").MarkdownContent;

export interface TranscriptLabels {
  thinking: string;
  retrieval: string;
  writing: string;
  verification?: string;
  copy: string;
  copied: string;
  copyFailed?: string;
  completed?: string;
  replaceAnswer?: string;
  retry: string;
  revise?: string;
  contact?: string;
  jumpToLatest: string;
  responseEmpty: string;
  responseFailed: string;
  interrupted: string;
  networkError: string;
  rateLimited?: string;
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

function getErrorText(
  code: ChatErrorCode | undefined,
  labels: TranscriptLabels,
): string {
  switch (code) {
    case "response_empty":
      return labels.responseEmpty;
    case "interrupted":
      return labels.interrupted;
    case "network_error":
      return labels.networkError;
    case "rate_limited":
      return labels.rateLimited ?? labels.responseFailed;
    default:
      return labels.responseFailed;
  }
}

function getPhaseLabel(
  phase: ChatPhase | "idle",
  labels: TranscriptLabels,
): string {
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
  "inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] shadow-[var(--shadow-xs)] transition-[background-color,border-color,color,transform] duration-150 ease-out hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] active:scale-[0.96]";

interface MessageRowProps {
  Markdown: MarkdownRenderer | null;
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
  Markdown,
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
  const [copyFailed, setCopyFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!message.content) return;
    try {
      setCopyFailed(false);
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopyFailed(true);
    }
  };

  if (message.role === "user") {
    return (
      <div className="chat-fade-in flex justify-end gap-2 sm:gap-3">
        <div className="max-w-[min(82%,60ch)] rounded-md bg-[var(--bg-user)] px-4 py-3 text-[0.95rem] leading-relaxed text-[var(--text-primary)] shadow-[var(--shadow-xs)]">
          <p className="whitespace-pre-wrap wrap-anywhere text-pretty">
            {message.content}
          </p>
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
          <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
            <User className="h-4 w-4" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="chat-fade-in flex items-start gap-2 sm:gap-3">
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
          className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]"
        >
          <Bot className="h-4 w-4" />
        </div>
      )}

      <div className="min-w-0 flex-1 space-y-2.5">
        {message.pending && (
          <div className="inline-flex items-center gap-2 rounded border border-[var(--accent-border)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] shadow-[var(--shadow-xs)]">
            <Loader2 className="h-3.5 w-3.5 motion-safe:animate-spin text-[var(--accent)]" />
            <span>{getPhaseLabel(phase, labels)}</span>
          </div>
        )}

        {(message.content.trim().length > 0 || extras) && (
          <div className="rounded-md bg-[var(--bg-surface)] p-3 sm:px-5 sm:py-4 shadow-[var(--shadow-sm)] ring-1 ring-[var(--border-subtle)]/70">
            {message.content.trim().length > 0 && (
              <div className="max-w-[68ch]">
                {Markdown ? (
                  <Markdown content={message.content} />
                ) : (
                  <p className="whitespace-pre-wrap wrap-anywhere text-[0.95rem] text-[var(--text-primary)]">
                    {message.content}
                  </p>
                )}
              </div>
            )}
            {extras && (
              <div className={message.content.trim() ? "mt-4" : ""}>
                {extras}
              </div>
            )}
            {!message.pending && !message.error && labels.verification && (
              <p className="mt-3.5 max-w-[68ch] border-t border-[var(--border-subtle)] pt-2.5 text-xs text-[var(--text-muted)]">
                {labels.verification}
              </p>
            )}
          </div>
        )}

        <span role="status" className={copyFailed ? "text-xs" : "sr-only"}>
          {copyFailed
            ? (labels.copyFailed ?? "Copy failed")
            : copied
              ? labels.copied
              : ""}
        </span>
        {(message.error || message.retryError) && (
          <div
            role="alert"
            className="flex max-w-[68ch] items-start gap-2.5 rounded-md border border-[var(--warning-border)] bg-[var(--warning-bg)] px-3.5 py-2.5 text-sm text-[var(--warning-text)]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {getErrorText(message.retryError ?? message.errorCode, labels)}
            </span>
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
              onClick={() => {
                if (
                  message.error ||
                  window.confirm(labels.replaceAnswer ?? "Replace this answer?")
                )
                  onRetry();
              }}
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

  const [Markdown, setMarkdown] = useState<MarkdownRenderer | null>(null);
  const hasMessages = messages.length > 0;

  // Load while the first answer is pending. Keep plain text usable if the chunk fails.
  useEffect(() => {
    if (!hasMessages || Markdown) return;
    let active = true;
    import("./MarkdownContent").then(
      ({ MarkdownContent }) => {
        if (active) setMarkdown(() => MarkdownContent);
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, [hasMessages, Markdown]);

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
  }, [messages, phase, nearBottom, Markdown]);

  const scrollToLatest = () => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({
      top: el.scrollHeight,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
    setNearBottom(true);
  };

  const lastMessage = messages[messages.length - 1];
  const lastContent = lastMessage?.content ?? "";
  const lastPair = messages.slice(-2);

  return (
    <main id="chat-main" tabIndex={-1} className="relative min-h-0 flex-1">
      <h1 className="sr-only">{assistantName}</h1>
      <div className="sr-only" role="status" aria-atomic="true">
        {isStreaming
          ? getPhaseLabel(phase, labels)
          : lastMessage?.role === "assistant" &&
              !lastMessage.error &&
              !lastMessage.retryError
            ? labels.completed
            : ""}
      </div>
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="h-full overflow-y-auto px-4 py-6 sm:px-6"
      >
        <div
          className={`chat-history mx-auto flex flex-col gap-6 sm:gap-8 ${containerClassName}`}
        >
          {messages.map((message, index) => {
            const isLast = index === messages.length - 1;
            return (
              <MessageRow
                key={message.id}
                Markdown={Markdown}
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
                extras={
                  renderMessageExtras ? renderMessageExtras(message) : undefined
                }
                feedbackAction={
                  isLast && renderFeedbackAction
                    ? renderFeedbackAction(lastPair)
                    : undefined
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
          className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] shadow-[var(--shadow-md)] transition-[background-color,transform] duration-150 ease-out hover:bg-[var(--bg-subtle)] active:scale-[0.96]"
        >
          <ArrowDown className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>{labels.jumpToLatest}</span>
        </button>
      )}
    </main>
  );
}
