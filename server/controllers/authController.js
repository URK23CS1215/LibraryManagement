const User = require('../models/user')
const passport = require("passport");

const registerUser = async (req, res) => {
  try {
    // Check if email exists first
    const existingUser = await User.findOne({ email: req.body.email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered. Please use a different email or try logging in."
      });
    }

    // Create new user
    const newUser = new User(req.body);
    newUser.setPassword(req.body.password);
    
    const savedUser = await newUser.save();
    return res.status(201).json({
      success: true,
      user: savedUser
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(400).json({
      success: false,
      message: "Registration failed. Please check all required fields.",
      details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
}

const loginUser = async (req, res, next) => {
  console.log('Login attempt for email:', req.body?.email || 'no email provided');
  
  // Basic validation for missing fields
  if (!req.body || !req.body.email || !req.body.password) {
    console.log('Login failed: Missing required fields');
    return res.status(400).json({
      success: false, 
      message: "Please provide both email and password"
    });
  }

  try {
    const user = await User.findOne({ email: req.body.email });
    
    if (!user || !user.isValidPassword(req.body.password)) {
      console.log('Login failed: Invalid credentials');
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"  // Unified error for security
      });
    }

    // Use Promise wrapper for passport authentication
    await new Promise((resolve, reject) => {
      passport.authenticate("local", (err, user, info) => {
        if (err) reject(err);
        req.logIn(user, (err) => {
          if (err) reject(err);
          resolve();
        });
      })(req, res, next);
    });

    console.log('Login successful for:', req.body.email);
    return res.status(200).json({
      success: true,
      user
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({
      success: false,
      message: "An error occurred during login"
    });
  }
}

const logoutUser = async (req, res, next) => {
  req.logout((err) => {
    if (err) {
      return next(err);
    }
    // res.redirect('/login');
  });
  return res.status(200).json({success: true, message: "User logged out"});
}

module.exports = {
  registerUser,
  loginUser,
  logoutUser
}
