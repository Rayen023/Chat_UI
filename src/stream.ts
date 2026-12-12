import { type ChatEvent, parseChatEvent } from "./events";

export class SseDecoder {
  private buffer = "";
  private readonly decoder = new TextDecoder("utf-8");

  push(chunk: Uint8Array): ChatEvent[] {
    this.buffer += this.decoder.decode(chunk, { stream: true });
    return this.drain(false);
  }

  finish(): ChatEvent[] {
    this.buffer += this.decoder.decode();
    return this.drain(true);
  }

  private drain(flushTail: boolean): ChatEvent[] {
    const normalized = this.buffer.replace(/\r\n/g, "\n");
    const frames = normalized.split("\n\n");

    if (!flushTail) {
      this.buffer = frames.pop() ?? "";
    } else {
      this.buffer = "";
    }

    const events: ChatEvent[] = [];
    for (const frame of frames) {
      const parsed = this.parseFrame(frame);
      if (parsed) {
        events.push(parsed);
      }
    }
    return events;
  }

  private parseFrame(frame: string): ChatEvent | null {
    const trimmed = frame.trim();
    if (!trimmed) return null;

    let eventType = "message";
    const dataLines: string[] = [];

    for (const line of trimmed.split("\n")) {
      if (line.startsWith(":")) continue;
      if (line.startsWith("event:")) {
        eventType = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart());
      }
    }

    if (dataLines.length === 0) return null;
    return parseChatEvent(eventType, dataLines.join("\n"));
  }
}

export async function* readSseStream(
  body: ReadableStream<Uint8Array>,
  signal?: AbortSignal,
): AsyncGenerator<ChatEvent> {
  const reader = body.getReader();
  const decoder = new SseDecoder();

  try {
    while (true) {
      if (signal?.aborted) return;
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        for (const event of decoder.push(value)) {
          yield event;
        }
      }
    }
    for (const event of decoder.finish()) {
      yield event;
    }
  } finally {
    reader.releaseLock();
  }
}
