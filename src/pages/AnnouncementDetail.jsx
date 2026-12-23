import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchAnnouncementBySlug, fetchMoviesByIds } from '../lib/announcements.js';
import { ErrorState, Spinner } from '../components/States.jsx';

// Shows one post. Works for both announcements (/announcements/slug) and newsletters (/newsletters/slug).
export default function AnnouncementDetail() {
  const { slug } = useParams();
  const [post, setPost] = useState(null);
  const [movies, setMovies] = useState({});
  const [error, setError] = useState(null);

  useEffect(() => {
    setPost(null);
    setError(null);
    fetchAnnouncementBySlug(slug)
      .then(async (p) => {
        setPost(p);
        const ids = (p.blocks ?? []).map((b) => b.movie_id).filter(Boolean);
        if (ids.length > 0) {
          const found = await fetchMoviesByIds(ids).catch(() => []);
          setMovies(Object.fromEntries(found.map((m) => [m.id, m.title])));
        }
      })
      .catch(() => setError('Post not found.'));
  }, [slug]);

  if (error) return <div className="max-w-3xl mx-auto px-4 py-16"><ErrorState message={error} /></div>;
  if (!post) return <div className="flex justify-center py-20"><Spinner /></div>;

  const isNewsletter = post.kind === 'newsletter';
  const date = new Date(post.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <Link to={isNewsletter ? '/posts?tab=newsletters' : '/posts'} className="text-sm text-mute hover:text-bone">
        ← All {isNewsletter ? 'newsletters' : 'announcements'}
      </Link>
      <h1 className="font-display text-3xl md:text-4xl text-bone mt-4 mb-4">{post.title}</h1>
      <p className="text-mute text-sm mb-8">{date}</p>

      {isNewsletter ? (
        <div className="space-y-8">
          {post.excerpt && <p className="text-bone/90 leading-relaxed whitespace-pre-wrap">{post.excerpt}</p>}
          {(post.blocks ?? []).map((b, i) => (
            <section key={b.id ?? i}>
              {b.image && <img src={b.image} alt={b.caption ? b.caption.slice(0, 80) : ''} className="w-full rounded-xl mb-4" />}
              {b.caption && <p className="text-bone/90 leading-relaxed whitespace-pre-wrap">{b.caption}</p>}
              {b.movie_id && movies[b.movie_id] && (
                <Link
                  to={`/title/${b.movie_id}`}
                  className="inline-block mt-3 text-sm text-violet-bright border border-violet/40 rounded-full px-4 py-1.5 hover:border-violet"
                >
                  View {movies[b.movie_id]} →
                </Link>
              )}
            </section>
          ))}
        </div>
      ) : (
        <>
          {post.images?.map((url) => (
            <img key={url} src={url} alt="" className="w-full rounded-xl mb-6" />
          ))}
          <div className="text-bone/90 leading-relaxed whitespace-pre-wrap">{post.content}</div>
        </>
      )}
    </div>
  );
}
