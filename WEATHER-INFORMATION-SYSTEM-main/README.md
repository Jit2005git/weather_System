# 🌦️ WEATHER INFORMATION SYSTEM (WIS)
### Distributed Monitoring, Telemetry Archiving & Satellite Maintenance Architecture

[![React](https://img.shields.io/badge/React-19.0.1-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8.2-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.2.3-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-v4-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)

An enterprise-grade, distributed wilderness weather information system engineered for extreme environmental monitoring, remote telemetry aggregation, autonomous power grid management, and satellite data uplinks.

---

## 📌 Overview

The **Weather Information System (WIS)** is designed to maintain continuous meteorological observations across remote, off-grid wilderness stations. Stations operate autonomously under severe conditions, combining dual-redundant multi-sensor arrays, renewable hybrid power controllers (solar, wind turbine with high-wind feathering, auxiliary generators), and orbital satellite communications.

The central operations console provides real-time telemetry streaming, diagnostic edge views, predictive maintenance tools, data cleaning pipelines, and fleet administration.

---

## 🚀 Key Features & Subsystems

### 1. 📡 Weather Station Edge View
- **Real-Time Meteorological Sensor Telemetry:** Tracks air temperature, ground temperature, barometric pressure, wind velocity, wind direction, rainfall accumulation (24h), and solar irradiance.
- **Dynamic Wind Rose Visualizer:** Polar coordinate representation of wind direction and speed distribution.
- **High-Resolution Time Series Charts:** Real-time multi-metric graphs with anomaly highlighting and noise filtering indicators.
- **Sensor Redundancy & Hot-Swapping:** Real-time monitoring of primary and backup instruments with active failover.

### 2. ⚡ Autonomous Power & Environmental Management
- **Hybrid Energy Flow Diagnostics:** Interactive power flow architecture displaying live generation from solar arrays, wind turbine RPM/wattage, battery bank state-of-charge, and auxiliary generator standby.
- **Automated Hazard Protection:**
  - High-wind protective cutoff (automatic turbine feathering when wind exceeds 75 km/h).
  - Autonomous de-icing heating elements activated during sub-zero freezing conditions.
- **Live Power Budget Calculation:** Real-time net balance analysis between generation and station consumption.

### 3. 🛰️ Satellite Uplink & Communications Hub
- **Orbital Satellite Telemetry:** Tracking link status, signal strength (dBm), signal-to-noise ratio (SNR), and constellation link passes.
- **Resilient Store-and-Forward Buffering:** Queues data packets locally during loss-of-signal windows and bursts telemetry upon pass acquisition.

### 4. 🗄️ Data Management & Archiving System
- **Automated Data Quality & Filtering:** Signal cleaning, noise suppression, and missing value interpolation.
- **Historical Telemetry Querying:** Configurable time windows, aggregation intervals, and statistical metrics (min, max, mean, standard deviation).
- **Multi-Format Data Export:** Export curated datasets to CSV, JSON, and Parquet-compatible formats for atmospheric research.

### 5. 🛡️ System Administration & Fleet Control
- **Role-Based Access Control (RBAC):** Tiered operational profiles for Station Technicians, Meteorologists, Field Engineers, and System Administrators.
- **Remote Firmware & Driver Deployment:** Remote updates and rollback capabilities for station controller software modules.
- **Fleet-Wide Health & Diagnostics:** Active alert monitoring, self-mitigating fault resolution, and automated audit logging.

---

## 🛠️ Technology Stack

- **Backend Core:** [Spring Boot 3.4](https://spring.io/projects/spring-boot) + [Java 17/21/24](https://www.oracle.com/java/)
- **API Spec & Docs:** [OpenAPI 3 / Swagger UI](https://swagger.io/) (`springdoc-openapi`)
- **Frontend Core:** [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Build & Bundler:** [Vite](https://vitejs.dev/) & Apache Maven (`mvnw`)
- **Styling & UI:** [Tailwind CSS v4](https://tailwindcss.com/)
- **Icons & Visuals:** [Lucide React](https://lucide.dev/)
- **Animation:** [Motion](https://motion.dev/)
- **AI Integrations:** Google GenAI SDK ready (`@google/genai`)

---

## 📂 Project Structure

```plaintext
weather-information-system/
├── src/
│   ├── components/
│   │   ├── DataManagementArchiveView.tsx   # Archival querying & data cleaning
│   │   ├── Header.tsx                      # Fleet status bar & profile navigation
│   │   ├── LoginPage.tsx                   # Role-based system authentication
│   │   ├── PowerFlowDiagram.tsx            # Live solar/wind/battery energy schema
│   │   ├── StationMaintenanceView.tsx      # Diagnostic subsystem & remote tools
│   │   ├── SystemAdminView.tsx             # Fleet management & user administration
│   │   ├── TelemetryChart.tsx              # Interactive time-series sensor curves
│   │   ├── WeatherStationEdgeView.tsx      # Real-time station telemetry dashboard
│   │   └── WindRose.tsx                    # Meteorological wind rose visualization
│   ├── context/
│   │   └── WeatherSystemContext.tsx        # Centralized state management & simulated edge bus
│   ├── data/
│   │   ├── mockStations.ts                 # Initial fleet profiles & geographic coordinates
│   │   └── users.ts                        # Pre-configured RBAC credentials
│   ├── types/
│   │   └── weather.ts                      # Strict TypeScript interfaces & telemetry types
│   ├── App.tsx                             # Top-level application shell & view routing
│   ├── index.css                           # Tailwind styling entry
│   └── main.tsx                            # React DOM root entry
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## 💻 Getting Started

### Prerequisites

- **Node.js**: v18.0.0 or higher
- **npm** or **yarn** / **pnpm**
- **Git**

### 1. Clone the Repository

```bash
git clone https://github.com/saxxke/WEATHER-INFORMATION-SYSTEM.git
cd WEATHER-INFORMATION-SYSTEM
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Configuration (Optional)

Create a `.env.local` file from `.env.example` if utilizing external AI services:

```bash
cp .env.example .env.local
```

### 4. Run Java Backend (Spring Boot)

In a separate terminal, start the Java backend service:

```bash
cd backend
./mvnw spring-boot:run
```
*(On Windows: `.\mvnw.cmd spring-boot:run`)*

- **Backend API:** `http://localhost:8080/api`
- **Swagger UI Interactive Documentation:** `http://localhost:8080/swagger-ui.html`
- **OpenAPI 3.0 Specs:** `http://localhost:8080/v3/api-docs`

### 5. Run Frontend Development Server

```bash
npm run dev
```

The application will be live at `http://localhost:5173` (or `http://localhost:3000`). When the backend is running, the frontend automatically synchronizes with the Java service.

### 5. Build for Production

```bash
npm run build
```

Production build artifacts will be generated in the `dist/` directory.

---

## 🔑 Demo Access Profiles

For testing and demonstration, use the following roles from the login portal:

| Role | Username | Permissions |
| :--- | :--- | :--- |
| **System Administrator** | `admin` | Full fleet control, firmware deployment, user management |
| **Field Engineer** | `engineer` | Station maintenance, power controls, sensor calibration |
| **Meteorologist** | `meteorologist`| Edge views, archive data query, export & analysis |
| **Station Technician** | `technician` | Basic diagnostic logs & station telemetry inspection |

---

## 📜 License

This project is licensed under the Apache License 2.0. See the [LICENSE](LICENSE) file for details.
