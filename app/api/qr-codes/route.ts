import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const availableOnly = searchParams.get("available_only") === "true"

    let query = supabaseAdmin.from("qr_codes").select("*")

    if (availableOnly) {
      query = query.eq("is_available", true)
    }

    const { data, error } = await query.order("qr_number")

    if (error) throw error

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error fetching QR codes:", error)
    return NextResponse.json({ error: "Failed to fetch QR codes" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action, cylinder_id, qr_code_id } = body

    if (action === "assign") {
      // Assign QR code to cylinder
      const { data, error } = await supabaseAdmin
        .from("cylinder_qr_assignments")
        .insert([{ cylinder_id, qr_code_id }])
        .select()
        .single()

      if (error) throw error

      // Mark QR code as unavailable
      await supabaseAdmin.from("qr_codes").update({ is_available: false }).eq("id", qr_code_id)

      return NextResponse.json(data)
    } else if (action === "unassign") {
      // Unassign QR code from cylinder
      const { data: assignment } = await supabaseAdmin
        .from("cylinder_qr_assignments")
        .select("qr_code_id")
        .eq("cylinder_id", cylinder_id)
        .eq("is_active", true)
        .single()

      if (assignment) {
        await supabaseAdmin
          .from("cylinder_qr_assignments")
          .update({ is_active: false, unassigned_at: new Date().toISOString() })
          .eq("cylinder_id", cylinder_id)
          .eq("is_active", true)

        await supabaseAdmin.from("qr_codes").update({ is_available: true }).eq("id", assignment.qr_code_id)
      }

      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 })
  } catch (error) {
    console.error("Error managing QR code assignment:", error)
    return NextResponse.json({ error: "Failed to manage QR code assignment" }, { status: 500 })
  }
}
