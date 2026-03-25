"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import VisitButton from "@/components/VisitButton";

interface HeritageSite {
  id: number;
  name: string;
  slug: string;
  category: string;
  latitude: number;
  longitude: number;
  short_description: string;
  long_description: string | null;
  image_url: string | null;
  operating_hours: string | null;
  entrance_fee: string | null;
  status: string;
}

interface SiteReview {
  id: number;
  site_id: number;
  rating: number;
  comment: string;
  reviewer_name: string | null;
  reviewer_email: string | null;
  created_at: string;
}

interface SitePageClientProps {
  slug: string;
}

export default function SitePageClient({ slug }: SitePageClientProps) {
  const [site, setSite] = useState<HeritageSite | null>(null);
  const [reviews, setReviews] = useState<SiteReview[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadApprovedReviews = async (siteId: number) => {
    try {
      setReviewsLoading(true);
      const response = await fetch(`/api/reviews?siteId=${siteId}`);
      const json = (await response.json()) as { data?: SiteReview[]; error?: string };

      if (!response.ok) {
        throw new Error(json.error || "Failed to load reviews");
      }

      setReviews(json.data || []);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to load reviews";
      setReviewError(message);
    } finally {
      setReviewsLoading(false);
    }
  };

  useEffect(() => {
    const fetchSite = async () => {
      try {
        if (!slug) throw new Error("Invalid site id");

        const { data, error: fetchError } = await supabase
          .from("heritage_sites")
          .select("*")
          .eq("slug", slug)
          .single();

        if (fetchError) throw fetchError;
        if (!data) throw new Error("Site not found");

        setSite(data as HeritageSite);
        await loadApprovedReviews(data.id);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to load site";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    fetchSite();
  }, [slug]);

  useEffect(() => {
    const fetchCurrentUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUserId(user?.id || null);
    };

    fetchCurrentUser();
  }, []);

  const handleSubmitReview = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!site) return;
    if (comment.trim().length < 5) {
      setReviewError("Comment must be at least 5 characters.");
      return;
    }

    try {
      setSubmitting(true);
      setReviewError("");
      setReviewMessage("");

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.access_token) {
        setReviewError("Please log in to submit a review.");
        return;
      }

      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          site_id: site.id,
          rating,
          comment: comment.trim(),
          reviewer_name: reviewerName.trim() || null,
        }),
      });

      const json = (await response.json()) as { message?: string; error?: string };
      if (!response.ok) {
        throw new Error(json.error || "Failed to submit review");
      }

      setComment("");
      setReviewerName("");
      setRating(5);
      setReviewMessage(
        json.message || "Review submitted! It will appear after admin approval."
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to submit review";
      setReviewError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const renderStars = (value: number) => "★".repeat(value) + "☆".repeat(5 - value);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" />
          <p className="mt-2 text-gray-600">Loading site details...</p>
        </div>
      </div>
    );
  }

  if (error || !site) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-xl shadow-lg p-8 text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Site Not Found</h1>
          <Link href="/" className="bg-green-700 text-white px-4 py-2 rounded-lg">
            Back to Map
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <Link href="/" className="text-green-700 hover:text-green-800 mb-6 inline-block">
          Back to Map
        </Link>

        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
          {site.image_url ? (
            <div className="relative h-80 w-full">
              <Image
                src={site.image_url}
                alt={site.name}
                fill
                className="object-cover"
              />
            </div>
          ) : (
            <div className="h-64 bg-gradient-to-r from-green-700 to-green-600 flex items-center justify-center">
              <h1 className="text-4xl font-bold text-white">{site.name}</h1>
            </div>
          )}

          <div className="p-8">
            <div className="flex justify-between items-start mb-6 gap-3">
              <div>
                <h1 className="text-3xl font-bold text-gray-800">{site.name}</h1>
                <p className="text-sm text-gray-500 mt-1 capitalize">{site.category}</p>
              </div>
              {site.status !== "published" && (
                <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm">
                  Draft Mode
                </span>
              )}
            </div>

            <div className="mb-8 p-4 bg-green-50 rounded-lg">
              <p className="text-gray-700 italic">{site.short_description}</p>
            </div>

            {site.long_description && (
              <div className="mb-8 prose max-w-none prose-headings:text-gray-800 prose-p:text-gray-700 prose-li:text-gray-700">
                <div dangerouslySetInnerHTML={{ __html: site.long_description }} />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              {site.operating_hours && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-800 mb-2">Operating Hours</h3>
                  <p className="text-gray-600">{site.operating_hours}</p>
                </div>
              )}

              {site.entrance_fee && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-800 mb-2">Entrance Fee</h3>
                  <p className="text-gray-600">{site.entrance_fee}</p>
                </div>
              )}

              <div className="p-4 bg-gray-50 rounded-lg md:col-span-2">
                <h3 className="font-semibold text-gray-800 mb-2">Location</h3>
                <p className="text-gray-600">
                  Latitude: {site.latitude}
                  <br />
                  Longitude: {site.longitude}
                </p>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${site.latitude},${site.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block mt-2 text-green-700 hover:text-green-800"
                >
                  Get Directions
                </a>
              </div>
            </div>

            <VisitButton siteId={site.id} />

            <div className="mt-10 border-t border-gray-200 pt-8">
              <h2 className="text-2xl font-bold text-gray-800 mb-4">Reviews</h2>

              {userId ? (
                <form onSubmit={handleSubmitReview} className="bg-gray-50 rounded-lg p-5 mb-8">
                  <h3 className="text-lg font-semibold text-gray-800 mb-4">Share Your Experience</h3>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Your Name (optional)</label>
                    <input
                      type="text"
                      value={reviewerName}
                      onChange={(e) => setReviewerName(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:ring-2 focus:ring-green-600 focus:border-green-600"
                      maxLength={80}
                      placeholder="e.g. Juan Dela Cruz"
                    />
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Rating</label>
                    <div className="flex flex-wrap gap-2">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setRating(value)}
                          className={`px-3 py-1 rounded-full border text-sm ${
                            rating === value
                              ? "bg-green-700 border-green-700 text-white"
                              : "bg-white border-gray-300 text-gray-700"
                          }`}
                        >
                          {value}
                        </button>
                      ))}
                    </div>
                    <p className="text-yellow-600 mt-2">{renderStars(rating)}</p>
                  </div>

                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">Comment</label>
                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 min-h-[110px] focus:ring-2 focus:ring-green-600 focus:border-green-600"
                      placeholder="Tell other visitors about your experience..."
                      maxLength={1000}
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">{comment.length}/1000</p>
                  </div>

                  {reviewError && <p className="text-sm text-red-600 mb-3">{reviewError}</p>}
                  {reviewMessage && <p className="text-sm text-green-700 mb-3">{reviewMessage}</p>}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="bg-green-700 hover:bg-green-800 text-white font-medium px-4 py-2 rounded-lg transition disabled:opacity-60"
                  >
                    {submitting ? "Submitting..." : "Submit Review"}
                  </button>
                  <p className="text-xs text-gray-500 mt-2">
                    Reviews are moderated and will appear once approved by admin.
                  </p>
                </form>
              ) : (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mb-8 text-sm text-gray-700">
                  Please log in to submit a review.
                </div>
              )}

              {reviewsLoading ? (
                <div className="text-sm text-gray-500">Loading reviews...</div>
              ) : reviews.length === 0 ? (
                <div className="text-sm text-gray-500">No approved reviews yet.</div>
              ) : (
                <div className="space-y-4">
                  {reviews.map((review) => (
                    <div key={review.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-start gap-3">
                        <div>
                          <p className="font-medium text-gray-800">
                            {review.reviewer_name || review.reviewer_email || "Anonymous"}
                          </p>
                          <p className="text-yellow-600 text-sm">{renderStars(review.rating)}</p>
                        </div>
                        <p className="text-xs text-gray-500">
                          {new Date(review.created_at).toLocaleDateString("en-PH", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </p>
                      </div>
                      <p className="text-gray-700 mt-2 whitespace-pre-line">{review.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}