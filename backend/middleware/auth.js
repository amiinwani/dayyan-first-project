const jwt = require('jsonwebtoken');
const User = require('../models/User');
const InMemoryUser = require('../models/InMemoryUser');

// Check if MongoDB is connected
const isMongoConnected = () => {
  const mongoose = require('mongoose');
  return mongoose.connection.readyState === 1;
};

const auth = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header('Authorization');
    
    if (!authHeader) {
      return res.status(401).json({ 
        message: 'No token provided, authorization denied' 
      });
    }

    // Check if token starts with 'Bearer '
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        message: 'Invalid token format, authorization denied' 
      });
    }

    // Extract token
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    if (!token) {
      return res.status(401).json({ 
        message: 'No token provided, authorization denied' 
      });
    }

    try {
      // Verify token
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
      
      // Check if user still exists
      let user;
      if (isMongoConnected()) {
        user = await User.findById(decoded.userId);
      } else {
        user = await InMemoryUser.findById(decoded.userId);
      }
      
      if (!user) {
        return res.status(401).json({ 
          message: 'User not found, authorization denied' 
        });
      }

      // Add user info to request object
      req.user = {
        _id: user._id,
        userId: decoded.userId,
        name: user.name,
        email: user.email
      };

      next();
    } catch (jwtError) {
      console.error('JWT verification error:', jwtError.message);
      
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({ 
          message: 'Token expired, please login again' 
        });
      } else if (jwtError.name === 'JsonWebTokenError') {
        return res.status(401).json({ 
          message: 'Invalid token, authorization denied' 
        });
      }
      
      return res.status(401).json({ 
        message: 'Token verification failed' 
      });
    }

  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ 
      message: 'Server error in authentication' 
    });
  }
};

module.exports = auth;
