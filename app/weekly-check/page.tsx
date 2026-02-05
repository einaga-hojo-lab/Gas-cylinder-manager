"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useLanguage } from "@/contexts/language-context"
import { useAuth } from "@/lib/auth"
import type { Cylinder } from "@/types"
import { Calendar, MapPin, Package, ChevronUp, ChevronDown } from "lucide-react"

export default function WeeklyCheckPage() {
  const { t } = useLanguage()
  const { userInfo } = useAuth()
  const [pendingCylinders, setPendingCylinders] = useState<Record<string, Cylinder[]>>({})
  const [pressureUpdates, setPressureUpdates] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [selectedCylinder, setSelectedCylinder] = useState<Cylinder | null>(null)
  const [adjustedPressure, setAdjustedPressure] = useState<number>(0)

  useEffect(() => {
    fetchPendingCylinders()
  }, [])

  const fetchPendingCylinders = async () => {
    try {
      const response = await fetch(`/api/pressure/pending?t=${Date.now()}`, {
        cache: "no-store",
      })
      const data: Record<string, Cylinder[]> = await response.json()

      const filtered: Record<string, Cylinder[]> = {}
      const now = new Date()

      for (const location in data) {
        const cylinders = data[location]
        const filteredCylinders = cylinders.filter((cylinder) => {
          if (!cylinder.last_updated) return true // last_updated が無ければ表示対象に
          const lastUpdated = new Date(cylinder.last_updated)
          const diffTime = now.getTime() - lastUpdated.getTime()
          const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
          return diffDays >= 3
        })

        if (filteredCylinders.length > 0) {
          // QRコード番号順にソート
          const sorted = filteredCylinders.sort((a, b) => {
            const qrA = a.current_qr_assignment?.qr_code?.qr_number || 999999
            const qrB = b.current_qr_assignment?.qr_code?.qr_number || 999999
            return qrA - qrB
          })
          filtered[location] = sorted
        }
      }

      setPendingCylinders(filtered)
      setPressureUpdates({})
    } catch (error) {
      console.error("Error fetching pending cylinders:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleCylinderClick = (cylinder: Cylinder) => {
    setSelectedCylinder(cylinder)
    setAdjustedPressure(cylinder.current_pressure)
  }

  const adjustPressure = (delta: number) => {
    const newPressure = Math.max(0, Math.round((adjustedPressure + delta) * 10) / 10)
    setAdjustedPressure(newPressure)
  }

  const savePressureAdjustment = () => {
    if (selectedCylinder) {
      setPressureUpdates((prev) => ({
        ...prev,
        [selectedCylinder.id]: adjustedPressure,
      }))
    }
    setSelectedCylinder(null)
  }

  const handleBulkUpdate = async (location: string) => {
    setUpdating(true)
    try {
      const cylinders = pendingCylinders[location]
      const updates = cylinders
        .filter((cylinder) => pressureUpdates[cylinder.id] !== undefined)
        .map((cylinder) => ({
          cylinder_id: cylinder.id,
          pressure: pressureUpdates[cylinder.id],
          recorded_by: userInfo?.displayName || "週次点検",
        }))

      for (const update of updates) {
        await fetch("/api/pressure", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(update),
          cache: "no-store",
        })
      }

      // Refresh data
      await fetchPendingCylinders()
    } catch (error) {
      console.error("Error updating pressures:", error)
    } finally {
      setUpdating(false)
    }
  }

  const getDaysAgo = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - date.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const locations = Object.keys(pendingCylinders)

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{t("weekly_check")}</h1>
            <p className="text-gray-600 mt-2">{t("weekly_check_description")}</p>
          </div>
          <div className="flex items-center space-x-2 text-sm text-gray-500">
            <Calendar className="h-4 w-4" />
            <span>
              {new Date().toLocaleDateString()} {t("weekly_check")}
            </span>
          </div>
        </div>

        {locations.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Package className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">{t("no_pending_cylinders")}</h3>
              <p className="text-gray-500">{t("all_cylinders_updated")}</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {locations.map((location) => {
              const cylinders = pendingCylinders[location]
              const updatedCount = cylinders.filter((c) => pressureUpdates[c.id] !== undefined).length

              return (
                <Card key={location}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="flex items-center space-x-2">
                        <MapPin className="h-5 w-5 text-blue-600" />
                        <span>{location}</span>
                        <Badge variant="outline">
                          {cylinders.length}
                          {t("cylinders_count")}
                        </Badge>
                      </CardTitle>
                      <Button
                        onClick={() => handleBulkUpdate(location)}
                        disabled={updatedCount === 0 || updating}
                        className="flex items-center space-x-2"
                      >
                        {updating ? (
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        ) : (
                          <span>
                            {t("bulk_update")} ({updatedCount})
                          </span>
                        )}
                      </Button>
                    </div>
                    <CardDescription>{t("cylinders_not_updated_3_days")}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {cylinders.map((cylinder) => (
                        <div
                          key={cylinder.id}
                          className="flex items-center space-x-4 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 transition-colors"
                          onClick={() => handleCylinderClick(cylinder)}
                        >
                          <div className="flex-1">
                            <div className="flex items-center space-x-2">
                              <Badge variant="outline" className="text-xs font-mono">
                                QR #{cylinder.current_qr_assignment?.qr_code?.qr_number || "N/A"}
                              </Badge>
                              <span className="font-medium">{cylinder.container_number}</span>
                              <Badge variant="secondary" className="text-xs">
                                {cylinder.gas_type}
                              </Badge>
                            </div>
                            <div className="text-sm text-gray-500 mt-1">
                              {t("current")}: {cylinder.current_pressure} MPa • {t("last_updated")}:{" "}
                              {getDaysAgo(cylinder.last_updated)}
                              {t("days_ago")}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            {pressureUpdates[cylinder.id] !== undefined ? (
                              <div className="text-right">
                                <div className="font-medium text-blue-600">{pressureUpdates[cylinder.id]} MPa</div>
                                <div className="text-xs text-gray-500">{t("updated")}</div>
                              </div>
                            ) : (
                              <div className="text-sm text-gray-500">{t("tap_to_adjust")}</div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        {/* Pressure Adjustment Modal */}
        <Dialog open={!!selectedCylinder} onOpenChange={() => setSelectedCylinder(null)}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>{t("adjust_pressure")}</DialogTitle>
              <DialogDescription>
                QR #{selectedCylinder?.current_qr_assignment?.qr_code?.qr_number || "N/A"} •{" "}
                {selectedCylinder?.container_number} - {selectedCylinder?.gas_type}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="text-center">
                <div className="text-sm text-gray-500 mb-2">
                  {t("previous_pressure")}: {selectedCylinder?.current_pressure} MPa
                </div>
                <div className="text-3xl font-bold mb-4">{adjustedPressure} MPa</div>

                <div className="flex items-center justify-center space-x-4">
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => adjustPressure(-0.1)}
                    className="h-16 w-16 rounded-full"
                  >
                    <ChevronDown className="h-6 w-6" />
                  </Button>

                  <div className="text-center">
                    <div className="text-sm text-gray-500">{t("adjust_by_point_one")}</div>
                  </div>

                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => adjustPressure(0.1)}
                    className="h-16 w-16 rounded-full"
                  >
                    <ChevronUp className="h-6 w-6" />
                  </Button>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedCylinder(null)}>
                {t("cancel")}
              </Button>
              <Button onClick={savePressureAdjustment}>{t("save")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
