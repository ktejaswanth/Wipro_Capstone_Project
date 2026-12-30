# Architecture

StockPilot is a smart inventory and warehouse management system: a React single page application in
front of Spring Boot microservices, with MySQL for storage and Apache Kafka for events.

## The big picture

```mermaid
flowchart LR
    UI[React app] -->|REST + JWT| GW[API Gateway :8090]
    GW --> AUTH[Auth :8101]
    GW --> USER[User :8102]
    GW --> PROD[Product :8103]
    GW --> SUP[Supplier :8104]
    GW --> WH[Warehouse :8105]
    GW --> INV[Inventory :8106]
    GW --> PO[Purchase Order :8107]
    GW --> NOTE[Notification :8108]
    AUTH & USER & PROD & SUP & WH & INV & PO & NOTE -.register.-> EUREKA[Eureka :8761]
    AUTH & PROD & INV & PO -- publish --> K[(Kafka)]
    K -- consume --> USER & SUP & INV & NOTE
```

The browser talks to one address. The development server forwards `/api` to the gateway, the
gateway finds the right service through Eureka, and each service owns its own database.

## Services

| Service | Port | Database | Responsibility |
|---------|------|----------|----------------|
| discovery-server | 8761 | – | Service registry (Eureka) |
| api-gateway | 8090 | – | Routing, token check, rate limit, circuit breakers, Swagger UI |
| auth-service | 8101 | `stockpilot_auth` | Accounts, sign in, tokens, roles |
| user-service | 8102 | `stockpilot_users` | Staff profiles and directory |
| product-service | 8103 | `stockpilot_products` | Products, categories, CSV import |
| supplier-service | 8104 | `stockpilot_suppliers` | Suppliers and delivery scorecard |
| warehouse-service | 8105 | `stockpilot_warehouses` | Warehouses, zones, capacity |
| inventory-service | 8106 | `stockpilot_inventory` | Stock, movement ledger, alerts, reports, forecast |
| purchase-order-service | 8107 | `stockpilot_purchasing` | Purchase order workflow and goods receipt |
| notification-service | 8108 | `stockpilot_notifications` | In-app notifications and live stream |

`common-lib` is not a service. It holds what every service shares: security, error format, event
classes, Kafka and OpenAPI configuration, and the common settings file.

## How services talk

### Direct calls (OpenFeign)

Used when the caller needs the answer before it can continue. The caller's token is forwarded, so
the called service applies the same role rules.

| Caller | Calls | Why |
|--------|-------|-----|
| inventory-service | product-service, warehouse-service | Check the product and the free capacity |
| purchase-order-service | product-service, supplier-service, warehouse-service | Check and price a new order |

### Events (Kafka)

Used to announce that something happened.

| Topic | Published by | Consumed by | Effect |
|-------|--------------|-------------|--------|
| `stockpilot.users` | auth | user, notification | Profile is kept in step; admins hear about new requests |
| `stockpilot.products` | product | inventory | Inventory keeps its own copy of product data |
| `stockpilot.stock-alerts` | inventory | notification | Low stock and out of stock messages |
| `stockpilot.purchase-orders` | purchase-order | supplier, notification | Scorecard and order messages |
| `stockpilot.goods-received` | purchase-order | inventory | Received goods are added to stock |

Three rules keep this reliable:

1. An event is sent only **after** the database change is committed.
2. A consumer that fails retries three times, then the message is parked on `<topic>.DLT`.
3. Consumers are **idempotent**: a delivery receipt or scorecard update that arrives twice is
   applied once.

## Inside a service

```
web/         REST controllers, request validation, role annotations
service/     business rules and transactions
repository/  Spring Data JPA
domain/      entities
dto/         request and response records
messaging/   Kafka listeners
client/      Feign clients
```

Errors leave every service in one JSON shape (`status`, `message`, `path`, `fieldErrors`), produced
by a shared exception handler. Stock items and purchase orders use optimistic locking, so two people
changing the same record at once cannot silently overwrite each other.

## The core workflow

```mermaid
sequenceDiagram
    participant E as Employee
    participant I as Inventory
    participant K as Kafka
    participant N as Notification
    participant M as Manager
    participant P as Purchase Order
    E->>I: Stock out
    I->>I: Total reaches the reorder level
    I->>K: Low stock event
    K->>N: Notify managers and admins
    M->>P: Create order from the alert, submit, approve, send
    E->>P: Receive goods
    P->>K: Goods received event
    K->>I: Add stock and resolve the alert
```

### Purchase order states

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PENDING_APPROVAL
    PENDING_APPROVAL --> APPROVED
    PENDING_APPROVAL --> REJECTED
    APPROVED --> ORDERED
    ORDERED --> PARTIALLY_RECEIVED
    ORDERED --> RECEIVED
    PARTIALLY_RECEIVED --> RECEIVED
    DRAFT --> CANCELLED
    PENDING_APPROVAL --> CANCELLED
    APPROVED --> CANCELLED
    ORDERED --> CANCELLED
```

A manager cannot approve an order they created. An admin can, so a small team is never stuck.

## Security

```mermaid
sequenceDiagram
    participant B as Browser
    participant G as Gateway
    participant A as Auth
    participant S as Any service
    B->>G: Email and password
    G->>A: Rate limited
    A-->>B: Access token (60 min) and refresh token
    B->>G: Request with access token
    G->>G: Verify signature and expiry
    G->>S: Forward
    S->>S: Verify again and check the role
    S-->>B: Response
```

- Passwords are stored as BCrypt hashes. Five failures lock an account for 15 minutes.
- Refresh tokens are single use and stored as SHA-256 hashes.
- A self registered account stays inactive until an admin approves it.
- The token signing secret is generated on the machine that runs the system and is not in the
  repository.
- Services, gateway and discovery listen on `127.0.0.1` unless `BIND_ADDRESS` says otherwise.

| Role | Can do |
|------|--------|
| Admin | Everything, including accounts, roles and creating warehouses |
| Manager | Catalogue, suppliers, adjustments, order approval, reports and planner |
| Employee | View, stock in and out, transfers, raise and receive orders |

## Frontend

| Part | Choice |
|------|--------|
| Framework | React 19 with TypeScript, built by Vite |
| Styling | Tailwind CSS 4, light and dark themes |
| Server data | TanStack Query; every figure and list is read from the API |
| Routing | React Router, with role based screens |
| Charts | Recharts |
| Live updates | Server-sent events, read with `fetch` so the token travels in a header |

## Why these choices

- **A database per service** keeps each service free to change its tables. The price is that there
  are no foreign keys between services; identifiers are copied and kept in step by events.
- **Feign for questions, Kafka for news** keeps a slow or stopped notification service from blocking
  stock movements.
- **The gateway and the services both check the token**, so reaching a service directly does not
  bypass security.
