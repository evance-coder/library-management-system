import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

const genres = [
  { name: 'Fiction', description: 'Literary and contemporary novels' },
  { name: 'Science Fiction', description: 'Speculative futures and technology' },
  { name: 'Mystery', description: 'Crime, detective and suspense stories' },
  { name: 'Non-Fiction', description: 'Memoir, science and history' },
  { name: 'Fantasy', description: 'Magic, myth and imagined worlds' },
];

const books: {
  title: string;
  author: string;
  publishedYear: number;
  copiesAvailable: number;
  genre: string;
}[] = [
  // Fiction
  { title: 'To Kill a Mockingbird', author: 'Harper Lee', publishedYear: 1960, copiesAvailable: 3, genre: 'Fiction' },
  { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', publishedYear: 1925, copiesAvailable: 2, genre: 'Fiction' },
  { title: 'Things Fall Apart', author: 'Chinua Achebe', publishedYear: 1958, copiesAvailable: 4, genre: 'Fiction' },
  { title: 'Beloved', author: 'Toni Morrison', publishedYear: 1987, copiesAvailable: 2, genre: 'Fiction' },
  // Science Fiction
  { title: 'Dune', author: 'Frank Herbert', publishedYear: 1965, copiesAvailable: 3, genre: 'Science Fiction' },
  { title: 'Neuromancer', author: 'William Gibson', publishedYear: 1984, copiesAvailable: 2, genre: 'Science Fiction' },
  { title: 'The Left Hand of Darkness', author: 'Ursula K. Le Guin', publishedYear: 1969, copiesAvailable: 2, genre: 'Science Fiction' },
  { title: 'Foundation', author: 'Isaac Asimov', publishedYear: 1951, copiesAvailable: 3, genre: 'Science Fiction' },
  // Mystery
  { title: 'And Then There Were None', author: 'Agatha Christie', publishedYear: 1939, copiesAvailable: 3, genre: 'Mystery' },
  { title: 'The Girl with the Dragon Tattoo', author: 'Stieg Larsson', publishedYear: 2005, copiesAvailable: 2, genre: 'Mystery' },
  { title: 'Gone Girl', author: 'Gillian Flynn', publishedYear: 2012, copiesAvailable: 2, genre: 'Mystery' },
  { title: 'The Hound of the Baskervilles', author: 'Arthur Conan Doyle', publishedYear: 1902, copiesAvailable: 1, genre: 'Mystery' },
  // Non-Fiction
  { title: 'Sapiens', author: 'Yuval Noah Harari', publishedYear: 2011, copiesAvailable: 4, genre: 'Non-Fiction' },
  { title: 'The Immortal Life of Henrietta Lacks', author: 'Rebecca Skloot', publishedYear: 2010, copiesAvailable: 2, genre: 'Non-Fiction' },
  { title: 'Educated', author: 'Tara Westover', publishedYear: 2018, copiesAvailable: 3, genre: 'Non-Fiction' },
  { title: 'A Brief History of Time', author: 'Stephen Hawking', publishedYear: 1988, copiesAvailable: 2, genre: 'Non-Fiction' },
  // Fantasy
  { title: 'The Hobbit', author: 'J.R.R. Tolkien', publishedYear: 1937, copiesAvailable: 4, genre: 'Fantasy' },
  { title: 'A Wizard of Earthsea', author: 'Ursula K. Le Guin', publishedYear: 1968, copiesAvailable: 2, genre: 'Fantasy' },
  { title: 'The Name of the Wind', author: 'Patrick Rothfuss', publishedYear: 2007, copiesAvailable: 3, genre: 'Fantasy' },
  { title: 'Mistborn: The Final Empire', author: 'Brandon Sanderson', publishedYear: 2006, copiesAvailable: 2, genre: 'Fantasy' },
];

const users = [
  { email: 'librarian@example.com', name: 'Lena Librarian', role: Role.LIBRARIAN },
  { email: 'patron1@example.com', name: 'Pat Patron', role: Role.PATRON },
  { email: 'patron2@example.com', name: 'Sam Reader', role: Role.PATRON },
];

async function main() {
  // Genres first, so books can reference their ids.
  const genreIds = new Map<string, number>();
  for (const g of genres) {
    const genre = await prisma.genre.upsert({
      where: { name: g.name },
      update: { description: g.description },
      create: g,
    });
    genreIds.set(g.name, genre.id);
  }

  // Books reference genres by foreign key.
  for (const { genre, ...book } of books) {
    const genreId = genreIds.get(genre);
    if (genreId === undefined) throw new Error(`Unknown genre: ${genre}`);
    await prisma.book.upsert({
      where: { title_author: { title: book.title, author: book.author } },
      update: { ...book, genreId },
      create: { ...book, genreId },
    });
  }

  // Users (and a few reviews for the stretch Review model).
  const userRecords = [];
  for (const u of users) {
    userRecords.push(
      await prisma.user.upsert({ where: { email: u.email }, update: {}, create: u }),
    );
  }

  const dune = await prisma.book.findFirstOrThrow({ where: { title: 'Dune' } });
  const hobbit = await prisma.book.findFirstOrThrow({ where: { title: 'The Hobbit' } });
  const reviews = [
    { bookId: dune.id, userId: userRecords[1].id, rating: 5, comment: 'A sweeping classic.' },
    { bookId: hobbit.id, userId: userRecords[1].id, rating: 4, comment: 'Cosy and adventurous.' },
    { bookId: dune.id, userId: userRecords[2].id, rating: 4, comment: 'Dense but rewarding.' },
  ];
  for (const r of reviews) {
    await prisma.review.upsert({
      where: { bookId_userId: { bookId: r.bookId, userId: r.userId } },
      update: {},
      create: r,
    });
  }

  console.log(`Seeded ${genres.length} genres, ${books.length} books, ${users.length} users, ${reviews.length} reviews.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
