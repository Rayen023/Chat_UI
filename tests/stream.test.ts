import { describe, expect, it } from "vitest";
import { SseDecoder } from "../src/stream";

describe("SseDecoder", () => {
  it("decodes frames split across arbitrary byte chunks and multi-byte UTF-8", () => {
    const decoder = new SseDecoder();
    const encoder = new TextEncoder();

    const payload =
      'event: message.start\ndata: {"turn_id":"t1","conversation_id":"c1"}\n\n' +
      'event: text.delta\ndata: {"turn_id":"t1","text":"Acadie — éàç"}\n\n' +
      'event: message.end\ndata: {"turn_id":"t1","conversation_id":"c1","text":"Acadie — éàç"}\n\n';

    const bytes = encoder.encode(payload);
    const events = [];
    for (let i = 0; i < bytes.length; i += 7) {
      events.push(...decoder.push(bytes.slice(i, i + 7)));
    }
    events.push(...decoder.finish());

    expect(events).toEqual([
      { type: "message.start", turn_id: "t1", conversation_id: "c1" },
      { type: "text.delta", turn_id: "t1", text: "Acadie — éàç" },
      {
        type: "message.end",
        turn_id: "t1",
        conversation_id: "c1",
        text: "Acadie — éàç",
      },
    ]);
  });

  it("handles CRLF, gallery, chart, confirmation, and malformed JSON", () => {
    const decoder = new SseDecoder();
    const encoder = new TextEncoder();

    const payload =
      'event: status\r\ndata: {"turn_id":"t2","phase":"retrieval"}\r\n\r\n' +
      'event: gallery\r\ndata: {"turn_id":"t2","items":[{"url":"https://example.com/a.jpg","title":"Photo A","year":"1977","locality":"Moncton","reference":"E1","description":"","match_label":"Direct","match_kind":"direct"}]}\r\n\r\n' +
      'event: chart\r\ndata: {"turn_id":"t2","spec":{"data":[],"layout":{}}}\r\n\r\n' +
      'event: confirmation\r\ndata: {"turn_id":"t2","summary":"Confirmer la requête","actions":["approve","edit","cancel"]}\r\n\r\n' +
      "event: text.delta\r\ndata: {not-json}\r\n\r\n" +
      'event: error\r\ndata: {"turn_id":"t2","code":"response_failed"}\r\n\r\n';

    const events = [
      ...decoder.push(encoder.encode(payload)),
      ...decoder.finish(),
    ];

    expect(events).toHaveLength(5);
    expect(events[0]).toEqual({ type: "status", turn_id: "t2", phase: "retrieval" });
    expect(events[1].type).toBe("gallery");
    expect(events[2].type).toBe("chart");
    expect(events[3].type).toBe("confirmation");
    expect(events[4]).toEqual({ type: "error", turn_id: "t2", code: "response_failed" });
  });
});
