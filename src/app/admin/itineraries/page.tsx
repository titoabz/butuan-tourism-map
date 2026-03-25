"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Itinerary = {
  id: number;
  name: string;
  slug: string;
  duration: string | null;
  difficulty: string | null;
  best_time: string | null;
  status: string;
  created_at: string;
};

export default function AdminItineraries() {
  const [itineraries, setItineraries] = useState<Itinerary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const router = useRouter();

  useEffect(() => {
    const checkAuthAndLoadItineraries = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          router.push("/admin/login");
          return;
        }

        const { data: userData } = await supabase
          .from("users")
          .select("role")
          .eq("email", session.user.email)
          .single();

        if (userData?.role !== "admin") {
          await supabase.auth.signOut();
          router.push("/admin/login");
          return;
        }

        const { data, error: loadError } = await supabase
          .from("itineraries")
          .select("id, name, slug, duration, difficulty, best_time, status, created_at")
          .order("created_at", { ascending: false });

        if (loadError) throw loadError;
        setItineraries((data as Itinerary[]) || []);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to load itineraries";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    checkAuthAndLoadItineraries();
  }, [router]);

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Delete itinerary "${name}"? This cannot be undone.`)) return;

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      if (!accessToken) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch(`/api/admin/itineraries/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error || "Failed to delete itinerary");
      }

      setItineraries((prev) => prev.filter((item) => item.id !== id));
      setSuccess(`"${name}" deleted successfully!`);
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete itinerary";
      setError(message);
      setTimeout(() => setError(""), 3000);
    }
  };

  const handleToggleStatus = async (id: number, currentStatus: string) => {
    const newStatus = currentStatus === "published" ? "draft" : "published";

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      if (!accessToken) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch(`/api/admin/itineraries/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ status: newStatus, updated_at: new Date().toISOString() }),
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error || "Failed to update status");
      }

      setItineraries((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
      );
      setSuccess(`Status updated to ${newStatus}`);
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update status";
      setError(message);
      setTimeout(() => setError(""), 3000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" />
          <p className="mt-2 text-gray-600">Loading itineraries...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-green-800 text-white shadow-lg">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center gap-3">
          <h1 className="text-xl font-bold">Manage Itineraries</h1>
          <div className="flex gap-4 items-center">
            <Link
              href="/admin/itineraries/add"
              className="bg-white text-green-800 px-4 py-2 rounded-lg hover:bg-gray-100 transition"
            >
              + Add New
            </Link>
            <Link href="/admin/dashboard" className="text-white hover:text-green-200 transition">
              Back
            </Link>
          </div>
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

        {itineraries.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-500">No itineraries found. Click Add New to create one.</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="p-3 text-left text-gray-700 font-semibold">Name</th>
                  <th className="p-3 text-left text-gray-700 font-semibold">Duration</th>
                  <th className="p-3 text-left text-gray-700 font-semibold">Difficulty</th>
                  <th className="p-3 text-left text-gray-700 font-semibold">Best Time</th>
                  <th className="p-3 text-left text-gray-700 font-semibold">Status</th>
                  <th className="p-3 text-left text-gray-700 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {itineraries.map((itinerary) => (
                  <tr key={itinerary.id} className="border-t hover:bg-gray-50">
                    <td className="p-3 font-medium text-gray-800">{itinerary.name}</td>
                    <td className="p-3 text-gray-600">{itinerary.duration || "-"}</td>
                    <td className="p-3 text-gray-600">{itinerary.difficulty || "-"}</td>
                    <td className="p-3 text-gray-600">{itinerary.best_time || "-"}</td>
                    <td className="p-3">
                      <button
                        onClick={() => handleToggleStatus(itinerary.id, itinerary.status)}
                        className={`px-2 py-1 rounded-full text-xs font-medium transition ${
                          itinerary.status === "published"
                            ? "bg-green-100 text-green-800 hover:bg-green-200"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                      >
                        {itinerary.status}
                      </button>
                    </td>
                    <td className="p-3 space-x-3">
                      <Link
                        href={`/admin/itineraries/edit/${itinerary.id}`}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => handleDelete(itinerary.id, itinerary.name)}
                        className="text-red-600 hover:text-red-800 font-medium"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
