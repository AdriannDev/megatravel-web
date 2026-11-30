import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata = {
  robots: { index: false },
} satisfies Metadata;

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
