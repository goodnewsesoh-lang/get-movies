import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';

const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|whatsapp|telegram|curl|wget|python|monitor/i;

function deviceFrom(ua) {
  if (/ipad|tablet/i.test(ua)) return 'tablet';
  if (/mobi|android|iphone|ipod/i.test(ua)) return 'mobile';
  return 'desktop';
}

function referrerHost(referrer, ownHost) {
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, '');
    if (!host || host === String(ownHost || '').split(':')[0].replace(/^www\./, '')) return '';
    return host.slice(0, 100);
  } catch {
    return '';
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const ua = String(req.headers['user-agent'] || '');
  if (!ua || BOTS.test(ua)) return res.status(204).end();

  const body = typeof req.body === 'string' ? safeJson(req.body) : req.body || {};
  const kind = body.kind === 'search' ? 'search' : 'view';
  const path = String(body.path || '').slice(0, 200);
  const vid = String(body.vid || '');

  if (!path.startsWith('/') || path.startsWith('/admin')) return res.status(204).end();
  if (!/^[a-zA-Z0-9-]{8,60}$/.test(vid)) return res.status(204).end();

  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

  // Scrambled IP, used only to stop one source from flooding the table
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const ipHash = crypto.createHash('sha256').update(`${ip}|${process.env.CRON_SECRET || 'gm'}`).digest('hex');
  const tenMinAgo = new Date(Date.now() - 600000).toISOString();
  const { count } = await supabase
    .from('analytics_events')
    .select('*', { count: 'exact', head: true })
    .eq('ip_hash', ipHash)
    .gte('created_at', tenMinAgo);
  if ((count ?? 0) >= 120) return res.status(204).end();

  const titleMatch = path.match(/^\/title\/(\d{1,12})$/);
  const country = String(req.headers['x-vercel-ip-country'] || '').toUpperCase();

  const row = {
    kind,
    path,
    title_id: titleMatch ? Number(titleMatch[1]) : null,
    referrer: body.referrer ? referrerHost(String(body.referrer), req.headers.host) : '',
    device: deviceFrom(ua),
    country: /^[A-Z]{2}$/.test(country) ? country : null,
    visitor_id: vid,
    ip_hash: ipHash,
  };
  if (kind === 'search') {
    const term = String(body.term || '').trim().slice(0, 100);
    if (term.length < 2 || /(https?:\/\/|www\.|@\S+\.\S+)/i.test(term) || /\d{6,}/.test(term)) return res.status(204).end();
    row.term = term;
    row.result_count = Number.isInteger(body.resultCount) ? Math.max(0, Math.min(body.resultCount, 1000)) : null;
  }

  await supabase.from('analytics_events').insert(row);
  return res.status(204).end();
}

function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}
