"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type SiteSummary = {
  id: number;
  name: string;
  category: string;
  status: string;
  slug: string;
};

export default function AdminSites() {
  const [sites, setSites] = useState<SiteSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const router = useRouter();

  useEffect(() => {
    const checkAuthAndLoadSites = async () => {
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
        .from("heritage_sites")
        .select("id, name, category, status, slug")
        .order("created_at", { ascending: false });
        if (loadError) throw loadError;
        setSites((data as SiteSummary[]) || []);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to load sites";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    checkAuthAndLoadSites();
  }, [router]);

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      if (!accessToken) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch(`/api/admin/sites/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error || "Failed to delete site");
      }

      setSites((prev) => prev.filter((site) => site.id !== id));
      setSuccess(`"${name}" deleted successfully!`);
      setTimeout(() => setSuccess(""), 3000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete site";
      setError(message);
      setTimeout(() => setError(""), 3000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" />
          <p className="mt-2 text-gray-600">Loading sites...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-green-800 text-white shadow-lg">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold">Manage Heritage Sites</h1>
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

        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">All Heritage Sites</h2>
          <Link
            href="/admin/sites/add"
            className="bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg font-medium transition"
          >
            + Add New Site
          </Link>
        </div>

        {sites.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-500">No heritage sites found. Click &quot;Add New Site&quot; to get started.</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="p-3 text-left text-gray-700 font-semibold">Name</th>
                  <th className="p-3 text-left text-gray-700 font-semibold">Category</th>
                  <th className="p-3 text-left text-gray-700 font-semibold">Status</th>
                  <th className="p-3 text-left text-gray-700 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sites.map((site) => (
                  <tr key={site.id} className="border-t hover:bg-gray-50">
                    <td className="p-3 font-medium text-gray-800">{site.name}</td>
                    <td className="p-3 capitalize text-gray-600">{site.category}</td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          site.status === "published"
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {site.status}
                      </span>
                    </td>
                    <td className="p-3 space-x-3">
                      <Link
                        href={`/admin/sites/edit/${site.id}`}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() => handleDelete(site.id, site.name)}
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