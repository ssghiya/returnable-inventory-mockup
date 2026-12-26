export type CardCandidate = { number: string; confidence: number };

export const normalizeCardNumber = (value: string) => value.normalize('NFKC')
  .replace(/[\u0966-\u096f]/g, (digit) => String(digit.charCodeAt(0) - 0x0966))
  .replace(/\s+/g, '').toUpperCase();

export function cardCandidates(text: string, words: { text: string; confidence: number }[]): CardCandidate[] {
  const candidates = new Map<string, CardCandidate>();
  const add = (text: string, confidence: number) => {
    const number = normalizeCardNumber(text).replace(/^[^A-Z0-9]+|[^A-Z0-9]+$/g, '');
    if (!/^[A-Z0-9][A-Z0-9_-]{1,39}$/.test(number) || !/\d/.test(number)) return;
    if (!candidates.has(number) || confidence > candidates.get(number)!.confidence) candidates.set(number, { number, confidence });
  };
  for (const word of words) add(word.text, word.confidence);
  for (const token of text.match(/[A-Za-z0-9_\u0966-\u096f-]+/g) ?? []) add(token, 0);
  return [...candidates.values()].sort((a, b) => b.confidence - a.confidence);
}
