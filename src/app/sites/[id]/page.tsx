import SitePageClient from "./SitePageClient";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const revalidate = 3600;

export async function generateStaticParams() {
  const { data, error } = await supabaseAdmin
    .from("heritage_sites")
    .select("slug")
    .eq("status", "published");

  if (error || !data) {
    return [];
  }

  return data.map((site) => ({ id: site.slug }));
}

interface SitePageProps {
  params: Promise<{ id: string }>;
}

export default async function SitePage({ params }: SitePageProps) {
  const { id } = await params;
  return <SitePageClient slug={id} />;
}