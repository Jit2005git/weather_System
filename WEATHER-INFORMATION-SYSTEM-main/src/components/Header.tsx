import React, { useState, useRef, useEffect } from 'react';
import {
  Radio,
  Satellite,
  Database,
  Wrench,
  Activity,
  AlertTriangle,
  X,
  CheckCircle2,
  AlertOctagon,
  Info,
  Shield,
  LogOut,
  ChevronDown,
  User,
  ExternalLink,
  Sun,
  Moon,
  Server,
  MapPin
} from 'lucide-react';
import { useWeatherSystem } from '../context/WeatherSystemContext';
import { SYSTEM_USERS } from '../data/users';
import { ActiveSystemTab, UserRole } from '../types/weather';
import { IndiaStationPickerModal } from './IndiaStationPickerModal';

export const Header: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    selectedStation,
    stations,
    systemNotification,
    clearNotification,
    satellitePassActive,
    isBackendConnected,
    currentUser,
    logout,
    switchUserRole,
    theme,
    toggleTheme
  } = useWeatherSystem();

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isStationPickerOpen, setIsStationPickerOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsProfileMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fleet alert counts
  const totalActiveFaults = stations.reduce(
    (acc, s) => acc + s.faults.filter((f) => !f.resolved).length,
    0
  );

  const tabs: { id: ActiveSystemTab; label: string; icon: React.FC<{ className?: string }>; badge?: string }[] = [
    {
      id: 'station_maintenance',
      label: 'Station Maintenance',
      icon: Satellite,
      badge: totalActiveFaults > 0 ? `${totalActiveFaults}` : undefined
    },
    {
      id: 'weather_station_edge',
      label: 'Weather Station',
      icon: Radio
    },
    {
      id: 'data_management_archive',
      label: 'Data Archive',
      icon: Database
    },
    {
      id: 'system_admin',
      label: 'Administration',
      icon: Shield
    }
  ];

  return (
    <header className="border-b border-slate-800 bg-slate-900 sticky top-0 z-50">
      {/* Top Status & Station Network Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="font-bold text-white tracking-tight text-sm">
            WIS
          </span>
          <span className="text-slate-500">/</span>
          <span className="font-medium text-slate-200 text-xs">
            India Weather Information System
          </span>
          <span className="hidden sm:inline text-slate-500">&middot;</span>
          <span className="hidden sm:inline text-slate-400">
            IMD &amp; INSAT Telemetry
          </span>
        </div>

        <div className="flex items-center gap-4 text-[11px] font-mono">
          <div className="flex items-center gap-1.5 text-slate-300">
            <Satellite className="w-3.5 h-3.5 text-cyan-400" />
            <span>INSAT-3DR: <strong className="text-emerald-400">Online</strong></span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-slate-300">
            <Radio className="w-3.5 h-3.5 text-slate-400" />
            <span>Stations: <strong className="text-white">{stations.length}</strong></span>
          </div>

          <div className="hidden lg:flex items-center gap-1.5 text-slate-300">
            <Server className={`w-3.5 h-3.5 ${isBackendConnected ? 'text-emerald-400' : 'text-cyan-400'}`} />
            <span>{isBackendConnected ? 'Java API (:8080)' : 'Cloud + Open-Meteo'}</span>
          </div>

          <div className="flex items-center gap-1.5">
            {totalActiveFaults > 0 ? (
              <span className="flex items-center gap-1 text-rose-400 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" /> {totalActiveFaults} Alerts
              </span>
            ) : (
              <span className="flex items-center gap-1 text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" /> Nominal
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Navigation Tabs & Account Controls */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row md:items-center justify-between gap-2">
        <nav className="flex flex-wrap items-center gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                id={`nav-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-3 text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer border-b-2 ${
                  isActive
                    ? 'border-cyan-500 text-cyan-400'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Section: Theme Toggle, Station Breadcrumb & User Menu */}
        <div className="flex items-center gap-2.5 self-start md:self-auto">
          {/* Theme Bright / Dark Mode Switcher */}
          <button
            id="theme-toggle-btn"
            type="button"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Switch to Bright Mode' : 'Switch to Dark Mode'}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium cursor-pointer transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span className="hidden sm:inline text-slate-300 text-[11px]">Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-slate-600" />
                <span className="hidden sm:inline text-slate-700 text-[11px]">Dark</span>
              </>
            )}
          </button>

          {/* Clickable India Station Selector Breadcrumb */}
          <button
            id="open-india-station-picker-btn"
            type="button"
            onClick={() => setIsStationPickerOpen(true)}
            className="flex items-center gap-2 text-xs bg-slate-900 hover:bg-slate-800 px-3 py-1.5 rounded-lg border border-cyan-500/40 cursor-pointer transition-colors"
            title="Select any weather station in India"
          >
            <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="font-mono font-bold text-white truncate max-w-[140px]">
              {selectedStation.name}
            </span>
            <span className="text-[10px] text-cyan-300 font-semibold hidden sm:inline">
              Change
            </span>
          </button>

          {/* User Account & Quick-Switch Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              id="user-profile-menu-button"
              type="button"
              onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-left cursor-pointer transition-colors"
            >
              <div className="w-7 h-7 rounded-lg bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center font-bold text-cyan-400 text-xs font-mono">
                {currentUser?.avatarInitials || 'NW'}
              </div>
              <div className="hidden sm:block">
                <div className="font-bold text-white leading-tight">
                  {currentUser?.roleLabel || 'Operational Role'}
                </div>
                <div className="text-[10px] text-cyan-400 font-mono">
                  {currentUser?.email || 'Authorized'}
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {/* Dropdown Menu */}
            {isProfileMenuOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-50 p-2 text-xs space-y-2 animate-in fade-in zoom-in-95 duration-100">
                <div className="p-2.5 bg-slate-950 rounded-lg border border-slate-800/80">
                  <div className="font-bold text-white">{currentUser?.roleLabel}</div>
                  <div className="text-[11px] font-mono text-cyan-400">{currentUser?.email}</div>
                  <div className="text-[10px] text-slate-400 mt-1">{currentUser?.title}</div>
                  <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                    Clearance: {currentUser?.clearanceLevel}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-400 px-2 pt-1">
                    Switch Active Role:
                  </div>
                  {SYSTEM_USERS.map((user) => (
                    <button
                      key={user.id}
                      onClick={() => {
                        switchUserRole(user.role, user.email);
                        setIsProfileMenuOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-md flex items-center justify-between text-xs transition-colors cursor-pointer ${
                        currentUser?.id === user.id
                          ? 'bg-cyan-500/20 text-cyan-300 font-semibold'
                          : 'hover:bg-slate-800 text-slate-300'
                      }`}
                    >
                      <span>{user.roleLabel}</span>
                      <span className="text-[10px] text-slate-500 font-mono">
                        {user.email.split('@')[0]}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="pt-2 border-t border-slate-800">
                  <button
                    id="logout-btn"
                    onClick={() => {
                      logout();
                      setIsProfileMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-2 rounded-md hover:bg-rose-500/10 text-rose-400 flex items-center gap-2 cursor-pointer transition-colors font-medium"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out to Login Page</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Floating System Notification Toast Banner */}
      {systemNotification && (
        <div className="bg-slate-900 border-t border-b border-cyan-500/40 px-4 py-2">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              {systemNotification.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
              {systemNotification.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />}
              {systemNotification.type === 'error' && <AlertOctagon className="w-4 h-4 text-rose-400 shrink-0" />}
              {systemNotification.type === 'info' && <Info className="w-4 h-4 text-cyan-400 shrink-0" />}
              <span className="text-slate-200 font-medium">{systemNotification.message}</span>
            </div>
            <button
              onClick={clearNotification}
              className="text-slate-400 hover:text-white p-1 rounded transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <IndiaStationPickerModal isOpen={isStationPickerOpen} onClose={() => setIsStationPickerOpen(false)} />
    </header>
  );
};
