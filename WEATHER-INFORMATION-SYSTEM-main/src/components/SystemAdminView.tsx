import React, { useState } from 'react';
import {
  Shield,
  Users,
  KeyRound,
  Activity,
  AlertTriangle,
  Server,
  Lock,
  CheckCircle2,
  AlertOctagon,
  RefreshCw,
  Terminal,
  Radio,
  Satellite,
  Database,
  Wrench,
  ArrowRight,
  Filter,
  Mail,
  PlusCircle,
  Save
} from 'lucide-react';
import { useWeatherSystem } from '../context/WeatherSystemContext';
import { SYSTEM_USERS } from '../data/users';
import { UserRole, ActiveSystemTab } from '../types/weather';

export const SystemAdminView: React.FC = () => {
  const {
    stations,
    currentUser,
    switchUserRole,
    reassignStationOperator,
    submitAdminManualEntry,
    setActiveTab,
    auditLogs,
    syncFleetState,
    syncLiveWeather,
    isSyncingWeather
  } = useWeatherSystem();

  const operatorAccounts = SYSTEM_USERS.filter((u) => u.role === 'station_operator');

  const [auditFilter, setAuditFilter] = useState<string>('all');
  const [adminEntryMode, setAdminEntryMode] = useState<'PROVISION_STATION' | 'UPDATE_USER_ACCESS' | 'LOG_AUDIT_DIRECTIVE'>('PROVISION_STATION');
  const [isSavingAdmin, setIsSavingAdmin] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminForm, setAdminForm] = useState({
    stationCode: '',
    stationName: '',
    state: 'West Bengal',
    region: 'East India',
    terrain: 'Indo-Gangetic Plain',
    latitude: '22.77',
    longitude: '88.37',
    elevationM: '12',
    assignedOperatorEmail: 'operator.east@gmail.com',
    targetUserEmail: SYSTEM_USERS[0].email,
    clearanceLevel: SYSTEM_USERS[0].clearanceLevel,
    assignedJurisdiction: SYSTEM_USERS[0].assignedJurisdiction,
    userTitle: SYSTEM_USERS[0].title,
    auditAction: '',
    auditSubsystem: 'Executive Fleet Compliance',
    auditStatus: 'OVERRIDE' as 'SUCCESS' | 'WARN' | 'OVERRIDE'
  });

  const isSystemAdmin = currentUser?.role === 'system_administrator';

  const handleSaveAdminEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    setIsSavingAdmin(true);
    try {
      const payload =
        adminEntryMode === 'PROVISION_STATION'
          ? {
              entryType: adminEntryMode,
              stationCode: adminForm.stationCode || undefined,
              stationName: adminForm.stationName,
              state: adminForm.state,
              region: adminForm.region,
              terrain: adminForm.terrain,
              latitude: Number(adminForm.latitude),
              longitude: Number(adminForm.longitude),
              elevationM: Number(adminForm.elevationM),
              assignedOperatorEmail: adminForm.assignedOperatorEmail
            }
          : adminEntryMode === 'UPDATE_USER_ACCESS'
          ? {
              entryType: adminEntryMode,
              targetUserEmail: adminForm.targetUserEmail,
              clearanceLevel: adminForm.clearanceLevel,
              assignedJurisdiction: adminForm.assignedJurisdiction,
              userTitle: adminForm.userTitle
            }
          : {
              entryType: adminEntryMode,
              auditAction: adminForm.auditAction,
              auditSubsystem: adminForm.auditSubsystem,
              auditStatus: adminForm.auditStatus
            };

      const res = await submitAdminManualEntry(payload);
      if (res.ok) {
        setAdminForm((prev) => ({ ...prev, stationCode: '', stationName: '', auditAction: '' }));
      } else if (res.error) {
        setAdminError(res.error);
      }
    } finally {
      setIsSavingAdmin(false);
    }
  };

  // Compute fleet-wide operational health
  const totalStations = 348;
  const criticalFaults = stations.reduce(
    (acc, s) => acc + s.faults.filter((f) => !f.resolved && f.severity === 'critical').length,
    0
  );
  const warningFaults = stations.reduce(
    (acc, s) => acc + s.faults.filter((f) => !f.resolved && f.severity === 'warning').length,
    0
  );

  const filteredLogs = auditLogs.filter((log) => {
    if (auditFilter === 'all') return true;
    return log.userRole === auditFilter;
  });

  const jumpToSubsystem = (tab: ActiveSystemTab) => {
    setActiveTab(tab);
  };

  return (
    <div className="space-y-6">
      {/* Executive Command Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-wide">
                  System Administration &amp; Unified Fleet Control Center
                </h2>
                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono font-semibold border border-emerald-500/30">
                  ADMIN CLEARANCE
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Signed in as <strong className="text-white">{currentUser?.roleLabel}</strong> ({currentUser?.email}). Manage fleet stations, operator work assignments, user access tiers, and audit records.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start lg:self-auto">
            <div className="text-right text-xs font-mono pr-2 border-r border-slate-800 hidden sm:block">
              <div className="text-slate-400">Console Node</div>
              <div className="text-white font-bold">IMD-HQ-01</div>
            </div>

            <button
              id="admin-sync-live-weather-btn"
              onClick={() => syncLiveWeather()}
              disabled={isSyncingWeather}
              className="px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 text-xs font-medium transition-colors border border-cyan-500/40 flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isSyncingWeather ? 'animate-spin' : ''}`} />
              {isSyncingWeather ? 'Syncing Live API...' : 'Sync Live Weather API'}
            </button>

            <button
              id="admin-sync-fleet-btn"
              onClick={() => syncFleetState()}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors border border-slate-700 flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
              Sync Fleet State
            </button>
          </div>
        </div>

        {/* Fleet-Wide Health Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-slate-800/80 text-xs">
          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
            <div className="text-slate-400">All-India Station Fleet</div>
            <div className="text-xl font-bold font-mono text-white mt-0.5">{stations.length} Active</div>
            <div className="text-[10px] text-emerald-400 mt-0.5">Live Open-Meteo &amp; IMD Telemetry</div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
            <div className="text-slate-400">Satellite Gateway</div>
            <div className="text-xl font-bold font-mono text-cyan-400 mt-0.5">INSAT-3DR</div>
            <div className="text-[10px] text-slate-400 mt-0.5">Orbital pass locked (100% telemetry)</div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
            <div className="text-slate-400">Critical Fleet Alerts</div>
            <div className="text-xl font-bold font-mono text-rose-400 mt-0.5">{criticalFaults} Critical</div>
            <div className="text-[10px] text-amber-400 mt-0.5">{warningFaults} Warnings Pending</div>
          </div>

          <div className="p-3 rounded-lg bg-slate-950/60 border border-slate-800">
            <div className="text-slate-400">Audit Trail Status</div>
            <div className="text-xl font-bold font-mono text-emerald-400 mt-0.5">Active</div>
            <div className="text-[10px] text-slate-400 mt-0.5">{auditLogs.length} recorded session events</div>
          </div>
        </div>
      </div>

      {/* User Role Matrix & Identity Switching Panel */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-base font-bold text-white tracking-wide">
                Authorized Operational Roles &amp; Destination Workspaces
              </h3>
              <p className="text-xs text-slate-400">
                Authorized roles and their registered Gmail credentials. As System Administrator, you can test and assume any active role.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
          {SYSTEM_USERS.map((user) => {
            const isCurrentUser = currentUser?.id === user.id;

            const iconMap: Record<UserRole, React.FC<{ className?: string }>> = {
              maintenance_engineer: Wrench,
              station_operator: Radio,
              data_manager: Database,
              system_administrator: Shield
            };
            const Icon = iconMap[user.role];

            return (
              <div
                key={user.id}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-3 transition-all ${
                  isCurrentUser
                    ? 'bg-slate-800/90 border-emerald-500 ring-1 ring-emerald-500/40'
                    : 'bg-slate-950/60 border-slate-800 hover:bg-slate-900/60'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-lg bg-slate-800 border border-slate-700 text-slate-200">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white leading-tight">{user.roleLabel}</div>
                        <div className="text-[11px] text-cyan-400 font-mono">{user.email}</div>
                      </div>
                    </div>

                    {isCurrentUser && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                        ACTIVE
                      </span>
                    )}
                  </div>

                  <div className="mt-3 space-y-1 text-xs">
                    <div className="text-slate-400 text-[11px] leading-snug">{user.title}</div>
                    <div className="text-[10px] font-mono text-slate-500">Clearance: {user.clearanceLevel.split(' ')[0]}</div>
                    <div className="text-[10px] text-slate-400">
                      Primary Landing:{' '}
                      <strong className="text-white">
                        {user.landingTab === 'station_maintenance'
                          ? 'Maintenance'
                          : user.landingTab === 'weather_station_edge'
                          ? 'Weather Station'
                          : user.landingTab === 'data_management_archive'
                          ? 'Data Archive'
                          : 'System Admin'}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  <button
                    id={`assume-role-${user.id}`}
                    onClick={() => switchUserRole(user.role, user.email)}
                    disabled={isCurrentUser}
                    className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors cursor-pointer w-full flex items-center justify-center gap-1.5 ${
                      isCurrentUser
                        ? 'bg-slate-800 text-slate-500 cursor-default'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    <span>{isCurrentUser ? 'Currently Active' : `Switch to ${user.roleLabel}`}</span>
                    {!isCurrentUser && <ArrowRight className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Workspace Shortlinks */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg space-y-3">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider">
          Subsystem Workspaces
        </h3>
        <p className="text-xs text-slate-400">
          Inspect maintenance, station telemetry, or data archival views directly.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <button
            id="admin-jump-maintenance"
            onClick={() => jumpToSubsystem('station_maintenance')}
            className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500/60 hover:bg-slate-800/40 text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs mb-1">
              <Wrench className="w-4 h-4" />
              <span>Station Maintenance Work Page</span>
            </div>
            <p className="text-[11px] text-slate-400 group-hover:text-slate-300">
              Satellite links, OTA hot-patch deployment, instrument failover switchboard.
            </p>
          </button>

          <button
            id="admin-jump-edge"
            onClick={() => jumpToSubsystem('weather_station_edge')}
            className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-cyan-500/60 hover:bg-slate-800/40 text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-2 text-cyan-400 font-semibold text-xs mb-1">
              <Radio className="w-4 h-4" />
              <span>Weather Station Work Page</span>
            </div>
            <p className="text-[11px] text-slate-400 group-hover:text-slate-300">
              Live instrument sampling, wind rose, edge simulation sandbox, power flow.
            </p>
          </button>

          <button
            id="admin-jump-archive"
            onClick={() => jumpToSubsystem('data_management_archive')}
            className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-blue-500/60 hover:bg-slate-800/40 text-left transition-all cursor-pointer group"
          >
            <div className="flex items-center gap-2 text-blue-400 font-semibold text-xs mb-1">
              <Database className="w-4 h-4" />
              <span>Data Archive &amp; Forecast Work Page</span>
            </div>
            <p className="text-[11px] text-slate-400 group-hover:text-slate-300">
              24–48h time-series predictive forecasting, fleet-wide data logs, exports.
            </p>
          </button>
        </div>
      </div>

      {/* Station Operator Ownership Matrix */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-emerald-400" />
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">
                System Administrator Manual Governance Entry
              </h3>
              <p className="text-xs text-slate-400">
                Manually provision new India weather stations with initial operator assignment, update RBAC user clearance, or commit executive audit directives.
              </p>
            </div>
          </div>
          {!isSystemAdmin && (
            <span className="px-2.5 py-1 rounded bg-slate-950 text-amber-300 border border-amber-500/30 text-[11px] flex items-center gap-1">
              <Lock className="w-3 h-3" /> Restricted to System Administrator
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          {(
            [
              { id: 'PROVISION_STATION', label: '1. Commission New Station' },
              { id: 'UPDATE_USER_ACCESS', label: '2. Update RBAC Clearance / Jurisdiction' },
              { id: 'LOG_AUDIT_DIRECTIVE', label: '3. Log Executive Security Directive' }
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setAdminEntryMode(tab.id)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                adminEntryMode === tab.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {adminError && (
          <div className="p-2.5 rounded bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
            {adminError}
          </div>
        )}

        <form onSubmit={handleSaveAdminEntry} className="space-y-3 text-xs">
          {adminEntryMode === 'PROVISION_STATION' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="space-y-1">
                <span className="text-slate-400 block">Station Name</span>
                <input
                  type="text"
                  placeholder="Barrackpore AWS"
                  value={adminForm.stationName}
                  onChange={(e) => setAdminForm({ ...adminForm, stationName: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  required
                  disabled={!isSystemAdmin}
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">Station Code (Optional)</span>
                <input
                  type="text"
                  placeholder="IMD-BPK-131"
                  value={adminForm.stationCode}
                  onChange={(e) => setAdminForm({ ...adminForm, stationCode: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white font-mono"
                  disabled={!isSystemAdmin}
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">State / UT</span>
                <input
                  type="text"
                  value={adminForm.state}
                  onChange={(e) => setAdminForm({ ...adminForm, state: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  disabled={!isSystemAdmin}
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">Assigned Operator</span>
                <select
                  value={adminForm.assignedOperatorEmail}
                  onChange={(e) => setAdminForm({ ...adminForm, assignedOperatorEmail: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  disabled={!isSystemAdmin}
                >
                  {operatorAccounts.map((op) => (
                    <option key={op.id} value={op.email}>{op.email}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">Latitude (-90..90)</span>
                <input
                  type="number"
                  step="0.0001"
                  value={adminForm.latitude}
                  onChange={(e) => setAdminForm({ ...adminForm, latitude: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white font-mono"
                  required
                  disabled={!isSystemAdmin}
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">Longitude (-180..180)</span>
                <input
                  type="number"
                  step="0.0001"
                  value={adminForm.longitude}
                  onChange={(e) => setAdminForm({ ...adminForm, longitude: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white font-mono"
                  required
                  disabled={!isSystemAdmin}
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">Elevation (m)</span>
                <input
                  type="number"
                  step="1"
                  value={adminForm.elevationM}
                  onChange={(e) => setAdminForm({ ...adminForm, elevationM: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white font-mono"
                  disabled={!isSystemAdmin}
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">Terrain Classification</span>
                <input
                  type="text"
                  value={adminForm.terrain}
                  onChange={(e) => setAdminForm({ ...adminForm, terrain: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  disabled={!isSystemAdmin}
                />
              </label>
            </div>
          )}

          {adminEntryMode === 'UPDATE_USER_ACCESS' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <label className="space-y-1">
                <span className="text-slate-400 block">Target User Account</span>
                <select
                  value={adminForm.targetUserEmail}
                  onChange={(e) => {
                    const u = SYSTEM_USERS.find((x) => x.email === e.target.value);
                    setAdminForm({
                      ...adminForm,
                      targetUserEmail: e.target.value,
                      clearanceLevel: u?.clearanceLevel || '',
                      assignedJurisdiction: u?.assignedJurisdiction || '',
                      userTitle: u?.title || ''
                    });
                  }}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  disabled={!isSystemAdmin}
                >
                  {SYSTEM_USERS.map((u) => (
                    <option key={u.id} value={u.email}>{u.roleLabel} ({u.email})</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">Clearance Level</span>
                <input
                  type="text"
                  value={adminForm.clearanceLevel}
                  onChange={(e) => setAdminForm({ ...adminForm, clearanceLevel: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white font-mono"
                  disabled={!isSystemAdmin}
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">Assigned Jurisdiction</span>
                <input
                  type="text"
                  value={adminForm.assignedJurisdiction}
                  onChange={(e) => setAdminForm({ ...adminForm, assignedJurisdiction: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  disabled={!isSystemAdmin}
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">Operational Title</span>
                <input
                  type="text"
                  value={adminForm.userTitle}
                  onChange={(e) => setAdminForm({ ...adminForm, userTitle: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  disabled={!isSystemAdmin}
                />
              </label>
            </div>
          )}

          {adminEntryMode === 'LOG_AUDIT_DIRECTIVE' && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <label className="space-y-1 sm:col-span-2">
                <span className="text-slate-400 block">Executive Audit Action Description</span>
                <input
                  type="text"
                  placeholder="Issued monsoon cyclone readiness directive across coastal AWS fleet"
                  value={adminForm.auditAction}
                  onChange={(e) => setAdminForm({ ...adminForm, auditAction: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  required
                  disabled={!isSystemAdmin}
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">Target Subsystem</span>
                <input
                  type="text"
                  value={adminForm.auditSubsystem}
                  onChange={(e) => setAdminForm({ ...adminForm, auditSubsystem: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  disabled={!isSystemAdmin}
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-400 block">Audit Status</span>
                <select
                  value={adminForm.auditStatus}
                  onChange={(e) => setAdminForm({ ...adminForm, auditStatus: e.target.value as any })}
                  className="w-full px-2.5 py-1.5 rounded bg-slate-950 border border-slate-700 text-white"
                  disabled={!isSystemAdmin}
                >
                  <option value="SUCCESS">SUCCESS</option>
                  <option value="WARN">WARN</option>
                  <option value="OVERRIDE">OVERRIDE</option>
                </select>
              </label>
            </div>
          )}

          <div className="flex justify-end">
            <button
              id="save-admin-manual-entry-btn"
              type="submit"
              disabled={!isSystemAdmin || isSavingAdmin}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {isSavingAdmin ? 'Committing...' : 'Commit Administrative Entry'}
            </button>
          </div>
        </form>
      </div>

      {/* Station Operator Ownership Matrix */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide">
              Station Work Assignment &amp; Operator Ownership Matrix
            </h3>
            <p className="text-xs text-slate-400">
              Each weather station is assigned to a specific operator. Only the assigned operator can edit that station&apos;s telemetry data.
            </p>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-cyan-300">
            {currentUser?.role === 'system_administrator' ? 'Admin Reassignment Enabled' : 'Read-Only Assignment View'}
          </span>
        </div>

        <div className="overflow-x-auto max-h-64 overflow-y-auto border border-slate-800 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] sticky top-0">
              <tr>
                <th className="py-2 px-3">Station</th>
                <th className="py-2 px-3">State / Region</th>
                <th className="py-2 px-3">Assigned Operator (Owner)</th>
                <th className="py-2 px-3 text-right">Reassign Owner</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {stations.map((stn) => (
                <tr key={stn.id} className="hover:bg-slate-800/30">
                  <td className="py-2 px-3 font-mono text-white font-semibold">
                    {stn.id} · {stn.name}
                  </td>
                  <td className="py-2 px-3 text-slate-400">
                    {stn.state || stn.region} ({stn.region})
                  </td>
                  <td className="py-2 px-3 font-mono text-cyan-300">
                    {stn.assignedOperatorEmail || 'Unassigned'}
                  </td>
                  <td className="py-2 px-3 text-right">
                    <select
                      aria-label={`Assign operator for ${stn.id}`}
                      value={stn.assignedOperatorEmail || ''}
                      disabled={currentUser?.role !== 'system_administrator'}
                      onChange={(e) => reassignStationOperator(stn.id, e.target.value)}
                      className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200 disabled:opacity-50"
                    >
                      {operatorAccounts.map((op) => (
                        <option key={op.id} value={op.email}>
                          {op.title} ({op.email})
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Real-Time Security Audit Logs */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="text-base font-bold text-white tracking-wide">
                Continuous Subsystem Security &amp; Audit Trail
              </h3>
              <p className="text-xs text-slate-400">
                Real-time cryptographic audit of commands executed across all roles and stations.
              </p>
            </div>
          </div>

          {/* Filter by role */}
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={auditFilter}
              onChange={(e) => setAuditFilter(e.target.value)}
              className="py-1 px-2.5 bg-slate-950 text-xs rounded-lg border border-slate-800 text-slate-300 focus:outline-none focus:border-cyan-500"
            >
              <option value="all">All Roles</option>
              <option value="maintenance_engineer">Maintenance Engineer</option>
              <option value="station_operator">Weather Station Operator</option>
              <option value="data_manager">Data Manager</option>
              <option value="system_administrator">System Administrator</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-slate-800">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800 text-[11px]">
              <tr>
                <th className="py-2.5 px-3">Timestamp</th>
                <th className="py-2.5 px-3">Authorized Role</th>
                <th className="py-2.5 px-3">Gmail Account</th>
                <th className="py-2.5 px-3">Subsystem</th>
                <th className="py-2.5 px-3">Action Executed</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Origin IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 bg-slate-900/40 text-slate-300">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="py-2 px-3 text-slate-400 whitespace-nowrap">{log.timestamp}</td>
                  <td className="py-2 px-3 text-white font-semibold whitespace-nowrap">{log.roleLabel}</td>
                  <td className="py-2 px-3 text-cyan-300 whitespace-nowrap">{log.email}</td>
                  <td className="py-2 px-3 text-slate-400 whitespace-nowrap">{log.subsystem}</td>
                  <td className="py-2 px-3 text-slate-200">{log.action}</td>
                  <td className="py-2 px-3 whitespace-nowrap">
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-bold border ${
                        log.status === 'SUCCESS'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : log.status === 'OVERRIDE'
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="py-2 px-3 text-slate-500 text-[11px]">{log.ipAddress}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
