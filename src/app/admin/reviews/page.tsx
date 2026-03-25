"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type FilterStatus = "pending" | "approved" | "rejected" | "all";

type ReviewStatus = "pending" | "approved" | "rejected";

interface Review {
  id: number;
  site_id: number;
  user_id: string | null;
  rating: number;
  comment: string;
  status: ReviewStatus;
  reviewer_name: string | null;
  reviewer_email: string | null;
  created_at: string;
  site?: {
    name: string;
    slug: string;
  } | null;
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [allCounts, setAllCounts] = useState({ pending: 0, approved: 0, rejected: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [filter, setFilter] = useState<FilterStatus>("pending");
  const router = useRouter();

  const clearAlertsLater = () => {
    window.setTimeout(() => {
      setError("");
      setSuccess("");
    }, 3000);
  };

  const requireAdminToken = useCallback(async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      router.push("/admin/login");
      return null;
    }

    const { data: roleData } = await supabase
      .from("users")
      .select("role")
      .eq("id", session.user.id)
      .single();

    if (roleData?.role !== "admin") {
      await supabase.auth.signOut();
      router.push("/admin/login");
      return null;
    }

    return session.access_token;
  }, [router]);

  const loadReviews = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const accessToken = await requireAdminToken();
      if (!accessToken) return;

      const [filteredRes, allRes] = await Promise.all([
        fetch(`/api/admin/reviews?status=${filter}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        fetch("/api/admin/reviews?status=all", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ]);

      const filteredJson = (await filteredRes.json()) as { data?: Review[]; error?: string };
      const allJson = (await allRes.json()) as { data?: Review[]; error?: string };

      if (!filteredRes.ok) {
        throw new Error(filteredJson.error || "Failed to load reviews");
      }
      if (!allRes.ok) {
        throw new Error(allJson.error || "Failed to load review stats");
      }

      const filteredData = filteredJson.data || [];
      const allData = allJson.data || [];

      setReviews(filteredData);
      setAllCounts({
        pending: allData.filter((r) => r.status === "pending").length,
        approved: allData.filter((r) => r.status === "approved").length,
        rejected: allData.filter((r) => r.status === "rejected").length,
        total: allData.length,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load reviews");
    } finally {
      setLoading(false);
    }
  }, [filter, requireAdminToken]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleModerate = async (id: number, status: ReviewStatus) => {
    try {
      setBusy(true);
      const accessToken = await requireAdminToken();
      if (!accessToken) return;

      const response = await fetch(`/api/admin/reviews/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ status }),
      });

      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Failed to update review");
      }

      setSuccess(`Review ${status} successfully!`);
      clearAlertsLater();
      await loadReviews();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to update review");
      clearAlertsLater();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this review? This action cannot be undone.")) {
      return;
    }

    try {
      setBusy(true);
      const accessToken = await requireAdminToken();
      if (!accessToken) return;

      const response = await fetch(`/api/admin/reviews/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Failed to delete review");
      }

      setSuccess("Review deleted successfully!");
      clearAlertsLater();
      await loadReviews();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to delete review");
      clearAlertsLater();
    } finally {
      setBusy(false);
    }
  };

  const statusBadge = (status: ReviewStatus) => {
    if (status === "approved") {
      return (
        <span className="px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
          Approved
        </span>
      );
    }
    if (status === "rejected") {
      return (
        <span className="px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
          Rejected
        </span>
      );
    }
    return (
      <span className="px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
        Pending
      </span>
    );
  };

  const stars = (rating: number) => "⭐".repeat(rating) + "☆".repeat(5 - rating);

  const stats = useMemo(
    () => ({
      pending: allCounts.pending,
      approved: allCounts.approved,
      rejected: allCounts.rejected,
      total: allCounts.total,
    }),
    [allCounts]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" />
          <p className="mt-2 text-gray-600">Loading reviews...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-green-800 text-white shadow-lg">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold">Manage Reviews</h1>
          <Link href="/admin/dashboard" className="text-white hover:text-green-200 transition">
            Back to Dashboard
          </Link>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded">
            <p className="font-medium">Error</p>
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-6 bg-green-50 border-l-4 border-green-500 text-green-700 p-4 rounded">
            <p className="font-medium">Success</p>
            <p>{success}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg shadow p-4">
            <h3 className="text-gray-500 text-sm">Total Reviews</h3>
            <p className="text-2xl font-bold text-gray-800">{stats.total}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <h3 className="text-gray-500 text-sm">Pending</h3>
            <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <h3 className="text-gray-500 text-sm">Approved</h3>
            <p className="text-2xl font-bold text-green-600">{stats.approved}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <h3 className="text-gray-500 text-sm">Rejected</h3>
            <p className="text-2xl font-bold text-red-600">{stats.rejected}</p>
          </div>
        </div>

        <div className="flex gap-2 mb-6 border-b border-gray-200 overflow-x-auto">
          {(["pending", "approved", "rejected", "all"] as FilterStatus[]).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-2 font-medium transition whitespace-nowrap ${
                filter === tab
                  ? "text-green-700 border-b-2 border-green-700"
                  : "text-gray-500 hover:text-gray-700"
              }`}
              type="button"
            >
              {tab === "all" ? `All Reviews (${stats.total})` : `${tab[0].toUpperCase()}${tab.slice(1)} (${stats[tab]})`}
            </button>
          ))}
        </div>

        {reviews.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-500">No reviews found.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div key={review.id} className="bg-white rounded-lg shadow overflow-hidden">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4 gap-3">
                    <div>
                      <Link
                        href={review.site?.slug ? `/sites/${review.site.slug}` : "#"}
                        target="_blank"
                        className="text-lg font-semibold text-green-700 hover:underline"
                      >
                        {review.site?.name || "Unknown Site"}
                      </Link>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="text-yellow-500 text-sm">{stars(review.rating)}</div>
                        <span className="text-xs text-gray-400">({review.rating}/5)</span>
                      </div>
                    </div>
                    {statusBadge(review.status)}
                  </div>

                  <p className="text-gray-700 mb-4">{review.comment}</p>

                  <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
                    <span>{review.reviewer_name || review.reviewer_email || "Anonymous"}</span>
                    <span>•</span>
                    <span>
                      {new Date(review.created_at).toLocaleDateString("en-PH", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  <div className="flex gap-3 pt-4 border-t border-gray-100 flex-wrap">
                    {review.status === "pending" && (
                      <>
                        <button
                          onClick={() => handleModerate(review.id, "approved")}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm font-medium disabled:opacity-60"
                          disabled={busy}
                          type="button"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleModerate(review.id, "rejected")}
                          className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition text-sm font-medium disabled:opacity-60"
                          disabled={busy}
                          type="button"
                        >
                          Reject
                        </button>
                      </>
                    )}

                    {review.status === "approved" && (
                      <button
                        onClick={() => handleModerate(review.id, "rejected")}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition text-sm font-medium disabled:opacity-60"
                        disabled={busy}
                        type="button"
                      >
                        Move to Rejected
                      </button>
                    )}

                    {review.status === "rejected" && (
                      <button
                        onClick={() => handleModerate(review.id, "approved")}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition text-sm font-medium disabled:opacity-60"
                        disabled={busy}
                        type="button"
                      >
                        Move to Approved
                      </button>
                    )}

                    <button
                      onClick={() => handleDelete(review.id)}
                      className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition text-sm font-medium disabled:opacity-60"
                      disabled={busy}
                      type="button"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
