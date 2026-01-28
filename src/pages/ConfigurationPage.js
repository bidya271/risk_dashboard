import React, { useState, useEffect } from 'react';
import './ConfigurationPage.css';

// Initial dummy settings - in a real app, these would be fetched from a backend
const initialSettings = {
  reservePercentages: {
    lowRisk: 7, // Default Low Risk Percentage
    mediumRisk: 12, // Default Medium Risk Percentage
    highRisk: 20, // Default High Risk Percentage
  },
  // Example for TPV-tiered structure if you chose Interpretation 2 previously
  // This is more complex to UI-manage, so we'll stick to simple percentages for now
  // but you could expand the form to handle this.
  // lowRiskTiers: [
  //   { tpvMax: 10000, percent: 5 },
  //   { tpvMax: 50000, percent: 7 },
  //   { tpvMax: Infinity, percent: 10 },
  // ],
  notificationThresholds: {
    tpvSpikePercent: 50, // High-Risk TPV Spike Alert (%)
    reserveChangePercent: 20, // Significant Reserve Change Alert (%)
  },
};

function ConfigurationPage() {
  const [settings, setSettings] = useState(initialSettings);
  const [isLoading, setIsLoading] = useState(true); // Simulate loading
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');


  // Simulate fetching settings on component mount
  useEffect(() => {
    setIsLoading(true);
    setTimeout(() => { // Simulate API call
      // In a real app, you'd fetch these from your backend
      // For now, we just use the initialSettings
      setSettings(initialSettings);
      setIsLoading(false);
    }, 500);
  }, []);

  const handleInputChange = (category, field, value) => {
    // Ensure value is a number if it's expected to be
    const numericValue = (field === 'lowRisk' || field === 'mediumRisk' || field === 'highRisk' || field === 'tpvSpikePercent' || field === 'reserveChangePercent')
                       ? parseFloat(value) || 0 // Default to 0 if parse fails
                       : value;

    setSettings(prevSettings => ({
      ...prevSettings,
      [category]: {
        ...prevSettings[category],
        [field]: numericValue,
      },
    }));
    setSaveMessage(''); // Clear previous save message on change
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveMessage('');
    // Dummy save action
    console.log("Saving settings:", settings);
    setTimeout(() => { // Simulate API call
      setIsSaving(false);
      setSaveMessage('Configuration saved successfully!');
      // Optionally, clear message after few seconds
      setTimeout(() => setSaveMessage(''), 3000);
    }, 1000);
    // In a real app, you would make an API call here to save the settings.
  };

  if (isLoading) {
    return <div className="loading-message">Loading configuration...</div>;
  }

  return (
    <div className="configuration-page">
      <div className="page-header-alt">
        <h2>System Configuration</h2>
      </div>

      <form onSubmit={handleSubmit} className="config-form card">
        {/* Section 1: Reserve Percentage Rules */}
        <section className="config-section">
          <h3>Reserve Percentage Rules</h3>
          <p className="section-description">
            Define the standard rolling reserve percentages based on merchant risk tags.
          </p>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="lowRisk">Low Risk Tag Percentage (%):</label>
              <input
                type="number"
                id="lowRisk"
                min="0" max="100" step="0.1"
                value={settings.reservePercentages.lowRisk}
                onChange={(e) => handleInputChange('reservePercentages', 'lowRisk', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="mediumRisk">Medium Risk Tag Percentage (%):</label>
              <input
                type="number"
                id="mediumRisk"
                min="0" max="100" step="0.1"
                value={settings.reservePercentages.mediumRisk}
                onChange={(e) => handleInputChange('reservePercentages', 'mediumRisk', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="highRisk">High Risk Tag Percentage (%):</label>
              <input
                type="number"
                id="highRisk"
                min="0" max="100" step="0.1"
                value={settings.reservePercentages.highRisk}
                onChange={(e) => handleInputChange('reservePercentages', 'highRisk', e.target.value)}
                required
              />
            </div>
          </div>
          {/* Placeholder for more complex TPV-tiered rules if needed in future:
            <p><em>Advanced: TPV-tiered percentages can be configured via a separate interface or JSON input (future enhancement).</em></p>
          */}
        </section>

        {/* Section 2: Notification Thresholds */}
        <section className="config-section">
          <h3>Notification Thresholds</h3>
          <p className="section-description">
            Set percentage changes that trigger alerts for the risk team.
          </p>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="tpvSpikePercent">High-Risk TPV Spike Alert (% change):</label>
              <input
                type="number"
                id="tpvSpikePercent"
                min="0" max="1000" step="1" // Allow larger % for spikes
                value={settings.notificationThresholds.tpvSpikePercent}
                onChange={(e) => handleInputChange('notificationThresholds', 'tpvSpikePercent', e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="reserveChangePercent">Significant Reserve Change Alert (% change):</label>
              <input
                type="number"
                id="reserveChangePercent"
                min="0" max="100" step="1"
                value={settings.notificationThresholds.reserveChangePercent}
                onChange={(e) => handleInputChange('notificationThresholds', 'reserveChangePercent', e.target.value)}
                required
              />
            </div>
          </div>
        </section>

        <div className="form-actions">
          <button type="submit" className="save-button" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save Configuration'}
          </button>
          {saveMessage && <span className={`save-message ${saveMessage.includes('successfully') ? 'success' : 'error'}`}>{saveMessage}</span>}
        </div>
      </form>
    </div>
  );
}

export default ConfigurationPage;