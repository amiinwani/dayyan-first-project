const bcrypt = require('bcryptjs');

// In-memory user storage for development (when MongoDB is not available)
class InMemoryUserStore {
  constructor() {
    this.users = [];
    this.nextId = 1;
  }

  // Create a new user
  async create(userData) {
    // Check if user already exists
    const existingUser = this.users.find(u => u.email === userData.email);
    if (existingUser) {
      throw new Error('User already exists with this email');
    }

    // Hash password if provided
    let hashedPassword = null;
    if (userData.password) {
      const salt = await bcrypt.genSalt(12);
      hashedPassword = await bcrypt.hash(userData.password, salt);
    }

    // Create user object
    const user = {
      _id: this.nextId++,
      name: userData.name,
      email: userData.email.toLowerCase(),
      password: hashedPassword,
      googleId: userData.googleId || null,
      avatar: userData.avatar || null,
      authProvider: userData.authProvider || 'local',
      isVerified: userData.isVerified || false,
      lastLogin: userData.lastLogin || new Date(),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    this.users.push(user);
    return user;
  }

  // Find user by ID
  async findById(id) {
    return this.users.find(u => u._id == id) || null;
  }

  // Find user by email
  async findByEmail(email) {
    return this.users.find(u => u.email === email.toLowerCase()) || null;
  }

  // Find user by Google ID
  async findByGoogleId(googleId) {
    return this.users.find(u => u.googleId === googleId) || null;
  }

  // Update user
  async updateUser(id, updates) {
    const userIndex = this.users.findIndex(u => u._id == id);
    if (userIndex === -1) return null;
    
    this.users[userIndex] = { 
      ...this.users[userIndex], 
      ...updates, 
      updatedAt: new Date() 
    };
    return this.users[userIndex];
  }

  // Compare password
  async comparePassword(user, candidatePassword) {
    if (!user.password) return false;
    return await bcrypt.compare(candidatePassword, user.password);
  }

  // Get user count
  getUserCount() {
    return this.users.length;
  }

  // Clear all users (for testing)
  clearAll() {
    this.users = [];
    this.nextId = 1;
  }
}

// Export singleton instance
module.exports = new InMemoryUserStore();
