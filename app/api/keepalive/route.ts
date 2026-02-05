import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    console.log("Keep-alive check started at:", new Date().toISOString())

    // 軽量なクエリでデータベースの接続を維持
    const { data, error } = await supabaseAdmin.from("system_settings").select("setting_key").limit(1).single()

    if (error) {
      console.error("Keep-alive database query failed:", error)
      return NextResponse.json(
        {
          success: false,
          error: error.message,
          timestamp: new Date().toISOString(),
        },
        { status: 500 },
      )
    }

    console.log("Keep-alive check completed successfully at:", new Date().toISOString())

    return NextResponse.json({
      success: true,
      message: "Database connection maintained",
      timestamp: new Date().toISOString(),
      data: data ? "Connected" : "No data",
    })
  } catch (error) {
    console.error("Keep-alive check failed:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
