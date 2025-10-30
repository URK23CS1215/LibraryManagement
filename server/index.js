// Import required modules
const express = require('express');
const cors = require('cors');
const logger = require('morgan')
const passport = require("passport");
const session = require("express-session");
const cookieParser = require("cookie-parser");
const fileUpload = require('express-fileupload');
const fs = require('fs');
const path = require('path');
const uploadsDir = path.resolve(__dirname, 'uploads');

// Import routers
const authRouter = require("./routes/authRouter")
const bookRouter = require("./routes/bookRouter")
const authorRouter = require("./routes/authorRouter")
const borrowalRouter = require("./routes/borrowalRouter")
const genreRouter = require("./routes/genreRouter") 
const userRouter = require("./routes/userRouter") 
const reviewRouter = require("./routes/reviewRouter")

// Configure dotenv for environment variables in production
// Load .env from the server folder (use __dirname so dotenv works even if cwd differs)
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

// Setup express
const app = express();
const PORT = process.env.PORT || 8080;

// Use morgan for logging
app.use(logger("dev"))

// Set middleware to process form data
app.use(express.urlencoded({extended: false}));

// Enable file uploads (express-fileupload)
app.use(fileUpload({ createParentPath: true }));

// Ensure uploads directory exists and serve it statically
try {
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);
} catch (e) {
  console.error('Could not create uploads directory', e);
}
app.use('/uploads', express.static(uploadsDir));

// Connect to DB
const mongoose = require('mongoose');
// Suppress mongoose strictQuery deprecation warning by setting desired behavior
mongoose.set('strictQuery', false);
mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
  .then(() => {
    console.log('Connected to DB on MongoDB Atlas')
  })
  .catch((err) => console.log('DB connection error', err));

// Use CORS for Cross Origin Resource Sharing
app.use(cors({
  origin: ["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000", "http://127.0.0.1:3001"],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
  maxAge: 86400 // Cache preflight request for 24 hours
}))

// Set middleware to manage sessions
const SESSION_SECRET = process.env.SESSION_SECRET || 'dev_secret_change_me';
app.use(
  session({
    secret: SESSION_SECRET,
    resave: true,
    saveUninitialized: true,
  })
);

// Parse cookies used for session management
app.use(cookieParser(SESSION_SECRET));

// Parse JSON objects in request bodies
app.use(express.json())

// Use passport authentication middleware
app.use(passport.initialize());
app.use(passport.session());

// Initialise passport as authentication middleware
const initializePassport = require("./passport-config");
initializePassport(passport);

// Implement routes for REST API
app.use("/api/auth", authRouter)
app.use("/api/book", bookRouter);
app.use("/api/author", authorRouter);
app.use("/api/borrowal", borrowalRouter);
app.use("/api/genre", genreRouter);
app.use("/api/user", userRouter); 
app.use("/api/review", reviewRouter);

app.get('/', (req, res) => res.send('Welcome to Library Management System'));

// Start server and add error handling for common listen errors (EADDRINUSE)
const server = app.listen(PORT, () => console.log(`Server listening on port ${PORT}!`));

server.on('error', (err) => {
  if (err && err.code === 'EADDRINUSE') {
    console.error(`Port ${PORT} is already in use. Stop the process using it or set a different PORT in your .env and try again.`);
    // Exit with non-zero so process managers know it failed
    process.exit(1);
  }
  // Unknown error - rethrow so it can be logged by node
  console.error('Server error:', err);
  process.exit(1);
});

// Graceful shutdown helpers
const shutdown = () => {
  console.log('Shutting down server...');
  server.close(() => {
    mongoose.connection.close(false, () => {
      console.log('Mongo connection closed. Exiting.');
      process.exit(0);
    });
  });
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
