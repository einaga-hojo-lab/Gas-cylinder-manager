"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/contexts/language-context"
import { CylinderFormDialog } from "@/components/cylinder-form-dialog"
import { MobilePressureInput } from "@/components/mobile-pressure-input"
import type { Cylinder, DashboardStats } from "@/types"
import {
  Package,
  AlertTriangle,
  Clock,
  TrendingDown,
  Search,
  Plus,
  Activity,
  Calendar,
  Edit,
  Trash2,
} from "lucide-react"
import Link from "next/link"
import { useAuth } from "@/lib/auth"

export default function Dashboard() {
  const { t } = useLanguage()
  const { userInfo } = useAuth()
  const [cylinders, setCylinders] = useState<Cylinder[]>([])
  const [stats, setStats] = useState<DashboardStats>({
    total_cylinders: 0,
    low_pressure_count: 0,
    expiring_soon_count: 0,
    rapid_decrease_count: 0,
  })
  const [searchTerm, setSearchTerm] = useState("")
  const [loading, setLoading] = useState(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editingCylinder, setEditingCylinder] = useState<Cylinder | undefined>()
  const [pressureInputCylinder, setPressureInputCylinder] = useState<Cylinder | undefined>()

  useEffect(() => {
    fetchCylinders()
  }, [])

  const fetchCylinders = async () => {
    try {
      const response = await fetch("/api/cylinders", { cache: "no-store" })
      const data = await response.json()
      setCylinders(data)

      const now = new Date()
      const twoMonthsFromNow = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000)

      setStats({
        total_cylinders: data.length,
        low_pressure_count: data.filter((c: Cylinder) => c.current_pressure <= 1.0).length,
        expiring_soon_count: data.filter((c: Cylinder) => new Date(c.return_deadline) <= twoMonthsFromNow).length,
        rapid_decrease_count: data.filter((c: Cylinder) => c.rapid_decrease).length,
      })
    } catch (error) {
      console.error("Error fetching cylinders:", error)
    } finally {
      setLoading(false)
    }
  }

  const filteredCylinders = cylinders.filter((cylinder) => {
    const searchLower = searchTerm.toLowerCase()
    const qrNumber = cylinder.current_qr_assignment?.qr_code?.qr_number?.toString() || ""

    return (
      cylinder.container_number.toLowerCase().includes(searchLower) ||
      cylinder.gas_type.toLowerCase().includes(searchLower) ||
      cylinder.location.toLowerCase().includes(searchLower) ||
      qrNumber.includes(searchTerm) // QRコード番号での検索
    )
  })

  const getPressureColor = (pressure: number) => {
    if (pressure <= 1.0) return "text-red-600"
    if (pressure <= 2.0) return "text-yellow-600"
    return "text-green-600"
  }

  const getDeadlineColor = (deadline: string) => {
    const now = new Date()
    const deadlineDate = new Date(deadline)
    const twoMonthsFromNow = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000)

    if (deadlineDate <= now) return "text-red-600"
    if (deadlineDate <= twoMonthsFromNow) return "text-yellow-600"
    return "text-green-600"
  }

  const getRemainingDaysColor = (days: number | null) => {
    if (days === null) return "text-gray-500"
    if (days <= 7) return "text-red-600"
    if (days <= 30) return "text-yellow-600"
    return "text-green-600"
  }

  const handleSaveCylinder = async (cylinderData: Partial<Cylinder>) => {
    try {
      if (editingCylinder) {
        await fetch(`/api/cylinders/${editingCylinder.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cylinderData),
          cache: "no-store",
        })
      } else {
        await fetch("/api/cylinders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(cylinderData),
          cache: "no-store",
        })
      }
      setShowAddDialog(false)
      setEditingCylinder(undefined)
      fetchCylinders()
    } catch (error) {
      console.error("Error saving cylinder:", error)
    }
  }

  const handleDeleteCylinder = async (cylinder: Cylinder, e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (confirm(`${cylinder.container_number} を削除しますか？`)) {
      try {
        await fetch(`/api/cylinders/${cylinder.id}`, {
          method: "DELETE",
          cache: "no-store",
        })
        fetchCylinders()
      } catch (error) {
        console.error("Error deleting cylinder:", error)
      }
    }
  }

  const handlePressureRecord = async (pressure: number, recordedBy: string) => {
    if (!pressureInputCylinder) return

    try {
      await fetch("/api/pressure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cylinder_id: pressureInputCylinder.id,
          pressure,
          recorded_by: recordedBy || undefined,
        }),
        cache: "no-store",
      })
      setPressureInputCylinder(undefined)
      fetchCylinders()
    } catch (error) {
      console.error("Error recording pressure:", error)
    }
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
      <div className="max-w-7xl mx-auto px-4 py-8">
        {userInfo && userInfo.isNewUser && (
          <h2 className="text-2xl font-bold text-gray-900 mb-6">初めまして、{userInfo.displayName}さん！</h2>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{t("total_cylinders")}</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_cylinders}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{t("low_pressure")}</CardTitle>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats.low_pressure_count}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{t("expiring_soon")}</CardTitle>
              <Clock className="h-4 w-4 text-yellow-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-yellow-600">{stats.expiring_soon_count}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{t("rapid_decrease")}</CardTitle>
              <TrendingDown className="h-4 w-4 text-orange-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">{stats.rapid_decrease_count}</div>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 sm:justify-between sm:items-center mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder={`${t("search")} (ボンベ番号、ガス種別、場所、QR番号)`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button className="sm:ml-4" onClick={() => setShowAddDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            {t("add_cylinder")}
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {filteredCylinders.map((cylinder) => (
            <Card key={cylinder.id} className="hover:shadow-lg transition-shadow">
              <Link href={`/cylinder/${cylinder.id}`}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg">{cylinder.container_number}</CardTitle>
                    <Badge variant="outline">QR #{cylinder.current_qr_assignment?.qr_code?.qr_number || "N/A"}</Badge>
                  </div>
                  <CardDescription>{cylinder.gas_type}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">{t("location")}:</span>
                      <span className="text-sm font-medium">{cylinder.location}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">{t("current_pressure")}:</span>
                      <span className={`text-sm font-medium ${getPressureColor(cylinder.current_pressure)}`}>
                        {cylinder.current_pressure} {t("mpa")}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-gray-600">{t("return_deadline")}:</span>
                      <span className={`text-sm font-medium ${getDeadlineColor(cylinder.return_deadline)}`}>
                        {new Date(cylinder.return_deadline).toLocaleDateString()}
                      </span>
                    </div>
                    {(cylinder as any).remaining_days !== null && (
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">
                          <Calendar className="h-3 w-3 inline mr-1" />
                          残り日数:
                        </span>
                        <span
                          className={`text-sm font-medium ${getRemainingDaysColor((cylinder as any).remaining_days)}`}
                        >
                          {(cylinder as any).remaining_days !== null
                            ? `約${(cylinder as any).remaining_days}日`
                            : "計算中"}
                        </span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Link>
              <CardContent className="pt-0">
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="bg-transparent"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      setPressureInputCylinder(cylinder)
                    }}
                  >
                    <Activity className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="bg-transparent"
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      setEditingCylinder(cylinder)
                    }}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="bg-transparent hover:bg-red-50 hover:text-red-600 hover:border-red-600"
                    onClick={(e) => handleDeleteCylinder(cylinder, e)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredCylinders.length === 0 && (
          <div className="text-center py-12">
            <Package className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No cylinders found</h3>
            <p className="mt-1 text-sm text-gray-500">Get started by adding a new gas cylinder.</p>
            <div className="mt-6">
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                {t("add_cylinder")}
              </Button>
            </div>
          </div>
        )}

        <CylinderFormDialog
          open={showAddDialog || !!editingCylinder}
          onOpenChange={(open) => {
            if (!open) {
              setShowAddDialog(false)
              setEditingCylinder(undefined)
            }
          }}
          cylinder={editingCylinder}
          onSave={handleSaveCylinder}
        />

        {pressureInputCylinder && (
          <MobilePressureInput
            open={!!pressureInputCylinder}
            onOpenChange={(open) => {
              if (!open) setPressureInputCylinder(undefined)
            }}
            onSave={handlePressureRecord}
            currentPressure={pressureInputCylinder.current_pressure}
            initialPressure={pressureInputCylinder.initial_pressure}
          />
        )}
      </div>
    </div>
  )
}
