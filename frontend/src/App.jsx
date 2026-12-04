import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { AppProvider } from './context/AppContext';
import AppLayout from './components/layout/AppLayout';
import OverviewPage from './pages/OverviewPage';
import LiveMonitoringPage from './pages/LiveMonitoringPage';
import LogsExplorerPage from './pages/LogsExplorerPage';
import IncidentCenterPage from './pages/IncidentCenterPage';
import AiInvestigationPage from './pages/AiInvestigationPage';
import FixCenterPage from './pages/FixCenterPage';
import ValidationCenterPage from './pages/ValidationCenterPage';
import IncidentHistoryPage from './pages/IncidentHistoryPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <ThemeProvider>
      <AppProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<OverviewPage />} />
              <Route path="/monitoring" element={<LiveMonitoringPage />} />
              <Route path="/logs" element={<LogsExplorerPage />} />
              <Route path="/incidents" element={<IncidentCenterPage />} />
              <Route path="/investigation" element={<AiInvestigationPage />} />
              <Route path="/fixes" element={<FixCenterPage />} />
              <Route path="/validation" element={<ValidationCenterPage />} />
              <Route path="/history" element={<IncidentHistoryPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AppProvider>
    </ThemeProvider>
  );
}
