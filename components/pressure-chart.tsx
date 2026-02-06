"use client"

import { useEffect, useRef } from "react"
import type { PressureHistory } from "@/types"

// 月の略称
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  const month = MONTH_NAMES[date.getMonth()]
  const day = String(date.getDate()).padStart(2, "0")
  return `${month}-${day}`
}

function getYYYYMMDD(dateString: string): string {
  const date = new Date(dateString)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

interface PressureChartProps {
  data: PressureHistory[]
  initialPressure: number
}

export function PressureChart({ data, initialPressure }: PressureChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvasRef.current || data.length === 0) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const rect = canvas.getBoundingClientRect()
    canvas.width = rect.width * window.devicePixelRatio
    canvas.height = rect.height * window.devicePixelRatio
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio)

    const width = rect.width
    const height = rect.height
    const padding = 40

    ctx.clearRect(0, 0, width, height)

    const dailyDataMap = new Map<string, PressureHistory>()
    data.forEach((record) => {
      const dateKey = getYYYYMMDD(record.recorded_at)
      if (
        !dailyDataMap.has(dateKey) ||
        new Date(record.recorded_at) > new Date(dailyDataMap.get(dateKey)!.recorded_at)
      ) {
        dailyDataMap.set(dateKey, record)
      }
    })

    const processedChartData = Array.from(dailyDataMap.values()).sort(
      (a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime(),
    )

    if (processedChartData.length === 0) return // データがない場合はここで終了

    const maxPressure = Math.max(initialPressure, ...processedChartData.map((d) => d.pressure))
    const minPressure = Math.min(0, ...processedChartData.map((d) => d.pressure))

    // Draw axes
    ctx.strokeStyle = "#e5e7eb"
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(padding, padding)
    ctx.lineTo(padding, height - padding)
    ctx.lineTo(width - padding, height - padding)
    ctx.stroke()

    // Grid lines
    ctx.strokeStyle = "#f3f4f6"
    ctx.lineWidth = 0.5
    for (let i = 1; i <= 5; i++) {
      const y = padding + (height - 2 * padding) * (i / 5)
      ctx.beginPath()
      ctx.moveTo(padding, y)
      ctx.lineTo(width - padding, y)
      ctx.stroke()
    }

    // Line and points
    if (processedChartData.length > 1) {
      ctx.strokeStyle = "#3b82f6"
      ctx.lineWidth = 2
      ctx.beginPath()

      processedChartData.forEach((point, index) => {
        const x = padding + (width - 2 * padding) * (index / (processedChartData.length - 1))
        const y =
          height - padding - (height - 2 * padding) * ((point.pressure - minPressure) / (maxPressure - minPressure))

        if (index === 0) {
          ctx.moveTo(x, y)
        } else {
          ctx.lineTo(x, y)
        }
      })
      ctx.stroke()

      // Points
      ctx.fillStyle = "#3b82f6"
      processedChartData.forEach((point, index) => {
        const x = padding + (width - 2 * padding) * (index / (processedChartData.length - 1))
        const y =
          height - padding - (height - 2 * padding) * ((point.pressure - minPressure) / (maxPressure - minPressure))
        ctx.beginPath()
        ctx.arc(x, y, 4, 0, 2 * Math.PI)
        ctx.fill()
      })
    }

    // Y-axis labels
    ctx.fillStyle = "#6b7280"
    ctx.font = "12px sans-serif"
    ctx.textAlign = "right"
    for (let i = 0; i <= 5; i++) {
      const pressure = minPressure + (maxPressure - minPressure) * (i / 5)
      const y = height - padding - (height - 2 * padding) * (i / 5)
      ctx.fillText(pressure.toFixed(1), padding - 5, y + 4)
    }

    // X-axis date labels - screen width responsive
    ctx.textAlign = "center"
    ctx.textBaseline = "top"
    const labelWidth = 55
    const availableWidth = width - 2 * padding
    const maxLabels = Math.max(2, Math.floor(availableWidth / labelWidth))
    const step = Math.max(1, Math.ceil(processedChartData.length / maxLabels))

    processedChartData.forEach((point, index) => {
      if (index !== 0 && index !== processedChartData.length - 1 && index % step !== 0) return
      const x = padding + (width - 2 * padding) * (index / (processedChartData.length - 1))
      const label = formatDate(point.recorded_at)
      ctx.fillText(label, x, height - padding + 6)
    })
  }, [data, initialPressure])

  return (
    <div className="w-full h-64 bg-white border rounded-lg p-4">
      <canvas ref={canvasRef} className="w-full h-full" style={{ width: "100%", height: "100%" }} />
    </div>
  )
}
