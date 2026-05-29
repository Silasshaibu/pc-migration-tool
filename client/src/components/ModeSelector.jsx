import React from 'react';

function ModeSelector({ onSelectMode }) {
  return (
    <div className="mode-selector">
      <div className="selector-card">
        <h1 className="title">PC Migration Tool</h1>
        <p className="subtitle">
          Transfer software and settings between computers
        </p>

        <div className="mode-buttons">
          <button
            className="mode-btn source-btn"
            onClick={() => onSelectMode('source')}
          >
            <div className="icon">📤</div>
            <h2>This is the SOURCE PC</h2>
            <p>The computer you're migrating FROM (old computer)</p>
          </button>

          <button
            className="mode-btn dest-btn"
            onClick={() => onSelectMode('destination')}
          >
            <div className="icon">📥</div>
            <h2>This is the DESTINATION PC</h2>
            <p>The computer you're migrating TO (new computer)</p>
          </button>
        </div>

        <div className="info-box">
          <h3>⚠️ Important</h3>
          <ul>
            <li>Both computers must be on the same network</li>
            <li>Administrator privileges required</li>
            <li>Ensure adequate storage space on destination</li>
            <li>Do not close this window during transfer</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default ModeSelector;
