"use client";

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';
import type { User } from '@supabase/supabase-js';

interface VisitButtonProps {
  siteId: number;
}

export default function VisitButton({ siteId }: VisitButtonProps) {
  const [user, setUser] = useState<User | null>(null);
  const [hasVisited, setHasVisited] = useState(false);
  const [visiting, setVisiting] = useState(false);
  const [showRating, setShowRating] = useState(false);
  const [rating, setRating] = useState(0);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);

  useEffect(() => {
    const checkUserAndVisit = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      
      if (user) {
        // Check if user has visited this site
        const { data } = await supabase
          .from('user_visits')
          .select('id, rating')
          .eq('user_id', user.id)
          .eq('site_id', siteId)
          .maybeSingle();
        
        if (data) {
          setHasVisited(true);
          setRating(data.rating || 0);
        } else {
          setHasVisited(false);
          setRating(0);
        }
      }
    };
    
    checkUserAndVisit();
  }, [siteId]);

  const toggleVisit = async () => {
    if (!user) {
      setShowLoginPrompt(true);
      return;
    }
    
    setVisiting(true);
    
    if (hasVisited) {
      // Remove visit (UNMARK)
      const { error: deleteError } = await supabase
        .from('user_visits')
        .delete()
        .eq('user_id', user.id)
        .eq('site_id', siteId);
      
      if (!deleteError) {
        setHasVisited(false);
        setRating(0);
        setShowRating(false);
      }
    } else {
      // Add visit (MARK)
      const { error: insertError } = await supabase
        .from('user_visits')
        .insert({
          user_id: user.id,
          site_id: siteId,
          rating: null
        });
      
      if (!insertError) {
        setHasVisited(true);
        setShowRating(true);
      }
    }
    
    setVisiting(false);
  };

  const submitRating = async (newRating: number) => {
    if (!user) {
      setShowLoginPrompt(true);
      return;
    }

    setRating(newRating);
    
    const { error } = await supabase
      .from('user_visits')
      .update({ rating: newRating })
      .eq('user_id', user.id)
      .eq('site_id', siteId);
    
    if (!error) {
      setShowRating(false);
    }
  };

  return (
    <div className="mt-6 border-t pt-6">
      {/* Login Prompt Modal */}
      {showLoginPrompt && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 max-w-md mx-4">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Track Your Heritage Journey&excl;</h3>
            <p className="text-gray-600 mb-4">
              Sign in to mark this site as visited and keep a personal record of all
              the heritage places you&apos;ve explored in Butuan City.
            </p>
            <div className="flex gap-3">
              <Link
                href="/auth/login"
                className="flex-1 bg-green-700 text-white text-center px-4 py-2 rounded-lg hover:bg-green-800"
              >
                Sign In
              </Link>
              <button
                onClick={() => setShowLoginPrompt(false)}
                className="flex-1 bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300"
              >
                Maybe Later
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Visit Button - Toggles between Mark and Unmark */}
      <button
        onClick={toggleVisit}
        disabled={visiting}
        className={`px-6 py-3 rounded-lg font-semibold transition flex items-center justify-center gap-2 ${
          hasVisited
            ? 'bg-gray-500 text-white hover:bg-gray-600'
            : 'bg-green-700 text-white hover:bg-green-800'
        }`}
      >
        {visiting ? (
          <>
            <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Updating...
          </>
        ) : hasVisited ? (
          <>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            Visited
          </>
        ) : (
          <>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            Mark as Visited
          </>
        )}
      </button>
      
      {/* Helper text for guests */}
      {!user && !hasVisited && (
        <p className="text-sm text-gray-500 mt-2 flex items-center gap-1">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Sign in to track your heritage journey!
        </p>
      )}
      
      {/* Rating Stars - Only shows after marking as visited */}
      {showRating && !rating && hasVisited && (
        <div className="mt-4 p-4 bg-green-50 rounded-lg">
          <p className="text-sm font-medium text-gray-700 mb-2">How was your visit?</p>
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map(star => (
              <button
                key={star}
                onClick={() => submitRating(star)}
                className="text-2xl hover:scale-110 transition transform"
              >
                {star <= rating ? '⭐' : '☆'}
              </button>
            ))}
          </div>
        </div>
      )}
      
      {/* Already rated display */}
      {hasVisited && rating > 0 && !showRating && (
        <div className="mt-3 flex items-center gap-2 text-sm text-gray-500">
          <span>You rated this site:</span>
          <span className="text-yellow-500">{'⭐'.repeat(rating)}</span>
          <button
            onClick={() => setShowRating(true)}
            className="text-green-600 hover:text-green-700 text-xs underline"
          >
            Change rating
          </button>
        </div>
      )}
    </div>
  );
}