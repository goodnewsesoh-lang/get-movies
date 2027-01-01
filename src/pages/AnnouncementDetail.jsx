import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchAnnouncementBySlug, fetchMoviesByIds } from '../lib/announcements.js';
import { ErrorState, Spinner } from '../components/States.jsx';
import RichText from '../components/RichText.jsx';
import RelatedPosts from '../components/RelatedPosts.jsx';

const HEADING_COLOR = '#f59e0b'; // orange section headings, like the Blogspot posts

function MovieButton({ block, movies }) {
  if (!block.movie_id || !movies[block.movie_id]) return null;
  return (
    <div className="text-center mt-3">
      <Link
        to={`/title/${block.movie_id}`}
        className="inline-block text-sm text-violet-bright border border-violet/40 rounded-full px-4 py-1.5 hover:border-violet"
      >
        View {movies[block.movie_id]} →
      </Link>
    </div>
  );
}

function BlockPicture({ block }) {
  if (!block.image) return null;
  const poster = block.size === 'poster';
  return (
    <img
      src={block.image}
      alt={block.caption ? block.caption.replace(/\*\*/g, '').slice(0, 80) : ''}
      loading="lazy"
      className={poster ? 'block mx-auto w-full max-w-[280px] rounded-lg mb-5' : 'w-full rounded-xl mb-5'}
    />
  );
}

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
  const blocks = post.blocks ?? [];
  const first = blocks[0];
  // A picture in the first block is the banner; the intro paragraph goes right under it.
  const hasBanner = Boolean(first && first.type !== 'heading' && first.image);
  const intro = post.excerpt ? <RichText text={post.excerpt} className="text-sm text-bone/80 leading-relaxed mb-8" /> : null;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <Link to={isNewsletter ? '/posts?tab=newsletters' : '/posts'} className="text-sm text-mute hover:text-bone">
        ← All {isNewsletter ? 'newsletters' : 'announcements'}
      </Link>
      <h1 className="font-display text-2xl md:text-4xl text-bone mt-4 mb-2">{post.title}</h1>
      <p className="text-mute text-xs mb-6">{date}</p>

      {isNewsletter ? (
        <div>
          {!hasBanner && intro}
          {blocks.map((b, i) => {
            if (b.type === 'heading') {
              return (
                <h2
                  key={b.id ?? i}
                  className="font-display text-base md:text-lg font-semibold uppercase tracking-wide mt-10 mb-4"
                  style={{ color: HEADING_COLOR }}
                >
                  {b.text}
                </h2>
              );
            }
            const isBanner = hasBanner && i === 0;
            return (
              <section key={b.id ?? i} className="mb-6">
                {isBanner ? <img src={b.image} alt="" className="w-full rounded-xl mb-5" /> : <BlockPicture block={b} />}
                {isBanner && intro}
                {b.caption && <RichText text={b.caption} className="text-sm text-bone/75 leading-relaxed" />}
                <MovieButton block={b} movies={movies} />
              </section>
            );
          })}
        </div>
      ) : (
        <>
          {post.images?.map((url) => (
            <img key={url} src={url} alt="" className="w-full rounded-xl mb-6" />
          ))}
          <RichText text={post.content} className="text-bone/90 leading-relaxed" />
        </>
      )}

      <RelatedPosts currentId={post.id} />
    </div>
  );
}
