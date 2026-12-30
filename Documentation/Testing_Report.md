# Testing report

Test run of 30 December 2026.

| | |
|---|---|
| Operating system | Windows 11 |
| Java | JDK 21, compiling for Java 17 |
| Build | Maven 3.9.11, Node.js 22.12 |
| Database and broker | MySQL 8.0 and Kafka 3.9, both local and started empty |

## Summary

| Level | Cases | Result |
|-------|------:|--------|
| Backend unit tests (JUnit 5, Mockito) | 31 | all passed |
| Frontend unit tests (Vitest) | 17 | all passed |
| Frontend production build and type check | – | passed |
| End to end through the gateway, from an empty database | 137 checks | 136 passed, 1 wrong expectation (below) |
| Browser check of the production build | – | sign in, sign up, dashboard, reports, planner and team: no console errors |

## Backend unit tests

| Test class | Cases | What it proves |
|------------|------:|----------------|
| `LoginRateLimitFilterTest` | 3 | Clients are blocked after the limit and counted separately |
| `AuthenticationServiceTest` | 4 | Passwords are hashed, new accounts wait for approval, lockout, deactivation |
| `AlertServiceTest` | 3 | An alert is raised once at the reorder level and resolved on restock |
| `ForecastTest` | 3 | Demand is averaged correctly and retired products are left out |
| `StockServiceTest` | 4 | No negative stock, both halves of a transfer, capacity, one receipt once |
| `NotificationComposerTest` | 2 | Messages reach the right people |
| `ProductServiceTest` | 4 | Duplicate SKU, price below cost, CSV import |
| `PurchaseOrderServiceTest` | 4 | Approval rules, partial delivery, no over-receiving |
| `SupplierServiceTest` | 2 | Delivery scorecard, repeated message ignored |
| `ProfileServiceTest` | 1 | A role change keeps profile details |
| `WarehouseServiceTest` | 1 | Zones cannot exceed warehouse capacity |

## Frontend unit tests

| File | Cases | What it proves |
|------|------:|----------------|
| `forecast.test.ts` | 7 | Days of cover, order dates and suggested quantities |
| `csv.test.ts` | 4 | Quoting, parsing and formula neutralising |
| `scan.test.ts` | 2 | Matching a scanned barcode or SKU |

## End to end checks

Run by a temporary script, not part of the repository, against the running services.

| Area | Checked |
|------|---------|
| Empty start | Every list and report is empty; only the three demo accounts exist |
| Registration | No token on sign up, sign in refused until an admin approves |
| Roles | Employee refused for warehouses, products, adjustments, approvals and reports |
| Catalogue | Warehouse, zone, category, supplier, product and CSV import created and read back |
| Stock | In, out, transfer, adjust; too large, over capacity and over stock refused |
| Alerts | Low stock alert and notification raised, acknowledged, then closed by a delivery |
| Purchasing | Submit, approve, send, partial and full receipt, reject; own approval refused |
| Reports | Totals match the movements just entered |
| Account | Profile, single use refresh token, password change ends other sessions |
| Live updates | Notification stream connects |

The one failed check expected HTTP `423` for a locked account. The account did lock; the
application answers `401` with the message "Account locked after repeated failures".

## Security checks

| Attack tried | Result |
|--------------|--------|
| Token forged with the signing secret that used to be in the repository | Refused (401), at the gateway and at a service |
| Unsigned token | Refused |
| Anonymous request | Refused |
| SQL injection text in product search | Treated as plain text, no rows |
| Flood of registrations | Rate limited (429) |
| Repeated wrong passwords | Account locked |
| Network exposure | Services, database and broker listened on the loopback address only |

## Problems found in the security review and fixed

The severity column is our own judgement for this application.

| Severity | Problem | Fix |
|----------|---------|-----|
| Critical | The token signing secret had a default value in the public repository, so anyone could forge an admin sign in | Default removed; a random secret is generated per machine |
| High | Anyone who reached the sign up page got a working employee account that could move stock | New accounts wait for admin approval |
| High | Services and Eureka listened on every network interface | Bound to `127.0.0.1`; compose ports too |
| Medium | Libraries with published advisories | Patched releases applied; test runner upgraded |
| Medium | Registration was not rate limited | Limited like sign in |
| Medium | Very large quantities were accepted | Upper limits added |
| Low | No content security policy or framing protection on the frontend | Added |
| Low | A request header was written to logs unchecked | Only simple identifiers accepted |

## Dependency scan

- **Frontend:** `npm audit` reports 0 known vulnerabilities.
- **Backend:** 221 libraries compared with the [OSV](https://osv.dev) database. The number of
  libraries with advisories fell from 31 to 12.

Still listed, and why:

| Library | Note |
|---------|------|
| Spring Framework 6.2, Spring Security 6.5, Spring Boot 3.5, Spring Cloud 4.3 | No free patched release on these lines was found. Several concern features not used here (XSLT views, functional endpoints, a writable `env` endpoint). The Spring Boot one about trailing-slash path matching was not tested; our rules require sign in by default and open only a short list |
| Kafka clients 3.9 | Fixed in Kafka 4; the advisories concern how oversized protocol messages are read. The broker is local only |
| jjwt 0.12.6 | Concerns encrypted (JWE) tokens; this application only accepts signed tokens |
| Reactor Core 3.7 | Fixed in 3.8; concerns timed buffering operators that our code does not use |

These notes are a reading of the advisory texts, not a test of each one. Moving to Spring Boot 4 is
the next step that would remove most of them.

## Not tested

- A physical barcode scanner.
- `docker compose up` itself; the tests used a locally started Kafka and MySQL.
- Load and performance.
- Printing a purchase order, and downloading the planner CSV, in this run.
