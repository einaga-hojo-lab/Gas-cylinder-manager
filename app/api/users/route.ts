import { type NextRequest, NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabase"

export async function POST(request: NextRequest) {
  try {
    const { display_name } = await request.json()

    if (!display_name) {
      return NextResponse.json({ error: "Display name is required" }, { status: 400 })
    }

    // Check if user already exists
    const { data: existingUser, error: fetchError } = await supabaseAdmin
      .from("users")
      .select("*")
      .eq("display_name", display_name)
      .single()

    if (fetchError && fetchError.code !== "PGRST116") {
      // PGRST116 means no rows found
      console.error("Error fetching user:", fetchError)
      throw fetchError
    }

    if (existingUser) {
      // User already exists, return existing user with isNewUser: false
      return NextResponse.json({ ...existingUser, isNewUser: false })
    }

    // If user does not exist, create a new one
    const { data: newUser, error: insertError } = await supabaseAdmin
      .from("users")
      .insert([{ display_name }])
      .select()
      .single()

    if (insertError) {
      console.error("Error inserting new user:", insertError)
      throw insertError
    }

    // Return new user with isNewUser: true
    return NextResponse.json({ ...newUser, isNewUser: true })
  } catch (error) {
    console.error("Error in user API:", error)
    return NextResponse.json({ error: "Failed to process user" }, { status: 500 })
  }
}
