// Use dictionary boundaries where spaces do not separate words. Offsets are
// UTF-16 indices, matching both browser selections and the Markdown source map.
const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'word' }) : null;

export function includeTouchedWords(text: string, from: number, to: number): [number, number] {
  if (segmenter) {
    const words = segmenter.segment(text);
    if (from === to) {
      // The editor also uses a caret (no selection) to resize an existing mark.
      const right = words.containing(from), left = words.containing(from - 1);
      const word = right?.isWordLike ? right : left?.isWordLike ? left : null;
      return word ? [word.index, word.index + word.segment.length] : [from, to];
    }
    const first = words.containing(from), last = words.containing(to - 1);
    return [first?.isWordLike ? first.index : from, last?.isWordLike ? last.index + last.segment.length : to];
  }
  // Without a dictionary, treat CJK characters separately rather than marking
  // an entire line. Keep combining marks attached to their base character.
  for (const match of text.matchAll(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]\p{M}*|(?:(?![\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}])[\p{L}\p{M}\p{N}_])+/gu)) {
    const end = match.index + match[0].length;
    if (from === to && match.index <= from && from <= end) return [match.index, end];
    if (match.index < from && from < end) from = match.index;
    if (match.index < to && to < end) to = end;
  }
  return [from, to];
}
