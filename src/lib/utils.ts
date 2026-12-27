import { type ClassValue, clsx } from 'clsx';

// Lightweight class joiner (removed 29 kB tailwind-merge dependency).
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}
