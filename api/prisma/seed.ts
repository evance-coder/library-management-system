import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// Dev-only demo password for the seeded accounts.
const DEMO_PASSWORD = 'Password123!';

const genres = [
  { name: 'Fiction', description: 'Literary and contemporary novels' },
  { name: 'Science Fiction', description: 'Speculative futures and technology' },
  { name: 'Mystery', description: 'Crime, detective and suspense stories' },
  { name: 'Non-Fiction', description: 'Memoir, science and history' },
  { name: 'Fantasy', description: 'Magic, myth and imagined worlds' },
];

// [title, author, publishedYear, copies, genre]
const books: [string, string, number, number, string][] = [
  ['To Kill a Mockingbird', 'Harper Lee', 1960, 3, 'Fiction'],
  ['The Great Gatsby', 'F. Scott Fitzgerald', 1925, 2, 'Fiction'],
  ['Things Fall Apart', 'Chinua Achebe', 1958, 4, 'Fiction'],
  ['Beloved', 'Toni Morrison', 1987, 2, 'Fiction'],
  ['Dune', 'Frank Herbert', 1965, 3, 'Science Fiction'],
  ['Neuromancer', 'William Gibson', 1984, 2, 'Science Fiction'],
  ['The Left Hand of Darkness', 'Ursula K. Le Guin', 1969, 2, 'Science Fiction'],
  ['Foundation', 'Isaac Asimov', 1951, 3, 'Science Fiction'],
  ['And Then There Were None', 'Agatha Christie', 1939, 3, 'Mystery'],
  ['The Girl with the Dragon Tattoo', 'Stieg Larsson', 2005, 2, 'Mystery'],
  ['Gone Girl', 'Gillian Flynn', 2012, 2, 'Mystery'],
  ['The Hound of the Baskervilles', 'Arthur Conan Doyle', 1902, 1, 'Mystery'],
  ['Sapiens', 'Yuval Noah Harari', 2011, 4, 'Non-Fiction'],
  ['The Immortal Life of Henrietta Lacks', 'Rebecca Skloot', 2010, 2, 'Non-Fiction'],
  ['Educated', 'Tara Westover', 2018, 3, 'Non-Fiction'],
  ['A Brief History of Time', 'Stephen Hawking', 1988, 2, 'Non-Fiction'],
  ['The Hobbit', 'J.R.R. Tolkien', 1937, 4, 'Fantasy'],
  ['A Wizard of Earthsea', 'Ursula K. Le Guin', 1968, 2, 'Fantasy'],
  ['The Name of the Wind', 'Patrick Rothfuss', 2007, 3, 'Fantasy'],
  ['Mistborn: The Final Empire', 'Brandon Sanderson', 2006, 2, 'Fantasy'],
];

// Sample ISBN-13s with a valid check digit. They are placeholders for
// demo data, not the books' real ISBNs.
function sampleIsbn13(n: number): string {
  const body = `978${String(n).padStart(9, '0')}`;
  const sum = body
    .split('')
    .reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return body + ((10 - (sum % 10)) % 10);
}

async function main() {
  const genreIds = new Map<string, number>();
  for (const g of genres) {
    const genre = await prisma.genre.upsert({
      where: { name: g.name },
      update: { description: g.description },
      create: g,
    });
    genreIds.set(g.name, genre.id);
  }

  for (const [i, [title, author, publishedYear, copies, genre]] of books.entries()) {
    const genreId = genreIds.get(genre);
    if (genreId === undefined) throw new Error(`Unknown genre: ${genre}`);
    const isbn = sampleIsbn13(i + 1);
    await prisma.book.upsert({
      where: { isbn },
      update: { title, author, publishedYear, totalCopies: copies, genreId },
      create: {
        title,
        author,
        isbn,
        publishedYear,
        totalCopies: copies,
        copiesAvailable: copies,
        genreId,
      },
    });
  }

  const password = await bcrypt.hash(DEMO_PASSWORD, 10);
  const userData = [
    { email: 'librarian@example.com', name: 'Lena Librarian', role: Role.LIBRARIAN },
    { email: 'patron1@example.com', name: 'Pat Patron', role: Role.PATRON },
    { email: 'patron2@example.com', name: 'Sam Reader', role: Role.PATRON },
  ];
  const users = [];
  for (const u of userData) {
    users.push(
      await prisma.user.upsert({
        where: { email: u.email },
        update: {},
        create: { ...u, password },
      }),
    );
  }

  const dune = await prisma.book.findFirstOrThrow({ where: { title: 'Dune' } });
  const hobbit = await prisma.book.findFirstOrThrow({ where: { title: 'The Hobbit' } });
  const reviews = [
    { bookId: dune.id, userId: users[1].id, rating: 5, comment: 'A sweeping classic.' },
    { bookId: hobbit.id, userId: users[1].id, rating: 4, comment: 'Cosy and adventurous.' },
    { bookId: dune.id, userId: users[2].id, rating: 4, comment: 'Dense but rewarding.' },
  ];
  for (const r of reviews) {
    await prisma.review.upsert({
      where: { bookId_userId: { bookId: r.bookId, userId: r.userId } },
      update: {},
      create: r,
    });
  }

  console.log(
    `Seeded ${genres.length} genres, ${books.length} books, ${userData.length} users, ${reviews.length} reviews.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
