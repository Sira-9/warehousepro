/* WarehousePro - frontend-only; data lives in JS arrays, persisted to localStorage */
const $ = s => document.querySelector(s);
const today = () => new Date().toISOString().slice(0, 10);
const money = n => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

function seed() {
  return {
    products: [
      { id: 1, sku: 'PROD-001', name: 'Wireless Headphones', category: 'Electronics', price: 79.99, stock_quantity: 150, reorder_level: 20, location: 'A-03' },
      { id: 2, sku: 'PROD-002', name: 'Ergonomic Office Chair', category: 'Furniture', price: 249.99, stock_quantity: 45, reorder_level: 10, location: 'B-05' },
      { id: 3, sku: 'PROD-003', name: 'USB-C Charging Cable', category: 'Electronics', price: 12.5, stock_quantity: 8, reorder_level: 25, location: 'A-03' },
      { id: 4, sku: 'PROD-004', name: 'Standing Desk', category: 'Furniture', price: 420, stock_quantity: 0, reorder_level: 5, location: 'B-05' },
      { id: 5, sku: 'PROD-005', name: 'Packing Tape (36 rolls)', category: 'Supplies', price: 34, stock_quantity: 60, reorder_level: 15, location: 'C-01' },
      { id: 6, sku: 'PROD-006', name: 'Mechanical Keyboard', category: 'Electronics', price: 109, stock_quantity: 12, reorder_level: 12, location: 'A-04' }
    ],
    incoming: [
      { id: 1, product_id: 3, quantity: 100, supplier: 'VoltLink Ltd', received_date: today(), status: 'Ordered' },
      { id: 2, product_id: 4, quantity: 20, supplier: 'DeskWorks', received_date: today(), status: 'Ordered' }
    ],
    outgoing: [
      { id: 1, product_id: 1, quantity: 10, customer: 'Nova Retail', shipped_date: today(), status: 'Picking' }
    ],
    locations: [
      { id: 1, name: 'A-03', zone: 'Electronics', aisle: '3', bin: '12', capacity: 400 },
      { id: 2, name: 'A-04', zone: 'Electronics', aisle: '4', bin: '02', capacity: 100 },
      { id: 3, name: 'B-05', zone: 'Furniture', aisle: '5', bin: '08', capacity: 120 },
      { id: 4, name: 'C-01', zone: 'Supplies', aisle: '1', bin: '01', capacity: 200 }
    ],
    history: [
      { id: 1, product_id: 1, type: 'In', quantity: 150, date: today(), notes: 'Opening stock' },
      { id: 2, product_id: 2, type: 'In', quantity: 45, date: today(), notes: 'Opening stock' }
    ]
  };
}
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
let db = read('wp_db', null) || seed();
let users = read('wp_users', [{ name: 'Admin', email: 'admin@warehouse.com', pass: 'admin123' }]);
let session = read('wp_session', null);
let query = '';
const save = () => { try { localStorage.setItem('wp_db', JSON.stringify(db)); localStorage.setItem('wp_users', JSON.stringify(users)); } catch (e) {} };
const nid = a => Math.max(0, ...a.map(x => x.id)) + 1;
const prod = id => db.products.find(p => p.id == id);
const pname = id => (prod(id) || {}).name || 'Deleted product';
const log = (product_id, type, quantity, notes) => db.history.unshift({ id: nid(db.history), product_id, type, quantity, date: today(), notes });
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 2200); };

function stockStatus(p) {
  if (p.stock_quantity <= 0) return 'Out of Stock';
  if (p.stock_quantity <= p.reorder_level) {
    return db.incoming.some(i => i.product_id == p.id && i.status === 'Ordered') ? 'On Order' : 'Low Stock';
  }
  return 'In Stock';
}
const badge = s => `<span class="badge b-${s.split(' ')[0]}">${s}</span>`;
const table = (heads, rows) => rows.length
  ? `<div class="wrap"><table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  : '<div class="wrap"><div class="empty">Nothing here yet. Use the button above to add the first item.</div></div>';
const head = (t, btn) => `<div class="head"><h2>${t}</h2>${btn || ''}</div>`;
const prodOpts = () => db.products.map(p => [p.id, `${p.name} (${p.sku})`]);
const locOpts = () => db.locations.map(l => l.name);

/* ---------- Generic modal form ---------- */
function form(title, fields, cb) {
  $('#modal-title').textContent = title;
  $('#modal-err').textContent = '';
  $('#modal-body').innerHTML = fields.map(f => {
    if (f.o) return `<label>${f.l}<select name="${f.k}">${f.o.map(o => { o = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(o[0])}" ${f.v == o[0] ? 'selected' : ''}>${esc(o[1])}</option>`; }).join('')}</select></label>`;
    return `<label>${f.l}<input name="${f.k}" type="${f.t || 'text'}" value="${esc(f.v ?? '')}" required ${f.min != null ? `min="${f.min}"` : ''} step="any"></label>`;
  }).join('');
  $('#modal').hidden = false;
  $('#modal-form').onsubmit = e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    const err = cb(d);
    if (err) { $('#modal-err').textContent = err; return; }
    save(); $('#modal').hidden = true; renderAll();
  };
}
$('#modal-cancel').onclick = () => $('#modal').hidden = true;

/* ---------- Dashboard ---------- */
function dashboard() {
  const units = db.products.reduce((s, p) => s + p.stock_quantity, 0);
  const value = db.products.reduce((s, p) => s + p.stock_quantity * p.price, 0);
  const alerts = db.products.filter(p => ['Low Stock', 'Out of Stock'].includes(stockStatus(p)));
  const open = (a) => a.filter(x => !['Put away', 'Shipped'].includes(x.status));
  const usage = l => db.products.filter(p => p.location === l.name).reduce((s, p) => s + p.stock_quantity, 0);
  $('#dashboard').innerHTML = head('Dashboard') + `
  <div class="grid">
    <div class="card stat"><span>Products</span><b>${db.products.length}</b></div>
    <div class="card stat"><span>Units in stock</span><b>${units}</b></div>
    <div class="card stat"><span>Inventory value</span><b>${money(value)}</b></div>
    <div class="card stat"><span>Stock alerts</span><b>${alerts.length}</b></div>
    <div class="card stat"><span>Open incoming / outgoing</span><b>${open(db.incoming).length} / ${open(db.outgoing).length}</b></div>
  </div>
  <div class="grid two">
    <div class="card"><h3>Stock alerts</h3>${alerts.length ? alerts.map(p => `<div class="alert"><span>${esc(p.name)} <span class="muted">${p.stock_quantity} left, reorder at ${p.reorder_level}</span></span>${badge(stockStatus(p))}</div>`).join('') : '<p class="muted">All products are above their reorder level.</p>'}</div>
    <div class="card"><h3>Warehouse capacity</h3>${db.locations.length ? db.locations.map(l => { const u = usage(l), pct = Math.min(100, Math.round(u / l.capacity * 100)); return `<div>${esc(l.name)} <span class="muted">${esc(l.zone)}: ${u}/${l.capacity} units (${pct}%)</span><div class="bar"><i class="${pct > 90 ? 'hot' : ''}" style="width:${pct}%"></i></div></div>`; }).join('') : '<p class="muted">Add a location to track capacity.</p>'}</div>
  </div>
  <div class="grid two">
    <div class="card"><h3>Latest incoming</h3>${db.incoming.slice(-4).reverse().map(i => `<div class="alert"><span>${esc(pname(i.product_id))} x${i.quantity}</span>${badge(i.status)}</div>`).join('') || '<p class="muted">No incoming shipments.</p>'}</div>
    <div class="card"><h3>Latest outgoing</h3>${db.outgoing.slice(-4).reverse().map(o => `<div class="alert"><span>${esc(pname(o.product_id))} x${o.quantity}</span>${badge(o.status)}</div>`).join('') || '<p class="muted">No outgoing shipments.</p>'}</div>
  </div>`;
}

/* ---------- Products (CRUD) ---------- */
function productFields(p = {}) {
  return [
    { k: 'sku', l: 'SKU', v: p.sku }, { k: 'name', l: 'Name', v: p.name }, { k: 'category', l: 'Category', v: p.category },
    { k: 'price', l: 'Price ($)', t: 'number', min: 0, v: p.price }, { k: 'stock_quantity', l: 'Stock quantity', t: 'number', min: 0, v: p.stock_quantity },
    { k: 'reorder_level', l: 'Reorder level', t: 'number', min: 0, v: p.reorder_level }, { k: 'location', l: 'Location', o: locOpts(), v: p.location }
  ];
}
function cleanProduct(d, id) {
  if (db.products.some(p => p.sku.toLowerCase() === d.sku.trim().toLowerCase() && p.id != id)) return 'That SKU already exists. Use a unique SKU.';
  return { sku: d.sku.trim(), name: d.name.trim(), category: d.category.trim(), price: +d.price, stock_quantity: +d.stock_quantity, reorder_level: +d.reorder_level, location: d.location };
}
function addProduct() {
  form('Add product', productFields(), d => {
    const c = cleanProduct(d); if (typeof c === 'string') return c;
    const p = { id: nid(db.products), ...c }; db.products.push(p);
    if (p.stock_quantity) log(p.id, 'In', p.stock_quantity, 'Initial stock');
  });
}
function editProduct(id) {
  const p = prod(id);
  form('Edit product', productFields(p), d => {
    const c = cleanProduct(d, id); if (typeof c === 'string') return c;
    const diff = c.stock_quantity - p.stock_quantity;
    Object.assign(p, c);
    if (diff) log(id, diff > 0 ? 'In' : 'Out', Math.abs(diff), 'Edited product');
  });
}
function delProduct(id) {
  if (!confirm(`Delete ${pname(id)}? This cannot be undone.`)) return;
  db.products = db.products.filter(p => p.id != id); save(); renderAll(); toast('Product deleted');
}
function products() {
  const q = query.toLowerCase();
  const list = db.products.filter(p => !q || [p.name, p.sku, p.category].some(v => v.toLowerCase().includes(q)));
  $('#products').innerHTML = head('Products', '<button class="btn" onclick="addProduct()"><i class="fa-solid fa-plus"></i> Add product</button>') +
    table(['SKU', 'Name', 'Category', 'Price', 'Stock', 'Location', 'Status', 'Actions'], list.map(p => [esc(p.sku), esc(p.name), esc(p.category), money(p.price), p.stock_quantity, esc(p.location), badge(stockStatus(p)),
      `<button class="btn sm ghost" onclick="editProduct(${p.id})">Edit</button><button class="btn sm danger" onclick="delProduct(${p.id})">Delete</button>`]));
}

/* ---------- Stock ---------- */
function adjust(id) {
  form(`Adjust stock: ${pname(id)}`, [
    { k: 'type', l: 'Adjustment', o: [['In', 'Add stock'], ['Out', 'Remove stock']] },
    { k: 'qty', l: 'Quantity', t: 'number', min: 1 }, { k: 'notes', l: 'Reason', v: 'Cycle count' }
  ], d => {
    const p = prod(id), q = +d.qty;
    if (d.type === 'Out' && q > p.stock_quantity) return `Only ${p.stock_quantity} units in stock.`;
    p.stock_quantity += d.type === 'In' ? q : -q; log(id, d.type, q, d.notes);
  });
}
function stock() {
  const low = db.products.filter(p => ['Low Stock', 'Out of Stock'].includes(stockStatus(p)));
  $('#stock').innerHTML = head('Stock levels') +
    (low.length ? `<div class="card" style="margin-bottom:16px"><h3><i class="fa-solid fa-triangle-exclamation" style="color:var(--warn)"></i> Low stock alerts</h3>${low.map(p => `<div class="alert"><span>${esc(p.name)}: ${p.stock_quantity} left</span>${badge(stockStatus(p))}</div>`).join('')}</div>` : '') +
    table(['Product', 'On hand', 'Reorder level', 'Status', 'Actions'], db.products.map(p => [esc(p.name), p.stock_quantity, p.reorder_level, badge(stockStatus(p)), `<button class="btn sm" onclick="adjust(${p.id})">Adjust</button>`]));
}

/* ---------- Incoming ---------- */
function addIncoming() {
  if (!db.products.length) return toast('Add a product first');
  form('New purchase order', [{ k: 'product_id', l: 'Product', o: prodOpts() }, { k: 'quantity', l: 'Quantity', t: 'number', min: 1 }, { k: 'supplier', l: 'Supplier' }, { k: 'received_date', l: 'Expected date', t: 'date', v: today() }],
    d => { db.incoming.push({ id: nid(db.incoming), product_id: +d.product_id, quantity: +d.quantity, supplier: d.supplier, received_date: d.received_date, status: 'Ordered' }); });
}
function advanceIn(id) {
  const s = db.incoming.find(i => i.id == id);
  if (s.status === 'Ordered') {
    s.status = 'Received'; const p = prod(s.product_id);
    if (p) { p.stock_quantity += s.quantity; log(p.id, 'In', s.quantity, `PO #${s.id} from ${s.supplier}`); }
  } else if (s.status === 'Received') s.status = 'Put away';
  save(); renderAll(); toast(`PO #${id}: ${s.status}`);
}
function incoming() {
  $('#incoming').innerHTML = head('Incoming shipments', '<button class="btn" onclick="addIncoming()"><i class="fa-solid fa-plus"></i> New purchase order</button>') +
    table(['PO', 'Product', 'Qty', 'Supplier', 'Date', 'Status', 'Action'], db.incoming.map(i => [`#${i.id}`, esc(pname(i.product_id)), i.quantity, esc(i.supplier), i.received_date, badge(i.status),
      i.status === 'Ordered' ? `<button class="btn sm" onclick="advanceIn(${i.id})">Receive</button>` : i.status === 'Received' ? `<button class="btn sm" onclick="advanceIn(${i.id})">Put away</button>` : '<span class="muted">Done</span>']));
}

/* ---------- Outgoing ---------- */
function addOutgoing() {
  if (!db.products.length) return toast('Add a product first');
  form('New sales order', [{ k: 'product_id', l: 'Product', o: prodOpts() }, { k: 'quantity', l: 'Quantity', t: 'number', min: 1 }, { k: 'customer', l: 'Customer' }, { k: 'shipped_date', l: 'Ship date', t: 'date', v: today() }],
    d => { db.outgoing.push({ id: nid(db.outgoing), product_id: +d.product_id, quantity: +d.quantity, customer: d.customer, shipped_date: d.shipped_date, status: 'Picking' }); });
}
function advanceOut(id) {
  const o = db.outgoing.find(x => x.id == id), flow = ['Picking', 'Packed', 'Shipped'], p = prod(o.product_id);
  const next = flow[flow.indexOf(o.status) + 1];
  if (!next) return;
  if (next === 'Shipped') {
    if (!p || p.stock_quantity < o.quantity) return toast(`Not enough stock to ship (${p ? p.stock_quantity : 0} available)`);
    p.stock_quantity -= o.quantity; log(p.id, 'Out', o.quantity, `SO #${o.id} to ${o.customer}`);
  }
  o.status = next; save(); renderAll(); toast(`SO #${id}: ${next}`);
}
function outgoing() {
  const label = { Picking: 'Mark packed', Packed: 'Ship' };
  $('#outgoing').innerHTML = head('Outgoing shipments', '<button class="btn" onclick="addOutgoing()"><i class="fa-solid fa-plus"></i> New sales order</button>') +
    table(['SO', 'Product', 'Qty', 'Customer', 'Date', 'Status', 'Action'], db.outgoing.map(o => [`#${o.id}`, esc(pname(o.product_id)), o.quantity, esc(o.customer), o.shipped_date, badge(o.status),
      label[o.status] ? `<button class="btn sm" onclick="advanceOut(${o.id})">${label[o.status]}</button>` : '<span class="muted">Done</span>']));
}

/* ---------- Locations ---------- */
function addLocation() {
  form('Add location', [{ k: 'name', l: 'Bin / rack code (e.g. A-07)' }, { k: 'zone', l: 'Zone' }, { k: 'aisle', l: 'Aisle' }, { k: 'bin', l: 'Bin' }, { k: 'capacity', l: 'Capacity (units)', t: 'number', min: 1 }],
    d => {
      if (db.locations.some(l => l.name.toLowerCase() === d.name.trim().toLowerCase())) return 'That code is already used.';
      db.locations.push({ id: nid(db.locations), name: d.name.trim(), zone: d.zone, aisle: d.aisle, bin: d.bin, capacity: +d.capacity });
    });
}
function delLocation(id) {
  const l = db.locations.find(x => x.id == id);
  if (db.products.some(p => p.location === l.name)) return toast('Move products out of this location first');
  if (!confirm(`Delete location ${l.name}?`)) return;
  db.locations = db.locations.filter(x => x.id != id); save(); renderAll();
}
function locations() {
  const usage = l => db.products.filter(p => p.location === l.name).reduce((s, p) => s + p.stock_quantity, 0);
  $('#locations').innerHTML = head('Warehouse locations', '<button class="btn" onclick="addLocation()"><i class="fa-solid fa-plus"></i> Add location</button>') +
    table(['Code', 'Zone', 'Aisle', 'Bin', 'Used / Capacity', 'Actions'], db.locations.map(l => [esc(l.name), esc(l.zone), esc(l.aisle), esc(l.bin), `${usage(l)} / ${l.capacity}`, `<button class="btn sm danger" onclick="delLocation(${l.id})">Delete</button>`]));
}

/* ---------- Reports + CSV export ---------- */
function exportCSV(kind) {
  const sets = {
    stock: [['SKU', 'Name', 'Category', 'Quantity', 'Reorder level', 'Status'], db.products.map(p => [p.sku, p.name, p.category, p.stock_quantity, p.reorder_level, stockStatus(p)])],
    value: [['SKU', 'Name', 'Quantity', 'Unit price', 'Total value'], db.products.map(p => [p.sku, p.name, p.stock_quantity, p.price, (p.stock_quantity * p.price).toFixed(2)])],
    moves: [['Date', 'Product', 'Type', 'Quantity', 'Notes'], db.history.map(h => [h.date, pname(h.product_id), h.type, h.quantity, h.notes])]
  };
  const [h, rows] = sets[kind];
  const csv = [h, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `warehousepro-${kind}.csv`; a.click();
  toast('CSV downloaded');
}
function reports() {
  const total = db.products.reduce((s, p) => s + p.stock_quantity * p.price, 0);
  const btn = k => `<button class="btn ghost sm" onclick="exportCSV('${k}')"><i class="fa-solid fa-download"></i> Export CSV</button>`;
  $('#reports').innerHTML = head('Inventory reports', '<button class="btn ghost" onclick="window.print()"><i class="fa-solid fa-print"></i> Print / save as PDF</button>') +
    `<div class="head"><h3>Stock report</h3>${btn('stock')}</div>` +
    table(['SKU', 'Product', 'Category', 'Qty', 'Status'], db.products.map(p => [esc(p.sku), esc(p.name), esc(p.category), p.stock_quantity, badge(stockStatus(p))])) +
    `<div class="head"><h3>Valuation: ${money(total)}</h3>${btn('value')}</div>` +
    table(['Product', 'Qty', 'Unit price', 'Value'], db.products.map(p => [esc(p.name), p.stock_quantity, money(p.price), money(p.stock_quantity * p.price)])) +
    `<div class="head"><h3>Movement history</h3>${btn('moves')}</div>` +
    table(['Date', 'Product', 'Type', 'Qty', 'Notes'], db.history.slice(0, 50).map(h => [h.date, esc(pname(h.product_id)), h.type === 'In' ? '<span class="badge b-In">In</span>' : '<span class="badge b-Out">Out</span>', h.quantity, esc(h.notes)]));
}

/* ---------- Routing ---------- */
const views = { dashboard, products, stock, incoming, outgoing, locations, reports };
function renderAll() { Object.values(views).forEach(f => f()); route(); }
function route() {
  const id = (location.hash || '#dashboard').slice(1);
  const cur = views[id] ? id : 'dashboard';
  document.querySelectorAll('section').forEach(s => s.classList.toggle('show', s.id === cur));
  document.querySelectorAll('.nav-links a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + cur));
  $('#sidebar').classList.remove('open');
}
window.addEventListener('hashchange', route);
$('#search').oninput = e => { query = e.target.value; if (location.hash !== '#products') location.hash = '#products'; products(); };
$('#menu').onclick = () => $('#sidebar').classList.toggle('open');
$('#dark').onclick = () => { document.body.classList.toggle('dark'); try { localStorage.setItem('wp_dark', document.body.classList.contains('dark') ? '1' : ''); } catch (e) {} };
if (read('wp_dark', '')) document.body.classList.add('dark');

/* ---------- Login / Register (simulated) ---------- */
let registering = false;
function showAuth() {
  $('#auth').hidden = !!session;
  if (session) $('#user').textContent = session.name;
}
$('#auth-switch').onclick = e => {
  e.preventDefault(); registering = !registering;
  $('#a-name').hidden = !registering; $('#a-name').required = registering;
  $('#auth-title').textContent = $('#auth-btn').textContent = registering ? 'Create account' : 'Sign in';
  $('#auth-switch').textContent = registering ? 'I already have an account' : 'Create an account';
  $('#auth-err').textContent = '';
};
$('#auth-form').onsubmit = e => {
  e.preventDefault();
  const email = $('#a-email').value.trim().toLowerCase(), pass = $('#a-pass').value;
  if (registering) {
    if (users.some(u => u.email === email)) { $('#auth-err').textContent = 'An account with this email already exists.'; return; }
    users.push({ name: $('#a-name').value.trim(), email, pass }); save();
    session = users[users.length - 1];
  } else {
    session = users.find(u => u.email === email && u.pass === pass);
    if (!session) { $('#auth-err').textContent = 'Email or password is incorrect.'; return; }
  }
  try { localStorage.setItem('wp_session', JSON.stringify(session)); } catch (err) {}
  e.target.reset(); showAuth();
};
$('#logout').onclick = () => { session = null; try { localStorage.removeItem('wp_session'); } catch (e) {} showAuth(); };

showAuth();
renderAll();
