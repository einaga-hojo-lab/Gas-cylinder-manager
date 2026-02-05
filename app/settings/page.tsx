"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useLanguage } from "@/contexts/language-context"
import type { SystemSettings } from "@/types"
import { Settings, Bell, Slack, Shield, Save } from "lucide-react"

export default function SettingsPage() {
  const { t } = useLanguage()
  const [settings, setSettings] = useState<SystemSettings>({
    low_pressure_threshold: 1.0,
    expiry_warning_days: 60,
    rapid_decrease_monitoring_days: 7,
    rapid_decrease_pressure_threshold: 2.0,
    slack_webhook_url: "",
    notification_day: 1,
    notification_hour: 9,
    shared_password: "lab2024",
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testingNotification, setTestingNotification] = useState(false)

  useEffect(() => {
    fetchSettings()
  }, [])

  const fetchSettings = async () => {
    try {
      const response = await fetch("/api/settings", {
        cache: "no-store",
      })
      const data = await response.json()
      setSettings(data)
    } catch (error) {
      console.error("Error fetching settings:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    console.log("=== SAVING SETTINGS ===")
    console.log("Settings to save:", settings)

    try {
      console.log("Sending PUT request to /api/settings")
      const response = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
        cache: "no-store",
      })

      console.log("Response status:", response.status)
      console.log("Response headers:", Object.fromEntries(response.headers.entries()))

      if (!response.ok) {
        console.error("Response not OK:", response.status, response.statusText)
        const errorText = await response.text()
        console.error("Error response body:", errorText)
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      const result = await response.json()
      console.log("Success result:", result)
      alert(t("settings_saved"))
    } catch (error) {
      console.error("Error saving settings:", error)
      alert(t("settings_save_failed"))
    } finally {
      setSaving(false)
    }
  }

  const handleTestNotification = async () => {
    setTestingNotification(true)
    try {
      const response = await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ test: true }),
        cache: "no-store",
      })
      const result = await response.json()
      if (result.success) {
        alert(t("test_notification_sent"))
      } else {
        alert(t("notification_send_failed", { error: result.error }))
      }
    } catch (error) {
      console.error("Error sending test notification:", error)
      alert(t("notification_send_failed", { error: "Network error" }))
    } finally {
      setTestingNotification(false)
    }
  }

  const updateSetting = (key: keyof SystemSettings, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  const getDayName = (day: number) => {
    const days = [t("sunday"), t("monday"), t("tuesday"), t("wednesday"), t("thursday"), t("friday"), t("saturday")]
    return days[day] || day.toString()
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">{t("settings")}</h1>
          <Button onClick={handleSave} disabled={saving} className="flex items-center space-x-2">
            {saving ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{saving ? t("saving") : t("save_settings")}</span>
          </Button>
        </div>

        <div className="space-y-6">
          {/* Threshold Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Settings className="h-5 w-5 text-blue-600" />
                <span>{t("threshold_settings")}</span>
              </CardTitle>
              <CardDescription>{t("threshold_settings_description")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="low_pressure_threshold">{t("low_pressure_threshold")} (MPa)</Label>
                  <Input
                    id="low_pressure_threshold"
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="10"
                    value={settings.low_pressure_threshold}
                    onChange={(e) => updateSetting("low_pressure_threshold", Number.parseFloat(e.target.value))}
                  />
                </div>
                <div>
                  <Label htmlFor="expiry_warning_days">
                    {t("expiry_warning_days")} ({t("days")})
                  </Label>
                  <Input
                    id="expiry_warning_days"
                    type="number"
                    min="1"
                    max="365"
                    value={settings.expiry_warning_days}
                    onChange={(e) => updateSetting("expiry_warning_days", Number.parseInt(e.target.value))}
                  />
                </div>
                <div>
                  <Label htmlFor="rapid_decrease_monitoring_days">
                    {t("rapid_decrease_monitoring_days")} ({t("days")})
                  </Label>
                  <Input
                    id="rapid_decrease_monitoring_days"
                    type="number"
                    min="1"
                    max="30"
                    value={settings.rapid_decrease_monitoring_days}
                    onChange={(e) => updateSetting("rapid_decrease_monitoring_days", Number.parseInt(e.target.value))}
                  />
                </div>
                <div>
                  <Label htmlFor="rapid_decrease_pressure_threshold">
                    {t("rapid_decrease_pressure_threshold")} (MPa)
                  </Label>
                  <Input
                    id="rapid_decrease_pressure_threshold"
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="10"
                    value={settings.rapid_decrease_pressure_threshold}
                    onChange={(e) =>
                      updateSetting("rapid_decrease_pressure_threshold", Number.parseFloat(e.target.value))
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notification Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Bell className="h-5 w-5 text-green-600" />
                <span>{t("notification_settings")}</span>
              </CardTitle>
              <CardDescription>{t("notification_settings_description")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="notification_day">{t("notification_day")}</Label>
                  <Input
                    id="notification_day"
                    type="number"
                    min="0"
                    max="6"
                    value={settings.notification_day}
                    onChange={(e) => updateSetting("notification_day", Number.parseInt(e.target.value))}
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    {t("current_day")}: {getDayName(settings.notification_day)}
                  </p>
                </div>
                <div>
                  <Label htmlFor="notification_hour">{t("notification_hour")}</Label>
                  <Input
                    id="notification_hour"
                    type="number"
                    min="0"
                    max="23"
                    value={settings.notification_hour}
                    onChange={(e) => updateSetting("notification_hour", Number.parseInt(e.target.value))}
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    {t("current_time")}: {settings.notification_hour}:00
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Slack Integration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Slack className="h-5 w-5 text-purple-600" />
                <span>{t("slack_integration")}</span>
              </CardTitle>
              <CardDescription>{t("slack_integration_description")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="slack_webhook_url">{t("slack_webhook_url")}</Label>
                <Input
                  id="slack_webhook_url"
                  type="url"
                  placeholder="https://hooks.slack.com/services/..."
                  value={settings.slack_webhook_url}
                  onChange={(e) => updateSetting("slack_webhook_url", e.target.value)}
                />
              </div>
              <Button
                onClick={handleTestNotification}
                disabled={!settings.slack_webhook_url || testingNotification}
                variant="outline"
                className="flex items-center space-x-2 bg-transparent"
              >
                {testingNotification ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-600"></div>
                ) : (
                  <Bell className="h-4 w-4" />
                )}
                <span>{testingNotification ? t("sending") : t("send_test_notification")}</span>
              </Button>
            </CardContent>
          </Card>

          {/* Database Keep-Alive Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Settings className="h-5 w-5 text-blue-600" />
                <span>データベース維持（Google Apps Script）</span>
              </CardTitle>
              <CardDescription>Supabaseデータベースの休止を防ぐ設定</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-sm text-gray-600 space-y-2">
                <p>
                  Google Apps Script (GAS)
                  を使用して、6時間ごとに自動的にデータベースにアクセスし、Supabaseの休止を防ぎます。
                </p>
                <p className="font-medium">設定手順:</p>
                <ol className="list-decimal list-inside space-y-1 ml-2">
                  <li>
                    <a
                      href="https://script.google.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      Google Apps Script
                    </a>
                    で新しいプロジェクトを作成
                  </li>
                  <li>
                    プロジェクトの「docs/gas-setup-guide.md」の手順に従って、スクリプトを設定
                    <code className="bg-gray-100 px-2 py-1 rounded text-xs ml-1">scripts/gas-keepalive.js</code>
                  </li>
                  <li>6時間ごとのトリガーを設定</li>
                </ol>
                <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                  <p className="text-sm font-medium text-blue-900">Keep-Alive API エンドポイント:</p>
                  <code className="text-xs text-blue-700 break-all">
                    {typeof window !== "undefined" ? window.location.origin : "https://your-app.vercel.app"}
                    /api/keepalive
                  </code>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Security Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Shield className="h-5 w-5 text-red-600" />
                <span>{t("security_settings")}</span>
              </CardTitle>
              <CardDescription>システム管理用の設定（通常は変更不要）</CardDescription>
            </CardHeader>
            <CardContent>
              <div>
                <Label htmlFor="shared_password">共有パスワード（従来のシステム用）</Label>
                <Input
                  id="shared_password"
                  type="password"
                  value={settings.shared_password}
                  onChange={(e) => updateSetting("shared_password", e.target.value)}
                />
                <p className="text-sm text-gray-500 mt-1">現在は使用されていません。表示名のみでログインできます。</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
