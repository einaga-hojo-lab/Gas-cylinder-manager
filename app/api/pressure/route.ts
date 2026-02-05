import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { cylinder_id, pressure, recorded_by } = body

    // Record pressure history
    const { data: history, error: historyError } = await supabaseAdmin
      .from("pressure_history")
      .insert([
        {
          cylinder_id,
          pressure,
          recorded_by,
        },
      ])
      .select()
      .single()

    if (historyError) throw historyError

    // Update current pressure in cylinder
    const { error: updateError } = await supabaseAdmin
      .from("cylinders")
      .update({
        current_pressure: pressure,
        last_updated: new Date().toISOString(),
      })
      .eq("id", cylinder_id)

    if (updateError) throw updateError

    return NextResponse.json(history)
  } catch (error) {
    console.error("Error recording pressure:", error)
    return NextResponse.json({ error: "Failed to record pressure" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const cylinderId = searchParams.get("cylinder_id")

    if (!cylinderId) {
      return NextResponse.json({ error: "Cylinder ID required" }, { status: 400 })
    }

    const { data, error } = await supabaseAdmin
      .from("pressure_history")
      .select("*")
      .eq("cylinder_id", cylinderId)
      .order("recorded_at", { ascending: false })

    if (error) throw error

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error fetching pressure history:", error)
    return NextResponse.json({ error: "Failed to fetch pressure history" }, { status: 500 })
  }
}
