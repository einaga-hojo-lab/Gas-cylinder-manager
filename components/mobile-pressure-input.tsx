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
import { ChevronUp, ChevronDown } from "lucide-react"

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
  const [pressure, setPressure] = useState(currentPressure)
  const [recordedBy, setRecordedBy] = useState("")
  const [showWarning, setShowWarning] = useState(false)

  useEffect(() => {
    if (open) {
      setPressure(currentPressure)
      if (userInfo?.displayName) {
        setRecordedBy(userInfo.displayName)
      }
    }
  }, [open, userInfo, currentPressure])

  const adjustPressure = (delta: number) => {
    const newPressure = Math.max(0, Math.round((pressure + delta) * 10) / 10)
    setPressure(newPressure)
  }

  const handleSave = () => {
    if (pressure > initialPressure) {
      setShowWarning(true)
      return
    }
    onSave(pressure, recordedBy)
    onOpenChange(false)
  }

  const confirmSave = () => {
    onSave(pressure, recordedBy)
    setShowWarning(false)
    onOpenChange(false)
  }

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
              <div className="text-sm text-gray-500 mb-2">
                {t("initial_pressure")}: {initialPressure} MPa
              </div>
              <div className="text-3xl font-bold mb-4">{pressure} MPa</div>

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

            <Input
              type="text"
              placeholder={t("recorder_name")}
              value={recordedBy}
              onChange={(e) => setRecordedBy(e.target.value)}
            />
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
            <DialogDescription>{t("pressure_exceeds_initial", { pressure: pressure.toString(), initialPressure })}</DialogDescription>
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
