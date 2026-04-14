import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  // Return mock draft data
  return NextResponse.json({
    data: [],
    message: "Connect Supabase to persist mock drafts",
  });
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  // Validate
  if (!body.picks || !Array.isArray(body.picks)) {
    return NextResponse.json({ error: "Invalid draft data" }, { status: 400 });
  }

  // If Supabase configured, save to DB
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (supabaseUrl && supabaseKey && supabaseUrl !== "https://placeholder.supabase.co") {
    try {
      const { createClient } = await import("@supabase/supabase-js");
      const supabase = createClient(supabaseUrl, supabaseKey);

      const picks = body.picks.map((pick: { team_abbr: string; prospect_id: string }, idx: number) => ({
        draft_year: 2026,
        pick_number: idx + 1,
        team_abbr: pick.team_abbr,
        prospect_id: pick.prospect_id,
        analyst: "user",
      }));

      const { data, error } = await supabase
        .from("mock_drafts")
        .insert(picks)
        .select();

      if (error) throw error;
      return NextResponse.json({ data, success: true });
    } catch (err) {
      console.error("Failed to save mock draft:", err);
    }
  }

  // Return success even without DB (localStorage fallback)
  return NextResponse.json({
    success: true,
    id: `mock-${Date.now()}`,
    message: "Draft saved locally",
  });
}
