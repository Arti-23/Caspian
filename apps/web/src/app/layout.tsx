import type { ReactNode } from "react";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/lora";
import "./globals.css";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  );
}
