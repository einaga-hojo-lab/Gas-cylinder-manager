import type React from "react"
import { Inter } from "next/font/google"
import "./globals.css"
import { Providers } from "./providers"  // ← クライアント処理はここに集約

export const metadata = {
  generator: "v0.dev",
}

const inter = Inter({ subsets: ["latin"] })

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ja">
      <body className={inter.className}>
        {/* クライアント専用処理は Providers にまとめる */}
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
