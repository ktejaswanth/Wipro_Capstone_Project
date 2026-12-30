# StockPilot — Smart Inventory and Warehouse Management System

A full stack application for managing products, stock levels, suppliers, purchase orders and
warehouse operations, built with **React** and **Spring Boot microservices**.

> **Core flow:** when stock reaches its reorder level the system raises a low stock alert, an admin
> turns the alert into a pre-filled purchase order, and receiving the goods updates the stock and
> closes the alert.

## Screenshots

The pictures show sample data. A new installation starts empty.

### Home page

![Home page with the animated warehouse](Documentation/screenshots/home.png)

![Feature overview on the home page](Documentation/screenshots/home-features.png)

### Sign in

![Sign in page with demo account buttons](Documentation/screenshots/sign-in.png)

### Dashboard

![Dashboard with the guide, stock figures, charts and recent activity](Documentation/screenshots/dashboard.png)

### Inside the application

| Products | Stock by warehouse |
|:--------:|:------------------:|
| ![Product catalogue](Documentation/screenshots/products.png) | ![Stock in each warehouse](Documentation/screenshots/inventory.png) |
| **Warehouses** | **Purchase orders** |
| ![Warehouses, zones and capacity](Documentation/screenshots/warehouses.png) | ![Purchase orders by status](Documentation/screenshots/purchase-orders.png) |
| **Low stock alerts** | **Reorder planner** |
| ![Low stock alerts with suggested quantity](Documentation/screenshots/alerts.png) | ![Days of cover and order-by dates](Documentation/screenshots/reorder-planner.png) |
| **Reports** | **Scan desk** |
| ![Valuation and stock movement reports](Documentation/screenshots/reports.png) | ![Receive or dispatch by scanning](Documentation/screenshots/scan-desk.png) |

### Dark theme

![Dashboard in the dark theme](Documentation/screenshots/dashboard-dark.png)

## Documentation

| Document | Contents |
|----------|----------|
| [Architecture](Documentation/Architecture.md) | Services, events, workflows and security |
| [Database design](Documentation/Database_Design.md) | ER diagram and every table |
| [Setup guide](Documentation/Setup_Guide.md) | Install, run, configure and troubleshoot |
| [Testing report](Documentation/Testing_Report.md) | What was tested and the security review |

## Features

| Area | What you can do |
|------|-----------------|
| Welcome | Landing page with an animated warehouse, animated logo on sign-in, and an in-app guide |
| Sign in | JWT access tokens with rotating refresh tokens, admin approval of new accounts, lockout, rate limiting |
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

### 3. Start the frontend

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

### First sign in

The database starts empty: the only records are three demo accounts, created on the first start.
Every figure and list in the application is read from MySQL, so fill it in this order:

1. Add a warehouse (admin).
2. Add categories, suppliers and products.
3. Receive stock on the Inventory screen or the Scan desk.

The dashboard guide shows which of these steps are still open.

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@stockpilot.local | Password@123 |
| Manager | manager@stockpilot.local | Password@123 |
| Employee | employee@stockpilot.local | Password@123 |

Anyone can register, but a new account cannot sign in until an admin approves it on the Team page.

### Database script

You do not need it to run the project: the services create their own databases and tables.
[`database/schema.sql`](database/schema.sql) is there to review the design. To run it, use this from
the project folder, with `mysql` on your PATH (or open the file in MySQL Workbench):

```powershell
mysql -u root -p -e "source database/schema.sql"
```

## Security

| Area | Protection |
|------|------------|
| Passwords | BCrypt hashes, 8 to 64 characters, account locked for 15 minutes after 5 failures |
| Sessions | Signed access tokens (60 minutes), single use refresh tokens stored as hashes |
| Signing secret | Not in the repository. `start-all.ps1` generates one in `.run\jwt-secret` |
| Access | Checked at the gateway and again in every service, with role rules per action |
| New accounts | Inactive until an admin approves them |
| Abuse | Sign in and registration are rate limited; request sizes and quantities are capped |
| Network | Services, Kafka and the compose MySQL listen on this computer only |
| Browser | Content security policy on the built app, framing and type sniffing blocked |
| Exports | CSV cells that a spreadsheet would run as formulas are neutralised |

If you start a service yourself instead of using the script, set `JWT_SECRET` (32 characters or
more, the same value for the gateway and every service).

Before deploying beyond your own computer: the demo passwords above are public, so set
`DEMO_PASSWORD` before the first start or change them on the Profile page; use a MySQL user other
than `root` (`DB_USERNAME`, `DB_PASSWORD`); and put the application behind HTTPS.

Known limits: the access and refresh tokens are kept in the browser's local storage; a deactivated
user keeps access until their access token expires (at most 60 minutes); and some advisories against
Spring Framework 6.2 and the Kafka 3.9 libraries are only fixed in the next major versions
(Spring Boot 4, Kafka 4), which this project has not moved to.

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
scripts/                   start and stop
database/                  SQL for the schema
Documentation/             architecture, database design, setup and testing
docker-compose.yml         Kafka (and optional MySQL)
```
