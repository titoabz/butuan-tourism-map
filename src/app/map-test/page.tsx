"use client";

import { useEffect, useRef } from "react";

type LeafletModule = typeof import("leaflet");

export default function MapTest() {
  const mapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    let map: import("leaflet").Map | null = null;
    let cancelled = false;

    const initMap = async () => {
      const L = (await import("leaflet")) as LeafletModule;
      if (cancelled || !mapRef.current) return;

      const iconDefault = L.Icon.Default.prototype as L.Icon.Default & {
        _getIconUrl?: string;
      };
      delete iconDefault._getIconUrl;

      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      map = L.map(mapRef.current).setView([8.9475, 125.5406], 12);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);

      L.marker([8.9475, 125.5406])
        .bindPopup("<b>Butuan City Center</b><br>If you see this, Leaflet is working!")
        .addTo(map);
    };

    initMap();

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, []);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-4">Map Test Page</h1>
      <p className="mb-4">If you see a map below with a marker, Leaflet is working correctly.</p>
      <div ref={mapRef} className="w-full h-[500px] rounded-lg shadow-lg" />
    </div>
  );
}