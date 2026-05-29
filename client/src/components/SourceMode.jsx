import React, { useState, useEffect } from 'react';

function SourceMode({ onBack, progress }) {
  const [loading, setLoading] = useState(true);
  const [apps, setApps] = useState([]);
  const [selectedApps, setSelectedApps] = useState([]);
  const [destIP, setDestIP] = useState('');
  const [transferring, setTransferring] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    discoverApps();
  }, []);

  const discoverApps = async () => {
    try {
      setLoading(true);
      const result = await window.electronAPI.startDiscovery();

      if (result.success) {
        setApps(result.apps);
      } else {
        setError(result.error || 'Failed to discover apps');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const toggleApp = (appName) => {
    if (selectedApps.includes(appName)) {
      setSelectedApps(selectedApps.filter((a) => a !== appName));
    } else {
      setSelectedApps([...selectedApps, appName]);
    }
  };

  const startTransfer = async () => {
    if (!destIP || selectedApps.length === 0) {
      setError('Please enter destination IP and select apps');
      return;
    }

    try {
      setTransferring(true);
      setError(null);

      const result = await window.electronAPI.networkSourceMode({
        destIP: destIP,
        filePath: 'C:\\transfer.zip',
      });

      if (!result.success) {
        setError(result.error);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setTransferring(false);
    }
  };

  const estimatedSize = selectedApps.length * 2.5;

  return (
    <div className="source-mode">
      <div className="header">
        <button className="back-btn" onClick={onBack}>
          ← Back
        </button>
        <h2>Source PC - Select Applications</h2>
      </div>

      {error && <div className="error-box">{error}</div>}

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
          <p>Discovering installed applications...</p>
        </div>
      ) : (
        <div className="content">
          <div className="config-section">
            <label htmlFor="destIP">Destination PC IP Address:</label>
            <input
              id="destIP"
              type="text"
              value={destIP}
              onChange={(e) => setDestIP(e.target.value)}
              placeholder="e.g., 192.168.1.100"
              disabled={transferring}
            />
            <small>
              Find IP: Open Command Prompt on destination PC and type "ipconfig"
            </small>
          </div>

          <div className="apps-section">
            <h3>Installed Applications ({apps.length})</h3>
            <div className="app-list">
              {apps.map((app) => (
                <label key={app.name} className="app-item">
                  <input
                    type="checkbox"
                    checked={selectedApps.includes(app.name)}
                    onChange={() => toggleApp(app.name)}
                    disabled={transferring}
                  />
                  <div className="app-info">
                    <span className="app-name">{app.name}</span>
                    <span className="app-details">
                      {app.version} • {app.publisher}
                    </span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="summary-section">
            <h3>Transfer Summary</h3>
            <div className="summary-grid">
              <div className="summary-item">
                <span className="label">Selected Apps</span>
                <span className="value">{selectedApps.length}</span>
              </div>
              <div className="summary-item">
                <span className="label">Estimated Size</span>
                <span className="value">{estimatedSize.toFixed(1)} GB</span>
              </div>
              <div className="summary-item">
                <span className="label">Est. Time (100 MB/s)</span>
                <span className="value">
                  {Math.ceil((estimatedSize * 1024) / 100)} min
                </span>
              </div>
            </div>
          </div>

          {transferring && (
            <div className="progress-section">
              <h3>Transfer Progress</h3>
              <div className="progress-bar">
                <div
                  className="progress-fill"
                  style={{ width: `${Math.min(progress, 100)}%` }}
                />
              </div>
              <p>{progress.toFixed(1)}% Complete</p>
            </div>
          )}

          <button
            className="start-btn"
            onClick={startTransfer}
            disabled={
              selectedApps.length === 0 ||
              !destIP ||
              transferring ||
              loading
            }
          >
            {transferring ? 'Transferring...' : 'Start Migration'}
          </button>
        </div>
      )}
    </div>
  );
}

export default SourceMode;
