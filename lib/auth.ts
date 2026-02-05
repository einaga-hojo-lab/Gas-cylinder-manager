"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"

interface UserInfo {
  displayName: string
  registeredAt: string
  isNewUser: boolean
}

export function useAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const authData = localStorage.getItem("gas-cylinder-auth")
    const userData = localStorage.getItem("gas-cylinder-user")

    if (authData && userData) {
      try {
        const { timestamp } = JSON.parse(authData)
        const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000

        if (timestamp > thirtyDaysAgo) {
          setIsAuthenticated(true)
          const parsedUserData = JSON.parse(userData)
          setUserInfo({
            displayName: parsedUserData.displayName,
            registeredAt: parsedUserData.registeredAt,
            isNewUser: parsedUserData.isNewUser || false,
          })
        } else {
          localStorage.removeItem("gas-cylinder-auth")
          localStorage.removeItem("gas-cylinder-user")
        }
      } catch (error) {
        console.error("Auth data parsing error:", error)
        localStorage.removeItem("gas-cylinder-auth")
        localStorage.removeItem("gas-cylinder-user")
      }
    }
    setIsLoading(false)
  }, [])

  const login = async (displayName: string) => {
    try {
      console.log("Attempting login with:", { displayName })

      // ユーザー情報の取得または登録
      const userResponse = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ display_name: displayName }),
      })

      if (!userResponse.ok) {
        const errorData = await userResponse.json()
        console.error("User management failed:", errorData.error)
        return false
      }

      const userDataFromDb: any = await userResponse.json()
      console.log("User data from DB:", userDataFromDb)

      // 認証情報の保存
      const authData = {
        timestamp: Date.now(),
        authenticated: true,
      }
      const clientUserInfo: UserInfo = {
        displayName: userDataFromDb.display_name,
        registeredAt: userDataFromDb.registered_at,
        isNewUser: userDataFromDb.isNewUser,
      }

      localStorage.setItem("gas-cylinder-auth", JSON.stringify(authData))
      localStorage.setItem("gas-cylinder-user", JSON.stringify(clientUserInfo))

      // 状態を更新
      setIsAuthenticated(true)
      setUserInfo(clientUserInfo)
      console.log("Login state updated successfully")

      return true
    } catch (error) {
      console.error("Login error:", error)
      return false
    }
  }

  const logout = () => {
    localStorage.removeItem("gas-cylinder-auth")
    localStorage.removeItem("gas-cylinder-user")
    setIsAuthenticated(false)
    setUserInfo(null)
    console.log("Logout successful, redirecting...")
    router.replace("/login")
    router.refresh()
  }

  return { isAuthenticated, userInfo, isLoading, login, logout }
}
