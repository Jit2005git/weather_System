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

      {/* Informative Meteorological Architectural Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>
              Wilderness Weather Station Architecture &bull; Tri-System Specification &amp; Fleet Administration
            </span>
          </div>
          <div className="flex items-center gap-4 text-slate-400 font-mono text-[11px]">
            <span>Dynamic Reconfiguration: Enabled</span>
            <span>High-Wind Protective Cutoff: 75 km/h</span>
            <span>Satellite Comms: Active</span>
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
