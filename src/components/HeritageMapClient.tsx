"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

interface HeritageSite {
  id: number;
  name: string;
  category: string;
  latitude: number;
  longitude: number;
  short_description: string;
  slug: string;
}

interface RoutingControlLike {
  addTo: (map: import("leaflet").Map) => unknown;
  remove: () => void;
}

type RoutingFactory = (options: Record<string, unknown>) => RoutingControlLike;

interface LeafletRoutingAPI {
  control: (options: Record<string, unknown>) => RoutingControlLike;
  osrmv1: (options: { serviceUrl: string }) => unknown;
}

type LeafletWithRouting = typeof import("leaflet") & {
  Routing?: LeafletRoutingAPI;
};

const MapLoader = () => (
  <div className="w-full h-[600px] bg-gray-100 rounded-xl shadow-lg flex flex-col items-center justify-center">
    <div className="relative">
      <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-green-700" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-6 h-6 bg-green-100 rounded-full animate-pulse" />
      </div>
    </div>
    <p className="mt-4 text-gray-600 font-medium">Loading map...</p>
    <p className="text-sm text-gray-400 mt-1">Preparing your heritage map</p>
  </div>
);

export default function HeritageMap() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<import("leaflet").Map | null>(null);
  const markerLayerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const userMarkerRef = useRef<import("leaflet").Marker | null>(null);
  const routingControlRef = useRef<RoutingControlLike | null>(null);
  const routingFactoryRef = useRef<RoutingFactory | null>(null);
  const leafletRef = useRef<LeafletWithRouting | null>(null);
  const getDirectionsRef = useRef<(site: HeritageSite) => void>(() => {});

  const [sites, setSites] = useState<HeritageSite[]>([]);
  const [mapReady, setMapReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [gettingLocation, setGettingLocation] = useState(false);
  const [hasRoute, setHasRoute] = useState(false);
  const [routingLoaded, setRoutingLoaded] = useState(false);
  const [librariesLoaded, setLibrariesLoaded] = useState(false);

  useEffect(() => {
    const fetchSites = async () => {
      try {
        const { data, error: fetchError } = await supabase
          .from("heritage_sites")
          .select("id, name, category, latitude, longitude, short_description, slug")
          .eq("status", "published");

        if (fetchError) throw fetchError;
        setSites((data as HeritageSite[]) || []);
      } catch (err: unknown) {
        console.error("Fetch error:", err);
        setError(err instanceof Error ? err.message : "Failed to load heritage sites");
      }
    };

    fetchSites();
  }, []);

  const getUserLocation = useCallback(() => {
    setGettingLocation(true);
    setLocationError(null);

    if (!navigator.geolocation) {
      setLocationError("Geolocation is not supported by your browser");
      setGettingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setUserLocation([latitude, longitude]);
        setGettingLocation(false);

        const map = mapInstanceRef.current;
        const L = leafletRef.current;
        if (!map || !L) return;

        map.setView([latitude, longitude], 14);

        const userIcon = L.divIcon({
          className: "user-location-marker",
          html: `<div class="relative">
                  <div class="w-5 h-5 bg-blue-500 rounded-full border-2 border-white shadow-lg animate-pulse"></div>
                  <div class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full"></div>
                 </div>`,
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });

        if (userMarkerRef.current) {
          userMarkerRef.current.setLatLng([latitude, longitude]);
        } else {
          userMarkerRef.current = L.marker([latitude, longitude], { icon: userIcon })
            .bindPopup("<b>You are here</b>")
            .addTo(map);
        }
      },
      (geoError) => {
        let message = "Unable to get your location";
        switch (geoError.code) {
          case geoError.PERMISSION_DENIED:
            message = "Location permission denied. Please enable location services.";
            break;
          case geoError.POSITION_UNAVAILABLE:
            message = "Location information is unavailable.";
            break;
          case geoError.TIMEOUT:
            message = "Location request timed out.";
            break;
          default:
            break;
        }

        setLocationError(message);
        setGettingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  }, []);

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const clearDirections = useCallback(() => {
    const map = mapInstanceRef.current;
    const control = routingControlRef.current;
    if (!map || !control) return;

    try {
      control.remove();
    } catch {
      try {
        map.removeControl(control as unknown as import("leaflet").Control);
      } catch {
        // no-op fallback
      }
    }

    routingControlRef.current = null;
    setHasRoute(false);
  }, []);

  const getDirections = useCallback(
    (site: HeritageSite) => {
      const map = mapInstanceRef.current;
      const L = leafletRef.current;
      if (!map || !L) return;

      if (!librariesLoaded || !routingLoaded) {
        alert("Routing service is still loading. Please wait a moment and try again.");
        return;
      }

      if (!userLocation) {
        alert("Please get your location first by clicking the My Location button");
        getUserLocation();
        return;
      }

      clearDirections();

      try {
        const controlOptions: Record<string, unknown> = {
          waypoints: [
            L.latLng(userLocation[0], userLocation[1]),
            L.latLng(site.latitude, site.longitude),
          ],
          routeWhileDragging: true,
          showAlternatives: true,
          lineOptions: {
            styles: [{ color: "#166534", weight: 5, opacity: 0.7 }],
          },
          addWaypoints: false,
          draggableWaypoints: false,
          fitSelectedRoutes: true,
          show: true,
          router: (L.Routing?.osrmv1 || (() => null))({
            serviceUrl: "https://router.project-osrm.org/route/v1",
          }),
        };

        const control = routingFactoryRef.current
          ? routingFactoryRef.current(controlOptions)
          : L.Routing?.control(controlOptions);

        if (!control) {
          alert("Routing service is still loading. Please try again.");
          return;
        }

        control.addTo(map);
        routingControlRef.current = control;
        setHasRoute(true);

        const bounds = L.latLngBounds([
          [userLocation[0], userLocation[1]],
          [site.latitude, site.longitude],
        ]);
        map.fitBounds(bounds, { padding: [50, 50] });
      } catch (routeError) {
        console.error("Error getting directions:", routeError);
        alert("Unable to get directions. Please try again.");
      }
    },
    [clearDirections, getUserLocation, librariesLoaded, routingLoaded, userLocation]
  );

  useEffect(() => {
    getDirectionsRef.current = getDirections;
  }, [getDirections]);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    let cancelled = false;

    const initMap = async () => {
      try {
        const [leafletModule, routingModule] = await Promise.all([
          import("leaflet"),
          import("leaflet-routing-machine"),
          import("leaflet/dist/leaflet.css"),
          import("leaflet-routing-machine/dist/leaflet-routing-machine.css"),
        ]);

        const leaflet = leafletModule as LeafletWithRouting;

        if (cancelled || !mapRef.current || mapInstanceRef.current) return;

        leafletRef.current = leaflet;
        routingFactoryRef.current = (routingModule as { default?: unknown }).default as
          | RoutingFactory
          | null;

        const iconDefault = leaflet.Icon.Default.prototype as unknown as {
          _getIconUrl?: string;
        };
        delete iconDefault._getIconUrl;

        leaflet.Icon.Default.mergeOptions({
          iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
          iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
          shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
        });

        const map = leaflet.map(mapRef.current).setView([8.9475, 125.5406], 12);
        mapInstanceRef.current = map;

        leaflet
          .tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution:
              '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxZoom: 19,
          })
          .addTo(map);

        leaflet.control.scale({ imperial: false, metric: true }).addTo(map);
        markerLayerRef.current = leaflet.layerGroup().addTo(map);
        setMapReady(true);

        const routingReady = Boolean(routingFactoryRef.current || leaflet.Routing);
        setRoutingLoaded(routingReady);
        setLibrariesLoaded(true);
        if (!routingReady) {
          setError("Routing library failed to initialize");
        }
      } catch (initError) {
        console.error("Error loading Leaflet:", initError);
        setError("Failed to load map");
        setLibrariesLoaded(false);
        setMapReady(false);
      }
    };

    initMap();

    return () => {
      cancelled = true;
      const map = mapInstanceRef.current;
      const control = routingControlRef.current;
      if (map && control) {
        try {
          control.remove();
        } catch {
          try {
            map.removeControl(control as unknown as import("leaflet").Control);
          } catch {
            // no-op fallback
          }
        }
      }
      routingControlRef.current = null;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      markerLayerRef.current = null;
      userMarkerRef.current = null;
      routingFactoryRef.current = null;
      leafletRef.current = null;
      setRoutingLoaded(false);
      setLibrariesLoaded(false);
      setMapReady(false);
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const L = leafletRef.current;
    const markerLayer = markerLayerRef.current;
    if (!map || !L || !markerLayer) return;

    markerLayer.clearLayers();

    sites.forEach((site) => {
      let distanceText = "";
      if (userLocation) {
        const distance = calculateDistance(userLocation[0], userLocation[1], site.latitude, site.longitude);
        distanceText = `<p class="text-xs text-gray-500 mt-1">📍 ${distance.toFixed(1)} km away</p>`;
      }

      const popupContent = `
        <div style="padding: 12px; min-width: 240px; font-family: system-ui, -apple-system, sans-serif;">
          <h3 style="font-weight: bold; font-size: 18px; color: #166534; margin: 0 0 4px 0;">${site.name}</h3>
          <p style="font-size: 12px; color: #6b7280; margin: 0 0 8px 0; text-transform: capitalize;">${site.category}</p>
          <p style="font-size: 14px; color: #374151; margin: 0 0 8px 0; line-height: 1.4;">${site.short_description || "No description available"}</p>
          ${distanceText}
          <div style="display: flex; gap: 8px; margin-top: 12px;">
            <a href="/sites/${site.slug}" style="flex: 1; background-color: #166534; color: white; padding: 6px 12px; border-radius: 8px; text-decoration: none; font-size: 12px; font-weight: 500; text-align: center;">View Details</a>
            <button id="directions-btn-${site.id}" ${routingLoaded ? "" : "disabled"} style="flex: 1; background-color: #2563eb; color: white; padding: 6px 12px; border-radius: 8px; border: none; font-size: 12px; font-weight: 500; cursor: ${routingLoaded ? "pointer" : "not-allowed"}; opacity: ${routingLoaded ? "1" : "0.6"};">${routingLoaded ? "Directions" : "Loading..."}</button>
          </div>
        </div>
      `;

      const marker = L.marker([site.latitude, site.longitude])
        .bindPopup(popupContent, {
          maxWidth: 280,
          minWidth: 240,
          className: "custom-popup",
        })
        .addTo(markerLayer);

      marker.on("popupopen", () => {
        window.setTimeout(() => {
          const directionsBtn = document.getElementById(`directions-btn-${site.id}`);
          if (directionsBtn && directionsBtn.parentNode) {
            const newBtn = directionsBtn.cloneNode(true) as HTMLButtonElement;
            directionsBtn.parentNode.replaceChild(newBtn, directionsBtn);
            newBtn.onclick = () => getDirectionsRef.current(site);
          }
        }, 100);
      });
    });
  }, [sites, userLocation, routingLoaded]);

  if (error) {
    return (
      <div className="w-full h-[600px] bg-gray-100 rounded-xl shadow-lg flex items-center justify-center">
        <div className="text-center text-red-600">
          <svg className="w-12 h-12 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <p className="font-bold">Error loading map</p>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  if (!librariesLoaded || !mapReady) {
    return <MapLoader />;
  }

  return (
    <div className="relative">
      <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
        <button
          onClick={getUserLocation}
          disabled={gettingLocation}
          className="bg-white shadow-lg rounded-lg p-3 hover:bg-gray-50 transition flex items-center gap-2"
          title="Show my location"
          type="button"
        >
          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
          {gettingLocation ? "Getting location..." : "My Location"}
        </button>

        {hasRoute && (
          <button
            onClick={clearDirections}
            className="bg-white shadow-lg rounded-lg p-3 hover:bg-gray-50 transition flex items-center gap-2 text-red-600"
            title="Clear directions"
            type="button"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
            Clear Route
          </button>
        )}
      </div>

      {locationError && (
        <div className="absolute bottom-4 left-4 right-4 z-10 bg-red-100 border-l-4 border-red-500 text-red-700 p-3 rounded shadow-lg">
          <p className="text-sm">{locationError}</p>
        </div>
      )}

      {userLocation && routingLoaded && (
        <div className="absolute bottom-4 left-4 z-10 bg-green-100 border-l-4 border-green-500 text-green-700 p-3 rounded shadow-lg">
          <p className="text-sm flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            Location ready! Click &quot;Directions&quot; on any marker to see the route on the map.
          </p>
        </div>
      )}

      {userLocation && !routingLoaded && (
        <div className="absolute bottom-4 left-4 z-10 bg-amber-100 border-l-4 border-amber-500 text-amber-800 p-3 rounded shadow-lg">
          <p className="text-sm">Routing service is loading. Please wait a moment.</p>
        </div>
      )}

      <div ref={mapRef} className="w-full h-[600px] rounded-xl shadow-lg bg-gray-100" />
    </div>
  );
}