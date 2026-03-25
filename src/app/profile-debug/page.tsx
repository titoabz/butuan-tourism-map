"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

type ProfileRow = {
  id: string;
  username?: string | null;
  full_name?: string | null;
  preferred_language?: string | null;
};

export default function ProfileDebug() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [updateResult, setUpdateResult] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadData = async () => {
      try {
        const {
          data: { user: currentUser },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError) throw userError;

        setUser(currentUser);
        console.log("User found:", currentUser?.id, currentUser?.email);

        if (currentUser) {
          const { data, error: profileError } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", currentUser.id)
            .maybeSingle();

          if (profileError) throw profileError;

          setProfile((data as ProfileRow | null) || null);
          console.log("Profile data:", data);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        setError(message);
        console.error("Error:", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleCreateProfile = async () => {
    if (!user) return;

    setUpdateResult("Creating profile...");

    try {
      const baseName = user.email?.split("@")[0] || "user";
      const newProfile = {
        id: user.id,
        username: baseName,
        full_name: baseName,
        preferred_language: "en",
      };

      const { data, error: insertError } = await supabase
        .from("profiles")
        .insert(newProfile)
        .select();

      if (insertError) {
        setUpdateResult(`ERROR: ${insertError.message}`);
      } else {
        setUpdateResult(`SUCCESS! Profile created: ${JSON.stringify(data)}`);
        setProfile(((data && data[0]) as ProfileRow) || null);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setUpdateResult(`ERROR: ${message}`);
    }
  };

  const handleUpdate = async () => {
    if (!user) return;

    setUpdateResult("Updating...");

    try {
      const newName = `Updated at ${new Date().toLocaleTimeString()}`;

      const { data, error: updateError } = await supabase
        .from("profiles")
        .update({ full_name: newName })
        .eq("id", user.id)
        .select();

      if (updateError) {
        setUpdateResult(`ERROR: ${updateError.message}`);
      } else {
        setUpdateResult(`SUCCESS! Updated to: ${newName}`);
        setProfile(((data && data[0]) as ProfileRow) || null);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setUpdateResult(`ERROR: ${message}`);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-700" />
        <p className="mt-2">Loading...</p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Profile Debug Page</h1>

      {error && <div className="bg-red-100 text-red-700 p-4 rounded mb-4">Error: {error}</div>}

      <div className="bg-gray-100 p-4 rounded mb-4">
        <h2 className="font-bold mb-2">User Info:</h2>
        <p>
          <strong>ID:</strong> {user?.id || "Not logged in"}
        </p>
        <p>
          <strong>Email:</strong> {user?.email || "Not logged in"}
        </p>
        <p>
          <strong>Logged In:</strong> {user ? "Yes" : "No"}
        </p>
      </div>

      <div className="bg-gray-100 p-4 rounded mb-4">
        <h2 className="font-bold mb-2">Profile Info:</h2>
        {profile ? (
          <pre className="bg-white p-2 rounded text-sm overflow-auto">
            {JSON.stringify(profile, null, 2)}
          </pre>
        ) : (
          <div>
            <p className="text-yellow-700 mb-3">No profile found in database!</p>
            <button
              onClick={handleCreateProfile}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              type="button"
            >
              Create Profile
            </button>
          </div>
        )}
      </div>

      {profile && (
        <button
          onClick={handleUpdate}
          className="bg-green-700 text-white px-4 py-2 rounded hover:bg-green-800 mr-2"
          type="button"
        >
          Test Update
        </button>
      )}

      {updateResult && (
        <div
          className={`mt-4 p-4 rounded ${
            updateResult.includes("SUCCESS")
              ? "bg-green-100 text-green-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          {updateResult}
        </div>
      )}

      <div className="mt-4 p-4 bg-gray-100 rounded">
        <h2 className="font-bold mb-2">What to do:</h2>
        <ol className="list-decimal list-inside space-y-1 text-sm">
          <li>If No profile found, click Create Profile first</li>
          <li>Then click Test Update to try updating</li>
          <li>If it says SUCCESS, your profile is working</li>
          <li>If it shows an error, check the message</li>
        </ol>
      </div>
    </div>
  );
}
