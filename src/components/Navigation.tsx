"use client";

import Link from "next/link";
import UserMenu from "@/components/UserMenu";

export default function Navigation() {
  return (
    <nav className="bg-green-800 text-white shadow-lg sticky top-0 z-40">
      <div className="container mx-auto px-4">
        <div className="flex flex-wrap items-center justify-between py-4">
          <Link href="/" className="text-2xl font-bold text-white hover:text-green-200 transition">
            Butuan Tourism Map
          </Link>

          <div className="flex items-center gap-6">
            <Link href="/" className="text-white hover:text-green-200 transition font-medium">
              Map
            </Link>
            <Link
              href="/itineraries"
              className="text-white hover:text-green-200 transition font-medium"
            >
              Itineraries
            </Link>
            <Link href="/about" className="text-white hover:text-green-200 transition font-medium">
              About
            </Link>
            <UserMenu />
          </div>
        </div>
      </div>
    </nav>
  );
}