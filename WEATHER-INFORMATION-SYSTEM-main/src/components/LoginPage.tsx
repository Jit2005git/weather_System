import React, { useState } from 'react';
import {
  Shield,
  Radio,
  Database,
  Wrench,
  Lock,
  Mail,
  KeyRound,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Check,
  Sun,
  Moon,
  MapPin
} from 'lucide-react';
import { useWeatherSystem } from '../context/WeatherSystemContext';
import { SYSTEM_USERS, UserAccountConfig } from '../data/users';
import { UserRole } from '../types/weather';

export const LoginPage: React.FC = () => {
  const { loginWithCredentials, theme, toggleTheme } = useWeatherSystem();

  const [selectedAccountId, setSelectedAccountId] = useState<string>('role_maint_eng');
  const [emailInput, setEmailInput] = useState<string>('maintenance.engineer@gmail.com');
  const [passwordInput, setPasswordInput] = useState<string>('Maint@123');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeAccount = SYSTEM_USERS.find((u) => u.id === selectedAccountId) || SYSTEM_USERS[0];
  const selectedRole = activeAccount.role;

  const handleSelectAccount = (user: UserAccountConfig) => {
    setSelectedAccountId(user.id);
    setEmailInput(user.email);
    setPasswordInput(user.passwordHash);
    setErrorMessage(null);
    setCopiedId(user.id);
    setTimeout(() => setCopiedId(null), 1200);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsAuthenticating(true);
    try {
      const result = await loginWithCredentials(emailInput, passwordInput);
      if (!result.ok) {
        setErrorMessage(result.error || 'Invalid credentials.');
      }
    } finally {
      setIsAuthenticating(false);
    }
  };

  const roleMeta: Record<
    UserRole,
    {
      icon: React.FC<{ className?: string }>;
      tag: string;
      workspaceName: string;
      scope: string;
    }
  > = {
    maintenance_engineer: {
      icon: Wrench,
      tag: 'Maintenance',
      workspaceName: 'Station Maintenance',
      scope: 'Instrument calibration specs, backup sensor failover, OTA firmware patches, fault logs'
    },
    station_operator: {
      icon: Radio,
      tag: 'Field Operations',
      workspaceName: 'Weather Station',
      scope: 'Assigned station telemetry calibration, local sensor sampling, turbine brake & heater controls'
    },
    data_manager: {
      icon: Database,
      tag: 'Data & Archive',
      workspaceName: 'Data Archive',
      scope: 'QC archival record entry, 24h observation inspection, multi-station exports (CSV/JSON)'
    },
    system_administrator: {
      icon: Shield,
      tag: 'Administration',
      workspaceName: 'Fleet Administration',
      scope: 'Station commissioning, operator work assignment, user access levels, audit log review'
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between font-sans">
      {/* Top Institutional Header Bar */}
      <header className="border-b border-slate-800 bg-slate-900">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-cyan-600/20 border border-slate-700 flex items-center justify-center text-cyan-400">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-semibold text-white tracking-tight">
                India Weather Information System
              </div>
              <div className="text-[11px] text-slate-400">
                Meteorological Station Network &amp; Telemetry Portal
              </div>
            </div>
          </div>

          <button
            id="login-theme-toggle-btn"
            type="button"
            onClick={toggleTheme}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium cursor-pointer transition-colors"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-slate-300">Light Theme</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-600" />
                <span className="text-slate-700">Dark Theme</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main Two-Column Sign-In Layout */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 w-full flex-1 flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 w-full items-start">
          {/* Left Column: System Overview & Authorized Account Selector */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2">
              <div className="text-xs font-mono uppercase tracking-wider text-cyan-400 font-semibold">
                IMD / AWS Operations Portal
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                Operator &amp; Engineering Console Sign-In
              </h1>
              <p className="text-sm text-slate-400 max-w-xl leading-relaxed">
                Access real-time meteorological telemetry across 30 Indian observatory stations. Select an authorized role account below to populate credentials, or sign in manually.
              </p>
            </div>

            {/* Compact Account Directory List */}
            <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">Authorized Demo Accounts</span>
                <span className="text-slate-400">Click a row to load credentials</span>
              </div>

              <div className="divide-y divide-slate-800/80">
                {SYSTEM_USERS.map((account) => {
                  const meta = roleMeta[account.role];
                  const Icon = meta.icon;
                  const isSelected = selectedAccountId === account.id;

                  return (
                    <button
                      key={account.id}
                      id={`role-card-${account.id}`}
                      type="button"
                      onClick={() => handleSelectAccount(account)}
                      className={`w-full text-left px-4 py-3 flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-cyan-500/10 border-l-4 border-l-cyan-600'
                          : 'hover:bg-slate-950/50 border-l-4 border-l-transparent'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div className="p-2 rounded-md bg-slate-950 border border-slate-800 text-slate-300 mt-0.5 shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-white">
                              {account.roleLabel}
                            </span>
                            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                              {meta.workspaceName}
                            </span>
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5 truncate">
                            {account.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-[11px] font-mono text-slate-400">
                            <span>{account.email}</span>
                            <span>pw: <strong className="text-slate-200">{account.passwordHash}</strong></span>
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 pt-1">
                        {copiedId === account.id ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                            <Check className="w-3.5 h-3.5" /> Loaded
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-cyan-400">
                            {isSelected ? 'Selected' : 'Select'}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Clean Sign-In Card */}
          <div className="lg:col-span-5">
            <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-5">
              <div className="border-b border-slate-800 pb-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <KeyRound className="w-4 h-4 text-cyan-400" />
                    <span>Sign In</span>
                  </h2>
                  <span className="text-[11px] font-mono text-slate-400">
                    {activeAccount.clearanceLevel.split(' ')[0]}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Credentials open the <strong className="text-slate-200">{roleMeta[selectedRole].workspaceName}</strong> workspace.
                </p>
              </div>

              {errorMessage && (
                <div className="p-3 rounded-md bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block">Sign-in rejected</span>
                    <span>{errorMessage}</span>
                  </div>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="login-gmail-input" className="block text-xs font-semibold text-slate-300">
                    Account Email
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      type="email"
                      id="login-gmail-input"
                      value={emailInput}
                      onChange={(e) => {
                        setEmailInput(e.target.value);
                        setErrorMessage(null);
                      }}
                      placeholder="name@gmail.com"
                      required
                      className="w-full pl-9 pr-3 py-2 rounded-md bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="login-password-input" className="block text-xs font-semibold text-slate-300">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{showPassword ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      id="login-password-input"
                      value={passwordInput}
                      onChange={(e) => {
                        setPasswordInput(e.target.value);
                        setErrorMessage(null);
                      }}
                      placeholder="Enter password"
                      required
                      className="w-full pl-9 pr-3 py-2 rounded-md bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>

                <div className="p-3 rounded-md bg-slate-950 border border-slate-800 text-xs space-y-1">
                  <div className="font-semibold text-slate-200">{activeAccount.roleLabel}</div>
                  <div className="text-[11px] text-slate-400 leading-relaxed">
                    {roleMeta[selectedRole].scope}
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 pt-0.5">
                    Jurisdiction: {activeAccount.assignedJurisdiction}
                  </div>
                </div>

                <button
                  type="submit"
                  id="login-submit-button"
                  disabled={isAuthenticating}
                  className="w-full py-2.5 px-4 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <span>{isAuthenticating ? 'Signing in...' : `Sign In to ${roleMeta[selectedRole].workspaceName}`}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-800 bg-slate-900 py-3.5 text-xs text-slate-400">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>India Weather Information System (WIS) &middot; Role-Based Access Portal</span>
          <span className="font-mono text-[11px]">30 IMD/AWS Stations &middot; 26 States &amp; UTs</span>
        </div>
      </footer>
    </div>
  );
};
