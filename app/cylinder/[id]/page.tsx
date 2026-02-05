"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/contexts/language-context"
import { MobilePressureInput } from "@/components/mobile-pressure-input"
import { PressureChart } from "@/components/pressure-chart"
import { QRCodeDisplay } from "@/components/qr-code-display"
import type { Cylinder, PressureHistory } from "@/types"
import { ArrowLeft, Edit, Trash2, Activity } from "lucide-react"

export default function CylinderDetailPage() {
  const params = useParams()
  const router = useRouter()
  const { t } = useLanguage()
  const [cylinder, setCylinder] = useState<Cylinder | null>(null)
  const [pressureHistory, setPressureHistory] = useState<PressureHistory[]>([])
  const [showPressureInput, setShowPressureInput] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (params.id) {
      fetchCylinder()
      fetchPressureHistory()
    }
  }, [params.id])

  const fetchCylinder = async () => {
    try {
      const response = await fetch(`/api/cylinders/${params.id}`)
      if (response.ok) {
        const data = await response.json()
        setCylinder(data)
      } else {
        router.push("/")
      }
    } catch (error) {
      console.error("Error fetching cylinder:", error)
      router.push("/")
    } finally {
      setLoading(false)
    }
  }

  const fetchPressureHistory = async () => {
    try {
      const response = await fetch(`/api/pressure?cylinder_id=${params.id}`)
      if (response.ok) {
        const data = await response.json()
        setPressureHistory(data)
      }
    } catch (error) {
      console.error("Error fetching pressure history:", error)
    }
  }

  const handlePressureRecord = async (pressure: number, recordedBy: string) => {
    try {
      await fetch("/api/pressure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cylinder_id: params.id,
          pressure,
          recorded_by: recordedBy || undefined,
        }),
      })
      fetchCylinder()
      fetchPressureHistory()
    } catch (error) {
      console.error("Error recording pressure:", error)
    }
  }

  const handleDelete = async () => {
    if (confirm(t("confirm_delete_cylinder"))) {
      try {
        await fetch(`/api/cylinders/${params.id}`, {
          method: "DELETE",
        })
        router.push("/")
      } catch (error) {
        console.error("Error deleting cylinder:", error)
      }
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  if (!cylinder) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900">{t("cylinder_not_found")}</h2>
          <Button onClick={() => router.push("/")} className="mt-4">
            {t("back_to_dashboard")}
          </Button>
        </div>
      </div>
    )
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

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              {t("back")}
            </Button>
            <h1 className="text-3xl font-bold text-gray-900">{cylinder.container_number}</h1>
          </div>
          <div className="flex space-x-2">
            <Button variant="outline">
              <Edit className="h-4 w-4 mr-2" />
              {t("edit")}
            </Button>
            <Button variant="outline" onClick={handleDelete}>
              <Trash2 className="h-4 w-4 mr-2" />
              {t("delete")}
            </Button>
          </div>
        </div>

        {/* Pressure Recording Card - Top Priority */}
        <Card className="mb-6 border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Activity className="h-5 w-5 text-blue-600" />
              <span>{t("record_pressure")}</span>
            </CardTitle>
            <CardDescription>{t("record_current_pressure")}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <div className="text-2xl font-bold text-blue-600">{cylinder.current_pressure} MPa</div>
                <div className="text-sm text-gray-500">
                  {t("last_updated")}: {new Date(cylinder.last_updated).toLocaleString()}
                </div>
              </div>
              <Button onClick={() => setShowPressureInput(true)} size="lg">
                {t("record_pressure")}
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Cylinder Information */}
          <Card>
            <CardHeader>
              <CardTitle>{t("cylinder_information")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between">
                <span className="text-gray-600">{t("gas_type")}:</span>
                <span className="font-medium">{cylinder.gas_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{t("location")}:</span>
                <span className="font-medium">{cylinder.location}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{t("initial_pressure")}:</span>
                <span className="font-medium">{cylinder.initial_pressure} MPa</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{t("current_pressure")}:</span>
                <span className={`font-medium ${getPressureColor(cylinder.current_pressure)}`}>
                  {cylinder.current_pressure} MPa
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{t("return_deadline")}:</span>
                <span className={`font-medium ${getDeadlineColor(cylinder.return_deadline)}`}>
                  {new Date(cylinder.return_deadline).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">{t("register_date")}:</span>
                <span className="font-medium">{new Date(cylinder.register_date).toLocaleDateString()}</span>
              </div>
              {cylinder.created_by && (
                <div className="flex justify-between">
                  <span className="text-gray-600">{t("registered_by")}:</span>
                  <span className="font-medium">{cylinder.created_by}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* QR Code */}
          <Card>
            <CardHeader>
              <CardTitle>{t("qr_code")}</CardTitle>
              <CardDescription>{t("qr_code_description")}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center space-y-4">
              {cylinder.current_qr_assignment?.qr_code ? (
                <>
                  <Badge variant="outline" className="text-lg px-4 py-2">
                    QR #{cylinder.current_qr_assignment.qr_code.qr_number}
                  </Badge>
                  <QRCodeDisplay value={cylinder.current_qr_assignment.qr_code.url} size={160} />
                  <div className="text-xs text-gray-500 text-center">{cylinder.current_qr_assignment.qr_code.url}</div>
                </>
              ) : (
                <div className="text-center text-gray-500">{t("no_qr_assigned")}</div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Pressure Chart */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>{t("pressure_trend")}</CardTitle>
            <CardDescription>{t("pressure_trend_description")}</CardDescription>
          </CardHeader>
          <CardContent>
            <PressureChart data={pressureHistory} initialPressure={cylinder.initial_pressure} />
          </CardContent>
        </Card>

        {/* Pressure History */}
        <Card>
          <CardHeader>
            <CardTitle>{t("pressure_history")}</CardTitle>
          </CardHeader>
          <CardContent>
            {pressureHistory.length > 0 ? (
              <div className="space-y-2">
                {pressureHistory.map((record) => (
                  <div key={record.id} className="flex justify-between items-center py-2 border-b">
                    <div>
                      <span className="font-medium">{record.pressure} MPa</span>
                      {record.recorded_by && (
                        <span className="text-sm text-gray-500 ml-2">
                          {t("by")} {record.recorded_by}
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-gray-500">{new Date(record.recorded_at).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center text-gray-500 py-8">{t("no_records")}</div>
            )}
          </CardContent>
        </Card>

        <MobilePressureInput
          open={showPressureInput}
          onOpenChange={setShowPressureInput}
          onSave={handlePressureRecord}
          currentPressure={cylinder.current_pressure}
          initialPressure={cylinder.initial_pressure}
        />
      </div>
    </div>
  )
}
