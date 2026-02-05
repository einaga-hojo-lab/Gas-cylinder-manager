"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/contexts/language-context"
import { QRCodeDisplay } from "@/components/qr-code-display"
import type { QRCode } from "@/types" // Corrected import: QRCodeType -> QRCode
import QRCodeGenerator from "qrcode" // Renamed import to avoid conflict with type
import { Printer, QrCode } from "lucide-react"

export default function QRCodesPage() {
  const { t } = useLanguage()
  const [qrCodes, setQrCodes] = useState<QRCode[]>([])
  const [loading, setLoading] = useState(true)
  const [printRange, setPrintRange] = useState({ start: 1, end: 12 })

  useEffect(() => {
    fetchQRCodes()
  }, [])

  const fetchQRCodes = async () => {
    try {
      const response = await fetch("/api/qr-codes", {
        cache: "no-store",
      })
      const data = await response.json()
      setQrCodes(data)
    } catch (error) {
      console.error("Error fetching QR codes:", error)
    } finally {
      setLoading(false)
    }
  }

  const generateQRCodeDataURL = async (text: string): Promise<string> => {
    try {
      const dataUrl = await QRCodeGenerator.toDataURL(text, {
        // Used QRCodeGenerator
        width: 120,
        margin: 1,
        color: {
          dark: "#000000",
          light: "#FFFFFF",
        },
        errorCorrectionLevel: "M",
      })
      return dataUrl
    } catch (error) {
      console.error("QR Code generation failed:", error)

      // fallback canvas
      const canvas = document.createElement("canvas")
      canvas.width = 120
      canvas.height = 120
      const ctx = canvas.getContext("2d")
      if (ctx) {
        ctx.fillStyle = "#f0f0f0"
        ctx.fillRect(0, 0, 120, 120)
        ctx.fillStyle = "#000"
        ctx.font = "12px Arial"
        ctx.textAlign = "center"
        ctx.fillText("Error", 60, 50)
        ctx.fillText(text, 60, 70)
      }
      return canvas.toDataURL()
    }
  }

  const handlePrint = async () => {
    const printWindow = window.open("", "_blank")
    if (!printWindow) return

    const selectedQRs = qrCodes.filter((qr) => qr.qr_number >= printRange.start && qr.qr_number <= printRange.end)

    // Calculate grid layout based on number of QR codes
    const qrCount = selectedQRs.length
    const cols = Math.min(3, qrCount) // Max 3 columns

    // Generate QR codes in the current window first
    const qrDataUrls = await Promise.all(
      selectedQRs.map(async (qr) => {
        try {
          const dataUrl = await generateQRCodeDataURL(qr.url)
          return { number: qr.qr_number, url: qr.url, dataUrl }
        } catch (error) {
          console.error("QR Code generation error for QR #" + qr.qr_number + ":", error)
          // Create a fallback data URL
          const canvas = document.createElement("canvas")
          canvas.width = 120
          canvas.height = 120
          const ctx = canvas.getContext("2d")
          if (ctx) {
            ctx.fillStyle = "#f0f0f0"
            ctx.fillRect(0, 0, 120, 120)
            ctx.fillStyle = "#000"
            ctx.font = "12px Arial"
            ctx.textAlign = "center"
            ctx.fillText("Error", 60, 50)
            ctx.fillText("QR #" + qr.qr_number, 60, 70)
          }
          return { number: qr.qr_number, url: qr.url, dataUrl: canvas.toDataURL() }
        }
      }),
    )

    const printContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>QR Codes ${printRange.start}-${printRange.end} - Gas Cylinder Management</title>
        <style>
          @page { margin: 1cm; }
          body { font-family: Arial, sans-serif; margin: 0; padding: 0; }
          .grid { 
            display: grid; 
            grid-template-columns: repeat(${cols}, 1fr); 
            gap: 1cm; 
            justify-items: center;
          }
          .qr-item { 
            text-align: center; 
            page-break-inside: avoid;
            border: 1px solid #ccc;
            padding: 10px;
            border-radius: 8px;
            width: 100%;
            max-width: 200px;
          }
          .qr-number { font-size: 18px; font-weight: bold; margin-bottom: 10px; }
          .qr-code { margin: 10px 0; display: flex; justify-content: center; }
          .qr-url { font-size: 10px; word-break: break-all; margin-top: 10px; }
          .qr-image { border: 1px solid #ddd; }
        </style>
      </head>
      <body>
        <h1 style="text-align: center; margin-bottom: 2cm;">Gas Cylinder QR Codes (${printRange.start}-${printRange.end})</h1>
        <div class="grid">
          ${qrDataUrls
            .map(
              (qr) => `
            <div class="qr-item">
              <div class="qr-number">QR #${qr.number}</div>
              <div class="qr-code">
                <img src="${qr.dataUrl}" alt="QR Code #${qr.number}" class="qr-image" width="120" height="120">
              </div>
              <div class="qr-url">${qr.url}</div>
            </div>
          `,
            )
            .join("")}
        </div>
        <script>
          window.addEventListener('load', function() {
            console.log('Print window loaded, starting print...');
            setTimeout(() => {
              window.print();
            }, 500);
          });
        </script>
      </body>
    </html>
  `

    printWindow.document.open()
    printWindow.document.write(printContent)
    printWindow.document.close()
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  const availableQRs = qrCodes.filter((qr) => qr.is_available)
  const usedQRs = qrCodes.filter((qr) => !qr.is_available)

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">{t("qr_codes")}</h1>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Label htmlFor="start-range">{t("range")}:</Label>
              <Input
                id="start-range"
                type="number"
                min="1"
                max="100"
                value={printRange.start}
                onChange={(e) => setPrintRange({ ...printRange, start: Number.parseInt(e.target.value) || 1 })}
                className="w-20"
              />
              <span>-</span>
              <Input
                type="number"
                min="1"
                max="100"
                value={printRange.end}
                onChange={(e) => setPrintRange({ ...printRange, end: Number.parseInt(e.target.value) || 12 })}
                className="w-20"
              />
            </div>
            <Button onClick={handlePrint} className="flex items-center space-x-2">
              <Printer className="h-4 w-4" />
              <span>{t("print")}</span>
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Available QR Codes */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <QrCode className="h-5 w-5 text-green-600" />
                <span>
                  {t("available")} ({availableQRs.length})
                </span>
              </CardTitle>
              <CardDescription>{t("available_qr_description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {availableQRs.slice(0, 12).map((qr) => (
                  <div key={qr.id} className="text-center p-4 border rounded-lg">
                    <Badge variant="outline" className="mb-2">
                      QR #{qr.qr_number}
                    </Badge>
                    <QRCodeDisplay value={qr.url} size={80} />
                  </div>
                ))}
              </div>
              {availableQRs.length > 12 && (
                <div className="text-center mt-4 text-gray-500">
                  {t("more_available_qr", { count: availableQRs.length - 12 })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Used QR Codes */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <QrCode className="h-5 w-5 text-red-600" />
                <span>
                  {t("in_use")} ({usedQRs.length})
                </span>
              </CardTitle>
              <CardDescription>{t("used_qr_description")}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {usedQRs.slice(0, 10).map((qr) => (
                  <div key={qr.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Badge variant="secondary">QR #{qr.qr_number}</Badge>
                      <QRCodeDisplay value={qr.url} size={40} />
                    </div>
                    <div className="text-sm text-gray-500">{t("in_use")}</div>
                  </div>
                ))}
              </div>
              {usedQRs.length > 10 && (
                <div className="text-center mt-4 text-gray-500">
                  {t("more_used_qr", { count: usedQRs.length - 10 })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
