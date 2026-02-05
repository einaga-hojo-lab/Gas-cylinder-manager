import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { data, error } = await supabaseAdmin
      .from("cylinders")
      .select(`
        *,
        current_qr_assignment:cylinder_qr_assignments!inner(
          *,
          qr_code:qr_codes(*)
        )
      `)
      .eq("id", params.id)
      .eq("cylinder_qr_assignments.is_active", true)
      .is("deleted_at", null)
      .single()

    if (error) {
      // If no active assignment found, try without the inner join
      const { data: cylinderData, error: cylinderError } = await supabaseAdmin
        .from("cylinders")
        .select(`
          *,
          current_qr_assignment:cylinder_qr_assignments(
            *,
            qr_code:qr_codes(*)
          )
        `)
        .eq("id", params.id)
        .is("deleted_at", null)
        .single()

      if (cylinderError) throw cylinderError

      // Process to find active assignment
      const activeAssignment = cylinderData.current_qr_assignment?.find((assignment: any) => assignment.is_active)

      return NextResponse.json({
        ...cylinderData,
        current_qr_assignment: activeAssignment || null,
      })
    }

    // Process the data to ensure proper QR code assignment display
    const activeAssignment = data.current_qr_assignment?.find((assignment: any) => assignment.is_active)

    return NextResponse.json({
      ...data,
      current_qr_assignment: activeAssignment || null,
    })
  } catch (error) {
    console.error("Error fetching cylinder:", error)
    return NextResponse.json({ error: "Cylinder not found" }, { status: 404 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json()

    const { data, error } = await supabaseAdmin
      .from("cylinders")
      .update({
        ...body,
        last_updated: new Date().toISOString(),
      })
      .eq("id", params.id)
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error updating cylinder:", error)
    return NextResponse.json({ error: "Failed to update cylinder" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Soft delete
    const { error } = await supabaseAdmin
      .from("cylinders")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", params.id)

    if (error) throw error

    // Free up QR code
    const { data: assignment } = await supabaseAdmin
      .from("cylinder_qr_assignments")
      .select("qr_code_id")
      .eq("cylinder_id", params.id)
      .eq("is_active", true)
      .single()

    if (assignment) {
      await supabaseAdmin
        .from("cylinder_qr_assignments")
        .update({ is_active: false, unassigned_at: new Date().toISOString() })
        .eq("cylinder_id", params.id)
        .eq("is_active", true)

      await supabaseAdmin.from("qr_codes").update({ is_available: true }).eq("id", assignment.qr_code_id)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting cylinder:", error)
    return NextResponse.json({ error: "Failed to delete cylinder" }, { status: 500 })
  }
}
