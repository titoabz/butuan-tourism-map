"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

type Itinerary = {
  id: number;
  name: string;
  slug: string;
  duration: string;
  description: string;
  highlights: string[];
  sites: string[];
  difficulty: string;
  bestTime: string;
  whatToBring: string[];
  meetingPoint: string;
  price: string;
  imageUrl: string;
};

export default function ItinerariesPage() {
  const [itineraries, setItineraries] = useState<Itinerary[]>([]);
  const [selectedItinerary, setSelectedItinerary] = useState<Itinerary | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadItineraries = async () => {
      try {
        const { data, error: fetchError } = await supabase
          .from("itineraries")
          .select(
            "id, name, slug, duration, description, highlights, sites, difficulty, best_time, what_to_bring, meeting_point, price, image_url"
          )
          .eq("status", "published")
          .order("created_at", { ascending: true });

        if (fetchError) throw fetchError;

        const mapped: Itinerary[] = (data || []).map((item) => ({
          id: item.id,
          name: item.name,
          slug: item.slug,
          duration: item.duration || "Flexible",
          description: item.description || "Itinerary details coming soon.",
          highlights: Array.isArray(item.highlights) ? item.highlights : [],
          sites: Array.isArray(item.sites) ? item.sites : [],
          difficulty: item.difficulty || "Not specified",
          bestTime: item.best_time || "Any time",
          whatToBring: Array.isArray(item.what_to_bring) ? item.what_to_bring : [],
          meetingPoint: item.meeting_point || "Tourism Office",
          price: item.price || "Contact for pricing",
          imageUrl: item.image_url || "",
        }));

        setItineraries(mapped);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Failed to load itineraries";
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    loadItineraries();
  }, []);

  const openModal = (itinerary: Itinerary) => {
    setSelectedItinerary(itinerary);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedItinerary(null);
  };

  return (
    <div className="container mx-auto px-4 py-16 max-w-6xl">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-800 mb-4">Heritage Itineraries</h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          Choose from our curated tours to explore Butuan&apos;s rich cultural heritage
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {loading && <p className="text-gray-600 md:col-span-3">Loading itineraries...</p>}

        {!loading && error && <p className="text-red-600 md:col-span-3">{error}</p>}

        {!loading && !error && itineraries.length === 0 && (
          <p className="text-gray-600 md:col-span-3">No itineraries available yet.</p>
        )}

        {!loading &&
          !error &&
          itineraries.map((itinerary) => (
            <div
              key={itinerary.id}
              className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-xl transition border border-gray-100 flex flex-col"
            >
              <div className="bg-gradient-to-r from-green-700 to-green-600 h-2" />
              <div className="p-6 flex-1">
                <h2 className="text-2xl font-bold text-gray-800 mb-2">{itinerary.name}</h2>
                <div className="flex items-center gap-2 text-gray-500 text-sm mb-4">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  <span>{itinerary.duration}</span>
                </div>
                <p
                  className="text-gray-600 mb-4"
                  style={{
                    display: "-webkit-box",
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                  }}
                >
                  {itinerary.description}
                </p>

                {itinerary.sites.length > 0 && (
                  <div className="mb-4">
                    <p className="text-sm font-semibold text-gray-700 mb-2">Sites included:</p>
                    <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                      {itinerary.sites.map((site, index) => (
                        <li key={index}>{site}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex justify-between text-sm text-gray-500 mt-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-1">Difficulty: {itinerary.difficulty}</div>
                  <div className="flex items-center gap-1">Best Time: {itinerary.bestTime}</div>
                </div>
              </div>

              <div className="p-6 pt-0">
                <button
                  onClick={() => openModal(itinerary)}
                  className="w-full bg-green-700 hover:bg-green-800 text-white px-4 py-2 rounded-lg font-medium transition flex items-center justify-center gap-2"
                  type="button"
                >
                  View Details
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              </div>
            </div>
          ))}
      </div>

      <div className="mt-12 bg-green-50 rounded-xl p-8 text-center border border-green-100">
        <h3 className="text-xl font-semibold text-green-800 mb-2">Need a Custom Tour?</h3>
        <p className="text-gray-600 mb-4">
          Contact the Butuan City Tourism Office for personalized tour arrangements and guided
          visits.
        </p>
        <Link
          href="/about"
          className="inline-block bg-green-700 text-white px-6 py-3 rounded-lg font-medium hover:bg-green-800 transition"
        >
          Contact Us
        </Link>
      </div>

      {showModal && selectedItinerary && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-green-700 to-green-600 p-4 sticky top-0">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white">{selectedItinerary.name}</h2>
                <button
                  onClick={closeModal}
                  className="text-white hover:text-gray-200 transition"
                  type="button"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            </div>

            <div className="p-6">
              <div className="flex items-center gap-2 text-gray-600 mb-4 pb-4 border-b">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span className="font-medium">Duration:</span>
                <span>{selectedItinerary.duration}</span>
              </div>

              <div className="mb-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">About This Tour</h3>
                <p className="text-gray-600 leading-relaxed">{selectedItinerary.description}</p>
              </div>

              {selectedItinerary.highlights.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">Tour Highlights</h3>
                  <ul className="list-disc list-inside text-gray-600 space-y-2">
                    {selectedItinerary.highlights.map((highlight, idx) => (
                      <li key={idx}>{highlight}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedItinerary.sites.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">Sites to Visit</h3>
                  <ul className="list-disc list-inside text-gray-600 space-y-1">
                    {selectedItinerary.sites.map((site, idx) => (
                      <li key={idx}>{site}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedItinerary.whatToBring.length > 0 && (
                <div className="mb-6">
                  <h3 className="text-lg font-semibold text-gray-800 mb-2">What to Bring</h3>
                  <ul className="list-disc list-inside text-gray-600 space-y-1">
                    {selectedItinerary.whatToBring.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">Meeting Point</h3>
                <p className="text-gray-600">{selectedItinerary.meetingPoint}</p>
              </div>

              <div className="mb-6 p-4 bg-green-50 rounded-lg">
                <h3 className="text-lg font-semibold text-green-800 mb-2">Estimated Cost</h3>
                <p className="text-green-700 font-medium">{selectedItinerary.price}</p>
              </div>

              <div className="flex gap-3">
                <Link
                  href="/"
                  className="flex-1 bg-green-700 text-white text-center px-4 py-3 rounded-lg font-medium hover:bg-green-800 transition"
                  onClick={closeModal}
                >
                  Explore Map
                </Link>
                <Link
                  href="/about"
                  className="flex-1 bg-gray-200 text-gray-700 text-center px-4 py-3 rounded-lg font-medium hover:bg-gray-300 transition"
                  onClick={closeModal}
                >
                  Contact for Booking
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
