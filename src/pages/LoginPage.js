import React, { useState } from 'react';
import './LoginPage.css'; // We'll create this CSS file next

function LoginPage({ onLoginSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    setError('');

    // Dummy validation/login logic
    if (username === 'admin' && password === 'password') {
      if(onLoginSuccess) {
        onLoginSuccess(); // This will be connected to App.js for navigation
      }
    } else if (!username || !password) {
      setError('Please enter both username and password.');
    } else {
      setError('Invalid credentials. Try "admin" and "password".');
    }
  };

  return (
    <div className="login-page-container">
      <div className="login-form-container">
        <h2>Risk Management Tool</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">Username</label>
            <input
              type="text"
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          {error && <p className="error-message">{error}</p>}
          <button type="submit" className="login-button">
            Login
          </button>
        </form>
        <p className="forgot-password-link">(Forgot Password?)</p>
      </div>
    </div>
  );
}

export default LoginPage;