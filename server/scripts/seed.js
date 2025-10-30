// Script to seed the database with sample genres, authors and books
// Run from the server folder: node scripts/seed.js

const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const Genre = require('../models/genre');
const Author = require('../models/author');
const Book = require('../models/book');

async function main() {
  try {
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      console.error('MONGO_URI not set in .env. Aborting.');
      process.exit(1);
    }

    mongoose.set('strictQuery', false);
    await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('Connected to MongoDB for seeding.');

    // Genres to ensure
    const genreNames = [
      { name: 'Fiction', description: 'Fictional literature and stories' },
      { name: 'Science', description: 'Scientific and technical books' },
      { name: 'History', description: 'Historical books and biographies' }
    ];

    const createdGenres = {};
    for (const g of genreNames) {
      const doc = await Genre.findOneAndUpdate(
        { name: g.name },
        { $setOnInsert: g },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      createdGenres[g.name] = doc;
      console.log('Ensured genre:', doc.name, doc._id.toString());
    }

    // Authors to ensure
    const authorData = [
      { name: 'John Smith', description: 'A prolific writer of fiction novels' },
      { name: 'Jane Doe', description: 'Science writer and researcher' }
    ];

    const createdAuthors = {};
    for (const a of authorData) {
      const doc = await Author.findOneAndUpdate(
        { name: a.name },
        { $setOnInsert: a },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      createdAuthors[a.name] = doc;
      console.log('Ensured author:', doc.name, doc._id.toString());
    }

    // Books to ensure (use model field names: name, isbn, authorId, genreId, isAvailable, summary)
    const bookData = [
      {
        name: 'The Great Adventure',
        isbn: '9781234567897',
        authorName: 'John Smith',
        genreName: 'Fiction',
        isAvailable: true,
        summary: 'An exciting adventure novel.'
      },
      {
        name: 'Understanding Science',
        isbn: '9781112223334',
        authorName: 'Jane Doe',
        genreName: 'Science',
        isAvailable: true,
        summary: 'A gentle introduction to modern science topics.'
      },
      {
        name: 'History of Civilizations',
        isbn: '9789988776655',
        authorName: 'John Smith',
        genreName: 'History',
        isAvailable: true,
        summary: 'A short overview of world history.'
      }
    ];

    for (const b of bookData) {
      const author = createdAuthors[b.authorName];
      const genre = createdGenres[b.genreName];
      if (!author || !genre) {
        console.warn('Missing author or genre for book', b.name); continue;
      }

      const payload = {
        name: b.name,
        isbn: b.isbn,
        authorId: author._id,
        genreId: genre._id,
        isAvailable: b.isAvailable,
        summary: b.summary
      };

      const doc = await Book.findOneAndUpdate(
        { name: b.name },
        { $setOnInsert: payload },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      console.log('Ensured book:', doc.name, doc._id.toString());
    }

    console.log('Seeding complete.');
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    try { await mongoose.disconnect(); } catch (e) { /* ignore */ }
    process.exit(1);
  }
}

main();
