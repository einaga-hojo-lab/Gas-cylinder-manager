import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase"

// このファイルは app/api/settings/route.ts に配置してください

// CORS対応のためのOPTIONSメソッド
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}

export async function GET() {
  try {
    const { data, error } = await supabaseAdmin.from("system_settings").select("*")

    if (error) {
      console.error("Supabase error:", error)
      throw error
    }

    const settings = data.reduce(
      (acc, setting) => {
        acc[setting.setting_key] = setting.setting_value
        return acc
      },
      {} as Record<string, string>,
    )

    return NextResponse.json({
      low_pressure_threshold: Number.parseFloat(settings.low_pressure_threshold || "1.0"),
      expiry_warning_days: Number.parseInt(settings.expiry_warning_days || "60"),
      rapid_decrease_monitoring_days: Number.parseInt(settings.rapid_decrease_monitoring_days || "7"),
      rapid_decrease_pressure_threshold: Number.parseFloat(settings.rapid_decrease_pressure_threshold || "2.0"),
      slack_webhook_url: settings.slack_webhook_url || "",
      notification_day: Number.parseInt(settings.notification_day || "1"),
      notification_hour: Number.parseInt(settings.notification_hour || "9"),
      shared_password: settings.shared_password || "lab2024",
    })
  } catch (error) {
    console.error("Error fetching settings:", error)
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  console.log("=== PUT METHOD CALLED ===")
  console.log("Request method:", request.method)
  console.log("Request URL:", request.url)
  console.log("Request headers:", Object.fromEntries(request.headers.entries()))
  
  try {
    console.log("Attempting to parse request body...")
    const body = await request.json()
    console.log("Received body:", body)

    const updates = Object.entries(body).map(([key, value]) => ({
      setting_key: key,
      setting_value: String(value),
      updated_at: new Date().toISOString(),
    }))

    console.log("Updates to be processed:", updates)

    // 各更新を個別に処理し、エラーを確認
    for (const update of updates) {
      console.log("Processing update:", update)
      const { data, error } = await supabaseAdmin
        .from("system_settings")
        .upsert(update, { onConflict: "setting_key" })
        .select()
      
      if (error) {
        console.error("Supabase upsert error:", error)
        throw error
      }
      
      console.log("Update result:", data)
    }

    // 更新後の設定を再取得して確認
    const { data: updatedSettings, error: fetchError } = await supabaseAdmin
      .from("system_settings")
      .select("*")
    
    if (fetchError) {
      console.error("Error fetching updated settings:", fetchError)
    } else {
      console.log("Updated settings in database:", updatedSettings)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error updating settings:", error)
    return NextResponse.json({ 
      error: "Failed to update settings", 
      details: error instanceof Error ? error.message : String(error) 
    }, { status: 500 })
  }
}
