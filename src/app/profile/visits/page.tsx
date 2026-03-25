"use client";

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface Site {
  id: number;
  name: string;
  slug: string;
  category: string;
  short_description: string;
}

interface Visit {
  id: number;
  visited_at: string;
  rating: number | null;
  site: Site;
}

interface VisitRow {
  id: number;
  visited_at: string;
  rating: number | null;
  site: Site | Site[] | null;
}

export default function VisitsPage() {
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const loadVisits = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        router.push('/auth/login');
        return;
      }
      
      const { data, error } = await supabase
        .from('user_visits')
        .select(`
          id,
          visited_at,
          rating,
          site:heritage_sites (
            id,
            name,
            slug,
            category,
            short_description
          )
        `)
        .eq('user_id', user.id)
        .order('visited_at', { ascending: false });
      
      if (error) {
        console.error('Error loading visits:', error);
      } else {
        const rows = (data || []) as VisitRow[];
        const normalized = rows
          .map((row) => {
            const site = Array.isArray(row.site) ? row.site[0] : row.site;
            if (!site) return null;

            return {
              id: row.id,
              visited_at: row.visited_at,
              rating: row.rating,
              site,
            } as Visit;
          })
          .filter((visit): visit is Visit => visit !== null);

        setVisits(normalized);
      }
      setLoading(false);
    };
    
    loadVisits();
  }, [router]);

  const handleRemoveVisit = async (visitId: number, siteName: string) => {
    if (!confirm(`Remove "${siteName}" from your visited list?`)) return;
    
    const { error } = await supabase
      .from('user_visits')
      .delete()
      .eq('id', visitId);
    
    if (error) {
      alert('Error removing visit: ' + error.message);
    } else {
      setVisits(visits.filter(v => v.id !== visitId));
      alert(`Removed "${siteName}" from your visits`);
    }
  };

  if (loading) return <div className="text-center py-10">Loading...</div>;

  if (visits.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-xl shadow-lg p-12 max-w-2xl mx-auto">
          <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <h1 className="text-2xl font-bold text-gray-800 mb-4">No Visits Yet</h1>
          <p className="text-gray-600 mb-6">
            Start exploring Butuan&apos;s heritage sites and click &quot;Mark as Visited&quot; to track your journey&excl;
          </p>
          <Link
            href="/"
            className="bg-green-700 text-white px-6 py-3 rounded-lg font-medium hover:bg-green-800 inline-block"
          >
            Explore Map
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">My Heritage Journey&excl;</h1>
          <p className="text-gray-600 mt-1">
            You&apos;ve explored {visits.length} heritage site{visits.length !== 1 ? 's' : ''} in Butuan City
          </p>
        </div>
        <Link
          href="/"
          className="text-green-700 hover:text-green-800 font-medium flex items-center gap-1"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
          Continue Exploring
        </Link>
      </div>
      
      <div className="space-y-4">
        {visits.map((visit) => (
          <div key={visit.id} className="bg-white rounded-xl shadow-lg hover:shadow-xl transition border border-gray-100">
            <div className="p-6">
              <div className="flex justify-between items-start flex-wrap gap-4">
                <div className="flex-1">
                  <Link href={`/sites/${visit.site.slug}`}>
                    <h2 className="text-xl font-bold text-green-800 hover:underline">
                      {visit.site.name}
                    </h2>
                  </Link>
                  <p className="text-sm text-gray-500 mt-1 capitalize">
                    {visit.site.category}
                  </p>
                  <p className="text-gray-600 mt-2">{visit.site.short_description}</p>
                </div>
                <div className="text-right min-w-[140px]">
                  {visit.rating ? (
                    <div className="text-lg mb-2">
                      {'⭐'.repeat(visit.rating)}
                      {'☆'.repeat(5 - visit.rating)}
                    </div>
                  ) : (
                    <div className="text-sm text-gray-400 mb-2">Not rated yet</div>
                  )}
                  <p className="text-xs text-gray-400">
                    {new Date(visit.visited_at).toLocaleDateString('en-PH', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    })}
                  </p>
                  <button
                    onClick={() => handleRemoveVisit(visit.id, visit.site.name)}
                    className="mt-3 text-red-500 hover:text-red-700 text-sm font-medium flex items-center justify-end gap-1"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Remove
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}