"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/contexts/language-context"
import { useAuth } from "@/lib/auth"
import { LayoutDashboard, Package, QrCode, Calendar, Settings, LogOut, User, Menu, X } from "lucide-react"
import { LanguageSwitcher } from "@/components/language-switcher" // Import LanguageSwitcher component

// Mobile Navigation Component
const MobileNavigation = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const pathname = usePathname()
  const { t } = useLanguage()
  const { logout, userInfo } = useAuth()

  const navItems = [
    { href: "/", icon: LayoutDashboard, label: t("dashboard") },
    { href: "/cylinders", icon: Package, label: t("cylinders") },
    { href: "/qr-codes", icon: QrCode, label: t("qr_codes") },
    { href: "/weekly-check", icon: Calendar, label: t("weekly_check") },
    { href: "/settings", icon: Settings, label: t("settings") },
  ]

  const handleLogout = () => {
    logout() // useAuthのlogout関数を呼び出す
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      {/* Overlay */}
      <div className="fixed inset-0 bg-black bg-opacity-50" onClick={onClose} />

      {/* Menu Panel */}
      <div className="fixed inset-y-0 right-0 w-72 bg-white shadow-xl">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">メニュー</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <nav className="p-4">
          {/* User Info */}
          {userInfo && (
            <div className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg mb-6">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <User className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <div className="font-medium text-sm">{userInfo.displayName}</div>
                {/* <div className="text-xs text-gray-500">{userInfo.email}</div> */}
              </div>
            </div>
          )}

          {/* Navigation Links */}
          <div className="space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname === item.href
              return (
                <Link key={item.href} href={item.href} onClick={onClose}>
                  <Button
                    variant="ghost"
                    className={`w-full justify-start ${isActive ? "bg-blue-50 text-blue-700" : ""}`}
                  >
                    <Icon className="h-4 w-4 mr-3" />
                    {item.label}
                  </Button>
                </Link>
              )
            })}
          </div>

          {/* Language Switcher */}
          <div className="mt-6 pt-4 border-t">
            <div className="space-y-3">
              <div className="text-sm text-gray-600 mb-2">言語設定</div>
              <LanguageSwitcher />
            </div>
          </div>

          {/* Logout Button */}
          <div className="mt-6 pt-4 border-t">
            <Button variant="outline" onClick={handleLogout} className="w-full justify-start bg-transparent">
              <LogOut className="h-4 w-4 mr-3" />
              {t("logout")}
            </Button>
          </div>
        </nav>
      </div>
    </div>
  )
}

export function Navigation() {
  const pathname = usePathname()
  const { t } = useLanguage()
  const { logout, userInfo } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const navItems = [
    { href: "/", icon: LayoutDashboard, label: t("dashboard") },
    { href: "/cylinders", icon: Package, label: t("cylinders") },
    { href: "/qr-codes", icon: QrCode, label: t("qr_codes") },
    { href: "/weekly-check", icon: Calendar, label: t("weekly_check") },
    { href: "/settings", icon: Settings, label: t("settings") },
  ]

  const handleLogout = () => {
    logout() // useAuthのlogout関数を呼び出す
  }

  return (
    <>
      <nav className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center space-x-8">
            <Link href="/" className="text-xl font-bold text-gray-900">
              Gas Cylinder Management
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex space-x-4">
              {navItems.map((item) => {
                const Icon = item.icon
                const isActive = pathname === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                      isActive ? "bg-blue-100 text-blue-700" : "text-gray-600 hover:text-gray-900 hover:bg-gray-100"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </Link>
                )
              })}
            </div>
          </div>

          {/* Desktop Right Side */}
          <div className="hidden md:flex items-center space-x-4">
            {userInfo && (
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <User className="w-4 h-4" />
                <span>{userInfo.displayName}</span>
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="flex items-center space-x-2 bg-transparent"
            >
              <LogOut className="w-4 h-4" />
              <span>{t("logout")}</span>
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <Button variant="ghost" size="sm" className="md:hidden" onClick={() => setMobileMenuOpen(true)}>
            <Menu className="h-5 w-5" />
          </Button>
        </div>
      </nav>

      {/* Mobile Navigation */}
      <MobileNavigation isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
    </>
  )
}
