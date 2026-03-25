"use client";

import dynamic from "next/dynamic";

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

const DynamicHeritageMap = dynamic(() => import("@/components/HeritageMapClient"), {
  loading: () => <MapLoader />,
  ssr: false,
});

export default function HeritageMap() {
  return <DynamicHeritageMap />;
}