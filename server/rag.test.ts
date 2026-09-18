import { describe, expect, it } from "vitest";
import { buildGroundedPrompt, chunkText, hasSufficientContext } from "../shared/rag";

describe("AskDocs grounding utilities", () => {
  it("chunks text with overlap and preserves all source words", () => {
    const words = Array.from({ length: 1_050 }, (_, index) => `word${index}`);
    const chunks = chunkText(words.join(" "), 500, 50);

    expect(chunks).toHaveLength(3);
    expect(chunks[0]?.split(" ")).toHaveLength(500);
    expect(chunks[1]?.startsWith("word450")).toBe(true);
    expect(chunks[2]?.endsWith("word1049")).toBe(true);
  });

  it("builds a citation-first prompt with only the last six turns", () => {
    const prompt = buildGroundedPrompt(
      "What is the SLA?",
      [{ source: "playbook.pdf", page: 2, chunkId: "c-1", text: "Acknowledge P1 in 15 minutes.", score: 0.94 }],
      Array.from({ length: 8 }, (_, index) => ({ role: index % 2 ? "assistant" as const : "user" as const, content: `turn ${index}` })),
    );

    expect(prompt).toContain("Acknowledge P1 in 15 minutes.");
    expect(prompt).toContain("Cite every factual claim");
    expect(prompt).toContain("turn 7");
    expect(prompt).not.toContain("turn 0");
  });

  it("rejects weak retrieval context so the caller can use the fallback answer", () => {
    expect(hasSufficientContext([{ source: "faq.txt", chunkId: "c-1", text: "No match", score: 0.42 }])).toBe(false);
    expect(hasSufficientContext([{ source: "faq.txt", chunkId: "c-2", text: "Strong match", score: 0.81 }])).toBe(true);
  });
});
