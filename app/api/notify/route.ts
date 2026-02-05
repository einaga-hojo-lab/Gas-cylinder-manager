import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { test = false } = body

    // Get settings
    const { data: settingsData } = await supabaseAdmin.from("system_settings").select("*")
    const settings = settingsData?.reduce(
      (acc, setting) => {
        acc[setting.setting_key] = setting.setting_value
        return acc
      },
      {} as Record<string, string>,
    )

    const webhookUrl = settings?.slack_webhook_url
    if (!webhookUrl) {
      return NextResponse.json({ error: "Slack webhook URL not configured" }, { status: 400 })
    }

    const lowPressureThreshold = Number.parseFloat(settings?.low_pressure_threshold || "1.0")
    const expiryWarningDays = Number.parseInt(settings?.expiry_warning_days || "60")

    // Get cylinders data with pressure history for remaining days calculation
    const { data: cylinders } = await supabaseAdmin
      .from("cylinders")
      .select(`
        *,
        pressure_history(
          pressure,
          recorded_at
        )
      `)
      .is("deleted_at", null)

    if (!cylinders) {
      return NextResponse.json({ error: "Failed to fetch cylinders" }, { status: 500 })
    }

    const now = new Date()
    const warningDate = new Date(now.getTime() + expiryWarningDays * 24 * 60 * 60 * 1000)

    // Process cylinders with remaining days calculation
    const processedCylinders = cylinders.map((cylinder) => {
      let remainingDays = null
      if (cylinder.pressure_history && cylinder.pressure_history.length >= 2) {
        const sortedHistory = cylinder.pressure_history.sort(
          (a: any, b: any) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime(),
        )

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
      }

      return { ...cylinder, remaining_days: remainingDays }
    })

    const lowPressureCylinders = processedCylinders.filter((c) => c.current_pressure <= lowPressureThreshold)
    const expiringSoonCylinders = processedCylinders.filter((c) => new Date(c.return_deadline) <= warningDate)

    if (test || lowPressureCylinders.length > 0 || expiringSoonCylinders.length > 0) {
      const blocks = []

      blocks.push({
        type: "section",
        text: {
          type: "mrkdwn",
          text: test ? "*🧪 テスト通知*" : "*🔔 ガスボンベ定期点検通知*",
        },
      })

      if (lowPressureCylinders.length > 0) {
        const lowPressureText = lowPressureCylinders
          .map((c) => {
            const remainingInfo = c.remaining_days ? ` (残り約${c.remaining_days}日)` : ""
            return `• ${c.gas_type} #${c.container_number} (${c.current_pressure}MPa${remainingInfo}) - ${c.location}`
          })
          .join("\n")

        blocks.push({
          type: "section",
          text: {
            type: "mrkdwn",
            text: `*📊 低残圧ボンベ*\n${lowPressureText}`,
          },
        })
      }

      if (expiringSoonCylinders.length > 0) {
        const expiringText = expiringSoonCylinders
          .map(
            (c) =>
              `• ${c.gas_type} #${c.container_number} (${new Date(c.return_deadline).toLocaleDateString()}) - ${c.location}`,
          )
          .join("\n")

        blocks.push({
          type: "section",
          text: {
            type: "mrkdwn",
            text: `*⏰ 期限間近ボンベ*\n${expiringText}`,
          },
        })
      }

      const slackMessage = {
        text: test ? "テスト通知" : "ガスボンベ定期点検通知",
        blocks,
      }

      const response = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(slackMessage),
      })

      if (!response.ok) {
        throw new Error(`Slack API error: ${response.status}`)
      }

      return NextResponse.json({
        success: true,
        message: `通知を送信しました (低残圧: ${lowPressureCylinders.length}件, 期限間近: ${expiringSoonCylinders.length}件)`,
      })
    }

    return NextResponse.json({ success: true, message: "通知対象のボンベがありません" })
  } catch (error) {
    console.error("Error sending notification:", error)
    return NextResponse.json({ error: "Failed to send notification" }, { status: 500 })
  }
}
