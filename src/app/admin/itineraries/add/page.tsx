"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type ArrayField = "highlights" | "sites" | "what_to_bring";

type FormData = {
  name: string;
  slug: string;
  duration: string;
  description: string;
  difficulty: string;
  best_time: string;
  highlights: string[];
  sites: string[];
  what_to_bring: string[];
  meeting_point: string;
  price: string;
  image_url: string;
  status: string;
};

export default function AddItinerary() {
  const [formData, setFormData] = useState<FormData>({
    name: "",
    slug: "",
    duration: "",
    description: "",
    difficulty: "Easy",
    best_time: "Morning",
    highlights: [""],
    sites: [""],
    what_to_bring: [""],
    meeting_point: "",
    price: "",
    image_url: "",
    status: "draft",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const router = useRouter();

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    if (name === "name") {
      const slug = value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      setFormData((prev) => ({ ...prev, name: value, slug }));
      return;
    }

    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleArrayChange = (field: ArrayField, index: number, value: string) => {
    const next = [...formData[field]];
    next[index] = value;
    setFormData((prev) => ({ ...prev, [field]: next }));
  };

  const addArrayItem = (field: ArrayField) => {
    setFormData((prev) => ({ ...prev, [field]: [...prev[field], ""] }));
  };

  const removeArrayItem = (field: ArrayField, index: number) => {
    const next = formData[field].filter((_, i) => i !== index);
    setFormData((prev) => ({ ...prev, [field]: next.length ? next : [""] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      if (!formData.name.trim()) throw new Error("Itinerary name is required");
      if (!formData.slug.trim()) throw new Error("A valid slug is required");

      const filteredHighlights = formData.highlights
        .map((item) => item.trim())
        .filter((item) => item !== "");
      const filteredSites = formData.sites.map((item) => item.trim()).filter((item) => item !== "");
      const filteredWhatToBring = formData.what_to_bring
        .map((item) => item.trim())
        .filter((item) => item !== "");

      const payload = {
        name: formData.name.trim(),
        slug: formData.slug.trim(),
        duration: formData.duration.trim() || null,
        description: formData.description.trim() || null,
        difficulty: formData.difficulty || null,
        best_time: formData.best_time || null,
        highlights: filteredHighlights.length ? filteredHighlights : null,
        sites: filteredSites.length ? filteredSites : null,
        what_to_bring: filteredWhatToBring.length ? filteredWhatToBring : null,
        meeting_point: formData.meeting_point.trim() || null,
        price: formData.price.trim() || null,
        image_url: formData.image_url.trim() || null,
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

      const response = await fetch("/api/admin/itineraries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(result.error || "Failed to add itinerary");
      }

      setSuccess("Itinerary added successfully!");
      setTimeout(() => router.push("/admin/itineraries"), 1200);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to add itinerary";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-green-800 text-white shadow-lg">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold">Add New Itinerary</h1>
          <Link href="/admin/itineraries" className="text-white hover:text-green-200 transition">
            Back to Itineraries
          </Link>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8 max-w-4xl">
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

        <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-lg p-6 space-y-6">
          <div>
            <h2 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">Basic Information</h2>

            <div className="mb-4">
              <label className="block font-semibold text-gray-700 mb-2">Itinerary Name *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                required
                placeholder="e.g., Ancient Maritime Heritage Tour"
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
              <p className="text-sm text-gray-500 mt-1">Auto-generated from itinerary name</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="block font-semibold text-gray-700 mb-2">Duration</label>
                <input
                  type="text"
                  name="duration"
                  value={formData.duration}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded-lg"
                  placeholder="e.g., Half Day (3-4 hours)"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-2">Difficulty</label>
                <select
                  name="difficulty"
                  value={formData.difficulty}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded-lg"
                >
                  <option value="Easy">Easy</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Challenging">Challenging</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-2">Best Time</label>
                <select
                  name="best_time"
                  value={formData.best_time}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded-lg"
                >
                  <option value="Morning">Morning</option>
                  <option value="Afternoon">Afternoon</option>
                  <option value="Early Morning">Early Morning</option>
                  <option value="Late Afternoon">Late Afternoon</option>
                </select>
              </div>
            </div>

            <div className="mb-4">
              <label className="block font-semibold text-gray-700 mb-2">Description</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded-lg"
                rows={3}
                placeholder="Describe what makes this itinerary special..."
              />
            </div>

            <div className="mb-4">
              <label className="block font-semibold text-gray-700 mb-2">Image URL</label>
              <input
                type="url"
                name="image_url"
                value={formData.image_url}
                onChange={handleChange}
                className="w-full p-3 border border-gray-300 rounded-lg"
                placeholder="https://..."
              />
            </div>
          </div>

          <div>
            <h2 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">Tour Highlights</h2>
            {formData.highlights.map((highlight, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={highlight}
                  onChange={(e) => handleArrayChange("highlights", index, e.target.value)}
                  className="flex-1 p-2 border border-gray-300 rounded-lg"
                  placeholder={`Highlight ${index + 1}`}
                />
                <button
                  type="button"
                  onClick={() => removeArrayItem("highlights", index)}
                  className="px-3 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                >
                  x
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addArrayItem("highlights")}
              className="text-green-600 hover:text-green-700 text-sm font-medium"
            >
              + Add Highlight
            </button>
          </div>

          <div>
            <h2 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">Sites to Visit</h2>
            {formData.sites.map((site, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={site}
                  onChange={(e) => handleArrayChange("sites", index, e.target.value)}
                  className="flex-1 p-2 border border-gray-300 rounded-lg"
                  placeholder={`Site ${index + 1}`}
                />
                <button
                  type="button"
                  onClick={() => removeArrayItem("sites", index)}
                  className="px-3 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                >
                  x
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addArrayItem("sites")}
              className="text-green-600 hover:text-green-700 text-sm font-medium"
            >
              + Add Site
            </button>
          </div>

          <div>
            <h2 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">What to Bring</h2>
            {formData.what_to_bring.map((item, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={item}
                  onChange={(e) => handleArrayChange("what_to_bring", index, e.target.value)}
                  className="flex-1 p-2 border border-gray-300 rounded-lg"
                  placeholder={`Item ${index + 1}`}
                />
                <button
                  type="button"
                  onClick={() => removeArrayItem("what_to_bring", index)}
                  className="px-3 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                >
                  x
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addArrayItem("what_to_bring")}
              className="text-green-600 hover:text-green-700 text-sm font-medium"
            >
              + Add Item
            </button>
          </div>

          <div>
            <h2 className="text-lg font-bold text-gray-800 mb-4 border-b pb-2">Logistics</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block font-semibold text-gray-700 mb-2">Meeting Point</label>
                <input
                  type="text"
                  name="meeting_point"
                  value={formData.meeting_point}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded-lg"
                  placeholder="e.g., Balangay Shrine Entrance"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-2">Price</label>
                <input
                  type="text"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  className="w-full p-3 border border-gray-300 rounded-lg"
                  placeholder="e.g., Free, PHP 500 per person"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-2">Status</label>
            <select
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full p-3 border border-gray-300 rounded-lg"
            >
              <option value="draft">Draft (hidden from public)</option>
              <option value="published">Published (visible on website)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-700 text-white p-3 rounded-lg font-semibold hover:bg-green-800 disabled:opacity-50 transition"
          >
            {loading ? "Adding Itinerary..." : "Add Itinerary"}
          </button>
        </form>
      </div>
    </div>
  );
}
