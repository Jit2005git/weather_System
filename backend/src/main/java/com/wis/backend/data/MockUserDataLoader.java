package com.wis.backend.data;

import com.wis.backend.model.AuditLogEntry;
import com.wis.backend.model.UserAccountConfig;

import java.util.ArrayList;
import java.util.List;

public class MockUserDataLoader {

    public static List<UserAccountConfig> loadInitialUsers() {
        List<UserAccountConfig> users = new ArrayList<>();

        users.add(new UserAccountConfig(
                "role_maint_eng",
                "maintenance_engineer",
                "Maintenance Engineer",
                "maintenance.engineer@gmail.com",
                "Maint@123",
                "Lead Satellite & Telemetry Maintenance Engineer",
                "LEVEL-3 (Hardware & Telemetry Operations)",
                "All 348 Remote Wilderness Stations",
                "ME",
                "station_maintenance"
        ));

        users.add(new UserAccountConfig(
                "role_station_oper",
                "station_operator",
                "Weather Station Operator (North & West)",
                "weather.operator@gmail.com",
                "Operator@123",
                "Arjun Mehta — North & West Zone Operator",
                "LEVEL-2 (Sensor Control & Field Operations)",
                "North, West, Central & Himalayan India Stations",
                "SO",
                "weather_station_edge"
        ));

        users.add(new UserAccountConfig(
                "role_station_oper_east",
                "station_operator",
                "Weather Station Operator (East & South)",
                "operator.east@gmail.com",
                "Operator2@123",
                "Priya Nair — East, NE & South Zone Operator",
                "LEVEL-2 (Sensor Control & Field Operations)",
                "East, Northeast, South & Island India Stations",
                "OE",
                "weather_station_edge"
        ));

        users.add(new UserAccountConfig(
                "role_data_mgr",
                "data_manager",
                "Data Manager",
                "data.manager@gmail.com",
                "Data@123",
                "Chief Meteorological Data & Archive Manager",
                "LEVEL-3 (Data Modeling & Central Archives)",
                "National Climate Center & Fleet Archive",
                "DM",
                "data_management_archive"
        ));

        users.add(new UserAccountConfig(
                "role_sys_admin",
                "system_administrator",
                "System Administrator",
                "system.admin@gmail.com",
                "Admin@123",
                "Fleet Security & Systems Administrator",
                "LEVEL-4 (Executive Root Authority)",
                "Unified National Telemetry Infrastructure",
                "SA",
                "system_admin"
        ));

        return users;
    }

    public static List<AuditLogEntry> loadInitialAuditLogs() {
        List<AuditLogEntry> logs = new ArrayList<>();

        logs.add(new AuditLogEntry(
                "log-101",
                "Today, 11:25:04",
                "system_administrator",
                "System Administrator",
                "system.admin@gmail.com",
                "Verified satellite transponder cryptographic certificates for Metsat-4B",
                "Satellite Ground Uplink",
                "SUCCESS",
                "10.240.12.1"
        ));

        logs.add(new AuditLogEntry(
                "log-102",
                "Today, 11:18:32",
                "data_manager",
                "Data Manager",
                "data.manager@gmail.com",
                "Executed multi-station time-series archival regression analysis",
                "Predictive Modeling Core",
                "SUCCESS",
                "10.240.84.19"
        ));

        logs.add(new AuditLogEntry(
                "log-103",
                "Today, 10:44:11",
                "station_operator",
                "Weather Station Operator",
                "weather.operator@gmail.com",
                "Engaged high-wind turbine safety cutoff test on station WS-101",
                "Edge Power Microgrid",
                "OVERRIDE",
                "10.240.33.8"
        ));

        logs.add(new AuditLogEntry(
                "log-104",
                "Today, 09:30:58",
                "maintenance_engineer",
                "Maintenance Engineer",
                "maintenance.engineer@gmail.com",
                "Reconfigured acoustic wind sensor to backup 3-cup assembly on WS-103",
                "Instrumentation Switchboard",
                "WARN",
                "10.240.16.55"
        ));

        return logs;
    }
}
