"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AdminDashboard() {
  const [stats, setStats] = useState({ sites: 0, reviews: 0 });
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const checkAuth = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/admin/login");
        return;
      }

      const userEmail = session.user.email;
      if (!userEmail) {
        await supabase.auth.signOut();
        router.push("/admin/login");
        return;
      }

      const { data: userData } = await supabase
        .from("users")
        .select("role")
        .eq("email", userEmail)
        .single();

      if (userData?.role !== "admin") {
        await supabase.auth.signOut();
        router.push("/admin/login");
        return;
      }

      const { count: siteCount } = await supabase
        .from("heritage_sites")
        .select("*", { count: "exact", head: true });
      const { count: reviewCount } = await supabase
        .from("reviews")
        .select("*", { count: "exact", head: true });

      setStats({ sites: siteCount || 0, reviews: reviewCount || 0 });
      setLoading(false);
    };

    checkAuth();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/admin/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" />
          <p className="mt-2 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-green-800 text-white shadow-lg">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-xl font-bold text-white">Butuan Tourism Admin</h1>
          <button
            onClick={handleLogout}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition font-medium"
          >
            Logout
          </button>
        </div>
      </nav>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6 border border-gray-100">
            <h3 className="text-gray-500 text-sm font-medium mb-2">Total Sites</h3>
            <p className="text-4xl font-bold text-gray-800">{stats.sites}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6 border border-gray-100">
            <h3 className="text-gray-500 text-sm font-medium mb-2">Total Reviews</h3>
            <p className="text-4xl font-bold text-gray-800">{stats.reviews}</p>
          </div>
          <div className="bg-white rounded-lg shadow p-6 border border-gray-100">
            <h3 className="text-gray-500 text-sm font-medium mb-2">Total Users</h3>
            <p className="text-4xl font-bold text-gray-800">0</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            href="/admin/sites"
            className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition border border-gray-100"
          >
            <h2 className="text-xl font-bold text-gray-800 mb-2">Manage Sites</h2>
            <p className="text-gray-600">Add, edit, or delete heritage sites</p>
          </Link>

          <Link
            href="/admin/itineraries"
            className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition border border-gray-100"
          >
            <h2 className="text-xl font-bold text-gray-800 mb-2">Manage Itineraries</h2>
            <p className="text-gray-600">Create and edit tour packages</p>
          </Link>

          <Link
            href="/admin/reviews"
            className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition border border-gray-100"
          >
            <h2 className="text-xl font-bold text-gray-800 mb-2">Manage Reviews</h2>
            <p className="text-gray-600">Approve or delete user reviews</p>
          </Link>
        </div>
      </div>
    </div>
  );
}