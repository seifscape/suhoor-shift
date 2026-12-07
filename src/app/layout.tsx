import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Visit } from "./visit";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Suhoor Shift",
  description: "Plans your Ramadan day (suhoor, prayers, sleep and iftar) around night shifts, long drives and baby wake-ups.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <Visit />
      </body>
    </html>
  );
}
