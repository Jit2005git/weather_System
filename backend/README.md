# 🌦️ Weather Information System (WIS) - Java Backend

Enterprise-grade Spring Boot 3 RESTful backend service engineered for distributed wilderness meteorological monitoring, edge telemetry aggregation, hybrid microgrid power automation, satellite uplink communications, and fleet administration.

---

## 🚀 Architectural Overview & Key Capabilities

The **Weather Information System Java Backend** provides a high-reliability, multi-tier microservice architecture:

1. **📡 Real-Time Station Telemetry & Edge Operations (`/api/stations`)**:
   - Real-time meteorological sensor acquisition (air & ground temperature, barometric pressure, wind speed, wind direction, 24h rainfall accumulation, solar irradiance).
   - Sensor redundancy & hot-swapping between primary acoustic/RTD sensors and backup mechanical/thermistor instruments with automatic fault mitigation.
   - Dynamic remote firmware/driver deployment with CRC64 verification.
   - 24-hour circular telemetry history with high-resolution statistical aggregations.

2. **⚡ Autonomous Power & Environmental Management**:
   - Hybrid energy budget calculations combining solar generation, wind turbine generation, and battery bank state-of-charge.
   - **Automated Hazard Protection:** High-wind protective cutoff (automatic turbine feathering when wind exceeds 75 km/h) and autonomous de-icing heating elements.

3. **🛰️ Orbital Satellite Communications Hub**:
   - Tracking link status, signal strength (dBm), SNR, and orbital satellite passes.
   - Store-and-forward telemetry buffering and burst sync downlink/uplink execution.

4. **🗄️ Archiving & Data Management**:
   - On-demand high-precision export to **JSON** and **CSV** for meteorological analysis.
   - Data quality filtering, outlier suppression, and sample latency tracking.

5. **🛡️ Fleet Administration & Role-Based Access Control (RBAC) (`/api/auth`, `/api/audit-logs`, `/api/fleet`)**:
   - Tiered clearance levels for **Maintenance Engineer**, **Weather Station Operator**, **Data Manager**, and **System Administrator**.
   - Immutable security audit logging tracking all administrative overrides, certificate verifications, and parameter adjustments.

6. **🌀 Background Simulation Engine (`/api/simulation`)**:
   - Autonomous background simulation thread generating realistic environmental drift, diurnal solar factors, battery dynamics, and emergency cutoffs with configurable speed multipliers (1x, 2x, 5x).

---

## 🛠️ Technology Stack

- **Framework**: Spring Boot 3.4.3
- **Language**: Java 17 / 21 / 24
- **API Documentation**: SpringDoc OpenAPI 2.8.5 + Swagger UI
- **Build Tool**: Apache Maven (with bundled Maven Wrapper `mvnw` / `mvnw.cmd`)
- **JSON Serialization**: Jackson with ISO-8601 timestamps
- **Testing**: JUnit 5 + Spring Boot Test

---

## 📂 Backend Project Structure

```plaintext
backend/
├── .mvn/wrapper/                  # Maven Wrapper binaries & properties
├── src/
│   ├── main/
│   │   ├── java/com/wis/backend/
│   │   │   ├── WeatherBackendApplication.java     # Spring Boot application entry point
│   │   │   ├── config/
│   │   │   │   ├── CorsConfig.java                # CORS policy for frontend integration
│   │   │   │   └── OpenApiConfig.java             # OpenAPI & Swagger UI specification
│   │   │   ├── controller/
│   │   │   │   ├── AuthController.java            # Authentication & RBAC endpoints
│   │   │   │   ├── AuditLogController.java        # Security audit trail logging
│   │   │   │   ├── FleetController.java           # Aggregated network statistics
│   │   │   │   ├── GlobalExceptionHandler.java    # Centralized error & exception handling
│   │   │   │   ├── SimulationController.java      # Environmental simulation controls
│   │   │   │   └── WeatherStationController.java  # Core station telemetry & edge commands
│   │   │   ├── data/
│   │   │   │   ├── MockStationDataLoader.java     # Initial wilderness stations (WS-101 to WS-106)
│   │   │   │   └── MockUserDataLoader.java        # Pre-configured RBAC profiles & audit logs
│   │   │   ├── dto/                               # Data Transfer Objects & API response wrappers
│   │   │   ├── model/                             # Domain models (WeatherStation, Instruments, Power, Satellite)
│   │   │   ├── repository/                        # Thread-safe in-memory concurrent repositories
│   │   │   └── service/                           # Business logic services & simulation scheduler
│   │   └── resources/
│   │       └── application.properties             # Port, Swagger, and simulation settings
│   └── test/
│       └── java/com/wis/backend/
│           └── WeatherBackendApplicationTests.java # Comprehensive integration tests
├── pom.xml                                        # Maven project dependencies
├── mvnw                                           # Linux/macOS Maven wrapper script
└── mvnw.cmd                                       # Windows Maven wrapper script
```

---

## 🚀 How to Run the Backend

### 1. Prerequisites
- Java JDK 17, 21, or 24 installed.

### 2. Compile and Run with Maven Wrapper
From the `backend` directory:

**Windows (PowerShell or CMD):**
```powershell
.\mvnw.cmd spring-boot:run
```

**Linux / macOS:**
```bash
./mvnw spring-boot:run
```

The backend starts on port **8080**:
- **Base URL**: `http://localhost:8080`
- **Swagger Interactive API Documentation**: `http://localhost:8080/swagger-ui.html`
- **OpenAPI 3.0 JSON Specification**: `http://localhost:8080/v3/api-docs`

---

## 🧪 Running Automated Tests

Run the test suite with:
```powershell
.\mvnw.cmd test
```
All integration and unit tests test station initialization, RBAC authentication, hot instrument switching, turbine braking, fault auto-mitigation, and data exports.

### Build Executable JAR
```powershell
.\mvnw.cmd package
```
The standalone runnable JAR will be located at:
`target/weather-backend-1.0.0.jar`

Run it directly with:
```powershell
java -jar target/weather-backend-1.0.0.jar
```

---

## 📡 API Reference Overview

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/stations` | Retrieve all 6 wilderness weather stations with live telemetry |
| `GET` | `/api/stations/{id}` | Retrieve single station details with 24h history |
| `POST` | `/api/stations/{id}/instruments/switch` | Cut over between primary and backup instruments |
| `POST` | `/api/stations/{id}/software/deploy` | Hot-deploy signed firmware patch via satellite link |
| `POST` | `/api/stations/{id}/power/turbine-brake` | Toggle wind turbine aerodynamic feathering brake |
| `POST` | `/api/stations/{id}/power/heating` | Toggle sub-zero de-icing heating elements |
| `POST` | `/api/stations/{id}/satellite/sync` | Force orbital satellite burst telemetry sync |
| `POST` | `/api/stations/{id}/faults/{faultId}/resolve` | Mark hardware or software fault as resolved |
| `POST` | `/api/stations/{id}/simulate/scenario` | Inject scenario (`high_wind_gale`, `blizzard`, `sensor_failure`, etc.) |
| `GET` | `/api/stations/{id}/export?format=json\|csv` | Export 24h telemetry archive in CSV or JSON format |
| `GET` | `/api/fleet/summary` | Get national fleet health & aggregation metrics |
| `POST` | `/api/auth/login` | Authenticate user with role credentials |
| `GET` | `/api/auth/users` | List available role accounts |
| `POST` | `/api/auth/switch-role` | Switch active console profile |
| `GET` | `/api/audit-logs?userRole={role}` | Retrieve security audit trail |
| `POST` | `/api/audit-logs` | Record an administrative audit log entry |
| `GET` | `/api/simulation/status` | Get sampling engine state and speed |
| `POST` | `/api/simulation/toggle` | Pause or resume live sampling |
| `POST` | `/api/simulation/speed` | Adjust sampling speed multiplier (1x, 2x, 5x) |

---

## 🔑 Pre-Configured RBAC Credentials

| Role | Email | Password | Clearance Level |
|---|---|---|---|
| **System Administrator** | `system.admin@gmail.com` | `Admin@123` | LEVEL-4 (Executive Root Authority) |
| **Maintenance Engineer** | `maintenance.engineer@gmail.com` | `Maint@123` | LEVEL-3 (Hardware & Telemetry Operations) |
| **Data Manager** | `data.manager@gmail.com` | `Data@123` | LEVEL-3 (Data Modeling & Central Archives) |
| **Weather Station Operator** | `weather.operator@gmail.com` | `Operator@123` | LEVEL-2 (Sensor Control & Field Operations) |
