import { useEffect, useState } from 'react';
import { uploadImage, fetchAllTitlesForAdmin } from '../lib/titles.js';

export function newBlock() {
  return { id: crypto.randomUUID(), image: '', caption: '', movie_id: null, movie_title: '' };
}

function MovieLinkPicker({ block, onChange }) {
  const [query, setQuery] = useState('');
  const [titles, setTitles] = useState([]);

  useEffect(() => {
    fetchAllTitlesForAdmin().then(setTitles).catch(() => {});
  }, []);

  if (block.movie_id) {
    return (
      <div className="flex items-center gap-2 text-xs">
        <span className="text-mute">Links to:</span>
        <span className="text-bone">{block.movie_title}</span>
        <button type="button" onClick={() => onChange({ movie_id: null, movie_title: '' })} className="text-red-400">
          Remove link
        </button>
      </div>
    );
  }

  const q = query.trim().toLowerCase();
  const matches = q ? titles.filter((t) => t.title.toLowerCase().includes(q)).slice(0, 5) : [];

  return (
    <div>
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Link to a movie (optional): search your library…"
        className="w-full bg-ink border border-line rounded-lg px-3 py-2 text-bone text-xs"
      />
      {matches.length > 0 && (
        <ul className="mt-1 bg-ink border border-line rounded-lg overflow-hidden">
          {matches.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                onClick={() => {
                  onChange({ movie_id: t.id, movie_title: t.title });
                  setQuery('');
                }}
                className="w-full text-left px-3 py-2 text-xs text-bone hover:bg-panel2"
              >
                {t.title} {t.year ? `(${t.year})` : ''}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function NewsletterBlocks({ blocks, onChange }) {
  const [uploading, setUploading] = useState(null);
  const [error, setError] = useState('');

  const update = (id, patch) => onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const remove = (id) => onChange(blocks.filter((b) => b.id !== id));
  const move = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    const copy = [...blocks];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onChange(copy);
  };

  const upload = async (id, file) => {
    if (!file) return;
    setUploading(id);
    setError('');
    try {
      const url = await uploadImage(file, 'newsletters');
      update(id, { image: url });
    } catch {
      setError('Image upload failed. Try again, or paste an image link instead.');
    } finally {
      setUploading(null);
    }
  };

  return (
    <div className="space-y-4">
      {error && <p className="text-sm text-red-400">{error}</p>}

      {blocks.length === 0 && (
        <p className="text-sm text-mute">No blocks yet. Add your first picture or text block below.</p>
      )}

      {blocks.map((b, index) => (
        <div key={b.id} className="bg-panel border border-line rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-bone">Block {index + 1}{index === 0 && b.image ? ' (cover picture)' : ''}</p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => move(index, -1)}
                disabled={index === 0}
                aria-label="Move block up"
                className="w-8 h-7 rounded bg-panel2 border border-line text-bone text-xs disabled:opacity-30"
              >
                ▲
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === blocks.length - 1}
                aria-label="Move block down"
                className="w-8 h-7 rounded bg-panel2 border border-line text-bone text-xs disabled:opacity-30"
              >
                ▼
              </button>
              <button type="button" onClick={() => remove(b.id)} className="ml-2 text-red-400 text-xs">
                Delete
              </button>
            </div>
          </div>

          {b.image && <img src={b.image} alt="" className="w-full max-h-64 object-cover rounded-lg border border-line" />}

          <div className="flex flex-wrap items-center gap-3">
            <input type="file" accept="image/*" onChange={(e) => upload(b.id, e.target.files?.[0])} className="text-xs text-mute" />
            {uploading === b.id && <span className="text-xs text-violet-bright">Uploading…</span>}
            {b.image && (
              <button type="button" onClick={() => update(b.id, { image: '' })} className="text-xs text-red-400">
                Remove picture
              </button>
            )}
          </div>
          <input
            value={b.image}
            onChange={(e) => update(b.id, { image: e.target.value.trim() })}
            placeholder="Or paste a picture link (https://…)"
            className="w-full bg-ink border border-line rounded-lg px-3 py-2 text-bone text-xs"
          />

          <textarea
            rows={4}
            value={b.caption}
            onChange={(e) => update(b.id, { caption: e.target.value })}
            placeholder="Write the caption or text for this block…"
            className="w-full bg-ink border border-line rounded-lg px-3 py-2 text-bone text-sm"
          />

          <MovieLinkPicker block={b} onChange={(patch) => update(b.id, patch)} />
        </div>
      ))}

      <button
        type="button"
        onClick={() => onChange([...blocks, newBlock()])}
        className="w-full border border-dashed border-line hover:border-violet text-violet-bright rounded-xl py-3 text-sm"
      >
        + Add a picture and caption block
      </button>
    </div>
  );
}
