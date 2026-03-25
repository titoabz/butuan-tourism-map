"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";

interface Profile {
  id: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  preferred_language: string;
}

export default function ProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Partial<Profile>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      setError(null);

      try {
        const {
          data: { user: currentUser },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw new Error(userError.message);

        if (!currentUser) {
          router.push("/auth/login");
          return;
        }

        setUser(currentUser);

        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", currentUser.id)
          .maybeSingle();

        if (profileError) {
          console.error("Profile fetch error:", profileError);
          throw new Error(profileError.message);
        }

        if (profileData) {
          setProfile(profileData as Partial<Profile>);
        } else {
          const defaultProfile = {
            id: currentUser.id,
            username: currentUser.email?.split("@")[0] || "user",
            full_name: currentUser.email?.split("@")[0] || "",
            preferred_language: "en",
          };

          const { error: insertError } = await supabase.from("profiles").insert(defaultProfile);

          if (insertError) {
            console.error("Profile creation error:", insertError);
          } else {
            setProfile(defaultProfile);
          }
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        console.error("Error in loadProfile:", err);
        setError(message);
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [router]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      if (!user) throw new Error("Not authenticated");

      const updateData = {
        username: profile.username,
        full_name: profile.full_name,
        preferred_language: profile.preferred_language || "en",
        updated_at: new Date().toISOString(),
      };

      console.log("Updating profile with:", updateData);

      const { data, error: updateError } = await supabase
        .from("profiles")
        .update(updateData)
        .eq("id", user.id)
        .select();

      if (updateError) {
        console.error("Update error:", updateError);
        throw new Error(updateError.message);
      }

      console.log("Update successful:", data);
      setSuccess("Profile updated successfully!");

      if (data && data[0]) {
        setProfile(data[0] as Partial<Profile>);
      }

      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      console.error("Error in handleUpdate:", err);
      setError(message);
      setTimeout(() => setError(null), 3000);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" />
          <p className="mt-2 text-gray-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-xl shadow-lg p-12 max-w-md mx-auto">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">Sign In Required</h1>
          <p className="text-gray-600 mb-6">Please sign in to view your profile.</p>
          <Link
            href="/auth/login"
            className="bg-green-700 text-white px-6 py-2 rounded-lg inline-block hover:bg-green-800"
          >
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <h1 className="text-3xl font-bold text-gray-800 mb-8">My Profile</h1>

      {error && (
        <div className="mb-6 bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded">
          <p className="font-medium">Error</p>
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="mb-6 bg-green-50 border-l-4 border-green-500 text-green-700 p-4 rounded">
          <p className="font-medium">Success!</p>
          <p>{success}</p>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-lg p-6">
        <form onSubmit={handleUpdate}>
          <div className="mb-4">
            <label className="block font-semibold text-gray-700 mb-2">Email</label>
            <input
              type="email"
              value={user.email || ""}
              disabled
              className="w-full p-3 border border-gray-300 rounded-lg bg-gray-100 text-gray-500"
            />
            <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
          </div>

          <div className="mb-4">
            <label className="block font-semibold text-gray-700 mb-2">Username</label>
            <input
              type="text"
              value={profile.username || ""}
              onChange={(e) => setProfile({ ...profile, username: e.target.value })}
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="Choose a username"
            />
          </div>

          <div className="mb-4">
            <label className="block font-semibold text-gray-700 mb-2">Full Name</label>
            <input
              type="text"
              value={profile.full_name || ""}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              placeholder="Your full name"
            />
          </div>

          <div className="mb-6">
            <label className="block font-semibold text-gray-700 mb-2">Preferred Language</label>
            <select
              value={profile.preferred_language || "en"}
              onChange={(e) => setProfile({ ...profile, preferred_language: e.target.value })}
              className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="en">English</option>
              <option value="fil">Filipino</option>
              <option value="ceb">Cebuano</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full bg-green-700 text-white p-3 rounded-lg font-semibold hover:bg-green-800 disabled:opacity-50 transition"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>
    </div>
  );
}
