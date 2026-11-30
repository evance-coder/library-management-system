// Each genre gets a stable cover colour, so a shelf of one genre looks alike.
const COVERS = [
  { bg: '#1F4E5F', fg: '#F2EFE6' },
  { bg: '#7A2E3A', fg: '#F6ECE8' },
  { bg: '#D9A441', fg: '#1E1A10' },
  { bg: '#3C5A3A', fg: '#EEF2E6' },
  { bg: '#5B3F8C', fg: '#F1ECF7' },
  { bg: '#3B5BA5', fg: '#EEF2FA' },
];

export default function BookCover({ book, large = false }) {
  const { bg, fg } = COVERS[(book.genreId ?? 0) % COVERS.length];
  return (
    <div
      className={large ? 'cover cover-large' : 'cover'}
      style={{ backgroundColor: bg, color: fg }}
    >
      <span className="cover-title">{book.title}</span>
      <span className="cover-author">{book.author}</span>
    </div>
  );
}
