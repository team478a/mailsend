import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MailSend",
  description: "顧客向けメール配信を、安全に、シンプルに。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ja"><body>{children}</body></html>;
}
