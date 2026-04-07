import { useState } from 'react';
import './App.css';

function App() {
  const [apiKey, setApiKey] = useState('kJG5I3El.89s0X79SAqjm2+9D2w614Hf4SiShwOagYto=');
  const [targetId, setTargetId] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [activeStep, setActiveStep] = useState(0); // 0: connect, 1: get id, 2: put, 3: post

  const [step1State, setStep1State] = useState({ status: 'pending', data: null, error: null });
  const [step2State, setStep2State] = useState({ status: 'pending', data: null, error: null });
  const [step3State, setStep3State] = useState({ status: 'pending', data: null, error: null });

  const handleConnect = (e) => {
    e.preventDefault();
    if (apiKey) {
      setIsConnected(true);
      setActiveStep(1);
    }
  };

  const getHeaders = () => {
    return {
      'Content-Type': 'application/json',
      // Common pattern: use Authentication header
      'Authorization': `Bearer ${apiKey}`,
      // Or 'x-api-key' if it uses a custom header style
      'x-api-key': apiKey
    };
  };

  // Step 1: GET Terminal ID
  const runStep1 = async () => {
    setStep1State({ status: 'running', data: null, error: null });
    try {
      // NOTE: Using Vite proxy '/api' maps to 'https://192.168.99.97:8443'
      const response = await fetch('/api/terminals', {
        method: 'GET',
        headers: getHeaders()
      });
      
      let data = null;
      try {
        data = await response.json();
      } catch (e) {
        // Fallback for non-JSON response from wrong endpoint
      }
      
      if (!response.ok) throw new Error(data?.message || `Failed to fetch terminal data (HTTP ${response.status})`);
      
      setStep1State({ status: 'success', data, error: null });
      setActiveStep(2);
      
      // Attempt to auto-extract the first device's ID if list
      if (Array.isArray(data) && data.length > 0 && data[0].id) {
        setTargetId(data[0].id);
      } else if (data && data.id) {
        setTargetId(data.id);
      }
    } catch (err) {
      setStep1State({ status: 'error', data: null, error: err.message });
    }
  };

  // Step 2: PUT Edit Config Terminal Screens
  const runStep2 = async () => {
    setStep2State({ status: 'running', data: null, error: null });
    try {
      // Typically, you update a specific terminal by its ID
      const endpoint = targetId ? `/api/terminals/${targetId}` : '/api/terminals';
      
      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({
          // Mock data structure: replace this with real schema required by ThinManager
          screens: {
             resolution: "1920x1080",
             colorDepth: 32
          }
        })
      });
      
      let data = null;
      try { data = await response.json(); } catch (e) {} // PUT may not have a body
      
      if (!response.ok) throw new Error(data?.message || `Failed to update configuration (HTTP ${response.status})`);
      
      setStep2State({ status: 'success', data: data || { result: "Configuration updated successfully." }, error: null });
      setActiveStep(3);
    } catch (err) {
      setStep2State({ status: 'error', data: null, error: err.message });
    }
  };

  // Step 3: POST CMD Restart Terminal
  const runStep3 = async () => {
    setStep3State({ status: 'running', data: null, error: null });
    try {
      const endpoint = targetId ? `/api/terminals/${targetId}/restart` : '/api/restart'; // Common patterns
      
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
          command: "restart"
        })
      });
      
      let data = null;
      try { data = await response.json(); } catch (e) {}
      
      if (!response.ok) throw new Error(data?.message || `Failed to restart terminal (HTTP ${response.status})`);
      
      setStep3State({ status: 'success', data: data || { result: "Terminal is restarting." }, error: null });
      setActiveStep(4); // Done
    } catch (err) {
      setStep3State({ status: 'error', data: null, error: err.message });
    }
  };

  return (
    <div className="app-container">
      <div className="brand">
        <h1 className="title">ThinManager</h1>
        <p className="subtitle">API Integration Interface</p>
      </div>

      {!isConnected ? (
        <form className="glass-panel" onSubmit={handleConnect}>
          <div className="form-group">
            <label>API Key / Token</label>
            <input 
              type="text" 
              className="input-field" 
              value={apiKey} 
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Enter your API Key"
              required 
            />
          </div>
          <div className="form-group">
            <label>Demo License</label>
            <input 
              type="text" 
              className="input-field" 
              value="CC62-E4C4-09E4-3D08" 
              disabled
            />
          </div>
          <button type="submit" className="btn">
            Connect & Authenticate
          </button>
        </form>
      ) : (
        <div className="steps-dashboard">
          {/* Step 1 */}
          <div className={`step-card ${activeStep === 1 ? 'active' : ''} ${step1State.status === 'success' ? 'success' : ''}`}>
            <div className="step-header">
              <h3 className="step-title">
                <span className="step-badge">1</span>
                Get Terminal ID
              </h3>
              <span className={`status-indicator ${step1State.status}`}>{step1State.status.toUpperCase()}</span>
            </div>
            
            <p className="subtitle" style={{marginBottom: '1rem'}}>Execute a GET request to retrieve a list of terminals.</p>
            
            <button 
              className="btn" 
              onClick={runStep1} 
              disabled={step1State.status === 'running'}
            >
              {step1State.status === 'running' ? <div className="spinner"></div> : 'GET /api/terminals'}
            </button>

            {step1State.error && <div className="error-message">{step1State.error}</div>}
            
            {step1State.status === 'success' && (
              <div style={{marginTop: '1rem'}}>
                <label>Target Terminal ID</label>
                <div className="form-group" style={{marginTop: '0.5rem', marginBottom: '0'}}>
                  <input 
                    type="text" 
                    className="input-field" 
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    placeholder="e.g. 1, term-123"
                  />
                  <small style={{color: '#a78bfa', display: 'block', marginTop: '4px'}}>
                    You can inspect the network tab or edit this ID directly to update / restart a specific terminal.
                  </small>
                </div>
              </div>
            )}
          </div>

          {/* Step 2 */}
          <div className={`step-card ${activeStep === 2 ? 'active' : ''} ${step2State.status === 'success' ? 'success' : ''}`}>
             <div className="step-header">
              <h3 className="step-title">
                <span className="step-badge">2</span>
                Edit Terminal Screens Config
              </h3>
              <span className={`status-indicator ${step2State.status}`}>{step2State.status.toUpperCase()}</span>
            </div>
            
            <p className="subtitle" style={{marginBottom: '1rem'}}>Execute a PUT request to update the terminal's screen configurations.</p>
            
            <button 
              className={`btn ${activeStep < 2 ? 'btn-secondary' : ''}`}
              onClick={runStep2} 
              disabled={step2State.status === 'running' || activeStep < 2}
            >
              {step2State.status === 'running' ? <div className="spinner"></div> : 'PUT /api/terminals/{id}'}
            </button>

            {step2State.error && <div className="error-message">{step2State.error}</div>}
            {step2State.data && <pre className="code-block" style={{marginTop: '1rem'}}>{JSON.stringify(step2State.data, null, 2)}</pre>}
          </div>

          {/* Step 3 */}
          <div className={`step-card ${activeStep === 3 ? 'active' : ''} ${step3State.status === 'success' ? 'success' : ''}`}>
            <div className="step-header">
              <h3 className="step-title">
                <span className="step-badge">3</span>
                Restart Terminal
              </h3>
              <span className={`status-indicator ${step3State.status}`}>{step3State.status.toUpperCase()}</span>
            </div>
            
            <p className="subtitle" style={{marginBottom: '1rem'}}>Execute a POST request to restart the terminal and apply the changes.</p>
            
            <button 
              className={`btn ${activeStep < 3 ? 'btn-secondary' : ''}`}
              onClick={runStep3} 
              disabled={step3State.status === 'running' || activeStep < 3}
              style={activeStep === 3 ? {backgroundColor: '#ef4444'} : {}}
            >
              {step3State.status === 'running' ? <div className="spinner"></div> : 'POST /api/terminals/{id}/restart'}
            </button>

            {step3State.error && <div className="error-message">{step3State.error}</div>}
            {step3State.data && <pre className="code-block" style={{marginTop: '1rem'}}>{JSON.stringify(step3State.data, null, 2)}</pre>}
          </div>

          <button className="btn btn-secondary" onClick={() => {
             setIsConnected(false);
             setActiveStep(0);
             setStep1State({ status: 'pending', data: null, error: null });
             setStep2State({ status: 'pending', data: null, error: null });
             setStep3State({ status: 'pending', data: null, error: null });
          }} style={{marginTop: '1rem'}}>
            Back to Configuration Profile
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
