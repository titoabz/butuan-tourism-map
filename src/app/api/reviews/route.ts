import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

interface CreateReviewPayload {
  site_id?: number;
  rating?: number;
  comment?: string;
  reviewer_name?: string;
}

export async function GET(request: NextRequest) {
  const siteIdRaw = request.nextUrl.searchParams.get("siteId");
  const siteId = Number(siteIdRaw);

  if (!siteIdRaw || Number.isNaN(siteId) || siteId <= 0) {
    return NextResponse.json({ error: "Invalid siteId" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("reviews")
    .select("id, site_id, rating, comment, reviewer_name, reviewer_email, created_at")
    .eq("site_id", siteId)
    .eq("status", "approved")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ data: data || [] }, { status: 200 });
}

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const accessToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : null;

  if (!accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const {
    data: { user },
    error: userError,
  } = await supabaseAdmin.auth.getUser(accessToken);

  if (userError || !user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = (await request.json()) as CreateReviewPayload;
  const siteId = Number(payload.site_id);
  const rating = Number(payload.rating);
  const comment = payload.comment?.trim() || "";
  const reviewerName = payload.reviewer_name?.trim() || null;

  if (Number.isNaN(siteId) || siteId <= 0) {
    return NextResponse.json({ error: "Invalid site_id" }, { status: 400 });
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Rating must be between 1 and 5" }, { status: 400 });
  }

  if (!comment || comment.length < 5) {
    return NextResponse.json({ error: "Comment must be at least 5 characters" }, { status: 400 });
  }

  if (comment.length > 1000) {
    return NextResponse.json({ error: "Comment is too long" }, { status: 400 });
  }

  const { data: existingSite } = await supabaseAdmin
    .from("heritage_sites")
    .select("id")
    .eq("id", siteId)
    .single();

  if (!existingSite) {
    return NextResponse.json({ error: "Site not found" }, { status: 404 });
  }

  const { error } = await supabaseAdmin.from("reviews").insert({
    site_id: siteId,
    user_id: user.id,
    rating,
    comment,
    reviewer_name: reviewerName,
    reviewer_email: user.email || null,
    status: "pending",
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json(
    { message: "Review submitted successfully. It is now pending admin approval." },
    { status: 201 }
  );
}
