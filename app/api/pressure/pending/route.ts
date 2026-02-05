import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase"

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()

    // Get all active cylinders
    const { data: cylinders, error: cylindersError } = await supabaseAdmin
      .from("cylinders")
      .select(`
        *,
        current_qr_assignment:cylinder_qr_assignments(
          *,
          qr_code:qr_codes(*)
        )
      `)
      .is("deleted_at", null)

    if (cylindersError) throw cylindersError

    // Get recent pressure records for all cylinders
    const { data: recentRecords, error: recordsError } = await supabaseAdmin
      .from("pressure_history")
      .select("cylinder_id, recorded_at")
      .gte("recorded_at", threeDaysAgo)

    if (recordsError) throw recordsError

    // Create a set of cylinder IDs that have recent records
    const cylindersWithRecentRecords = new Set(recentRecords.map((record) => record.cylinder_id))

    // Filter cylinders that don't have recent records
    const pendingCylinders = cylinders.filter((cylinder) => !cylindersWithRecentRecords.has(cylinder.id))

    // Group by location
    const groupedByLocation = pendingCylinders.reduce(
      (acc, cylinder) => {
        const activeAssignment = cylinder.current_qr_assignment?.find((assignment: any) => assignment.is_active)
        const processedCylinder = {
          ...cylinder,
          current_qr_assignment: activeAssignment || null,
        }

        if (!acc[cylinder.location]) {
          acc[cylinder.location] = []
        }
        acc[cylinder.location].push(processedCylinder)
        return acc
      },
      {} as Record<string, any[]>,
    )

    return NextResponse.json(groupedByLocation)
  } catch (error) {
    console.error("Error fetching pending cylinders:", error)
    return NextResponse.json({ error: "Failed to fetch pending cylinders" }, { status: 500 })
  }
}
