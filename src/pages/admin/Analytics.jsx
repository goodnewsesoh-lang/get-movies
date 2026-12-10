import { useEffect, useState } from 'react';
import AdminLayout from '../../components/AdminLayout.jsx';
import { Spinner } from '../../components/States.jsx';
import { fetchAnalyticsSummary } from '../../lib/analytics.js';

const PERIODS = [
  { days: 1, label: 'Today' },
  { days: 7, label: '7 days' },
  { days: 30, label: '30 days' },
  { days: 60, label: '60 days' },
];

function Card({ label, value }) {
  return (
    <div className="bg-panel border border-line rounded-xl p-4">
      <p className="text-2xl font-semibold text-bone">{value ?? '—'}</p>
      <p className="text-xs text-mute mt-1">{label}</p>
    </div>
  );
}

function List({ title, rows, labelKey, valueKey = 'n', empty = 'Nothing yet.', extra }) {
  const max = Math.max(1, ...(rows ?? []).map((r) => r[valueKey]));
  return (
    <section className="bg-panel border border-line rounded-xl p-4">
      <h2 className="text-sm text-bone mb-3">{title}</h2>
      {(!rows || rows.length === 0) && <p className="text-xs text-mute">{empty}</p>}
      <ul className="space-y-2">
        {(rows ?? []).map((r, i) => (
          <li key={`${r[labelKey]}-${i}`}>
            <div className="flex justify-between gap-3 text-xs">
              <span className="text-bone truncate">{r[labelKey]}</span>
              <span className="text-mute shrink-0">{extra ? extra(r) : r[valueKey]}</span>
            </div>
            <div className="h-1 bg-panel2 rounded mt-1">
              <div className="h-1 bg-violet rounded" style={{ width: `${(r[valueKey] / max) * 100}%` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Analytics() {
  const [days, setDays] = useState(7);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setData(null);
    setError('');
    fetchAnalyticsSummary(days)
      .then(setData)
      .catch((e) => setError(e.message));
  }, [days]);

  const maxViews = Math.max(1, ...(data?.daily ?? []).map((d) => d.views));

  return (
    <AdminLayout>
      <h1 className="font-display text-2xl text-bone mb-1">Analytics</h1>
      <p className="text-xs text-mute mb-5">
        Anonymous counts only. Your own visits while signed in are not counted. Days are counted in UTC.
      </p>

      <div className="flex gap-2 mb-6 flex-wrap">
        {PERIODS.map((p) => (
          <button
            key={p.days}
            onClick={() => setDays(p.days)}
            className={`text-sm px-3 py-1.5 rounded-full border ${
              days === p.days ? 'border-violet text-violet-bright' : 'border-line text-mute'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {error && (
        <p className="text-sm text-red-400 bg-panel border border-line rounded-xl p-4">
          Could not load analytics: {error}. Make sure the analytics SQL has been run in Supabase.
        </p>
      )}
      {!error && !data && (
        <div className="flex justify-center py-16">
          <Spinner />
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card label="Visitors" value={data.visitors} />
            <Card label="Page views" value={data.views} />
            <Card label="Visitors today" value={data.today_visitors} />
            <Card label="Searches" value={data.searches} />
          </div>

          {data.views === 0 && (
            <p className="text-sm text-mute bg-panel border border-line rounded-xl p-4">
              No visits recorded for this period yet. Open your website in a private window or while signed out, browse a
              few pages, then refresh this page.
            </p>
          )}

          <section className="bg-panel border border-line rounded-xl p-4">
            <h2 className="text-sm text-bone mb-3">Visitors and page views per day</h2>
            <div className="flex items-end gap-1 h-32">
              {(data.daily ?? []).map((d) => (
                <div key={d.day} className="flex-1 flex flex-col justify-end h-full" title={`${d.day}: ${d.visitors} visitors, ${d.views} views`}>
                  <div className="bg-violet/40 rounded-t" style={{ height: `${(d.views / maxViews) * 100}%`, minHeight: d.views ? 2 : 0 }}>
                    <div className="bg-violet rounded-t w-full" style={{ height: `${d.views ? (d.visitors / d.views) * 100 : 0}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-between text-[10px] text-mute mt-2">
              <span>{data.daily?.[0]?.day}</span>
              <span>{data.daily?.[data.daily.length - 1]?.day}</span>
            </div>
            <p className="text-[10px] text-mute mt-1">Dark bar = visitors, light bar = page views.</p>
          </section>

          <div className="grid md:grid-cols-2 gap-4">
            <List title="Most viewed titles" rows={data.top_titles} labelKey="title" />
            <List title="Top pages" rows={data.top_pages} labelKey="path" />
            <List title="Where visitors come from" rows={data.referrers} labelKey="source" />
            <List title="Devices" rows={data.devices} labelKey="device" />
            <List title="Countries" rows={data.countries} labelKey="country" />
            <List
              title="Search terms"
              rows={data.top_terms}
              labelKey="term"
              empty="No searches yet."
              extra={(r) => `${r.n} · ${r.avg_results} results`}
            />
            <List
              title="Searches with no results"
              rows={data.no_results}
              labelKey="term"
              empty="None. Every search found something."
            />
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
