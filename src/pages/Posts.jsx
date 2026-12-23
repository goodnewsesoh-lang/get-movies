import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { fetchPublishedAnnouncements, postPath } from '../lib/announcements.js';
import { EmptyState, ErrorState, Spinner } from '../components/States.jsx';

const TABS = [
  { key: 'announcement', label: 'Announcements', empty: 'No announcements yet' },
  { key: 'newsletter', label: 'Newsletters', empty: 'No newsletters yet' },
];

export default function Posts() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'newsletters' ? 'newsletter' : 'announcement';
  const [posts, setPosts] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchPublishedAnnouncements().then(setPosts).catch((e) => setError(e.message));
  }, []);

  const current = TABS.find((t) => t.key === tab);
  const list = (posts ?? []).filter((p) => (p.kind ?? 'announcement') === tab);

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="font-display text-3xl text-bone mb-6">Posts</h1>

      <div className="grid grid-cols-2 border-b border-line mb-6">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setParams(t.key === 'newsletter' ? { tab: 'newsletters' } : {})}
            className={`py-3 text-sm border-b-2 -mb-px transition-colors ${
              tab === t.key ? 'border-violet text-violet-bright' : 'border-transparent text-mute hover:text-bone'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && <ErrorState message={error} />}
      {!error && posts === null && (
        <div className="flex justify-center py-10">
          <Spinner />
        </div>
      )}
      {!error && posts && list.length === 0 && <EmptyState title={current.empty} />}

      <div className="space-y-6">
        {list.map((p) => (
          <Link
            key={p.id}
            to={postPath(p)}
            className="block bg-panel border border-line rounded-xl p-5 hover:border-violet/60 transition-colors"
          >
            {p.images?.[0] && <img src={p.images[0]} alt="" className="w-full h-48 object-cover rounded-lg mb-4" />}
            <h2 className="font-display text-xl text-bone mb-2">{p.title}</h2>
            {p.excerpt && <p className="text-mute text-sm line-clamp-3">{p.excerpt}</p>}
            <p className="text-violet-bright text-sm mt-3">{tab === 'newsletter' ? 'Read newsletter →' : 'Read more →'}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
