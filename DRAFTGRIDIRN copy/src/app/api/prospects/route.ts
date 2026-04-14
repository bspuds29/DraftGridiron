import { NextRequest, NextResponse } from "next/server";
import { SEED_PROSPECTS } from "@/lib/prospects-data";
import { Position, RoundProjection } from "@/types";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const position = searchParams.get("position") as Position | null;
  const round = searchParams.get("round") as RoundProjection | null;
  const conference = searchParams.get("conference");
  const search = searchParams.get("search");
  const sortField = searchParams.get("sort") || "overall_rank";
  const sortDir = searchParams.get("dir") || "asc";
  const limit = parseInt(searchParams.get("limit") || "100");
  const offset = parseInt(searchParams.get("offset") || "0");
  const gradeMin = parseInt(searchParams.get("gradeMin") || "0");
  const gradeMax = parseInt(searchParams.get("gradeMax") || "100");

  // If Supabase is configured, use it; otherwise fall back to seed data
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseKey && supabaseUrl !== "https://placeholder.supabase.co") {
    try {
      const { createClient } = await import("@supabase/supabase-js");
      const supabase = createClient(supabaseUrl, supabaseKey);

      let query = supabase
        .from("prospects")
        .select("*")
        .gte("composite_grade", gradeMin)
        .lte("composite_grade", gradeMax);

      if (position) query = query.eq("position", position);
      if (round) query = query.eq("round_projection", round);
      if (conference) query = query.eq("conference", conference);
      if (search) query = query.ilike("name", `%${search}%`);

      const dir = sortDir === "desc";
      query = query.order(sortField, { ascending: !dir });
      query = query.range(offset, offset + limit - 1);

      const { data, error } = await query;
      if (error) throw error;

      return NextResponse.json({ data, total: data?.length || 0 });
    } catch (err) {
      console.error("Supabase error, falling back to seed data:", err);
    }
  }

  // Fall back to seed data
  let list = [...SEED_PROSPECTS];

  if (position) list = list.filter((p) => p.position === position);
  if (round) list = list.filter((p) => p.round_projection === round);
  if (conference) list = list.filter((p) => p.conference === conference);
  if (search) {
    const q = search.toLowerCase();
    list = list.filter(
      (p) => p.name.toLowerCase().includes(q) || p.school.toLowerCase().includes(q)
    );
  }
  list = list.filter(
    (p) => p.composite_grade >= gradeMin && p.composite_grade <= gradeMax
  );

  const total = list.length;
  const data = list.slice(offset, offset + limit);

  return NextResponse.json({ data, total });
}
