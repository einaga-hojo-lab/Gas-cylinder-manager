import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const includeDeleted = searchParams.get("include_deleted") === "true"

    // Fetch system settings for rapid decrease thresholds
    const { data: settingsData, error: settingsError } = await supabaseAdmin
      .from("system_settings")
      .select("setting_key, setting_value")

    if (settingsError) throw settingsError

    const settings = settingsData.reduce(
      (acc, setting) => {
        acc[setting.setting_key] = setting.setting_value
        return acc
      },
      {} as Record<string, string>,
    )

    const rapidDecreaseMonitoringDays = Number.parseInt(settings.rapid_decrease_monitoring_days || "7")
    const rapidDecreasePressureThreshold = Number.parseFloat(settings.rapid_decrease_pressure_threshold || "2.0")
    const lowPressureThreshold = Number.parseFloat(settings.low_pressure_threshold || "1.0")
    const expiryWarningDays = Number.parseInt(settings.expiry_warning_days || "60")

    let query = supabaseAdmin.from("cylinders").select(`
        *,
        current_qr_assignment:cylinder_qr_assignments(
          *,
          qr_code:qr_codes(*)
        ),
        pressure_history(
          pressure,
          recorded_at
        )
      `)

    if (!includeDeleted) {
      query = query.is("deleted_at", null)
    }

    const { data, error } = await query.order("register_date", { ascending: false })

    if (error) throw error

    const now = new Date()
    const warningDate = new Date(now.getTime() + expiryWarningDays * 24 * 60 * 60 * 1000)

    const processedData = data.map((cylinder) => {
      const activeAssignment = cylinder.current_qr_assignment?.find((assignment: any) => assignment.is_active)

      let remainingDays = null
      let rapidDecrease = false

      if (cylinder.pressure_history && cylinder.pressure_history.length > 0) {
        const sortedHistory = [...cylinder.pressure_history].sort(
          (a: any, b: any) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime(),
        )

        // Calculate remaining days
        if (sortedHistory.length >= 2) {
          const latest = sortedHistory[0]
          const previous = sortedHistory[1]
          const daysDiff = Math.abs(
            (new Date(latest.recorded_at).getTime() - new Date(previous.recorded_at).getTime()) / (1000 * 60 * 60 * 24),
          )
          const pressureDiff = previous.pressure - latest.pressure

          if (pressureDiff > 0 && daysDiff > 0) {
            const dailyConsumption = pressureDiff / daysDiff
            remainingDays = Math.floor(latest.pressure / dailyConsumption)
          }
        }

        // Check for rapid decrease
        const monitoringPeriodStart = new Date(now.getTime() - rapidDecreaseMonitoringDays * 24 * 60 * 60 * 1000)
        const recentHistory = sortedHistory.filter(
          (record: any) => new Date(record.recorded_at) >= monitoringPeriodStart,
        )

        if (recentHistory.length >= 2) {
          const oldestRecentPressure = recentHistory[recentHistory.length - 1].pressure
          const latestRecentPressure = recentHistory[0].pressure
          const pressureDrop = oldestRecentPressure - latestRecentPressure

          if (pressureDrop >= rapidDecreasePressureThreshold) {
            rapidDecrease = true
          }
        }
      }

      return {
        ...cylinder,
        current_qr_assignment: activeAssignment || null,
        remaining_days: remainingDays,
        rapid_decrease: rapidDecrease, // 追加
      }
    })

    return NextResponse.json(processedData)
  } catch (error) {
    console.error("Error fetching cylinders:", error)
    return NextResponse.json({ error: "Failed to fetch cylinders" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Check for duplicate container number
    const { data: existing } = await supabaseAdmin
      .from("cylinders")
      .select("id")
      .eq("container_number", body.container_number)
      .is("deleted_at", null)
      .single()

    if (existing) {
      return NextResponse.json({ error: "Container number already exists" }, { status: 400 })
    }

    // Create cylinder
    const { data: cylinder, error: cylinderError } = await supabaseAdmin
      .from("cylinders")
      .insert([body])
      .select()
      .single()

    if (cylinderError) throw cylinderError

    // Find available QR code
    const { data: availableQR } = await supabaseAdmin
      .from("qr_codes")
      .select("*")
      .eq("is_available", true)
      .order("qr_number")
      .limit(1)
      .single()

    if (availableQR) {
      // Assign QR code
      await supabaseAdmin.from("cylinder_qr_assignments").insert([
        {
          cylinder_id: cylinder.id,
          qr_code_id: availableQR.id,
        },
      ])

      // Mark QR code as unavailable
      await supabaseAdmin.from("qr_codes").update({ is_available: false }).eq("id", availableQR.id)
    }

    return NextResponse.json(cylinder)
  } catch (error) {
    console.error("Error creating cylinder:", error)
    return NextResponse.json({ error: "Failed to create cylinder" }, { status: 500 })
  }
}
