import { useEffect, useCallback, useRef, useState } from "react";
import type { ChatErrorCode, ChatMessage, ChatPhase } from "./events";
import { readSseStream } from "./stream";

export interface SendTurnPayload {
  turn_id: string;
  message: string;
  conversation_id: string | null;
  history: Array<{ role: "user" | "assistant"; content: string }>;
}

export interface UseChatOptions {
  endpoint?: string;
  buildRequestBody?: (payload: SendTurnPayload) => Record<string, unknown>;
}

function createId(): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function useChat(options: UseChatOptions = {}) {
  const endpoint = options.endpoint ?? "/api/chat";
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [phase, setPhase] = useState<ChatPhase | "idle">("idle");
  const [isStreaming, setIsStreaming] = useState(false);

  useEffect(() => {
    if (!draft.trim()) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft]);

  const abortRef = useRef<AbortController | null>(null);
  const activeTurnRef = useRef<string | null>(null);
  const messagesRef = useRef<ChatMessage[]>(messages);
  messagesRef.current = messages;

  const updateAssistant = useCallback(
    (assistantId: string, updater: (msg: ChatMessage) => ChatMessage) => {
      setMessages((prev) =>
        prev.map((msg) => (msg.id === assistantId ? updater(msg) : msg)),
      );
    },
    [],
  );

  const runTurn = useCallback(
    async (
      question: string,
      baseMessages: ChatMessage[],
      assistantId: string,
      activeConversationId: string | null,
      previousAnswer?: ChatMessage,
    ) => {
      const turnId = createId();
      activeTurnRef.current = turnId;
      const controller = new AbortController();
      abortRef.current = controller;

      setIsStreaming(true);
      setPhase("thinking");

      const history = baseMessages
        .filter(
          (msg) => !msg.error && !msg.pending && msg.content.trim().length > 0,
        )
        .map((msg) => ({ role: msg.role, content: msg.content }));

      const basePayload: SendTurnPayload = {
        turn_id: turnId,
        message: question,
        conversation_id: activeConversationId,
        history,
      };
      const requestBody = options.buildRequestBody
        ? options.buildRequestBody(basePayload)
        : basePayload;

      let succeeded = false;
      let finishedCleanly = false;
      let accumulated = "";

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        });

        if (response.status === 429) {
          finishedCleanly = true;
          updateAssistant(assistantId, (msg) => ({
            ...msg,
            content: accumulated,
            pending: false,
            error: true,
            errorCode: "rate_limited",
          }));
          return;
        }

        if (!response.ok || !response.body) {
          throw new Error(`HTTP ${response.status}`);
        }

        for await (const event of readSseStream(
          response.body,
          controller.signal,
        )) {
          if (activeTurnRef.current !== turnId) {
            return;
          }
          if (event.turn_id !== turnId) {
            continue;
          }

          if (event.type === "message.start") {
            setConversationId(event.conversation_id);
          } else if (event.type === "status") {
            setPhase(event.phase);
          } else if (event.type === "text.reset") {
            accumulated = "";
            updateAssistant(assistantId, (msg) => ({ ...msg, content: "" }));
          } else if (event.type === "text.delta") {
            accumulated += event.text;
            const snapshot = accumulated;
            updateAssistant(assistantId, (msg) => ({
              ...msg,
              content: snapshot,
            }));
          } else if (event.type === "gallery") {
            updateAssistant(assistantId, (msg) => ({
              ...msg,
              gallery: event.items,
            }));
          } else if (event.type === "chart") {
            updateAssistant(assistantId, (msg) => ({
              ...msg,
              charts: [...(msg.charts ?? []), event.spec],
            }));
          } else if (event.type === "confirmation") {
            updateAssistant(assistantId, (msg) => ({
              ...msg,
              confirmation: event.confirmation,
            }));
          } else if (event.type === "message.end") {
            succeeded = true;
            finishedCleanly = true;
            setConversationId(event.conversation_id);
            updateAssistant(assistantId, (msg) => ({
              ...msg,
              content: event.text,
              pending: false,
              error: false,
              interrupted: false,
            }));
          } else if (event.type === "error") {
            finishedCleanly = true;
            const code: ChatErrorCode = event.code;
            updateAssistant(assistantId, (msg) => ({
              ...msg,
              content: accumulated,
              pending: false,
              error: true,
              errorCode: code,
            }));
          }
        }

        if (!finishedCleanly && activeTurnRef.current === turnId) {
          updateAssistant(assistantId, (msg) => ({
            ...msg,
            content: accumulated,
            pending: false,
            error: true,
            interrupted: true,
            errorCode: "interrupted",
          }));
        }
      } catch (error) {
        if (activeTurnRef.current !== turnId) {
          return;
        }
        const aborted =
          error instanceof DOMException && error.name === "AbortError";
        updateAssistant(assistantId, (msg) => ({
          ...msg,
          content: accumulated,
          pending: false,
          error: true,
          interrupted: aborted || accumulated.length > 0,
          errorCode: aborted ? "interrupted" : "network_error",
        }));
      } finally {
        if (activeTurnRef.current === turnId) {
          if (!succeeded && previousAnswer) {
            setConversationId(activeConversationId);
            updateAssistant(assistantId, (failed) => ({
              ...previousAnswer,
              retryError: failed.errorCode ?? "response_failed",
            }));
          }
          activeTurnRef.current = null;
          abortRef.current = null;
          setIsStreaming(false);
          setPhase("idle");
        }
      }
    },
    [endpoint, options, updateAssistant],
  );

  const sendMessage = useCallback(
    async (rawText: string) => {
      const question = rawText.trim();
      if (!question || activeTurnRef.current !== null) return;

      const userMsg: ChatMessage = {
        id: createId(),
        role: "user",
        content: question,
      };
      const assistantId = createId();
      const pendingAssistant: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        pending: true,
      };

      const historyBase = messagesRef.current;
      setMessages([...historyBase, userMsg, pendingAssistant]);
      await runTurn(question, historyBase, assistantId, conversationId);
    },
    [conversationId, runTurn],
  );

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const regenerate = useCallback(async () => {
    if (activeTurnRef.current !== null) return;
    const current = messagesRef.current;
    if (current.length < 2) return;

    const last = current[current.length - 1];
    const prev = current[current.length - 2];
    if (last.role !== "assistant" || prev.role !== "user") return;

    const historyBase = current.slice(0, -2);
    const assistantId = createId();
    const pendingAssistant: ChatMessage = {
      id: assistantId,
      role: "assistant",
      content: "",
      pending: true,
    };

    setMessages([...historyBase, prev, pendingAssistant]);
    await runTurn(
      prev.content,
      historyBase,
      assistantId,
      conversationId,
      last.error ? undefined : last,
    );
  }, [conversationId, runTurn]);

  const dropLastFailedPair = useCallback((): string | null => {
    if (activeTurnRef.current !== null) return null;
    const current = messagesRef.current;
    if (current.length < 2) return null;
    const last = current[current.length - 1];
    const prev = current[current.length - 2];
    if (last.role !== "assistant" || !last.error || prev.role !== "user") {
      return null;
    }
    setMessages(current.slice(0, -2));
    return prev.content;
  }, []);

  const reviseLastFailed = useCallback((): string | null => {
    const failed = dropLastFailedPair();
    if (failed) {
      setDraft((current) =>
        current.trim() ? current + "\n" + failed : failed,
      );
    }
    return failed;
  }, [dropLastFailedPair]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    activeTurnRef.current = null;
    abortRef.current = null;
    setMessages([]);
    setDraft("");
    setConversationId(null);
    setIsStreaming(false);
    setPhase("idle");
  }, []);

  return {
    messages,
    setMessages,
    draft,
    setDraft,
    conversationId,
    setConversationId,
    phase,
    isStreaming,
    sendMessage,
    stop,
    regenerate,
    dropLastFailedPair,
    reviseLastFailed,
    reset,
  };
}
