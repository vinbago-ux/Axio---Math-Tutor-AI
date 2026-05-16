import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function normalizeMathAnswer(ans: string): string {
  // Remove math delimiters, whitespace, and convert to lowercase
  return ans.replace(/\$/g, '').replace(/\s+/g, '').toLowerCase();
}
