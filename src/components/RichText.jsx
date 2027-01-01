// Shows plain text with two small extras: **bold** words and clickable web links.
// Built with React elements only (no raw HTML), so pasted text can't inject anything.
const PATTERN = /(\*\*[^*\n]+\*\*|https?:\/\/[^\s<>"']+)/g;

function renderLine(line, keyPrefix) {
  return line.split(PATTERN).map((part, i) => {
    if (!part) return null;
    const key = `${keyPrefix}-${i}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={key} className="text-bone font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (/^https?:\/\//.test(part)) {
      // keep trailing punctuation outside the link
      const match = part.match(/^(.*?)([.,;:!?)]*)$/);
      const url = match[1];
      return (
        <span key={key}>
          <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="text-violet-bright underline break-all">
            {url}
          </a>
          {match[2]}
        </span>
      );
    }
    return <span key={key}>{part}</span>;
  });
}

export default function RichText({ text, className = '' }) {
  if (!text) return null;
  return (
    <div className={`whitespace-pre-wrap break-words ${className}`}>
      {text.split('\n').map((line, i, all) => (
        <span key={i}>
          {renderLine(line, i)}
          {i < all.length - 1 ? '\n' : null}
        </span>
      ))}
    </div>
  );
}
