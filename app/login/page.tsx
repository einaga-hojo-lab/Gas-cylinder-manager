"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/lib/auth"
import { useLanguage } from "@/contexts/language-context"
import { LanguageSwitcher } from "@/components/language-switcher"

export default function LoginPage() {
  const [displayName, setDisplayName] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const { login } = useAuth()
  const { t } = useLanguage()
  const router = useRouter()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    console.log("Form submitted")

    if (!displayName.trim()) {
      setError(t("enter_display_name"))
      return
    }

    setLoading(true)
    setError("")

    try {
      console.log("Calling login function")
      const success = await login(displayName.trim())
      console.log("Login result:", success)

      if (success) {
        console.log("Login successful, redirecting to dashboard...")
        setDisplayName("")

        // localStorageへの書き込みが完了するのを待つ
        setTimeout(() => {
          const redirect = localStorage.getItem("gas-cylinder-redirect")
          localStorage.removeItem("gas-cylinder-redirect")
          router.replace(redirect || "/")
        }, 50)
      } else {
        console.log("Login failed")
        setError("ログインに失敗しました")
        setLoading(false)
      }
    } catch (error) {
      console.error("Login error:", error)
      setError("ログインエラーが発生しました")
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="absolute top-4 right-4">
        <LanguageSwitcher />
      </div>
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Gas Cylinder Management</CardTitle>
          <CardDescription>{t("register_user_info")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="displayName">{t("display_name")}</Label>
              <Input
                id="displayName"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t("enter_display_name")}
                required
                autoComplete="name"
                autoFocus
                disabled={loading}
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <div className="flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  ログイン中...
                </div>
              ) : (
                t("login")
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
