import React, { useEffect, useState } from 'react';

function DestMode({ onBack, progress }) {
  const [listening, setListening] = useState(false);
  const [receiveProgress, setReceiveProgress] = useState({
    percent: 0,
    receivedMB: 0,
    totalMB: 0,
  });
  const [error, setError] = useState(null);

  useEffect(() => {
    startListening();
  }, []);

  const startListening = async () => {
    try {
      setListening(true);
      const result = await window.electronAPI.networkDestMode();

      if (!result.success) {
        setError(result.error);
        setListening(false);
      }
    } catch (err) {
      setError(err.message);
      setListening(false);
    }
  };

  useEffect(() => {
    if (window.electronAPI) {
      const unsubscribe = window.electronAPI.onTransferProgress((data) => {
        setReceiveProgress(data);
      });

      return () => {
        if (unsubscribe) unsubscribe();
      };
    }
  }, []);

  return (
    <div className="dest-mode">
      <div className="header">
        <button className="back-btn" onClick={onBack}>
          ← Back
        </button>
        <h2>Destination PC - Receiving Data</h2>
      </div>

      {error && <div className="error-box">{error}</div>}

      <div className="content">
        <div className="status-box">
          {listening ? (
            <>
              <div className="status-indicator ready">
                <span className="dot"></span>
                <span>Waiting for Source PC connection...</span>
              </div>
              <p className="status-text">
                Make sure to start the transfer on the Source PC
              </p>
            </>
          ) : (
            <>
              <div className="status-indicator error">
                <span className="dot"></span>
                <span>Connection failed</span>
              </div>
              <button className="retry-btn" onClick={startListening}>
                Retry Connection
              </button>
            </>
          )}
        </div>

        {progress > 0 && (
          <div className="progress-section">
            <h3>Transfer Progress</h3>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${Math.min(progress, 100)}%` }}
              />
            </div>
            <p className="progress-text">{progress.toFixed(1)}% Complete</p>

            <div className="transfer-details">
              <div className="detail-row">
                <span>Received</span>
                <span>
                  {receiveProgress.receivedMB} MB / {receiveProgress.totalMB} MB
                </span>
              </div>
              <div className="detail-row">
                <span>Status</span>
                <span>Receiving...</span>
              </div>
            </div>
          </div>
        )}

        <div className="info-box">
          <h3>ℹ️ Instructions</h3>
          <ol>
            <li>This PC is now listening for incoming transfers</li>
            <li>Note the IP address shown on Source PC</li>
            <li>Keep this window open during transfer</li>
            <li>Transfer will begin automatically when Source PC connects</li>
          </ol>
        </div>
      </div>
    </div>
  );
}

export default DestMode;
