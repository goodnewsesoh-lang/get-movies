import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchRelatedPosts, postPath } from '../lib/announcements.js';

export default function RelatedPosts({ currentId }) {
  const [posts, setPosts] = useState([]);

  useEffect(() => {
    setPosts([]);
    fetchRelatedPosts(currentId).then(setPosts).catch(() => setPosts([]));
  }, [currentId]);

  if (posts.length === 0) return null;

  return (
    <section className="mt-14 pt-8 border-t border-line">
      <h2 className="font-display text-xl text-bone mb-5">Related articles</h2>
      <div className="grid gap-5 sm:grid-cols-3">
        {posts.map((p) => (
          <Link key={p.id} to={postPath(p)} className="block group">
            {p.images?.[0] && (
              <img src={p.images[0]} alt="" loading="lazy" className="w-full h-32 object-cover rounded-lg mb-3" />
            )}
            <h3 className="text-sm text-bone font-medium group-hover:text-violet-bright transition-colors line-clamp-2">
              {p.title}
            </h3>
            {p.excerpt && <p className="text-xs text-mute mt-1 line-clamp-3">{p.excerpt}</p>}
            <p className="text-xs text-violet-bright mt-2">Read more</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
