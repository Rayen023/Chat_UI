export type ChatPhase = "thinking" | "retrieval" | "writing";

export type ChatErrorCode =
  | "response_empty"
  | "response_failed"
  | "interrupted"
  | "network_error"
  | "rate_limited";

export interface GalleryItem {
  url: string;
  title: string;
  year: string;
  locality: string;
  reference: string;
  description: string;
  match_label: string;
  match_kind: "direct" | "related" | "unverified";
}

export interface ConfirmationPayload {
  summary: string;
  actions?: string[];
}

export type ChatEvent =
  | {
      type: "message.start";
      turn_id: string;
      conversation_id: string;
    }
  | {
      type: "status";
      turn_id: string;
      phase: ChatPhase;
    }
  | {
      type: "text.delta";
      turn_id: string;
      text: string;
    }
  | {
      type: "text.reset";
      turn_id: string;
    }
  | {
      type: "gallery";
      turn_id: string;
      items: GalleryItem[];
    }
  | {
      type: "chart";
      turn_id: string;
      spec: Record<string, unknown>;
    }
  | {
      type: "confirmation";
      turn_id: string;
      confirmation: ConfirmationPayload;
    }
  | {
      type: "message.end";
      turn_id: string;
      conversation_id: string;
      text: string;
    }
  | {
      type: "error";
      turn_id: string;
      code: ChatErrorCode;
    };

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  pending?: boolean;
  error?: boolean;
  errorCode?: ChatErrorCode;
  retryError?: ChatErrorCode;
  interrupted?: boolean;
  gallery?: GalleryItem[];
  charts?: Record<string, unknown>[];
  confirmation?: ConfirmationPayload;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isChatPhase(value: unknown): value is ChatPhase {
  return value === "thinking" || value === "retrieval" || value === "writing";
}

function isChatErrorCode(value: unknown): value is ChatErrorCode {
  return (
    value === "response_empty" ||
    value === "response_failed" ||
    value === "interrupted" ||
    value === "network_error" ||
    value === "rate_limited"
  );
}

function isGalleryItem(value: unknown): value is GalleryItem {
  if (!isObject(value)) return false;
  return typeof value.url === "string" && typeof value.title === "string";
}

export function parseChatEvent(
  eventType: string,
  rawData: string,
): ChatEvent | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawData);
  } catch {
    return null;
  }
  if (
    !isObject(parsed) ||
    typeof parsed.turn_id !== "string" ||
    !parsed.turn_id
  ) {
    return null;
  }

  switch (eventType) {
    case "message.start":
      if (typeof parsed.conversation_id !== "string") return null;
      return {
        type: "message.start",
        turn_id: parsed.turn_id,
        conversation_id: parsed.conversation_id,
      };
    case "status":
      if (!isChatPhase(parsed.phase)) return null;
      return {
        type: "status",
        turn_id: parsed.turn_id,
        phase: parsed.phase,
      };
    case "text.delta":
      if (typeof parsed.text !== "string") return null;
      return {
        type: "text.delta",
        turn_id: parsed.turn_id,
        text: parsed.text,
      };
    case "text.reset":
      return {
        type: "text.reset",
        turn_id: parsed.turn_id,
      };
    case "gallery":
      if (!Array.isArray(parsed.items)) return null;
      return {
        type: "gallery",
        turn_id: parsed.turn_id,
        items: parsed.items.filter(isGalleryItem),
      };
    case "chart":
      if (!isObject(parsed.spec)) return null;
      return {
        type: "chart",
        turn_id: parsed.turn_id,
        spec: parsed.spec,
      };
    case "confirmation":
      if (typeof parsed.summary !== "string") return null;
      return {
        type: "confirmation",
        turn_id: parsed.turn_id,
        confirmation: {
          summary: parsed.summary,
          actions: Array.isArray(parsed.actions)
            ? parsed.actions.filter((a): a is string => typeof a === "string")
            : undefined,
        },
      };
    case "message.end":
      if (
        typeof parsed.conversation_id !== "string" ||
        typeof parsed.text !== "string"
      ) {
        return null;
      }
      return {
        type: "message.end",
        turn_id: parsed.turn_id,
        conversation_id: parsed.conversation_id,
        text: parsed.text,
      };
    case "error":
      return {
        type: "error",
        turn_id: parsed.turn_id,
        code: isChatErrorCode(parsed.code) ? parsed.code : "response_failed",
      };
    default:
      return null;
  }
}
