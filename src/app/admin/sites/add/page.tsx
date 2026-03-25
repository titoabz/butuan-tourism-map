"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type SiteFormData = {
  name: string;
  slug: string;
  category: string;
  latitude: string;
  longitude: string;
  short_description: string;
  long_description: string;
  operating_hours: string;
  entrance_fee: string;
  status: string;
};

export default function AddSite() {
  const [formData, setFormData] = useState<SiteFormData>({
    name: "",
    slug: "",
    category: "archaeological",
    latitude: "",
    longitude: "",
    short_description: "",
    long_description: "",
    operating_hours: "",
    entrance_fee: "",
    status: "published",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const router = useRouter();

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      if (!formData.name) throw new Error("Site name is required");
      if (!formData.latitude) throw new Error("Latitude is required");
      if (!formData.longitude) throw new Error("Longitude is required");

      const insertData = {
        name: formData.name,
        slug: formData.slug,
        category: formData.category,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude),
        short_description: formData.short_description || null,
        long_description: formData.long_description || null,
        operating_hours: formData.operating_hours || null,
        entrance_fee: formData.entrance_fee || null,
        status: formData.status,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const {
        data: { session },
      } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      if (!accessToken) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const response = await fetch("/api/admin/sites", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(insertData),
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error || "Failed to add site");
      }

      setSuccess("Site added successfully!");
      setTimeout(() => {
        router.push("/admin/sites");
      }, 1500);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to add site";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-green-800 text-white shadow-lg">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold">Add New Heritage Site</h1>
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
            <p>{success} Redirecting...</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-lg p-6">
          <div className="mb-4">
            <label className="block font-semibold text-gray-700 mb-2">Site Name *</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              required
              placeholder="e.g., Balangay Shrine"
            />
          </div>

          <div className="mb-4">
            <label className="block font-semibold text-gray-700 mb-2">URL Slug</label>
            <input
              type="text"
              name="slug"
              value={formData.slug}
              readOnly
              className="w-full p-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
            />
            <p className="text-sm text-gray-500 mt-1">Generated from site name</p>
          </div>

          <div className="mb-4">
            <label className="block font-semibold text-gray-700 mb-2">Category *</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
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
                value={formData.latitude}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                required
                placeholder="e.g., 8.9475"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-2">Longitude *</label>
              <input
                type="number"
                step="any"
                name="longitude"
                value={formData.longitude}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                required
                placeholder="e.g., 125.5312"
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="block font-semibold text-gray-700 mb-2">Short Description</label>
            <textarea
              name="short_description"
              value={formData.short_description}
              onChange={handleChange}
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              rows={3}
              placeholder="Brief description shown on map popups..."
            />
          </div>

          <div className="mb-4">
            <label className="block font-semibold text-gray-700 mb-2">Long Description</label>
            <textarea
              name="long_description"
              value={formData.long_description}
              onChange={handleChange}
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              rows={5}
              placeholder="Detailed description shown on the site page..."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block font-semibold text-gray-700 mb-2">Operating Hours</label>
              <input
                type="text"
                name="operating_hours"
                value={formData.operating_hours}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="e.g., 8:00 AM - 5:00 PM"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-2">Entrance Fee</label>
              <input
                type="text"
                name="entrance_fee"
                value={formData.entrance_fee}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="e.g., Free, 20 for adults"
              />
            </div>
          </div>

          <div className="mb-6">
            <label className="block font-semibold text-gray-700 mb-2">Status</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-700 text-white p-3 rounded-lg font-semibold hover:bg-green-800 disabled:opacity-50 transition"
          >
            {loading ? "Adding Site..." : "Add Heritage Site"}
          </button>
        </form>
      </div>
    </div>
  );
}