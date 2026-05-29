import React, { useState, useEffect } from 'react';
import './App.css';
import ModeSelector from './components/ModeSelector';
import SourceMode from './components/SourceMode';
import DestMode from './components/DestMode';

function App() {
  const [mode, setMode] = useState(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (window.electronAPI) {
      const unsubscribe = window.electronAPI.onTransferProgress((data) => {
        setProgress(data.percent || 0);
      });

      return () => {
        if (unsubscribe) {
          unsubscribe();
        }
      };
    }
  }, []);

  const handleModeSelect = (selectedMode) => {
    setMode(selectedMode);
  };

  const handleBack = () => {
    setMode(null);
    setProgress(0);
  };

  return (
    <div className="app">
      {!mode ? (
        <ModeSelector onSelectMode={handleModeSelect} />
      ) : mode === 'source' ? (
        <SourceMode onBack={handleBack} progress={progress} />
      ) : (
        <DestMode onBack={handleBack} progress={progress} />
      )}
    </div>
  );
}

export default App;
