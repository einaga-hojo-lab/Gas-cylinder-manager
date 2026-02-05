"use client"

import { useEffect, useRef } from "react"

interface QRCodeDisplayProps {
  value: string
  size?: number
}

export function QRCodeDisplay({ value, size = 128 }: QRCodeDisplayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!canvasRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    // Use qrcode library
    import("qrcode")
      .then((QRCode) => {
        QRCode.toCanvas(canvas, value, {
          width: size,
          margin: 1,
          color: {
            dark: "#000000",
            light: "#FFFFFF",
          },
        }).catch((error) => {
          console.error("QR Code generation error:", error)
          // Fallback to simple pattern if library fails
          drawFallbackPattern(ctx, size)
        })
      })
      .catch(() => {
        // Fallback if qrcode library is not available
        drawFallbackPattern(ctx, size)
      })
  }, [value, size])

  const drawFallbackPattern = (ctx: CanvasRenderingContext2D, size: number) => {
    const modules = 21
    const moduleSize = size / modules

    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, size, size)

    const hash = value.split("").reduce((a, b) => {
      a = (a << 5) - a + b.charCodeAt(0)
      return a & a
    }, 0)

    ctx.fillStyle = "#000000"

    const drawFinderPattern = (x: number, y: number) => {
      ctx.fillRect(x * moduleSize, y * moduleSize, 7 * moduleSize, 7 * moduleSize)
      ctx.fillStyle = "#ffffff"
      ctx.fillRect((x + 1) * moduleSize, (y + 1) * moduleSize, 5 * moduleSize, 5 * moduleSize)
      ctx.fillStyle = "#000000"
      ctx.fillRect((x + 2) * moduleSize, (y + 2) * moduleSize, 3 * moduleSize, 3 * moduleSize)
    }

    drawFinderPattern(0, 0)
    drawFinderPattern(14, 0)
    drawFinderPattern(0, 14)

    for (let i = 0; i < modules; i++) {
      for (let j = 0; j < modules; j++) {
        if ((i < 9 && j < 9) || (i < 9 && j > 13) || (i > 13 && j < 9)) continue
        const shouldFill = (i * j + hash) % 3 === 0
        if (shouldFill) {
          ctx.fillRect(i * moduleSize, j * moduleSize, moduleSize, moduleSize)
        }
      }
    }
  }

  return (
    <div className="flex flex-col items-center space-y-2">
      <canvas ref={canvasRef} className="border border-gray-300" />
      <div className="text-xs text-gray-500 text-center break-all max-w-32">{value}</div>
    </div>
  )
}
