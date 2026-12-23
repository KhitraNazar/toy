import type { ReactNode } from 'react';
import './globals.css';

// `<html>` and `<body>` live in `[locale]/layout.tsx` (and `not-found.tsx`) so that `lang` follows the locale.
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
