import { SystemUser, UserRole } from '../types/weather';

export interface UserAccountConfig extends SystemUser {
  passwordHash: string; // The correct password required for login
}

export const SYSTEM_USERS: UserAccountConfig[] = [
  {
    id: 'role_maint_eng',
    role: 'maintenance_engineer',
    roleLabel: 'Maintenance Engineer',
    email: 'maintenance.engineer@gmail.com',
    passwordHash: 'Maint@123',
    title: 'Lead Satellite & Telemetry Maintenance Engineer',
    clearanceLevel: 'LEVEL-3 (Hardware & Telemetry Operations)',
    assignedJurisdiction: 'All 348 Remote Wilderness Stations',
    avatarInitials: 'ME',
    landingTab: 'station_maintenance'
  },
  {
    id: 'role_station_oper',
    role: 'station_operator',
    roleLabel: 'Weather Station Operator (North & West)',
    email: 'weather.operator@gmail.com',
    passwordHash: 'Operator@123',
    title: 'Arjun Mehta — North & West Zone Operator',
    clearanceLevel: 'LEVEL-2 (Sensor Control & Field Operations)',
    assignedJurisdiction: 'North, West, Central & Himalayan India Stations',
    avatarInitials: 'SO',
    landingTab: 'weather_station_edge'
  },
  {
    id: 'role_station_oper_east',
    role: 'station_operator',
    roleLabel: 'Weather Station Operator (East & South)',
    email: 'operator.east@gmail.com',
    passwordHash: 'Operator2@123',
    title: 'Priya Nair — East, NE & South Zone Operator',
    clearanceLevel: 'LEVEL-2 (Sensor Control & Field Operations)',
    assignedJurisdiction: 'East, Northeast, South & Island India Stations',
    avatarInitials: 'OE',
    landingTab: 'weather_station_edge'
  },
  {
    id: 'role_data_mgr',
    role: 'data_manager',
    roleLabel: 'Data Manager',
    email: 'data.manager@gmail.com',
    passwordHash: 'Data@123',
    title: 'Chief Meteorological Data & Archive Manager',
    clearanceLevel: 'LEVEL-3 (Data Modeling & Central Archives)',
    assignedJurisdiction: 'National Climate Center & Fleet Archive',
    avatarInitials: 'DM',
    landingTab: 'data_management_archive'
  },
  {
    id: 'role_sys_admin',
    role: 'system_administrator',
    roleLabel: 'System Administrator',
    email: 'system.admin@gmail.com',
    passwordHash: 'Admin@123',
    title: 'Fleet Security & Systems Administrator',
    clearanceLevel: 'LEVEL-4 (Executive Root Authority)',
    assignedJurisdiction: 'Unified National Telemetry Infrastructure',
    avatarInitials: 'SA',
    landingTab: 'system_admin'
  }
];

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userRole: UserRole;
  roleLabel: string;
  email: string;
  action: string;
  subsystem: string;
  status: 'SUCCESS' | 'WARN' | 'OVERRIDE';
  ipAddress: string;
}

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'log-101',
    timestamp: 'Today, 11:25:04',
    userRole: 'system_administrator',
    roleLabel: 'System Administrator',
    email: 'system.admin@gmail.com',
    action: 'Verified satellite transponder cryptographic certificates for Metsat-4B',
    subsystem: 'Satellite Ground Uplink',
    status: 'SUCCESS',
    ipAddress: '10.240.12.1'
  },
  {
    id: 'log-102',
    timestamp: 'Today, 11:18:32',
    userRole: 'data_manager',
    roleLabel: 'Data Manager',
    email: 'data.manager@gmail.com',
    action: 'Executed multi-station time-series archival regression analysis',
    subsystem: 'Predictive Modeling Core',
    status: 'SUCCESS',
    ipAddress: '10.240.84.19'
  },
  {
    id: 'log-103',
    timestamp: 'Today, 10:44:11',
    userRole: 'station_operator',
    roleLabel: 'Weather Station Operator',
    email: 'weather.operator@gmail.com',
    action: 'Engaged high-wind turbine safety cutoff test on station WS-101',
    subsystem: 'Edge Power Microgrid',
    status: 'OVERRIDE',
    ipAddress: '10.240.33.8'
  },
  {
    id: 'log-104',
    timestamp: 'Today, 09:30:58',
    userRole: 'maintenance_engineer',
    roleLabel: 'Maintenance Engineer',
    email: 'maintenance.engineer@gmail.com',
    action: 'Reconfigured acoustic wind sensor to backup 3-cup assembly on WS-103',
    subsystem: 'Instrumentation Switchboard',
    status: 'WARN',
    ipAddress: '10.240.16.55'
  }
];
