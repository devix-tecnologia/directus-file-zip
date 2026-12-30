import { posix } from 'node:path';

const DEFAULT_NAME = 'file';
const RELATIVE_SEGMENTS = new Set(['', '.', '..']);

export function toTemporaryFileName(filename: string | null | undefined): string {
  const lastSegment = posix.basename(
    (filename ?? '').replaceAll('\\', '/').replaceAll('\0', ''),
  );
  return RELATIVE_SEGMENTS.has(lastSegment) ? DEFAULT_NAME : lastSegment;
}

export function toUniqueFileName(filename: string, usedNames: Set<string>): string {
  const { name, ext } = posix.parse(filename);
  let candidate = filename;
  for (let copy = 2; usedNames.has(toComparable(candidate)); copy++) {
    candidate = `${name} (${copy})${ext}`;
  }
  usedNames.add(toComparable(candidate));
  return candidate;
}

function toComparable(filename: string): string {
  return filename.normalize('NFC').toLowerCase();
}
