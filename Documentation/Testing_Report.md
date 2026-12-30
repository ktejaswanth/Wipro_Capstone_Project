# Testing report

Test run of 30 December 2026, after the move to Spring Boot 4.

| | |
|---|---|
| Operating system | Windows 11 |
| Java | JDK 21, compiling for Java 17 (not run on a JDK 17) |
| Backend | Spring Boot 4.2.1, Spring Cloud 2026.0.1, Kafka client 4.4.0 |
| Build | Maven 3.9.11, Node.js 22.12 |
| Database and broker | MySQL 8.0 and Kafka 3.9, both local and started empty |

## Summary

| Level | Cases | Result |
|-------|------:|--------|
| Backend unit tests (JUnit 5, Mockito) | 31 | all passed |
| Frontend unit tests (Vitest) | 17 | all passed |
| Frontend production build and type check | – | passed |
| End to end through the gateway, from an empty database | 124 checks | all passed |
| Upgrade of a database already in use | 12 checks | all passed |
| Browser check of the development server | – | sign in, stock out, low stock alert, purchase order to receipt, stock and reports: no console errors |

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

Run by a temporary script, not part of the repository, against services started with
`scripts/start-all.ps1`.

| Area | Checked |
|------|---------|
| Registration | Sign in refused until an admin approves |
| Roles | Employee refused for accounts, warehouses, adjustments, back dating and ABC analysis |
| Catalogue | Warehouse, zone, category, supplier, product and CSV import created and read back |
| Stock | In, out, transfer, adjust; too large, over capacity and over stock refused |
| Alerts | Low stock alert and notification raised, acknowledged, then closed by a delivery |
| Purchasing | Submit, approve, send, partial and full receipt, reject; own approval refused |
| Reports | Summary, valuation, trend, ABC, forecast and idle stock answer |
| Account | Profile, single use refresh token, password change ends other sessions |
| Live updates | Notification stream connects |
| API documentation | All eight services and the Swagger page answer |

## Upgrade to Spring Boot 4

The same 124 checks were run on the previous version and on this one, and every response was
compared: status, message and field names. The differences:

| Difference | Effect |
|------------|--------|
| Text after the end of a JSON request body is now refused (400); before, it was ignored | A correct client is not affected |
| The `error` field of a 422 response reads `Unprocessable Content`, not `Unprocessable Entity` | The frontend shows `message`, not this field |
| `/actuator/health` also lists the `liveness` and `readiness` groups | None |
| The gateway's own `404` for a hidden endpoint writes its time with a `Z` suffix | None |

A second check covered a computer that is already in use. The previous version created the data,
then two of its services were stopped and an order was received, leaving messages unread in
Kafka. The new version started on the same database and broker, applied those messages once each,
returned the same records, and accepted a refresh token issued before the upgrade. Both versions
create identical tables, so `database/schema.sql` did not change.

Jackson 3, which Spring Boot 4 uses for JSON, refuses a request that leaves out a whole number
unless told otherwise. `common.yml` turns that off so requests behave as before.

## Security checks

| Attack tried | Result |
|--------------|--------|
| Token forged with the signing secret that used to be in the repository | Refused (401), at the gateway and at a service |
| Unsigned token | Refused (401), at the gateway and at a service |
| Anonymous request | Refused |
| SQL injection text in product search | Treated as plain text, no rows |
| Flood of registrations | Rate limited (429) |
| Repeated wrong passwords | Account locked |
| Network exposure | Services and Eureka listened on the loopback address only |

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
- **Backend:** every library the build resolves, test libraries included, compared with the
  [OSV](https://osv.dev) database. Before the move to Spring Boot 4, 12 of 247 had advisories; now
  1 of 278 does.

Removed by the upgrade: the advisories against Spring Framework 6.2, Spring Security 6.5,
Spring Boot 3.5, Spring Cloud 4.3, the Kafka 3.9 client and Reactor Core 3.7.

Still listed:

| Library | Note |
|---------|------|
| jjwt 0.12.6 | No fixed release yet (0.13.0 is affected too). Concerns encrypted (JWE) tokens; this application only accepts signed tokens |

**The Kafka broker is not covered by this scan.** The two Kafka advisories also apply to the
broker, and `docker-compose.yml` still runs Kafka 3.9.1. A broker is fixed from 4.2.2, 4.3.2 or
4.4.0. The compose file publishes it on the loopback address only.

Four versions are still set by hand in `backend/pom.xml` (lz4-java, snappy-java, Guava and
HttpClient 4), because the Kafka client and Eureka would otherwise bring releases with advisories.

These notes are a reading of the advisory texts, not a test of each one.

## Not tested

- A physical barcode scanner.
- `docker compose up` itself; the tests used a locally started Kafka and MySQL.
- Load and performance.
- Printing a purchase order, and downloading the planner CSV, in this run.
