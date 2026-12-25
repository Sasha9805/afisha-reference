// "%" and "_" are special in LIKE; the user means ordinary characters
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, '\\$&');
}
