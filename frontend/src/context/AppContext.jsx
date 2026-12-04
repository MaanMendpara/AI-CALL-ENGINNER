import { createContext, useContext, useEffect, useState } from 'react';
import apiClient from '../api/client';

const AppContext = createContext(null);

export const PROJECTS = [
  { id: 'demo-orders-api', name: 'Demo Orders Service (FastAPI)', env: 'local-sandbox' },
  { id: 'host-system', name: 'Host Runtime Monitor (psutil)', env: 'local-host' },
];

export function AppProvider({ children }) {
  const [selectedProject, setSelectedProject] = useState(PROJECTS[0].id);
  const [backendStatus, setBackendStatus] = useState('checking');
  const [geminiConfigured, setGeminiConfigured] = useState(false);

  useEffect(() => {
    const checkHealth = () => {
      apiClient
        .get('/health')
        .then((res) => {
          setBackendStatus(res.data?.status === 'ok' ? 'connected' : 'disconnected');
          setGeminiConfigured(Boolean(res.data?.gemini_configured));
        })
        .catch(() => {
          setBackendStatus('disconnected');
          setGeminiConfigured(false);
        });
    };
    checkHealth();
    const timer = setInterval(checkHealth, 15000);
    return () => clearInterval(timer);
  }, []);

  return (
    <AppContext.Provider
      value={{
        projects: PROJECTS,
        selectedProject,
        setSelectedProject,
        backendStatus,
        setBackendStatus,
        geminiConfigured,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
