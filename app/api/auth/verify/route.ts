import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase"

export async function POST(request: NextRequest) {
  try {
    const { password } = await request.json()

    // Get password from database
    const { data: settings } = await supabaseAdmin
      .from("system_settings")
      .select("setting_value")
      .eq("setting_key", "shared_password")
      .single()

    if (settings && settings.setting_value === password) {
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ success: false }, { status: 401 })
  } catch (error) {
    console.error("Auth verification error:", error)
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 })
  }
}
