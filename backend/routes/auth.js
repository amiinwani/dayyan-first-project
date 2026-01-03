const express = require('express');
const jwt = require('jsonwebtoken');
const passport = require('passport');
const User = require('../models/User');
const InMemoryUser = require('../models/InMemoryUser');
const auth = require('../middleware/auth');

// Check if MongoDB is connected
const isMongoConnected = () => {
  const mongoose = require('mongoose');
  return mongoose.connection.readyState === 1;
};

const router = express.Router();

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET || 'fallback_secret', {
    expiresIn: '7d'
  });
};

// @route   POST /api/auth/signup
// @desc    Register user
// @access  Public
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({ 
        message: 'Please provide name, email, and password' 
      });
    }

    let user;
    let userId;

    if (isMongoConnected()) {
      // Use MongoDB
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ 
          message: 'User already exists with this email' 
        });
      }

      user = new User({ name, email, password });
      await user.save();
      userId = user._id;
    } else {
      // Use in-memory storage
      console.log('📝 Using in-memory database (MongoDB not connected)');
      try {
        user = await InMemoryUser.create({ name, email, password });
        userId = user._id;
      } catch (error) {
        if (error.message.includes('already exists')) {
          return res.status(400).json({ 
            message: 'User already exists with this email' 
          });
        }
        throw error;
      }
    }

    // Generate token
    const token = generateToken(userId);

    // Return user data and token
    res.status(201).json({
      message: 'User created successfully',
      token,
      user: {
        id: userId,
        name: user.name,
        email: user.email,
        isVerified: user.isVerified,
        createdAt: user.createdAt
      }
    });

  } catch (error) {
    console.error('Signup error:', error);
    
    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors 
      });
    }

    res.status(500).json({ 
      message: 'Server error during registration' 
    });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({ 
        message: 'Please provide email and password' 
      });
    }

    let user;
    let isPasswordValid;
    let userId;

    if (isMongoConnected()) {
      // Use MongoDB
      user = await User.findOne({ email }).select('+password');
      if (!user) {
        return res.status(400).json({ 
          message: 'Invalid email or password' 
        });
      }

      isPasswordValid = await user.comparePassword(password);
      if (!isPasswordValid) {
        return res.status(400).json({ 
          message: 'Invalid email or password' 
        });
      }

      user.lastLogin = new Date();
      await user.save();
      userId = user._id;
    } else {
      // Use in-memory storage
      console.log('📝 Using in-memory database (MongoDB not connected)');
      user = await InMemoryUser.findByEmail(email);
      if (!user) {
        return res.status(400).json({ 
          message: 'Invalid email or password' 
        });
      }

      isPasswordValid = await InMemoryUser.comparePassword(user, password);
      if (!isPasswordValid) {
        return res.status(400).json({ 
          message: 'Invalid email or password' 
        });
      }

      user = await InMemoryUser.updateUser(user._id, { lastLogin: new Date() });
      userId = user._id;
    }

    // Generate token
    const token = generateToken(userId);

    // Return user data and token
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: userId,
        name: user.name,
        email: user.email,
        isVerified: user.isVerified,
        lastLogin: user.lastLogin
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      message: 'Server error during login' 
    });
  }
});

// @route   GET /api/auth/me
// @desc    Get current user
// @access  Private
router.get('/me', auth, async (req, res) => {
  try {
    let user;

    if (isMongoConnected()) {
      // Use MongoDB
      user = await User.findById(req.user.userId);
    } else {
      // Use in-memory storage
      user = await InMemoryUser.findById(req.user.userId);
    }

    if (!user) {
      return res.status(404).json({ 
        message: 'User not found' 
      });
    }

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isVerified: user.isVerified,
        lastLogin: user.lastLogin,
        createdAt: user.createdAt
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ 
      message: 'Server error fetching user data' 
    });
  }
});

// @route   POST /api/auth/logout
// @desc    Logout user (client-side token removal)
// @access  Private
router.post('/logout', auth, (req, res) => {
  // Since we're using stateless JWT, logout is handled client-side
  // In a production app, you might want to implement token blacklisting
  res.json({ 
    message: 'Logout successful' 
  });
});

// @route   PUT /api/auth/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', auth, async (req, res) => {
  try {
    const { name } = req.body;
    const userId = req.user.userId;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ 
        message: 'User not found' 
      });
    }

    // Update fields
    if (name) user.name = name;

    await user.save();

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isVerified: user.isVerified
      }
    });

  } catch (error) {
    console.error('Profile update error:', error);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors 
      });
    }

    res.status(500).json({ 
      message: 'Server error updating profile' 
    });
  }
});

// Helper function to check if Google OAuth is available
const isGoogleOAuthAvailable = () => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  
  // Check if credentials exist and are not empty
  if (!clientId || !clientSecret || clientId.trim() === '' || clientSecret.trim() === '') {
    return false;
  }
  
  // Check if credentials have proper Google OAuth format
  const hasValidFormat = 
    clientId.includes('.apps.googleusercontent.com') &&
    clientSecret.startsWith('GOCSPX-');
  
  // Accept any credentials that have the proper Google OAuth format
  return hasValidFormat;
};

// Google OAuth Routes
// @route   GET /api/auth/google
// @desc    Initiate Google OAuth
// @access  Public
router.get('/google', (req, res, next) => {
  // Check if Google OAuth is configured with real credentials
  if (!isGoogleOAuthAvailable()) {
    return res.status(501).json({ 
      message: 'Google OAuth is not configured with real credentials. Please set up Google OAuth in Google Cloud Console and update your .env file.' 
    });
  }
  
  passport.authenticate('google', { 
    scope: ['profile', 'email'] 
  })(req, res, next);
});

// @route   GET /api/auth/google/callback
// @desc    Google OAuth callback
// @access  Public
router.get('/google/callback', (req, res, next) => {
  // Check if Google OAuth is configured
  if (!isGoogleOAuthAvailable()) {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    return res.redirect(`${frontendUrl}/autentication/login?error=google_not_configured`);
  }
  
  passport.authenticate('google', { 
    failureRedirect: `/autentication/login?error=google_auth_failed` 
  })(req, res, next);
}, async (req, res) => {
  try {
    // Generate JWT token for the authenticated user
    const token = generateToken(req.user._id);
    
    // Redirect to frontend with token
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/autentication/google/callback?token=${token}`);
    
  } catch (error) {
    console.error('Google callback error:', error);
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    res.redirect(`${frontendUrl}/autentication/login?error=auth_failed`);
  }
});

module.exports = router;
