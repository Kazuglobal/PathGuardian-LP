import "server-only";

export function tokenize(query: string): string[] {
  const tokens = new Set<string>();
  if (!query) {
    return [];
  }

  const lowered = query.toLowerCase();

  for (const part of lowered
    .split(/[\s、。。，．・!！?？~〜\-_/\\]+/)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 1)) {
    tokens.add(part);
  }

  const cjkSegments =
    lowered.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+/gu) ?? [];
  for (const segment of cjkSegments) {
    if (segment.length > 1) {
      tokens.add(segment);
    }
    for (let i = 0; i < segment.length - 1; i++) {
      const bigram = segment.slice(i, i + 2);
      if (bigram.length > 1) {
        tokens.add(bigram);
      }
    }
  }

  const latin = lowered
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 1);
  for (const chunk of latin) {
    tokens.add(chunk);
  }

  return Array.from(tokens);
}
