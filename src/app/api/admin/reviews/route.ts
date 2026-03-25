import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

type ReviewStatus = "pending" | "approved" | "rejected";

async function ensureAdmin(request: NextRequest) {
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

  const { data: userData, error: roleError } = await supabaseAdmin
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (roleError || userData?.role !== "admin") {
    return { ok: false as const, status: 403, message: "Admin access required" };
  }

  return { ok: true as const };
}

export async function GET(request: NextRequest) {
  const auth = await ensureAdmin(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.message }, { status: auth.status });
  }

  const status = request.nextUrl.searchParams.get("status") as ReviewStatus | "all" | null;

  let query = supabaseAdmin
    .from("reviews")
    .select(
      "id, site_id, user_id, rating, comment, status, reviewer_name, reviewer_email, created_at"
    )
    .order("created_at", { ascending: false });

  if (status && status !== "all") {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const siteIds = [...new Set((data || []).map((review) => review.site_id))];
  let siteMap: Record<number, { name: string; slug: string }> = {};

  if (siteIds.length > 0) {
    const { data: sitesData, error: sitesError } = await supabaseAdmin
      .from("heritage_sites")
      .select("id, name, slug")
      .in("id", siteIds);

    if (sitesError) {
      return NextResponse.json({ error: sitesError.message }, { status: 400 });
    }

    siteMap = (sitesData || []).reduce((acc, site) => {
      acc[site.id] = { name: site.name, slug: site.slug };
      return acc;
    }, {} as Record<number, { name: string; slug: string }>);
  }

  const reviewsWithSite = (data || []).map((review) => ({
    ...review,
    site: siteMap[review.site_id] || null,
  }));

  return NextResponse.json({ data: reviewsWithSite }, { status: 200 });
}
