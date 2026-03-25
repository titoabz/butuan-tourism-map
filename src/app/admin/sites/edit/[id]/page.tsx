"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Site = {
  id: number;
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
};

export default function EditSite() {
  const router = useRouter();
  const params = useParams();
  const siteId = Array.isArray(params.id) ? params.id[0] : params.id;
  const [formData, setFormData] = useState<Partial<Site>>({});
  const [originalData, setOriginalData] = useState<Partial<Site>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchSite = async () => {
      try {
        const { data, error: fetchError } = await supabase
          .from("heritage_sites")
          .select("*")
          .eq("id", siteId)
          .single();
        if (fetchError) throw fetchError;
        if (!data) throw new Error("Site not found");
        setFormData(data as Partial<Site>);
        setOriginalData(data as Partial<Site>);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to load site";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    if (siteId) fetchSite();
  }, [siteId]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    if (name === "name") {
      const slug = value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      setFormData((prev) => ({
        ...prev,
        [name]: value,
        slug,
      }));
      return;
    }
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const isFieldChanged = (field: keyof Site) => formData[field] !== originalData[field];

  const getChangedFields = () => {
    const changed: Array<keyof Site> = [];
    (Object.keys(formData) as Array<keyof Site>).forEach((key) => {
      if (formData[key] !== originalData[key]) {
        changed.push(key);
      }
    });
    return changed;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteId) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const changedFields = getChangedFields();

      if (changedFields.length === 0) {
        setError("No changes detected. Make some changes before saving.");
        return;
      }

      const updateData: Record<string, unknown> = {};
      changedFields.forEach((field) => {
        updateData[field] = formData[field];
      });
      updateData.updated_at = new Date().toISOString();

      const {
        data: { session },
      } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      if (!accessToken) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch(`/api/admin/sites/${siteId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(updateData),
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error || "Failed to update site");
      }

      setSuccess("Site updated successfully!");
      setOriginalData((prev) => ({ ...prev, ...updateData }));
      setTimeout(() => setSuccess(""), 2000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to update site";
      setError(message);
      setTimeout(() => setError(""), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!siteId || !confirm(`Are you sure you want to delete "${formData.name}"? This action cannot be undone.`)) {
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

      const response = await fetch(`/api/admin/sites/${siteId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(result.error || "Failed to delete site");
      }
      router.push("/admin/sites");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to delete site";
      setError(message);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" />
          <p className="mt-2 text-gray-600">Loading site data...</p>
        </div>
      </div>
    );
  }

  if (error && error === "Site not found") {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Site Not Found</h2>
          <Link href="/admin/sites" className="bg-green-700 text-white px-4 py-2 rounded-lg">
            Back to Sites
          </Link>
        </div>
      </div>
    );
  }

  const changedFields = getChangedFields();

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-green-800 text-white shadow-lg">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold">Edit: {formData.name}</h1>
          <Link href="/admin/sites" className="text-white hover:text-green-200 transition">
            Back to Sites
          </Link>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8 max-w-3xl">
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

        {changedFields.length > 0 && (
          <div className="mb-6 bg-yellow-50 border-l-4 border-yellow-500 text-yellow-700 p-4 rounded">
            <p className="font-medium">Unsaved Changes ({changedFields.length})</p>
            <p className="text-sm">Modified: {changedFields.join(", ")}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-lg p-6">
          <div className="mb-4">
            <label className="block font-semibold text-gray-700 mb-2">Site Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name || ""}
              onChange={handleChange}
              className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                isFieldChanged("name") ? "border-yellow-400 bg-yellow-50" : "border-gray-300"
              }`}
              required
            />
            {isFieldChanged("name") && (
              <p className="text-xs text-yellow-600 mt-1">This field has been modified</p>
            )}
          </div>

          <div className="mb-4">
            <label className="block font-semibold text-gray-700 mb-2">URL Slug</label>
            <input
              type="text"
              name="slug"
              value={formData.slug || ""}
              readOnly
              className="w-full p-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
            />
            <p className="text-sm text-gray-500 mt-1">Used in URL: /sites/{formData.slug}</p>
          </div>

          <div className="mb-4">
            <label className="block font-semibold text-gray-700 mb-2">Category *</label>
            <select
              name="category"
              value={formData.category || "archaeological"}
              onChange={handleChange}
              className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                isFieldChanged("category") ? "border-yellow-400 bg-yellow-50" : "border-gray-300"
              }`}
            >
              <option value="archaeological">Archaeological</option>
              <option value="religious">Religious</option>
              <option value="museum">Museum</option>
              <option value="natural">Natural</option>
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block font-semibold text-gray-700 mb-2">Latitude *</label>
              <input
                type="number"
                step="any"
                name="latitude"
                value={formData.latitude || ""}
                onChange={handleChange}
                className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                  isFieldChanged("latitude") ? "border-yellow-400 bg-yellow-50" : "border-gray-300"
                }`}
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-2">Longitude *</label>
              <input
                type="number"
                step="any"
                name="longitude"
                value={formData.longitude || ""}
                onChange={handleChange}
                className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                  isFieldChanged("longitude") ? "border-yellow-400 bg-yellow-50" : "border-gray-300"
                }`}
                required
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="block font-semibold text-gray-700 mb-2">Short Description</label>
            <textarea
              name="short_description"
              value={formData.short_description || ""}
              onChange={handleChange}
              className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                isFieldChanged("short_description")
                  ? "border-yellow-400 bg-yellow-50"
                  : "border-gray-300"
              }`}
              rows={3}
            />
          </div>

          <div className="mb-4">
            <label className="block font-semibold text-gray-700 mb-2">Long Description</label>
            <textarea
              name="long_description"
              value={formData.long_description || ""}
              onChange={handleChange}
              className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                isFieldChanged("long_description")
                  ? "border-yellow-400 bg-yellow-50"
                  : "border-gray-300"
              }`}
              rows={5}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block font-semibold text-gray-700 mb-2">Operating Hours</label>
              <input
                type="text"
                name="operating_hours"
                value={formData.operating_hours || ""}
                onChange={handleChange}
                className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                  isFieldChanged("operating_hours")
                    ? "border-yellow-400 bg-yellow-50"
                    : "border-gray-300"
                }`}
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-2">Entrance Fee</label>
              <input
                type="text"
                name="entrance_fee"
                value={formData.entrance_fee || ""}
                onChange={handleChange}
                className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                  isFieldChanged("entrance_fee")
                    ? "border-yellow-400 bg-yellow-50"
                    : "border-gray-300"
                }`}
              />
            </div>
          </div>

          <div className="mb-6">
            <label className="block font-semibold text-gray-700 mb-2">Status</label>
            <select
              name="status"
              value={formData.status || "draft"}
              onChange={handleChange}
              className={`w-full p-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 ${
                isFieldChanged("status") ? "border-yellow-400 bg-yellow-50" : "border-gray-300"
              }`}
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving || changedFields.length === 0}
              className={`flex-1 bg-green-700 text-white p-3 rounded-lg font-semibold hover:bg-green-800 transition ${
                saving || changedFields.length === 0 ? "opacity-50 cursor-not-allowed" : ""
              }`}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="bg-red-600 text-white px-6 rounded-lg font-semibold hover:bg-red-700 transition"
            >
              Delete
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}