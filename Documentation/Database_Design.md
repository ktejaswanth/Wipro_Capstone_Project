# Database design

MySQL 8. Each service owns one database and no service reads another one's tables. Tables are created by the services at start-up (Hibernate), and the same structure is exported in [`database/schema.sql`](../database/schema.sql).

**8 databases, 19 tables.**

## Entity relationship diagram

Solid lines are foreign keys inside one database. Dotted lines are references between services: the id is stored, but MySQL cannot enforce it across databases.

```mermaid
erDiagram
    accounts ||--o{ refresh_tokens : has
    categories ||--o{ products : groups
    warehouses ||--o{ zones : contains
    purchase_orders ||--|{ purchase_order_lines : lists
    purchase_orders ||--|{ purchase_order_history : records
    accounts ||..o| profiles : "same id"
    suppliers ||..o{ products : supplies
    products ||..o| product_snapshots : "copied to"
    products ||..o{ stock_items : "stocked as"
    warehouses ||..o{ stock_items : holds
    products ||..o{ stock_movements : moves
    warehouses ||..o{ stock_movements : in
    products ||..o{ low_stock_alerts : raises
    suppliers ||..o{ purchase_orders : receives
    warehouses ||..o{ purchase_orders : "delivered to"
    products ||..o{ purchase_order_lines : "ordered as"
    notifications ||..o{ notification_reads : "read by"
```

## `stockpilot_auth`

auth-service: who may sign in.

### accounts

One row per person who can sign in. Passwords are BCrypt hashes.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| active | boolean | yes |  |
| created_at | datetime(6) | yes |  |
| email | varchar(150) | yes | unique |
| failed_attempts | int | yes |  |
| full_name | varchar(100) | yes |  |
| last_login_at | datetime(6) |  |  |
| locked_until | datetime(6) |  |  |
| password_hash | varchar(255) | yes |  |
| role | enum: ADMIN, EMPLOYEE, MANAGER | yes |  |

### refresh_tokens

Issued refresh tokens, stored as hashes. Each can be used once.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| expires_at | datetime(6) | yes |  |
| revoked | boolean | yes |  |
| token_hash | varchar(64) | yes | unique |
| account_id | bigint | yes | foreign → accounts |

## `stockpilot_users`

user-service: staff directory, filled from account events.

### profiles

Contact and job details. `id` is the account id from the auth database.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| active | boolean | yes |  |
| created_at | datetime(6) | yes |  |
| department | varchar(80) |  |  |
| email | varchar(150) | yes |  |
| full_name | varchar(100) | yes |  |
| job_title | varchar(80) |  |  |
| phone | varchar(20) |  |  |
| role | enum: ADMIN, EMPLOYEE, MANAGER | yes |  |

## `stockpilot_products`

product-service: the catalogue.

### categories

Groups of products.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| color | varchar(7) |  |  |
| description | varchar(250) |  |  |
| name | varchar(80) | yes | unique |

### products

Catalogue items with prices and reorder rules. Archived, never deleted.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| active | boolean | yes |  |
| barcode | varchar(40) |  |  |
| cost_price | decimal(12,2) | yes |  |
| created_at | datetime(6) | yes |  |
| description | varchar(500) |  |  |
| name | varchar(150) | yes |  |
| reorder_level | int | yes |  |
| reorder_quantity | int | yes |  |
| selling_price | decimal(12,2) | yes |  |
| sku | varchar(40) | yes | unique |
| supplier_id | bigint |  |  |
| unit | varchar(20) | yes |  |
| updated_at | datetime(6) |  |  |
| category_id | bigint | yes | foreign → categories |

## `stockpilot_suppliers`

supplier-service: suppliers and how well they deliver.

### processed_events

Ids of events already handled, so a repeated message changes nothing.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| event_id | varchar(40) | yes | primary |

### suppliers

Supplier contacts, terms and delivery scorecard.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| address | varchar(250) |  |  |
| city | varchar(80) |  |  |
| code | varchar(20) | yes | unique |
| contact_person | varchar(100) |  |  |
| created_at | datetime(6) | yes |  |
| delivered_orders | int | yes |  |
| delivered_value | decimal(14,2) |  |  |
| email | varchar(150) | yes |  |
| lead_time_days | int | yes |  |
| name | varchar(150) | yes |  |
| on_time_deliveries | int | yes |  |
| payment_terms | varchar(60) |  |  |
| phone | varchar(20) |  |  |
| rating | int | yes |  |
| status | enum: ACTIVE, INACTIVE, ON_HOLD | yes |  |
| tax_id | varchar(20) |  |  |

## `stockpilot_warehouses`

warehouse-service: places that hold stock.

### warehouses

Warehouses with their capacity in units.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| active | boolean | yes |  |
| address | varchar(250) |  |  |
| capacity | int | yes |  |
| city | varchar(80) | yes |  |
| code | varchar(20) | yes | unique |
| manager_name | varchar(100) |  |  |
| name | varchar(100) | yes |  |

### zones

Areas inside a warehouse.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| capacity | int | yes |  |
| code | varchar(20) | yes | unique with warehouse_id |
| name | varchar(80) | yes |  |
| type | enum: COLD_STORAGE, DISPATCH, PICKING, RECEIVING, STORAGE | yes |  |
| warehouse_id | bigint | yes | foreign → warehouses, unique with code |

## `stockpilot_inventory`

inventory-service: how much is where, and every change to it.

### low_stock_alerts

One row per time a product fell to its reorder level.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| acknowledged_by | varchar(255) |  |  |
| created_at | datetime(6) |  |  |
| current_quantity | int | yes |  |
| product_id | bigint | yes |  |
| product_name | varchar(255) |  |  |
| reorder_level | int | yes |  |
| resolved_at | datetime(6) |  |  |
| sku | varchar(255) |  |  |
| status | enum: ACKNOWLEDGED, OPEN, RESOLVED | yes |  |
| suggested_quantity | int | yes |  |
| supplier_id | bigint |  |  |

### processed_events

Ids of events already handled, so a repeated message changes nothing.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| event_id | varchar(40) | yes | primary |

### product_snapshots

Copy of product data, kept up to date by product events.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| product_id | bigint | yes | primary |
| active | boolean | yes |  |
| category_name | varchar(80) |  |  |
| cost_price | decimal(12,2) |  |  |
| name | varchar(150) | yes |  |
| reorder_level | int | yes |  |
| reorder_quantity | int | yes |  |
| sku | varchar(40) | yes |  |
| supplier_id | bigint |  |  |
| unit | varchar(20) |  |  |

### stock_items

Current quantity of one product in one warehouse. `version` guards against lost updates.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| bin_location | varchar(30) |  |  |
| product_id | bigint | yes | unique with warehouse_id |
| quantity | int | yes |  |
| updated_at | datetime(6) |  |  |
| version | bigint | yes |  |
| warehouse_id | bigint | yes | unique with product_id |

### stock_movements

The ledger: every change, with the balance after it. Rows are only added.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| balance_after | int | yes |  |
| created_at | datetime(6) | yes |  |
| performed_by | varchar(100) |  |  |
| product_id | bigint | yes |  |
| quantity | int | yes |  |
| reason | varchar(250) |  |  |
| reference | varchar(40) | yes |  |
| type | enum: ADJUSTMENT, INWARD, OUTWARD, TRANSFER_IN, TRANSFER_OUT | yes |  |
| unit_cost | decimal(12,2) |  |  |
| warehouse_id | bigint | yes |  |

## `stockpilot_purchasing`

purchase-order-service: orders from draft to delivery.

### purchase_order_history

Who moved the order to which status, and when.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| actor | varchar(255) |  |  |
| comment | varchar(500) |  |  |
| occurred_at | datetime(6) |  |  |
| status | enum: APPROVED, CANCELLED, DRAFT, ORDERED, PARTIALLY_RECEIVED, PENDING_APPROVAL, RECEIVED, REJECTED | yes |  |
| order_id | bigint | yes | foreign → purchase_orders |

### purchase_order_lines

Products ordered and how many have arrived.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| product_id | bigint |  |  |
| product_name | varchar(255) |  |  |
| quantity | int | yes |  |
| received_quantity | int | yes |  |
| sku | varchar(255) |  |  |
| unit_price | decimal(12,2) |  |  |
| order_id | bigint | yes | foreign → purchase_orders |

### purchase_orders

Order header. `version` guards against lost updates.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| approved_by_name | varchar(255) |  |  |
| created_at | datetime(6) | yes |  |
| created_by_id | bigint |  |  |
| created_by_name | varchar(255) |  |  |
| expected_date | date |  |  |
| notes | varchar(500) |  |  |
| po_number | varchar(30) | yes | unique |
| status | enum: APPROVED, CANCELLED, DRAFT, ORDERED, PARTIALLY_RECEIVED, PENDING_APPROVAL, RECEIVED, REJECTED | yes |  |
| supplier_id | bigint | yes |  |
| supplier_name | varchar(255) |  |  |
| total_amount | decimal(14,2) |  |  |
| version | bigint | yes |  |
| warehouse_id | bigint | yes |  |
| warehouse_name | varchar(255) |  |  |

## `stockpilot_notifications`

notification-service: messages and who has read them.

### notification_reads

Which user has read which notification.

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| notification_id | bigint | yes | unique with user_id |
| user_id | bigint | yes | unique with notification_id |

### notifications

A message for a role (`audience`) or one person (`recipient_id`).

| Column | Type | Required | Key |
|--------|------|:--------:|-----|
| id | bigint | yes | primary |
| audience | varchar(60) |  |  |
| created_at | datetime(6) | yes |  |
| event_id | varchar(40) | yes | unique |
| link | varchar(255) |  |  |
| message | varchar(500) | yes |  |
| recipient_id | bigint |  |  |
| severity | enum: CRITICAL, INFO, SUCCESS, WARNING | yes |  |
| title | varchar(150) | yes |  |

## Design notes

- **Money** is `decimal`, never floating point.
- **Times** are stored as `datetime(6)` in UTC.
- **Names copied into orders** (supplier, warehouse, product) keep an old order readable even if the original is renamed.
- **Stock totals are not typed in by hand:** `stock_items` changes only together with a row in `stock_movements`, in the same transaction.
- **A new installation** has no rows except the three demo accounts and the profiles and notifications created from them.
