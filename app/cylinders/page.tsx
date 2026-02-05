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
import type { Cylinder } from "@/types"
import { Package, Search, Plus, Edit, Trash2, Activity } from "lucide-react"
import Link from "next/link"

type FilterType = "all" | "low_pressure" | "expiring_soon" | "rapid_decrease"

export default function CylindersPage() {
  const { t } = useLanguage()
  const [cylinders, setCylinders] = useState<Cylinder[]>([])
  const [searchTerm, setSearchTerm] = useState("")
  const [loading, setLoading] = useState(true)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editingCylinder, setEditingCylinder] = useState<Cylinder | undefined>()
  const [pressureInputCylinder, setPressureInputCylinder] = useState<Cylinder | undefined>()
  const [activeFilter, setActiveFilter] = useState<FilterType>("all")

  useEffect(() => {
    fetchCylinders()
  }, [])

  const fetchCylinders = async () => {
    try {
      const response = await fetch("/api/cylinders", { cache: "no-store" })
      const data = await response.json()
      setCylinders(data)
    } catch (error) {
      console.error("Error fetching cylinders:", error)
    } finally {
      setLoading(false)
    }
  }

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

  const applyFilters = (cylindersToFilter: Cylinder[]) => {
    let tempCylinders = cylindersToFilter

    if (searchTerm) {
      const searchLower = searchTerm.toLowerCase()
      tempCylinders = tempCylinders.filter((cylinder) => {
        const qrNumber = cylinder.current_qr_assignment?.qr_code?.qr_number?.toString() || ""

        return (
          cylinder.container_number.toLowerCase().includes(searchLower) ||
          cylinder.gas_type.toLowerCase().includes(searchLower) ||
          cylinder.location.toLowerCase().includes(searchLower) ||
          qrNumber.includes(searchTerm) // QRコード番号での検索
        )
      })
    }

    const now = new Date()
    const twoMonthsFromNow = new Date(now.getTime() + 60 * 24 * 60 * 60 * 1000)

    switch (activeFilter) {
      case "low_pressure":
        tempCylinders = tempCylinders.filter((c) => c.current_pressure <= 1.0)
        break
      case "expiring_soon":
        tempCylinders = tempCylinders.filter((c) => new Date(c.return_deadline) <= twoMonthsFromNow)
        break
      case "rapid_decrease":
        tempCylinders = tempCylinders.filter((c) => c.rapid_decrease)
        break
      case "all":
      default:
        break
    }
    return tempCylinders
  }

  const filteredCylinders = applyFilters(cylinders)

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
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">{t("cylinders")}</h1>
          <Button onClick={() => setShowAddDialog(true)}>
            <Plus className="h-4 w-4 mr-2" />
            {t("add_cylinder")}
          </Button>
        </div>

        <div className="mb-4">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder={`${t("search")} (ボンベ番号、ガス種別、場所、QR番号)`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          <Button
            variant={activeFilter === "all" ? "default" : "outline"}
            onClick={() => setActiveFilter("all")}
            className={activeFilter === "all" ? "" : "bg-transparent"}
          >
            {t("all_cylinders")}
          </Button>
          <Button
            variant={activeFilter === "low_pressure" ? "default" : "outline"}
            onClick={() => setActiveFilter("low_pressure")}
            className={activeFilter === "low_pressure" ? "" : "bg-transparent"}
          >
            {t("low_pressure_filter")}
          </Button>
          <Button
            variant={activeFilter === "expiring_soon" ? "default" : "outline"}
            onClick={() => setActiveFilter("expiring_soon")}
            className={activeFilter === "expiring_soon" ? "" : "bg-transparent"}
          >
            {t("expiring_soon_filter")}
          </Button>
          <Button
            variant={activeFilter === "rapid_decrease" ? "default" : "outline"}
            onClick={() => setActiveFilter("rapid_decrease")}
            className={activeFilter === "rapid_decrease" ? "" : "bg-transparent"}
          >
            {t("rapid_decrease_filter")}
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCylinders.map((cylinder) => (
            <Card key={cylinder.id} className="hover:shadow-lg transition-shadow">
              <Link href={`/cylinder/${cylinder.id}`}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg">{cylinder.container_number}</CardTitle>
                    <Badge variant="outline">QR #{cylinder.current_qr_assignment?.qr_code?.qr_number || "N/A"}</Badge>
                    {cylinder.rapid_decrease && (
                      <Badge variant="destructive" className="ml-2">
                        {t("rapid_decrease")}
                      </Badge>
                    )}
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
            <h3 className="mt-2 text-sm font-medium text-gray-900">ボンベが見つかりません</h3>
            <p className="mt-1 text-sm text-gray-500">検索条件を変更するか、新しいボンベを追加してください。</p>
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
