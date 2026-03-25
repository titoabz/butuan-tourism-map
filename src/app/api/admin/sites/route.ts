import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

type SitePayload = {
  name: string;
  slug: string;
  category: string;
  latitude: number;
  longitude: number;
  short_description: string | null;
  long_description: string | null;
  operating_hours: string | null;
  entrance_fee: string | null;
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

  if (userError || !user?.id || !user.email) {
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

  const payload = (await request.json()) as SitePayload;
  const { data, error } = await supabaseAdmin.from("heritage_sites").insert(payload).select();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data }, { status: 200 });
}