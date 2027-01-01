import { useEffect, useRef, useState } from 'react';
import { uploadImage, fetchAllTitlesForAdmin } from '../lib/titles.js';

export function newBlock(size = 'poster') {
  return { id: crypto.randomUUID(), type: 'picture', size, image: '', caption: '', movie_id: null, movie_title: '' };
}

export function newHeading() {
  return { id: crypto.randomUUID(), type: 'heading', text: '' };
}

// Text box with a Bold button: select some words, tap B, and they get **stars** around them.
function CaptionBox({ value, onChange }) {
  const ref = useRef(null);

  const makeBold = () => {
    const el = ref.current;
    if (!el) return;
    const { selectionStart: start, selectionEnd: end } = el;
    if (start === end) return;
    const selected = value.slice(start, end);
    onChange(`${value.slice(0, start)}**${selected}**${value.slice(end)}`);
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-1">
        <button
          type="button"
          onClick={makeBold}
          aria-label="Make selected text bold"
          className="w-8 h-7 rounded bg-panel2 border border-line text-bone text-sm font-bold"
        >
          B
        </button>
        <span className="text-[11px] text-mute">Select words, then tap B. Web links become tappable.</span>
      </div>
      <textarea
        ref={ref}
        rows={5}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Write the text for this block. Example: **Release Date:** August 5, 2026"
        className="w-full bg-ink border border-line rounded-lg px-3 py-2 text-bone text-sm"
      />
    </div>
  );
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
            <p className="text-sm text-bone">
              {b.type === 'heading' ? 'Section heading' : `Picture and text${index === 0 && b.image ? ' (banner and cover)' : ''}`}
            </p>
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

          {b.type === 'heading' ? (
            <input
              value={b.text}
              onChange={(e) => update(b.id, { text: e.target.value })}
              placeholder="Heading, for example: AUGUST 5 - AUGUST 7"
              className="w-full bg-ink border border-line rounded-lg px-3 py-2 text-bone text-sm"
            />
          ) : (
            <>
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

          {b.image && (
            <label className="flex items-center gap-2 text-xs text-mute">
              Picture size
              <select
                value={b.size ?? 'wide'}
                onChange={(e) => update(b.id, { size: e.target.value })}
                className="bg-ink border border-line rounded-lg px-2 py-1 text-bone text-xs"
              >
                <option value="wide">Wide (full width)</option>
                <option value="poster">Poster (centered, smaller)</option>
              </select>
            </label>
          )}

          <CaptionBox value={b.caption} onChange={(caption) => update(b.id, { caption })} />

          <MovieLinkPicker block={b} onChange={(patch) => update(b.id, patch)} />
            </>
          )}
        </div>
      ))}

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onChange([...blocks, newBlock(blocks.length === 0 ? 'wide' : 'poster')])}
          className="border border-dashed border-line hover:border-violet text-violet-bright rounded-xl py-3 text-sm"
        >
          + Picture and text
        </button>
        <button
          type="button"
          onClick={() => onChange([...blocks, newHeading()])}
          className="border border-dashed border-line hover:border-violet text-violet-bright rounded-xl py-3 text-sm"
        >
          + Section heading
        </button>
      </div>
    </div>
  );
}
