import type { Metadata } from "next";
import ToastProvider from "../app/components/ToastProvider";
import "./globals.css";
import GlobalLoader from "./components/GlobalLoader";

export const metadata: Metadata = {
  title: "TuitionPro",
  description: "Manage tuition students, attendance, and fees.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
    >
      <body className="flex min-h-full flex-col">
        <GlobalLoader />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
