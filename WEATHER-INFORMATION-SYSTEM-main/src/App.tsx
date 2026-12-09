/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { WeatherSystemProvider, useWeatherSystem } from './context/WeatherSystemContext';
import { Header } from './components/Header';
import { LoginPage } from './components/LoginPage';
import { StationMaintenanceView } from './components/StationMaintenanceView';
import { WeatherStationEdgeView } from './components/WeatherStationEdgeView';
import { DataManagementArchiveView } from './components/DataManagementArchiveView';
import { SystemAdminView } from './components/SystemAdminView';

const SystemContent: React.FC = () => {
  const { activeTab } = useWeatherSystem();

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      {activeTab === 'station_maintenance' && <StationMaintenanceView />}
      {activeTab === 'weather_station_edge' && <WeatherStationEdgeView />}
      {activeTab === 'data_management_archive' && <DataManagementArchiveView />}
      {activeTab === 'system_admin' && <SystemAdminView />}
    </main>
  );
};

const AppShell: React.FC = () => {
  const { isAuthenticated } = useWeatherSystem();

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      <Header />
      <div className="flex-1">
        <SystemContent />
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-5 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            India Weather Information System &middot; Meteorological Station Operations Console
          </div>
          <div className="flex items-center gap-4 text-slate-400 font-mono text-[11px]">
            <span>Wind cutoff: 75 km/h</span>
            <span>Satellite: INSAT-3DR</span>
            <span>Live feed: Open-Meteo</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <WeatherSystemProvider>
      <AppShell />
    </WeatherSystemProvider>
  );
}
