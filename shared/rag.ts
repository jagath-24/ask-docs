export type RetrievedContext = {
  source: string;
  page?: number;
  chunkId: string;
  text: string;
  score: number;
};

export function chunkText(text: string, chunkSize = 500, overlap = 50): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  if (overlap >= chunkSize) throw new Error("overlap must be smaller than chunkSize");

  const chunks: string[] = [];
  const step = chunkSize - overlap;
  for (let start = 0; start < words.length; start += step) {
    const chunk = words.slice(start, start + chunkSize).join(" ");
    if (chunk) chunks.push(chunk);
    if (start + chunkSize >= words.length) break;
  }
  return chunks;
}

export function buildGroundedPrompt(
  question: string,
  contexts: RetrievedContext[],
  history: Array<{ role: "user" | "assistant"; content: string }> = [],
): string {
  const contextBlock = contexts
    .map((context, index) => `[${index + 1}] ${context.source}${context.page ? ` · page ${context.page}` : ""}\n${context.text}`)
    .join("\n\n");
  const historyBlock = history.slice(-6).map((turn) => `${turn.role}: ${turn.content}`).join("\n");

  return [
    "You are AskDocs, a grounded document assistant.",
    "Answer only using the source context below. Never fill gaps with general knowledge or guesses.",
    "Cite every factual claim using the source number format [1], [2], etc.",
    "If the context does not contain the answer, reply exactly: I couldn't find this in your documents.",
    historyBlock ? `Conversation history:\n${historyBlock}` : "",
    `Source context:\n${contextBlock || "(no relevant context)"}`,
    `Question:\n${question.trim()}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function hasSufficientContext(contexts: RetrievedContext[], threshold = 0.68): boolean {
  return contexts.some((context) => context.score >= threshold);
}
