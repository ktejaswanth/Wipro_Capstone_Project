# StockPilot — Smart Inventory and Warehouse Management System

A full stack application for managing products, stock levels, suppliers, purchase orders and
warehouse operations, built with **React** and **Spring Boot microservices**.

> **Core flow:** when stock reaches its reorder level the system raises a low stock alert, an admin
> turns the alert into a pre-filled purchase order, and receiving the goods updates the stock and
> closes the alert.

## Features

| Area | What you can do |
|------|-----------------|
| Welcome | Landing page with an animated warehouse, animated logo on sign-in, and an in-app guide |
| Sign in | JWT access tokens with rotating refresh tokens, account lockout, login rate limiting |
| Catalogue | Products and categories, barcode and SKU search, CSV import and export |
| Suppliers | Supplier records with delivery scorecard (orders delivered, on-time rate, value) |
| Warehouses | Multiple warehouses with zones and capacity meters |
| Stock | Inward, outward, transfer between warehouses, adjustments, full movement ledger |
| Purchasing | Draft → approval → sent → partial or full receipt, with history and printing |
| Alerts | Automatic low stock alerts with suggested order quantity and one-click ordering |
| Scan desk | Receive or dispatch by scanning a barcode or typing a SKU |
| Reorder planner | Days of cover and order-by dates from real usage, demand what-if, one-click orders |
| Reports | Valuation, stock movement trend, ABC analysis, idle stock, CSV export |
| Notifications | Live in-app notifications over server-sent events |
| Interface | Responsive layout, light and dark themes, `Ctrl + K` search, role-based screens |

## Architecture

```mermaid
flowchart LR
    UI[React app] --> GW[API Gateway]
    GW --> AUTH[Auth]
    GW --> USER[User]
    GW --> PROD[Product]
    GW --> SUP[Supplier]
    GW --> WH[Warehouse]
    GW --> INV[Inventory]
    GW --> PO[Purchase Order]
    GW --> NOTE[Notification]
    AUTH -. events .-> K[(Kafka)]
    PROD -. events .-> K
    INV -. events .-> K
    PO -. events .-> K
    K -. consumes .-> USER
    K -. consumes .-> SUP
    K -. consumes .-> INV
    K -. consumes .-> NOTE
```

- Every service registers with **Eureka** and owns its own **MySQL** database.
- The gateway checks the token, then each service checks it again and applies role rules.
- Services call each other with **OpenFeign** when they need an answer now, and publish **Kafka**
  events when they only need to announce that something happened.

| Service | Port | Database | Responsibility |
|---------|------|----------|----------------|
| discovery-server | 8761 | – | Service registry |
| api-gateway | 8090 | – | Routing, token check, rate limit, circuit breakers, API docs |
| auth-service | 8101 | stockpilot_auth | Accounts, login, tokens, roles |
| user-service | 8102 | stockpilot_users | Staff profiles |
| product-service | 8103 | stockpilot_products | Products and categories |
| supplier-service | 8104 | stockpilot_suppliers | Suppliers and scorecards |
| warehouse-service | 8105 | stockpilot_warehouses | Warehouses and zones |
| inventory-service | 8106 | stockpilot_inventory | Stock, movements, alerts, reports |
| purchase-order-service | 8107 | stockpilot_purchasing | Purchase order workflow |
| notification-service | 8108 | stockpilot_notifications | Notifications and live stream |

### Kafka topics

| Topic | Published by | Consumed by | Used for |
|-------|--------------|-------------|----------|
| `stockpilot.users` | auth | user, notification | Creating profiles, telling admins about new accounts |
| `stockpilot.products` | product | inventory | Keeping reorder levels and prices next to the stock |
| `stockpilot.stock-alerts` | inventory | notification | Low stock and out of stock messages |
| `stockpilot.purchase-orders` | purchase order | supplier, notification | Scorecards and approval messages |
| `stockpilot.goods-received` | purchase order | inventory | Adding delivered goods to stock |

Events are published only after the database transaction commits. A consumer retries a failing
message three times and then moves it to a `.DLT` topic.

## Technology

- **Backend:** Java 17, Spring Boot 3.5, Spring Cloud (Gateway, Eureka, OpenFeign, Resilience4j),
  Spring Security, Spring Data JPA, Spring Kafka, springdoc OpenAPI, JUnit 5, Mockito
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Recharts, Vitest
- **Data:** MySQL 8, Apache Kafka

## Running it locally

### What you need

- JDK 17 or newer and Maven 3.9
- Node.js 20.19 or newer
- MySQL 8 running on port 3306
- Kafka on port 9092 (the included compose file starts one with Docker)

### 1. Start Kafka

```powershell
docker compose up -d
```

If you do not have MySQL installed, `docker compose --profile mysql up -d` also starts one on
port 3308 with the password `root`; pass `-DbPort 3308` in the next step.

### 2. Start the backend

```powershell
.\scripts\start-all.ps1 -DbPassword "your-mysql-password"
```

The script builds the project, starts the ten services and waits for each one. The databases are
created automatically. Logs are written to `.run\`. If port 8761 or 8090 is taken, add
`-DiscoveryPort 8762` or `-GatewayPort 8091`.

Stop everything with:

```powershell
.\scripts\stop-all.ps1
```

### 3. Load demo data (once)

```powershell
node scripts/seed-demo-data.mjs
```

### 4. Start the frontend

```powershell
cd frontend
```

```powershell
npm install
```

```powershell
npm run dev
```

Open <http://localhost:5173>. You land on the public home page; sign in to reach the dashboard. If you changed the gateway port, set `$env:GATEWAY_URL` to its address
before `npm run dev`.

### Database scripts

You do not need these to run the project: the services create their own databases and tables. They
are there to review the design, or to load the demo data with SQL in place of step 3.

| File | Contents |
|------|----------|
| [`database/schema.sql`](database/schema.sql) | The eight databases and their tables |
| [`database/demo-data.sql`](database/demo-data.sql) | Sample accounts, products, stock history and orders |

To use them, run these from the project folder before starting the backend, with `mysql` on your
PATH (or open each file in MySQL Workbench and run it):

```powershell
mysql -u root -p -e "source database/schema.sql"
```

```powershell
mysql -u root -p -e "source database/demo-data.sql"
```

Load the data into an empty installation only. It stops at the first row that already exists and
overwrites nothing. Its dates are fixed at the day it was exported, so for a live demonstration
step 3 is better: it dates the history relative to today, which the reorder planner relies on.

### Demo accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@stockpilot.local | Password@123 |
| Manager | manager@stockpilot.local | Password@123 |
| Employee | employee@stockpilot.local | Password@123 |

These are for local development. Set `SEED_DEMO_USERS=false` and your own `JWT_SECRET` before
deploying anywhere.

## Who can do what

| Action | Admin | Manager | Employee |
|--------|:-----:|:-------:|:--------:|
| View dashboard, stock, catalogue and warehouses | ✔ | ✔ | ✔ |
| Stock in, stock out, transfer | ✔ | ✔ | ✔ |
| Create and submit purchase orders, receive goods | ✔ | ✔ | ✔ |
| Adjust stock after a count | ✔ | ✔ | |
| Add and edit products, categories, suppliers | ✔ | ✔ | |
| Approve, reject, send and cancel purchase orders | ✔ | ✔¹ | |
| Edit warehouses and zones | ✔ | ✔ | |
| Reports, reorder planner and staff directory | ✔ | ✔ | |
| Create warehouses, delete suppliers | ✔ | | |
| Manage accounts and roles | ✔ | | |

¹ A manager cannot approve an order they created.

## API documentation

With the backend running, Swagger UI for all services is at
<http://localhost:8090/swagger-ui.html>.

| Base path | Service |
|-----------|---------|
| `/api/auth` | Register, login, refresh, logout, change password, account management |
| `/api/users` | Profiles and staff directory |
| `/api/products`, `/api/categories` | Catalogue |
| `/api/suppliers` | Suppliers |
| `/api/warehouses` | Warehouses and zones |
| `/api/inventory` | Stock, movements, alerts, reports and demand forecast |
| `/api/purchase-orders` | Purchase order workflow |
| `/api/notifications` | Notifications and live stream |

## Tests

```powershell
mvn -f backend/pom.xml test
```

```powershell
npm --prefix frontend test
```

## Project layout

```
backend/
  common-lib/              security, error handling, events and shared settings
  discovery-server/        Eureka
  api-gateway/             single entry point
  <name>-service/          one folder per microservice
frontend/
  src/
    auth/  components/  hooks/  lib/  pages/  theme/
scripts/                   start, stop and demo data
database/                  SQL for the schema and demo data
docs/                      build checklist
docker-compose.yml         Kafka (and optional MySQL)
```
