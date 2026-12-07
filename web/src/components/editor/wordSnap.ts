import type { EditorState } from '@tiptap/pm/state';
import { includeTouchedWords } from '@/lib/wordBoundaries';

/** Whitespace — trimmed off the selection edges before expanding. */
const SPACE = /\s/u;

/** Read the char at absolute position `pos` within its own textblock ('' if out of range). */
function charAt(state: EditorState, pos: number): string {
  const $p = state.doc.resolve(pos);
  const start = $p.start();
  const text = state.doc.textBetween(start, $p.end(), '\n', '\n');
  return text[pos - start] ?? '';
}

/**
 * Expand a (from, to) range outward to whole-word boundaries within each end's
 * own textblock. A collapsed cursor expands to the word under it. Used by the
 * "Mark as term" command and the drag-to-extend selection so term marks always
 * snap to whole words.
 *
 * Whitespace the user included at the selection edges is trimmed FIRST, so a
 * selection like "word " (trailing space) snaps to just "word" instead of
 * reaching across the space into the next word.
 */
export function expandToWordBoundaries(
  state: EditorState,
  from: number,
  to: number,
): { from: number; to: number } {
  let lo = Math.min(from, to);
  let hi = Math.max(from, to);
  // Drop leading/trailing whitespace from the selection (skip when collapsed).
  while (lo < hi && SPACE.test(charAt(state, lo))) lo++;
  while (hi > lo && SPACE.test(charAt(state, hi - 1))) hi--;
  const $lo = state.doc.resolve(lo);
  const $hi = state.doc.resolve(hi);

  const loStart = $lo.start();
  const loText = state.doc.textBetween(loStart, $lo.end(), '\n', '\n');
  const hiStart = $hi.start();
  if (loStart === hiStart) {
    const [start, end] = includeTouchedWords(loText, lo - loStart, hi - hiStart);
    return { from: loStart + start, to: hiStart + end };
  }
  const hiText = state.doc.textBetween(hiStart, $hi.end(), '\n', '\n');
  const start = lo < $lo.end() ? includeTouchedWords(loText, lo - loStart, loText.length)[0] : lo - loStart;
  const end = hi > hiStart ? includeTouchedWords(hiText, 0, hi - hiStart)[1] : 0;
  return { from: loStart + start, to: hiStart + end };
}
