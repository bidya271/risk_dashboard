// This is our secure backend proxy function.
// It will run on a server, not in the user's browser.

export default async function handler(req, res) {
    // IMPORTANT: Your secret API key should be stored as an Environment Variable
    // in your hosting provider's (like Vercel) settings, not written here.
    // We use this for local testing.
    const API_KEY = process.env.REACT_APP_RISK_API_KEY || "TNr1lqjk7t2hkabBXKr2R3ywLlseGFFM2oqvqKnC";
  
    // Get the target API endpoint and the request body from the incoming request
    const { targetApi, requestBody } = req.body;
  
    let apiUrl = '';
  
    // Determine which production API to call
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
        return res.status(400).json({ error: 'Invalid target API specified' });
    }
  
    try {
      const apiResponse = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': API_KEY, // The secret key is added here on the server
        },
        body: JSON.stringify(requestBody),
      });
  
      // Check if the API call itself was not successful
      if (!apiResponse.ok) {
        const errorData = await apiResponse.json();
        return res.status(apiResponse.status).json(errorData);
      }
  
      const data = await apiResponse.json();
      
      // Send the successful response back to our React app
      res.status(200).json(data);
  
    } catch (error) {
      console.error('Error in proxy function:', error);
      res.status(500).json({ error: 'An internal server error occurred in the proxy.' });
    }
  }