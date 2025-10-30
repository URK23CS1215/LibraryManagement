const Book = require('../models/book')
const mongoose = require("mongoose");
const path = require('path');

const getBook = async (req, res) => {
  const bookId = req.params.id;

  Book.findById(bookId, (err, book) => {
    if (err) {
      return res.status(400).json({success: false, err});
    }

    return res.status(200).json({
      success: true,
      book
    });
  });
}

const getAllBooks = async (req, res) => {
  try {
    const books = await Book.aggregate([
      {
        $lookup: {
          from: "authors",
          localField: "authorId",
          foreignField: "_id",
          as: "author"
        },
      },
      {
        $unwind: {
          path: "$author",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $lookup: {
          from: "genres",
          localField: "genreId",
          foreignField: "_id",
          as: "genre"
        },
      },
      {
        $unwind: {
          path: "$genre",
          preserveNullAndEmptyArrays: true
        }
      }
    ]);

    if (!books || books.length === 0) {
      return res.status(200).json({
        success: true,
        booksList: [],
        message: "No books found in the database"
      });
    }

    return res.status(200).json({
      success: true,
      booksList: books
    });
  } catch (err) {
    console.error('Error fetching books:', err);
    return res.status(500).json({
      success: false,
      message: "Error fetching books",
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
}

const addBook = async (req, res) => {
  try {
    console.log('Received book creation request with body:', req.body);
    
    // Validate required fields
    if (!req.body || !req.body.name || !req.body.authorId || !req.body.genreId) {
      console.log('Missing required fields:', {
        hasBody: !!req.body,
        hasName: !!req.body?.name,
        hasAuthorId: !!req.body?.authorId,
        hasGenreId: !!req.body?.genreId
      });
      return res.status(400).json({ success: false, message: 'Missing required book fields (name, authorId, genreId).' });
    }

    // Validate ISBN
    if (!req.body.isbn) {
      return res.status(400).json({ success: false, message: 'ISBN is required.' });
    }

    // Validate isAvailable field
    if (req.body.isAvailable === undefined || req.body.isAvailable === null) {
      return res.status(400).json({ success: false, message: 'isAvailable field is required.' });
    }

    // Validate ObjectId format before converting (prevents server crash on invalid IDs)
    if (!mongoose.Types.ObjectId.isValid(req.body.authorId) || !mongoose.Types.ObjectId.isValid(req.body.genreId)) {
      return res.status(400).json({ success: false, message: 'authorId or genreId is not a valid ObjectId.' });
    }

    // If a file was uploaded, save it and set photoUrl to the public uploads path
    if (req.files && req.files.photo) {
      const photo = req.files.photo;
      const uploadsPath = path.resolve(__dirname, '..', 'uploads');
      const fileName = `${Date.now()}-${photo.name}`;
      const savePath = path.join(uploadsPath, fileName);
      await photo.mv(savePath);
      // set photoUrl to the served uploads full URL so the client can fetch it
      const host = `${req.protocol}://${req.get('host')}`;
      req.body.photoUrl = `${host}/uploads/${fileName}`;
    }

    const newBook = {
      ...req.body,
      genreId: mongoose.Types.ObjectId(req.body.genreId),
      authorId: mongoose.Types.ObjectId(req.body.authorId)
    };

    console.log('Creating book:', newBook.name);
    const book = await Book.create(newBook);
    return res.status(201).json({ success: true, newBook: book });
  } catch (err) {
    console.error('Error creating book:', err);
    return res.status(500).json({ success: false, message: 'Error creating book', error: process.env.NODE_ENV === 'development' ? err.message : undefined });
  }
}

const updateBook = async (req, res) => {
  const bookId = req.params.id
  // If a file was uploaded, save it and set photoUrl
    if (req.files && req.files.photo) {
    const photo = req.files.photo;
    const uploadsPath = path.resolve(__dirname, '..', 'uploads');
    const fileName = `${Date.now()}-${photo.name}`;
    const savePath = path.join(uploadsPath, fileName);
    try {
      await photo.mv(savePath);
      const host = `${req.protocol}://${req.get('host')}`;
      req.body.photoUrl = `${host}/uploads/${fileName}`;
    } catch (err) {
      console.error('Error saving uploaded photo:', err);
      return res.status(500).json({ success: false, message: 'Error saving uploaded photo' });
    }
  }

  const updatedBook = req.body

  Book.findByIdAndUpdate(bookId, updatedBook, (err, book) => {
    if (err) {
      return res.status(400).json({success: false, err});
    }

    return res.status(200).json({
      success: true,
      updatedBook: book
    });
  })
}

const deleteBook = async (req, res) => {
  const bookId = req.params.id

  Book.findByIdAndDelete(bookId, (err, book) => {
    if (err) {
      return res.status(400).json({success: false, err});
    }

    return res.status(200).json({
      success: true,
      deletedBook: book
    });
  })
}

module.exports = {
  getBook,
  getAllBooks,
  addBook,
  updateBook,
  deleteBook
}
