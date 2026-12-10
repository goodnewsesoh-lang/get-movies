import { supabase } from './supabaseClient.js';

// Anonymous, privacy-friendly visit counting. No cookies. The admin (signed in) is never counted.

function visitorId() {
  try {
    let id = localStorage.getItem('gm_vid');
    if (!id) {
      id = crypto.randomUUID ? crypto.randomUUID() : `v-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      localStorage.setItem('gm_vid', id);
    }
    return id;
  } catch {
    return null;
  }
}

async function shouldSkip() {
  if (navigator.doNotTrack === '1') return true;
  try {
    const { data } = await supabase.auth.getSession();
    return Boolean(data?.session);
  } catch {
    return false;
  }
}

async function send(payload) {
  const vid = visitorId();
  if (!vid || (await shouldSkip())) return;
  try {
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, vid }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // counting must never break the site
  }
}

export function trackPageView(path) {
  let referrer = '';
  try {
    if (!sessionStorage.getItem('gm_ref_sent')) {
      referrer = document.referrer || '';
      sessionStorage.setItem('gm_ref_sent', '1');
    }
  } catch {
    referrer = '';
  }
  return send({ kind: 'view', path, referrer });
}

export function trackSearch(term, resultCount) {
  return send({ kind: 'search', path: '/search', term, resultCount });
}

// Admin side: one small summary from the database
export async function fetchAnalyticsSummary(days) {
  const { data, error } = await supabase.rpc('analytics_summary', { days });
  if (error) throw error;
  return data;
}
