// Fills an empty installation with demo data through the public API.
// Usage: node scripts/seed-demo-data.mjs [gatewayUrl]
const base = process.argv[2] ?? 'http://localhost:8090';
const password = process.env.DEMO_PASSWORD ?? 'Password@123';

async function call(method, path, body, token) {
  const response = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new Error(`${method} ${path} -> ${response.status}: ${data?.message ?? text}`);
  }
  return data;
}

const login = async (email) =>
  (await call('POST', '/api/auth/login', { email, password })).accessToken;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Small seeded generator so every run produces the same data.
let seed = 42;
const random = (min, max) => {
  seed = (seed * 16807) % 2147483647;
  return min + (seed % (max - min + 1));
};

const daysAgo = (days) => new Date(Date.now() - days * 86_400_000).toISOString();
const daysAhead = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

const admin = await login('admin@stockpilot.local');
const manager = await login('manager@stockpilot.local');
const employee = await login('employee@stockpilot.local');

const existing = await call('GET', '/api/products?size=1', null, admin);
if (existing.totalElements > 0) {
  console.log('Products already exist, so nothing was added.');
  process.exit(0);
}

console.log('Creating categories...');
const categories = {};
for (const [name, color, description] of [
  ['Electronics', '#6366f1', 'Scanners, sensors and accessories'],
  ['Tools & Hardware', '#f59e0b', 'Hand and power tools'],
  ['Packaging', '#10b981', 'Cartons, tape and wrapping'],
  ['Safety Gear', '#ef4444', 'Personal protective equipment'],
  ['Office Supplies', '#0ea5e9', 'Stationery and consumables'],
]) {
  categories[name] = await call('POST', '/api/categories', { name, color, description }, admin);
}

console.log('Creating suppliers...');
const suppliers = [];
for (const [code, name, contactPerson, city, leadTimeDays, rating] of [
  ['SUP-001', 'Deccan Electronics', 'Kiran Rao', 'Hyderabad', 7, 5],
  ['SUP-002', 'Krishna Tools Co', 'Lakshmi Devi', 'Vijayawada', 5, 4],
  ['SUP-003', 'PackRight Industries', 'Imran Shaik', 'Guntur', 3, 4],
  ['SUP-004', 'SafeWorks India', 'Neha Sharma', 'Bengaluru', 10, 3],
  ['SUP-005', 'Coastal Stationers', 'Ramesh Babu', 'Visakhapatnam', 4, 4],
]) {
  suppliers.push(await call('POST', '/api/suppliers', {
    code, name, contactPerson, city, leadTimeDays, rating,
    email: `sales@${name.toLowerCase().replace(/[^a-z]/g, '')}.example.com`,
    phone: `+91 98${random(10000000, 99999999)}`,
    paymentTerms: 'Net 30',
  }, admin));
}

console.log('Creating warehouses...');
const warehouses = [];
for (const [code, name, city, capacity, managerName] of [
  ['VJA-01', 'Vijayawada Central', 'Vijayawada', 12000, 'Manoj Manager'],
  ['HYD-01', 'Hyderabad Hub', 'Hyderabad', 9000, 'Sita Reddy'],
  ['BLR-01', 'Bengaluru Depot', 'Bengaluru', 6000, 'Arjun Nair'],
]) {
  const warehouse = await call('POST', '/api/warehouses',
    { code, name, city, capacity, managerName, address: `Industrial Area, ${city}` }, admin);
  for (const [zoneCode, zoneName, type, share] of [
    ['RCV', 'Receiving bay', 'RECEIVING', 0.1],
    ['STG', 'Bulk storage', 'STORAGE', 0.6],
    ['PCK', 'Picking aisles', 'PICKING', 0.2],
  ]) {
    await call('POST', `/api/warehouses/${warehouse.id}/zones`,
      { code: zoneCode, name: zoneName, type, capacity: Math.floor(capacity * share) }, admin);
  }
  warehouses.push(warehouse);
}

console.log('Creating products...');
// sku, name, category, supplier index, unit, cost, price, reorder level, reorder quantity
const catalog = [
  ['EL-1001', 'Barcode Scanner', 'Electronics', 0, 'pcs', 1850, 2600, 25, 60],
  ['EL-1002', 'Thermal Label Printer', 'Electronics', 0, 'pcs', 6400, 8900, 10, 25],
  ['EL-1003', 'RFID Tag Roll', 'Electronics', 0, 'roll', 420, 650, 80, 200],
  ['EL-1004', 'Temperature Sensor', 'Electronics', 0, 'pcs', 310, 520, 60, 150],
  ['EL-1005', 'Handheld Terminal', 'Electronics', 0, 'pcs', 14500, 18900, 8, 15],
  ['TL-2001', 'Cordless Drill', 'Tools & Hardware', 1, 'pcs', 3200, 4500, 20, 40],
  ['TL-2002', 'Utility Knife', 'Tools & Hardware', 1, 'pcs', 85, 150, 100, 300],
  ['TL-2003', 'Measuring Tape 5m', 'Tools & Hardware', 1, 'pcs', 120, 220, 75, 200],
  ['TL-2004', 'Pallet Jack', 'Tools & Hardware', 1, 'pcs', 17800, 23500, 4, 6],
  ['TL-2005', 'Socket Wrench Set', 'Tools & Hardware', 1, 'set', 1450, 2100, 15, 40],
  ['PK-3001', 'Corrugated Carton L', 'Packaging', 2, 'pcs', 38, 60, 500, 1500],
  ['PK-3002', 'Corrugated Carton S', 'Packaging', 2, 'pcs', 18, 32, 600, 2000],
  ['PK-3003', 'Packing Tape 48mm', 'Packaging', 2, 'roll', 42, 75, 200, 600],
  ['PK-3004', 'Bubble Wrap 100m', 'Packaging', 2, 'roll', 640, 980, 30, 80],
  ['PK-3005', 'Stretch Film', 'Packaging', 2, 'roll', 380, 590, 50, 120],
  ['SF-4001', 'Safety Helmet', 'Safety Gear', 3, 'pcs', 240, 420, 60, 150],
  ['SF-4002', 'Hi-Vis Vest', 'Safety Gear', 3, 'pcs', 130, 260, 80, 200],
  ['SF-4003', 'Cut Resistant Gloves', 'Safety Gear', 3, 'pair', 175, 320, 120, 300],
  ['SF-4004', 'Safety Shoes', 'Safety Gear', 3, 'pair', 980, 1550, 40, 90],
  ['OF-5001', 'A4 Paper Ream', 'Office Supplies', 4, 'ream', 245, 330, 100, 250],
  ['OF-5002', 'Permanent Marker', 'Office Supplies', 4, 'pcs', 18, 35, 150, 500],
  ['OF-5003', 'Thermal Printer Paper', 'Office Supplies', 4, 'roll', 55, 95, 120, 400],
];
const products = [];
for (const [sku, name, category, supplier, unit, costPrice, sellingPrice, reorderLevel, reorderQuantity]
  of catalog) {
  products.push(await call('POST', '/api/products', {
    sku, name, unit, costPrice, sellingPrice, reorderLevel, reorderQuantity,
    categoryId: categories[category].id,
    supplierId: suppliers[supplier].id,
    barcode: `890${random(1000000000, 1999999999)}`,
    description: `${name} supplied by ${suppliers[supplier].name}`,
  }, admin));
}
await sleep(4000); // let the product events reach inventory

console.log('Recording stock history (this takes a minute)...');
for (const [index, product] of products.entries()) {
  const level = product.reorderLevel;
  const homes = [warehouses[index % 3], warehouses[(index + 1) % 3]];
  // Every fifth product is stocked thinly so that some alerts appear.
  const thin = index % 5 === 0;
  const opening = thin ? Math.ceil(level * 0.7) : Math.ceil(level * 2.2);

  for (const [position, warehouse] of homes.entries()) {
    const quantity = Math.max(1, position === 0 ? opening : Math.ceil(opening / 2));
    await call('POST', '/api/inventory/inward', {
      productId: product.id, warehouseId: warehouse.id, quantity,
      reason: 'Opening stock', binLocation: `A${(index % 8) + 1}-${position + 1}`,
      occurredAt: daysAgo(45),
    }, admin);
  }

  let remaining = opening;
  for (let day = 28 - random(0, 5); day >= 0 && index % 7 !== 6; day -= random(4, 8)) {
    const quantity = Math.max(1, Math.floor(opening * random(4, 12) / 100));
    if (quantity > remaining) break;
    remaining -= quantity;
    await call('POST', '/api/inventory/outward', {
      productId: product.id, warehouseId: homes[0].id, quantity,
      reason: 'Customer order', occurredAt: daysAgo(day),
    }, admin);
  }
}

await call('POST', '/api/inventory/transfer', {
  productId: products[1].id, fromWarehouseId: warehouses[1].id, toWarehouseId: warehouses[0].id,
  quantity: 4, reason: 'Balancing stock',
}, manager);

console.log('Raising purchase orders...');
const order = (supplier, warehouse, lines, token) => call('POST', '/api/purchase-orders', {
  supplierId: suppliers[supplier].id,
  warehouseId: warehouses[warehouse].id,
  expectedDate: daysAhead(suppliers[supplier].leadTimeDays),
  lines: lines.map(([product, quantity]) => ({ productId: products[product].id, quantity })),
}, token);

const step = (id, action, token, body = {}) =>
  call('POST', `/api/purchase-orders/${id}/${action}`, body, token);

const received = await order(2, 0, [[10, 400], [12, 100]], manager);
await step(received.summary.id, 'submit', manager);
await step(received.summary.id, 'approve', admin);
await step(received.summary.id, 'order', admin);
await step(received.summary.id, 'receive', employee, {
  lines: received.lines.map((line) => ({ lineId: line.id, quantity: line.quantity })),
});

const inTransit = await order(0, 1, [[0, 60], [4, 15]], manager);
await step(inTransit.summary.id, 'submit', manager);
await step(inTransit.summary.id, 'approve', admin);
await step(inTransit.summary.id, 'order', admin);

const waiting = await order(1, 0, [[5, 40], [9, 40]], employee);
await step(waiting.summary.id, 'submit', employee);

await order(3, 2, [[15, 150], [16, 200]], employee);

await sleep(3000);
const summary = await call('GET', '/api/inventory/reports/summary', null, admin);
const notifications = await call('GET', '/api/notifications', null, admin);
console.log('Done.', summary, `notifications: ${notifications.length}`);
