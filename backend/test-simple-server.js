const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 5001; // Use different port to avoid conflicts

// Basic middleware
app.use(cors({
  origin: '*',
  credentials: true
}));
app.use(express.json());

// Basic route
app.get('/', (req, res) => {
  res.json({ 
    message: 'Simple server is running!', 
    timestamp: new Date().toISOString() 
  });
});

app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Simple server health check',
    timestamp: new Date().toISOString() 
  });
});

// Basic auth test endpoint
app.post('/test-auth', (req, res) => {
  res.json({
    message: 'Auth endpoint working',
    received: req.body
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Simple test server running on http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});

module.exports = app;
