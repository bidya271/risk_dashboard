const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const port = 53755; // Runs on a different port than your React app

// More explicit CORS configuration for port 3003
app.use(cors({
  origin: ['http://localhost:3003', 'http://localhost:3000','http://localhost:3001'], // Support both ports
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
})); 

app.use(express.json()); // Allows the server to understand JSON request bodies

// YOUR SECRET API KEY - Stored only here on the server
const RISK_API_KEY = 'TNr1lqjk7t2hkabBXKr2R3ywLlseGFFM2oqvqKnC';

// Add logging middleware to see incoming requests
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`, req.body);
  next();
});

// A single endpoint to handle all our API proxying needs
app.post('/api/proxy', async (req, res) => {
  const { targetApi, requestBody } = req.body;
  let apiUrl = '';

  console.log(`[Proxy Server] Received request for: ${targetApi}`, requestBody);

  switch (targetApi) {
    case 'do-assessment':
      apiUrl = 'https://sqmxnluodd.execute-api.us-east-1.amazonaws.com/v1/do-risk-assessment';
      break;
    case 'get-assessment':
      apiUrl = 'https://sqmxnluodd.execute-api.us-east-1.amazonaws.com/v1/get-risk-assessment';
      break;
    case 'manual-update':
      apiUrl = 'https://sqmxnluodd.execute-api.us-east-1.amazonaws.com/v1/manual-qualification-update';
      break;
    default:
      console.error(`[Proxy Server] Invalid target API: ${targetApi}`);
      return res.status(400).json({ error: 'Invalid target API specified' });
  }

  console.log(`[Proxy Server] Forwarding request to: ${apiUrl}`);
  try {
    const apiResponse = await axios.post(apiUrl, requestBody, {
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': RISK_API_KEY, // The key is added securely here
      }
    });
    console.log(`[Proxy Server] Success response from ${targetApi}`);
    res.status(apiResponse.status).json(apiResponse.data);
  } catch (error) {
    const status = error.response ? error.response.status : 500;
    const data = error.response ? error.response.data : { message: 'The proxy could not connect to the target API.' };
    console.error(`[Proxy Server] Error: Status ${status}`, data);
    res.status(status).json(data);
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Proxy server is running' });
});

app.listen(port, () => {
  console.log(`✅ Secure proxy server is running on http://localhost:${port}`);
});