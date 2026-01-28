import React, { useState, useEffect } from 'react';
import './DataConnectionsPage.css'; // We'll create this CSS file

// Dummy connection status data - in a real app, this would be fetched from your backend
const initialConnectionStatuses = [
  { 
    id: 'bigquery_main', 
    name: 'Google BigQuery (Main Warehouse)', 
    type: 'Google BigQuery',
    status: 'Connected', // 'Connected', 'Not Connected', 'Error', 'Pending'
    details: 'Project: risk-analytics-prod, Dataset: customer_data_v2',
    lastChecked: new Date().toLocaleString(),
    configurableFields: [ // Example of what could be configured via backend
        { label: 'Target Project ID', value: 'risk-analytics-prod', fieldName: 'projectId' },
        { label: 'Target Dataset ID', value: 'customer_data_v2', fieldName: 'datasetId' }
    ]
  },
  { 
    id: 's3_risk_docs', 
    name: 'AWS S3 (Risk Documents)', 
    type: 'AWS S3',
    status: 'Not Connected', 
    details: 'Bucket: chargebee-risk-docs-external, Region: us-east-1',
    lastChecked: new Date(Date.now() - 3600 * 1000).toLocaleString(), // An hour ago
    configurableFields: [
        { label: 'Target Bucket Name', value: 'chargebee-risk-docs-external', fieldName: 'bucketName' },
    ]
  },
  { 
    id: 'internal_crm_api', 
    name: 'Internal CRM API', 
    type: 'API',
    status: 'Error', 
    details: 'Endpoint: https://api.internalcrm.com/v1 - Timeout during last health check.',
    lastChecked: new Date(Date.now() - 600 * 1000).toLocaleString(), // 10 mins ago
    configurableFields: []
  }
];

function DataConnectionsPage() {
  const [connections, setConnections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [testingConnectionId, setTestingConnectionId] = useState(null);

  useEffect(() => {
    // Simulate fetching connection statuses from the backend
    setIsLoading(true);
    setTimeout(() => {
      setConnections(initialConnectionStatuses);
      setIsLoading(false);
    }, 700);
  }, []);

  const handleTestConnection = (connectionId) => {
    setTestingConnectionId(connectionId);
    console.log(`Requesting backend to test connection for: ${connectionId}`);
    // Simulate API call to backend to test the connection
    setTimeout(() => {
      // Simulate response from backend
      setConnections(prevConnections => 
        prevConnections.map(conn => 
          conn.id === connectionId 
            ? { ...conn, status: Math.random() > 0.3 ? 'Connected' : 'Error', lastChecked: new Date().toLocaleString(), details: conn.status === 'Error' ? `${conn.details.split('-')[0].trim()} - Test failed.` : `${conn.details.split('-')[0].trim()} - Test successful.` } 
            : conn
        )
      );
      setTestingConnectionId(null);
      alert(`Connection test for ${connectionId} simulated. Status updated.`);
    }, 2000);
  };

  const getStatusClass = (status) => {
    if (!status) return '';
    switch (status.toLowerCase()) {
        case 'connected': return 'status-connected';
        case 'not connected': return 'status-not-connected';
        case 'error': return 'status-error';
        case 'pending': return 'status-pending';
        default: return '';
    }
  };

  if (isLoading) {
    return <div className="loading-message">Loading data connection statuses...</div>;
  }

  return (
    <div className="data-connections-page">
      <div className="page-header-alt">
        <h2>Data Connections Status</h2>
        <p className="page-description">
          View the status of integrated data sources and manage configurations (via backend).
        </p>
      </div>

      <div className="connections-list">
        {connections.map(conn => (
          <div key={conn.id} className="connection-card card">
            <div className="connection-header">
              <h3 className="connection-name">{conn.name}</h3>
              <span className={`connection-status-badge ${getStatusClass(conn.status)}`}>
                {conn.status}
              </span>
            </div>
            <p className="connection-type"><strong>Type:</strong> {conn.type}</p>
            <div className="connection-details">
              <strong>Details:</strong>
              <p>{conn.details || 'No details available.'}</p>
            </div>
            <p className="connection-last-checked">
              <strong>Last Checked:</strong> {conn.lastChecked}
            </p>
            <div className="connection-actions">
              <button 
                onClick={() => handleTestConnection(conn.id)} 
                className="action-button test-button"
                disabled={testingConnectionId === conn.id}
              >
                {testingConnectionId === conn.id ? 'Testing...' : 'Test Connection'}
              </button>
              {/* Future: Configure button could lead to a modal or separate page
              if (conn.configurableFields && conn.configurableFields.length > 0) {
                <button className="action-button configure-button">Configure</button>
              } 
              */}
            </div>
          </div>
        ))}
        {connections.length === 0 && !isLoading && (
            <p>No data connections configured or reported by the backend.</p>
        )}
      </div>
    </div>
  );
}

export default DataConnectionsPage;