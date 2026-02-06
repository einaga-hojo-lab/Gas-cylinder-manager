"use client"

import type React from "react"
import { LanguageProvider } from "@/contexts/language-context"
import { Navigation } from "@/components/navigation"
import { useAuth } from "@/lib/auth"
import { useRouter, usePathname } from "next/navigation"
import { useEffect, useState } from "react"

function AuthWrapper({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [shouldRender, setShouldRender] = useState(false)

  useEffect(() => {
    // ログインページの場合は常にレンダリング
    if (pathname === "/login") {
      setShouldRender(true)
      return
    }

    // localStorageを直接チェック（同期的）
    const authData = localStorage.getItem("gas-cylinder-auth")
    const userData = localStorage.getItem("gas-cylinder-user")

    if (authData && userData) {
      try {
        const { timestamp } = JSON.parse(authData)
        const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000

        if (timestamp > thirtyDaysAgo) {
          // 有効な認証情報がある
          setShouldRender(true)
          return
        }
      } catch (error) {
        console.error("Auth check error:", error)
      }
    }

    // 認証情報がない場合、isLoadingが完了するまで待つ
    if (!isLoading) {
      if (!isAuthenticated) {
        console.log("Not authenticated, redirecting to login...")
        localStorage.setItem("gas-cylinder-redirect", pathname)
        router.replace("/login")
      } else {
        setShouldRender(true)
      }
    }
  }, [isAuthenticated, isLoading, pathname, router])

  // ローディング中または認証チェック中
  if (!shouldRender && pathname !== "/login") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <>
      {/* 認証されており、かつログインページではない場合にのみNavigationを表示 */}
      {isAuthenticated && pathname !== "/login" && <Navigation />}
      {children}
    </>
  )
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LanguageProvider>
      <AuthWrapper>{children}</AuthWrapper>
    </LanguageProvider>
  )
}
