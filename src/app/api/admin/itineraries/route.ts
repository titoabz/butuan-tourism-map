import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

type ItineraryPayload = {
  name: string;
  slug: string;
  duration: string | null;
  description: string | null;
  difficulty: string | null;
  best_time: string | null;
  highlights: string[] | null;
  sites: string[] | null;
  what_to_bring: string[] | null;
  meeting_point: string | null;
  price: string | null;
  image_url: string | null;
  status: string;
  created_at?: string;
  updated_at?: string;
};

async function ensureAdmin(request: Request) {
  const authHeader = request.headers.get("authorization");
  const accessToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : null;

  if (!accessToken) {
    return { ok: false as const, status: 401, message: "Unauthorized" };
  }

  const {
    data: { user },
    error: userError,
  } = await supabaseAdmin.auth.getUser(accessToken);

  if (userError || !user?.id) {
    return { ok: false as const, status: 401, message: "Unauthorized" };
  }

  const { data: userData, error } = await supabaseAdmin
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (error || userData?.role !== "admin") {
    return { ok: false as const, status: 403, message: "Admin access required" };
  }

  return { ok: true as const };
}

export async function POST(request: Request) {
  const auth = await ensureAdmin(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.message }, { status: auth.status });
  }

  const payload = (await request.json()) as ItineraryPayload;
  const { data, error } = await supabaseAdmin.from("itineraries").insert(payload).select();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data }, { status: 200 });
}
