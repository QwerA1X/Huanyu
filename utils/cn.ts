/**
 * Utility for conditionally joining CSS class names.
 * Minimal reimplementation of clsx + tailwind-merge pattern.
 */
type ClassValue = string | undefined | null | false | ClassValue[];

function toVal(mix: ClassValue): string {
  if (typeof mix === 'string') return mix;
  if (Array.isArray(mix)) {
    let str = '';
    for (let i = 0; i < mix.length; i++) {
      const val = toVal(mix[i]);
      if (val) {
        if (str) str += ' ';
        str += val;
      }
    }
    return str;
  }
  return '';
}

export function cn(...inputs: ClassValue[]): string {
  let str = '';
  for (let i = 0; i < inputs.length; i++) {
    const val = toVal(inputs[i]);
    if (val) {
      if (str) str += ' ';
      str += val;
    }
  }
  return str;
}
