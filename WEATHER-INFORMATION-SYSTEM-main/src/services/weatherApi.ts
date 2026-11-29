const API_BASE = '/api';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}

async function request<T>(endpoint: string, options?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
      ...options,
    });
    if (!res.ok) {
      console.warn(`[WIS API] HTTP ${res.status} on ${endpoint}`);
      return null;
    }
    const json: ApiResponse<T> = await res.json();
    return json.data;
  } catch (err) {
    // If backend is not running or network fails, gracefully return null
    return null;
  }
}

export const weatherApi = {
  // Health & Stations
  async getStations() {
    return request<any[]>('/stations');
  },

  async getStation(id: string) {
    return request<any>(`/stations/${id}`);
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

  // Auth
  async login(email: string, password: string) {
    return request<{ token: string; user: any; message: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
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
