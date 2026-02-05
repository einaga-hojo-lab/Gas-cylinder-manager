"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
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

interface MobilePressureInputProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (pressure: number, recordedBy: string) => void
  currentPressure: number
  initialPressure: number
}

export function MobilePressureInput({
  open,
  onOpenChange,
  onSave,
  currentPressure,
  initialPressure,
}: MobilePressureInputProps) {
  const { t } = useLanguage()
  const { userInfo } = useAuth()
  const [pressure, setPressure] = useState(currentPressure.toString())
  const [recordedBy, setRecordedBy] = useState("")
  const [showWarning, setShowWarning] = useState(false)

  // Set default recorded by when component opens
  useEffect(() => {
    if (open && userInfo?.displayName) {
      setRecordedBy(userInfo.displayName)
    }
  }, [open, userInfo])

  const handleNumberClick = (num: string) => {
    if (num === "." && pressure.includes(".")) return
    if (pressure === "0" && num !== ".") {
      setPressure(num)
    } else {
      setPressure(pressure + num)
    }
  }

  const handleBackspace = () => {
    setPressure(pressure.slice(0, -1) || "0")
  }

  const handleClear = () => {
    setPressure("0")
  }

  const handleSave = () => {
    const pressureValue = Number.parseFloat(pressure)
    if (pressureValue > initialPressure) {
      setShowWarning(true)
      return
    }
    onSave(pressureValue, recordedBy)
    setPressure("0")
    onOpenChange(false)
  }

  const confirmSave = () => {
    onSave(Number.parseFloat(pressure), recordedBy)
    setPressure("0")
    setShowWarning(false)
    onOpenChange(false)
  }

  const numberButtons = [
    ["1", "2", "3"],
    ["4", "5", "6"],
    ["7", "8", "9"],
    [".", "0", "⌫"],
  ]

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{t("record_pressure")}</DialogTitle>
            <DialogDescription>{t("record_current_pressure")}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="text-center">
              <div className="text-3xl font-bold mb-2">{pressure} MPa</div>
              <div className="text-sm text-gray-500">
                {t("initial_pressure")}: {initialPressure} MPa
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {numberButtons.map((row, rowIndex) =>
                row.map((btn, colIndex) => (
                  <Button
                    key={`${rowIndex}-${colIndex}`}
                    variant="outline"
                    className="h-12 text-lg bg-transparent"
                    onClick={() => {
                      if (btn === "⌫") handleBackspace()
                      else handleNumberClick(btn)
                    }}
                  >
                    {btn}
                  </Button>
                )),
              )}
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleClear} className="flex-1 bg-transparent">
                {t("clear")}
              </Button>
              <Input
                type="text"
                placeholder={t("recorder_name")}
                value={recordedBy}
                onChange={(e) => setRecordedBy(e.target.value)}
                className="flex-1"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t("cancel")}
            </Button>
            <Button onClick={handleSave}>{t("save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showWarning} onOpenChange={setShowWarning}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>⚠️ {t("warning")}</DialogTitle>
            <DialogDescription>{t("pressure_exceeds_initial", { pressure, initialPressure })}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowWarning(false)}>
              {t("cancel")}
            </Button>
            <Button onClick={confirmSave}>{t("record_anyway")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
