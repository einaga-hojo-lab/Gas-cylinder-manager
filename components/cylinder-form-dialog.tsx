"use client"

import type React from "react"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useLanguage } from "@/contexts/language-context"
import type { Cylinder } from "@/types"

interface CylinderFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  cylinder?: Cylinder
  onSave: (cylinder: Partial<Cylinder>) => void
}

export function CylinderFormDialog({ open, onOpenChange, cylinder, onSave }: CylinderFormDialogProps) {
  const { t } = useLanguage()
  const [formData, setFormData] = useState({
    container_number: "",
    gas_type: "",
    location: "",
    initial_pressure: "",
    return_deadline: "",
  })

  useEffect(() => {
    if (cylinder) {
      setFormData({
        container_number: cylinder.container_number,
        gas_type: cylinder.gas_type,
        location: cylinder.location,
        initial_pressure: cylinder.initial_pressure.toString(),
        return_deadline: cylinder.return_deadline.split("T")[0],
      })
    } else {
      setFormData({
        container_number: "",
        gas_type: "",
        location: "",
        initial_pressure: "",
        return_deadline: "",
      })
    }
  }, [cylinder, open])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const cylinderData: Partial<Cylinder> = {
      ...formData,
      initial_pressure: Number.parseFloat(formData.initial_pressure),
      // For new cylinders, set current_pressure equal to initial_pressure
      current_pressure: cylinder ? cylinder.current_pressure : Number.parseFloat(formData.initial_pressure),
    }
    onSave(cylinderData)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{cylinder ? t("edit_cylinder") : t("add_cylinder")}</DialogTitle>
          <DialogDescription>{cylinder ? "ボンベ情報を編集します" : "新しいボンベを登録します"}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="container_number" className="text-right">
                {t("container_number")}
              </Label>
              <Input
                id="container_number"
                value={formData.container_number}
                onChange={(e) => setFormData({ ...formData, container_number: e.target.value })}
                className="col-span-3"
                required
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="gas_type" className="text-right">
                {t("gas_type")}
              </Label>
              <Input
                id="gas_type"
                value={formData.gas_type}
                onChange={(e) => setFormData({ ...formData, gas_type: e.target.value })}
                className="col-span-3"
                required
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="location" className="text-right">
                {t("location")}
              </Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="col-span-3"
                required
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="initial_pressure" className="text-right">
                初期圧力 (MPa)
              </Label>
              <Input
                id="initial_pressure"
                type="number"
                step="0.1"
                min="0.1"
                max="50"
                value={formData.initial_pressure}
                onChange={(e) => setFormData({ ...formData, initial_pressure: e.target.value })}
                className="col-span-3"
                required
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="return_deadline" className="text-right">
                {t("return_deadline")}
              </Label>
              <Input
                id="return_deadline"
                type="date"
                value={formData.return_deadline}
                onChange={(e) => setFormData({ ...formData, return_deadline: e.target.value })}
                className="col-span-3"
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t("cancel")}
            </Button>
            <Button type="submit">{t("save")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
