import React, { useState } from 'react';
import {
  Shield,
  Radio,
  Satellite,
  Database,
  Wrench,
  Lock,
  Mail,
  KeyRound,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Info,
  Check,
  Sun,
  Moon
} from 'lucide-react';
import { useWeatherSystem } from '../context/WeatherSystemContext';
import { SYSTEM_USERS, UserAccountConfig } from '../data/users';
import { UserRole } from '../types/weather';

export const LoginPage: React.FC = () => {
  const { login, theme, toggleTheme } = useWeatherSystem();

  const [selectedRole, setSelectedRole] = useState<UserRole>('maintenance_engineer');
  const [emailInput, setEmailInput] = useState<string>('maintenance.engineer@gmail.com');
  const [passwordInput, setPasswordInput] = useState<string>('Maint@123');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [copiedRole, setCopiedRole] = useState<string | null>(null);

  const activeAccount = SYSTEM_USERS.find((u) => u.role === selectedRole) || SYSTEM_USERS[0];

  // When user clicks a role card, autofill its Gmail and credentials
  const handleSelectRole = (user: UserAccountConfig) => {
    setSelectedRole(user.role);
    setEmailInput(user.email);
    setPasswordInput(user.passwordHash);
    setErrorMessage(null);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = emailInput.trim().toLowerCase();

    // Verify Gmail format requirement
    if (!trimmedEmail.endsWith('@gmail.com')) {
      setErrorMessage('Access is restricted to authorized @gmail.com accounts.');
      return;
    }

    // Locate the matching role account
    const matchedAccount = SYSTEM_USERS.find(
      (u) => u.email.toLowerCase() === trimmedEmail
    );

    if (!matchedAccount) {
      setErrorMessage(`No authorized role found for Gmail address "${emailInput}". Please choose one of the authorized role accounts.`);
      return;
    }

    // Verify Password accuracy
    if (passwordInput !== matchedAccount.passwordHash) {
      setErrorMessage(`Incorrect password for ${matchedAccount.roleLabel}. Expected: ${matchedAccount.passwordHash}`);
      return;
    }

    // Credentials verified successfully
    setIsAuthenticating(true);
    setTimeout(() => {
      login(matchedAccount);
      setIsAuthenticating(false);
    }, 450);
  };

  const handleCopyCredentials = (account: UserAccountConfig) => {
    setEmailInput(account.email);
    setPasswordInput(account.passwordHash);
    setSelectedRole(account.role);
    setErrorMessage(null);
    setCopiedRole(account.role);
    setTimeout(() => setCopiedRole(null), 1500);
  };

  const roleMeta: Record<
    UserRole,
    {
      icon: React.FC<{ className?: string }>;
      colorClass: string;
      ringClass: string;
      borderClass: string;
      badgeText: string;
      landingPageName: string;
      landingDescription: string;
      keyDuties: string[];
    }
  > = {
    maintenance_engineer: {
      icon: Wrench,
      colorClass: 'text-amber-400 bg-amber-500/10',
      ringClass: 'ring-amber-500/30',
      borderClass: 'border-amber-500/40',
      badgeText: 'Technical Operations',
      landingPageName: 'Station Maintenance System',
      landingDescription: 'Satellite orbital link diagnostics, instrument failover switchboard, OTA patch deployer, and fault reporting.',
      keyDuties: [
        'Satellite orbital pass telemetry & signal SNR monitoring',
        'Dynamic instrument hot-swapping to mechanical backup sensors',
        'Over-the-air hot-patch deployment for sensor driver modules',
        'Hardware, microgrid, and environmental heater fault diagnostics'
      ]
    },
    station_operator: {
      icon: Radio,
      colorClass: 'text-cyan-400 bg-cyan-500/10',
      ringClass: 'ring-cyan-500/30',
      borderClass: 'border-cyan-500/40',
      badgeText: 'Field Operations',
      landingPageName: 'Weather Station System',
      landingDescription: 'Local edge station operations, live instrument sampling rates, scenario simulations, and turbine safety brakes.',
      keyDuties: [
        'Real-time wind rose, barometric, thermal, and rainfall sampling',
        '3-sigma digital filtering & local outlier edge processing',
        'Automatic high-wind (75 km/h) turbine cutoff & manual brake overrides',
        'Edge scenario sandbox (gale simulation, sensor dropouts, blizzards)'
      ]
    },
    data_manager: {
      icon: Database,
      colorClass: 'text-blue-400 bg-blue-500/10',
      ringClass: 'ring-blue-500/30',
      borderClass: 'border-blue-500/40',
      badgeText: 'Archival & Analytics',
      landingPageName: 'Data Management & Archiving System',
      landingDescription: 'Central multi-station data repository, 24–48h time-series predictive modeling, and quality-controlled exports.',
      keyDuties: [
        'Predictive 24–48h multi-station time-series forecasting engine',
        'Fleet-wide continuous observation aggregation and CRC64 validation',
        'Historical time-series trend analysis across all wilderness terrains',
        'Quality-controlled data export (CSV, JSON) for governmental archives'
      ]
    },
    system_administrator: {
      icon: Shield,
      colorClass: 'text-emerald-400 bg-emerald-500/10',
      ringClass: 'ring-emerald-500/30',
      borderClass: 'border-emerald-500/40',
      badgeText: 'Executive Authority',
      landingPageName: 'System Administration & Fleet Control',
      landingDescription: 'Fleet-wide security oversight, user clearance matrix, real-time audit logging, and global emergency protocols.',
      keyDuties: [
        'Full administrative oversight across all 348 remote wilderness stations',
        'User role management, access permissions, and session authorization',
        'Live security audit logging (subsystem events, user actions, IPs)',
        'Fleet-wide emergency commands, satellite routing, and safety cutoffs'
      ]
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-cyan-500 selection:text-slate-950">
      {/* Top Banner */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-cyan-600/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400">
              <Satellite className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-white tracking-wider uppercase">
                Wilderness Weather Information System
              </div>
              <div className="text-[11px] text-slate-400">
                Department of Meteorological Telemetry &bull; Role-Based Secure Access Gateway
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono">
            {/* Bright / Dark Mode Switcher on Login Page */}
            <button
              id="login-theme-toggle-btn"
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Switch to Bright Mode' : 'Switch to Dark Mode'}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-medium cursor-pointer transition-colors font-sans"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span className="hidden sm:inline text-slate-300 text-[11px]">Bright Mode</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-indigo-400" />
                  <span className="hidden sm:inline text-slate-700 text-[11px]">Dark Mode</span>
                </>
              )}
            </button>

            <span className="hidden sm:flex items-center gap-1.5 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              Gmail Auth Verified
            </span>
          </div>
        </div>
      </header>

      {/* Main Login Form Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full flex-1 flex flex-col justify-center">
        <div className="max-w-4xl mx-auto w-full space-y-6">
          {/* Header Title */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold">
              <Lock className="w-3.5 h-3.5" />
              <span>Role-Based Access Control</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Sign In to Wilderness Weather Portal
            </h1>
            <p className="text-sm text-slate-400 max-w-xl mx-auto">
              Authenticate using your authorized role Gmail address and password. Each role directs you to its corresponding operational work page.
            </p>
          </div>

          {/* 4 Role Selection & Quick Credential Cards */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300 uppercase tracking-wider">
                Select an Authorized Role:
              </span>
              <span className="text-slate-400 text-[11px]">
                Click any role to load its Gmail and password into the login form
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {SYSTEM_USERS.map((account) => {
                const meta = roleMeta[account.role];
                const Icon = meta.icon;
                const isSelected = selectedRole === account.role;

                return (
                  <div
                    key={account.id}
                    id={`role-card-${account.role}`}
                    onClick={() => handleSelectRole(account)}
                    className={`relative p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                      isSelected
                        ? `bg-slate-900/95 ${meta.borderClass} ring-2 ${meta.ringClass} shadow-xl shadow-black/50`
                        : 'bg-slate-900/40 border-slate-800 hover:bg-slate-900/70 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      {/* Role Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg border ${meta.borderClass} ${meta.colorClass}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white text-sm">{account.roleLabel}</span>
                              <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${meta.borderClass} ${meta.colorClass}`}>
                                {meta.badgeText}
                              </span>
                            </div>
                            <div className="text-xs text-slate-400">{account.title}</div>
                          </div>
                        </div>

                        {isSelected && (
                          <div className="w-5 h-5 rounded-full bg-cyan-500 flex items-center justify-center text-slate-950 shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5 stroke-[3]" />
                          </div>
                        )}
                      </div>

                      {/* Work Page Landing Info */}
                      <div className="mt-3 pt-2.5 border-t border-slate-800/80 text-xs">
                        <div className="flex items-center gap-1.5 text-slate-300">
                          <span className="text-slate-500">Destination Work Page:</span>
                          <span className="text-white font-semibold flex items-center gap-1">
                            {meta.landingPageName}
                            <ArrowRight className="w-3 h-3 text-cyan-400" />
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Gmail & Password Credentials Preview on Card */}
                    <div className="pt-2 border-t border-slate-800/60 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                      <div className="space-y-0.5 text-slate-400">
                        <div className="flex items-center gap-1">
                          <Mail className="w-3 h-3 text-slate-500" />
                          <span className="text-slate-300">{account.email}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[10px]">
                          <KeyRound className="w-3 h-3 text-slate-500" />
                          <span>Password: <strong className="text-cyan-400">{account.passwordHash}</strong></span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCopyCredentials(account);
                        }}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-cyan-300 hover:text-white border border-slate-700 transition-colors flex items-center gap-1 cursor-pointer"
                      >
                        {copiedRole === account.role ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span className="text-emerald-400">Loaded</span>
                          </>
                        ) : (
                          <>
                            <span>Use Credentials</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Secure Login Form Card */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <KeyRound className="w-4 h-4 text-cyan-400" />
                  <span>Sign In Credentials</span>
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Enter your authorized role Gmail address and corresponding password
                </p>
              </div>

              <div className="hidden sm:block text-right">
                <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-emerald-400">
                  {activeAccount.clearanceLevel.split(' ')[0]}
                </span>
              </div>
            </div>

            {/* Error Notification if Incorrect Credentials */}
            {errorMessage && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5 animate-in fade-in duration-200">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <strong className="font-semibold block">Authentication Error</strong>
                  <span>{errorMessage}</span>
                </div>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">
                  Gmail Address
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
                    placeholder="e.g. maintenance.engineer@gmail.com"
                    required
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Must be one of the four registered role Gmail accounts
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-300">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1 cursor-pointer"
                  >
                    {showPassword ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Show</span>
                      </>
                    )}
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
                    className="w-full pl-9 pr-10 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 transition-colors"
                  />
                </div>
              </div>

              {/* Destination Summary Alert */}
              <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800/80 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-slate-400">
                  <Info className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Direct Landing:</span>
                  <strong className="text-slate-200">
                    {roleMeta[selectedRole].landingPageName}
                  </strong>
                </div>
                <span className="text-[10px] font-mono text-slate-500">
                  Jurisdiction: {activeAccount.assignedJurisdiction}
                </span>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                id="login-submit-button"
                disabled={isAuthenticating}
                className="w-full py-3 px-4 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm transition-all shadow-lg shadow-cyan-900/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isAuthenticating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Verifying Gmail &amp; Password...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In &amp; Open {roleMeta[selectedRole].landingPageName}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            Wilderness Weather Information System &bull; Role-Based Authorization
          </span>
          <span className="font-mono text-[11px] text-slate-400">
            Maintenance &bull; Station Edge &bull; Data Archive &bull; Fleet Administration
          </span>
        </div>
      </footer>
    </div>
  );
};
