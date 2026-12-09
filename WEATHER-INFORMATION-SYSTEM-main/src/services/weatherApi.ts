import {
  AdminManualEntryPayload,
  CreateStationPayload,
  DataArchiveEntryPayload,
  EditStationDataPayload,
  LocationSearchResult,
  MaintenanceEntryPayload,
  SelectIndianStationPayload
} from '../types/weather';

const API_BASE = '/api';

let activeAuthToken: string | null = null;
let activeUserEmail: string | null = null;

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

function buildAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};
  if (activeAuthToken) {
    headers['Authorization'] = `Bearer ${activeAuthToken}`;
  }
  if (activeUserEmail) {
    headers['X-User-Email'] = activeUserEmail;
  }
  return headers;
}

async function request<T>(endpoint: string, options?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(),
        ...options?.headers,
      },
    });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      return null;
    }
    const json: ApiResponse<T> = await res.json();
    return json.data;
  } catch {
    // If backend is not running or static SPA fallback serves HTML, return null cleanly
    return null;
  }
}

async function sendAction<T>(
  endpoint: string,
  method: string,
  payload: unknown,
  fallbackError: string
): Promise<{ ok: boolean; data?: T; message?: string; error?: string; status?: number }> {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...buildAuthHeaders(),
      },
      body: JSON.stringify(payload),
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { ok: false };
    }
    const json: ApiResponse<T> = await res.json();
    if (!res.ok || !json.success) {
      return { ok: false, status: res.status, error: json.message || fallbackError };
    }
    return { ok: true, status: res.status, data: json.data, message: json.message };
  } catch {
    return { ok: false };
  }
}

export const weatherApi = {
  setSessionIdentity(token: string | null, userEmail: string | null) {
    activeAuthToken = token;
    activeUserEmail = userEmail;
  },
  // Health & Stations
  async getStations() {
    return request<any[]>('/stations');
  },

  async getStation(id: string) {
    return request<any>(`/stations/${id}`);
  },

  async createStation(payload: CreateStationPayload) {
    return request<any>('/stations', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async editStationData(stationId: string, payload: EditStationDataPayload) {
    return sendAction<any>(`/stations/${stationId}/data`, 'PATCH', payload, 'Forbidden: Cannot edit station telemetry');
  },

  async reassignStationOperator(stationId: string, operatorEmail: string) {
    return sendAction<any>(`/stations/${stationId}/operator`, 'PATCH', { operatorEmail }, 'Failed to reassign station operator');
  },

  async submitMaintenanceEntry(stationId: string, payload: MaintenanceEntryPayload) {
    return sendAction<any>(`/stations/${stationId}/maintenance/entry`, 'POST', payload, 'Rejected maintenance entry');
  },

  async submitArchiveEntry(stationId: string, payload: DataArchiveEntryPayload) {
    return sendAction<any>(`/stations/${stationId}/archive/entry`, 'POST', payload, 'Rejected archive entry');
  },

  async submitAdminManualEntry(payload: AdminManualEntryPayload) {
    return sendAction<any>('/admin/manual-entry', 'POST', payload, 'Rejected administrative entry');
  },

  async switchActiveInstrument(stationId: string, instrumentType: string, targetId: string) {
    return request<any>(`/stations/${stationId}/instruments/switch`, {
      method: 'POST',
      body: JSON.stringify({ instrumentType, targetId }),
    });
  },

  async deploySoftwareModule(stationId: string, moduleId: string) {
    return request<any>(`/stations/${stationId}/software/deploy`, {
      method: 'POST',
      body: JSON.stringify({ moduleId }),
    });
  },

  async toggleTurbineBrake(stationId: string) {
    return request<any>(`/stations/${stationId}/power/turbine-brake`, {
      method: 'POST',
    });
  },

  async toggleHeating(stationId: string) {
    return request<any>(`/stations/${stationId}/power/heating`, {
      method: 'POST',
    });
  },

  async syncSatellite(stationId: string) {
    return request<any>(`/stations/${stationId}/satellite/sync`, {
      method: 'POST',
    });
  },

  async resolveFault(stationId: string, faultId: string) {
    return request<any>(`/stations/${stationId}/faults/${faultId}/resolve`, {
      method: 'POST',
    });
  },

  async injectScenario(stationId: string, scenario: string) {
    return request<any>(`/stations/${stationId}/simulate/scenario`, {
      method: 'POST',
      body: JSON.stringify({ scenario }),
    });
  },

  // Live External Weather APIs (Open-Meteo via Java Backend)
  async syncAllLiveWeather() {
    return request<any[]>('/weather/sync', {
      method: 'POST',
    });
  },

  async syncStationLiveWeather(stationId: string) {
    return request<any>(`/stations/${stationId}/weather/sync`, {
      method: 'POST',
    });
  },

  async searchLocations(query: string, country = 'IN') {
    return request<LocationSearchResult[]>(`/weather/search?query=${encodeURIComponent(query)}&country=${encodeURIComponent(country)}`);
  },

  // Pan-India Station Directory
  async getIndianStations(state = '', terrain = '', query = '') {
    const params = new URLSearchParams();
    if (state && state !== 'all') params.set('state', state);
    if (terrain && terrain !== 'all') params.set('terrain', terrain);
    if (query) params.set('query', query);
    return request<any[]>(`/india/stations?${params.toString()}`);
  },

  async getIndianStates() {
    return request<string[]>('/india/states');
  },

  async selectOrCreateIndianStation(payload: SelectIndianStationPayload) {
    return request<any>('/india/stations/select', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async exportStationArchive(stationId: string, format: 'json' | 'csv'): Promise<string | null> {
    try {
      const res = await fetch(`${API_BASE}/stations/${stationId}/export?format=${format}`);
      if (!res.ok) return null;
      return await res.text();
    } catch {
      return null;
    }
  },

  // Auth
  async login(email: string, password: string): Promise<{ ok: boolean; data?: { token: string; user: any; message: string }; error?: string }> {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return { ok: false };
      }
      const json: ApiResponse<{ token: string; user: any; message: string }> = await res.json();
      if (!res.ok || !json.success) {
        return { ok: false, error: json.message || 'Authentication failed' };
      }
      return { ok: true, data: json.data };
    } catch {
      // Backend unreachable -> let caller fall back
      return { ok: false };
    }
  },

  async switchRole(role: string, email?: string) {
    return request<any>('/auth/switch-role', {
      method: 'POST',
      body: JSON.stringify({ role, ...(email ? { email } : {}) }),
    });
  },

  async getUsers() {
    return request<any[]>('/auth/users');
  },

  // Fleet
  async getFleetSummary() {
    return request<any>('/fleet/summary');
  },

  // Audit Logs
  async getAuditLogs(userRole = 'all') {
    return request<any[]>(`/audit-logs?userRole=${encodeURIComponent(userRole)}`);
  },

  async recordAuditLog(entry: {
    userRole: string;
    roleLabel: string;
    email: string;
    action: string;
    subsystem: string;
    status: string;
    ipAddress?: string;
  }) {
    return request<any>('/audit-logs', {
      method: 'POST',
      body: JSON.stringify(entry),
    });
  },

  // Simulation controls
  async getSimulationStatus() {
    return request<{ isSimulating: boolean; simulationSpeed: number }>('/simulation/status');
  },

  async toggleSimulation(enabled?: boolean) {
    return request<boolean>('/simulation/toggle', {
      method: 'POST',
      body: enabled !== undefined ? JSON.stringify({ enabled }) : undefined,
    });
  },

  async setSimulationSpeed(speed: number) {
    return request<number>('/simulation/speed', {
      method: 'POST',
      body: JSON.stringify({ speed }),
    });
  },
};
