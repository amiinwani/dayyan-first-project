const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require('../models/User');
const InMemoryUser = require('../models/InMemoryUser');

// Check if MongoDB is connected
const isMongoConnected = () => {
  const mongoose = require('mongoose');
  return mongoose.connection.readyState === 1;
};

// Only configure Google OAuth if credentials are provided and not empty
const hasValidGoogleCreds = process.env.GOOGLE_CLIENT_ID && 
                           process.env.GOOGLE_CLIENT_SECRET && 
                           process.env.GOOGLE_CLIENT_ID.trim() !== '' && 
                           process.env.GOOGLE_CLIENT_SECRET.trim() !== '' &&
                           process.env.GOOGLE_CLIENT_ID.includes('.apps.googleusercontent.com') &&
                           process.env.GOOGLE_CLIENT_SECRET.startsWith('GOCSPX-');

if (hasValidGoogleCreds) {
  console.log('✅ Google OAuth credentials found - Configuring Google OAuth...');
  
  // Google OAuth Strategy
  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL || '/api/auth/google/callback'
  }, async (accessToken, refreshToken, profile, done) => {
  try {
    console.log('🔍 Google OAuth callback received for user:', profile.displayName, profile.emails[0].value);
    
    let user;
    const email = profile.emails[0].value;
    const googleId = profile.id;
    
    if (isMongoConnected()) {
      console.log('📀 Using MongoDB for Google OAuth');
      
      // Check if user already exists with this Google ID
      user = await User.findOne({ googleId });
      
      if (user) {
        console.log('✅ Found existing user with Google ID');
        user.lastLogin = new Date();
        await user.save();
        return done(null, user);
      }

      // Check if user exists with same email (to link accounts)
      user = await User.findOne({ email });
      
      if (user) {
        console.log('🔗 Linking Google account to existing email user');
        user.googleId = googleId;
        user.authProvider = 'google';
        user.isVerified = true;
        user.avatar = profile.photos[0]?.value;
        user.lastLogin = new Date();
        await user.save();
        return done(null, user);
      }

      // Create new user
      console.log('➕ Creating new MongoDB user from Google');
      user = new User({
        googleId,
        name: profile.displayName,
        email,
        avatar: profile.photos[0]?.value,
        authProvider: 'google',
        isVerified: true,
        lastLogin: new Date()
      });

      await user.save();
      
    } else {
      console.log('💾 Using in-memory storage for Google OAuth');
      
      // Check if user already exists with this Google ID
      user = await InMemoryUser.findByGoogleId(googleId);
      
      if (user) {
        console.log('✅ Found existing in-memory user with Google ID');
        user = await InMemoryUser.updateUser(user._id, { lastLogin: new Date() });
        return done(null, user);
      }

      // Check if user exists with same email (to link accounts)
      user = await InMemoryUser.findByEmail(email);
      
      if (user) {
        console.log('🔗 Linking Google account to existing email user in memory');
        user = await InMemoryUser.updateUser(user._id, {
          googleId,
          authProvider: 'google',
          isVerified: true,
          avatar: profile.photos[0]?.value,
          lastLogin: new Date()
        });
        return done(null, user);
      }

      // Create new user
      console.log('➕ Creating new in-memory user from Google');
      user = await InMemoryUser.create({
        googleId,
        name: profile.displayName,
        email,
        avatar: profile.photos[0]?.value,
        authProvider: 'google',
        isVerified: true,
        lastLogin: new Date()
      });
    }
    
    console.log('✅ Google OAuth successful for user:', user.email);
    done(null, user);
    
  } catch (error) {
    console.error('❌ Google OAuth error:', error);
    done(error, null);
  }
}));

} else {
  console.log('❌ Google OAuth credentials not found or invalid format. Google authentication will be disabled.');
  console.log('Expected format:');
  console.log('  GOOGLE_CLIENT_ID: *.apps.googleusercontent.com');
  console.log('  GOOGLE_CLIENT_SECRET: GOCSPX-*');
  console.log('Debug - Raw values:');
  console.log('  GOOGLE_CLIENT_ID:', process.env.GOOGLE_CLIENT_ID);
  console.log('  GOOGLE_CLIENT_SECRET:', process.env.GOOGLE_CLIENT_SECRET);
  console.log('Debug - Validation checks:');
  console.log('  CLIENT_ID exists:', !!process.env.GOOGLE_CLIENT_ID);
  console.log('  CLIENT_SECRET exists:', !!process.env.GOOGLE_CLIENT_SECRET);
  console.log('  CLIENT_ID not empty:', process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID.trim() !== '');
  console.log('  CLIENT_SECRET not empty:', process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_CLIENT_SECRET.trim() !== '');
  console.log('  CLIENT_ID has correct domain:', process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_ID.includes('.apps.googleusercontent.com'));
  console.log('  CLIENT_SECRET has correct prefix:', process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_CLIENT_SECRET.startsWith('GOCSPX-'));
}

// Serialize user for session
passport.serializeUser((user, done) => {
  done(null, user._id);
});

// Deserialize user from session
passport.deserializeUser(async (id, done) => {
  try {
    let user;
    if (isMongoConnected()) {
      user = await User.findById(id);
    } else {
      user = await InMemoryUser.findById(id);
    }
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

module.exports = passport;
