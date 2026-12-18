const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PORT = process.env.PORT || 3000;
const ROOT_DIR = __dirname;
const DB_PATH = path.join(ROOT_DIR, 'db.json');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

// In-memory session store: token -> { userId, expiresAt }
const sessions = new Map();

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, storedHash) {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derived, 'hex'));
}

function createInitialData() {
  const farmer1Id = 'farm-1';
  const farmer2Id = 'farm-2';
  const farmer3Id = 'farm-3';
  const customer1Id = 'cust-1';

  return {
    users: [
      {
        id: farmer1Id,
        name: 'Elena Vance',
        email: 'farmer@localmarket.com',
        passwordHash: hashPassword('farm123'),
        role: 'farmer',
        farmName: 'Green Valley Farm',
        location: 'North Ridge, 4 miles away',
        bio: 'Certified organic vegetables and heirloom greens grown without synthetic pesticides.',
        createdAt: new Date().toISOString(),
      },
      {
        id: farmer2Id,
        name: 'Marcus Thorne',
        email: 'orchard@localmarket.com',
        passwordHash: hashPassword('farm123'),
        role: 'farmer',
        farmName: 'Suncrest Orchard & Apiary',
        location: 'Sunny Creek, 7 miles away',
        bio: 'Tree-ripened stone fruits, crisp apples, and raw wildflower honey.',
        createdAt: new Date().toISOString(),
      },
      {
        id: farmer3Id,
        name: 'Clara Jensen',
        email: 'meadow@localmarket.com',
        passwordHash: hashPassword('farm123'),
        role: 'farmer',
        farmName: 'Meadowbrook Dairy & Bakery',
        location: 'West Meadow, 5 miles away',
        bio: 'Pasture-raised eggs, small-batch sourdough, and cultured farmstead butter.',
        createdAt: new Date().toISOString(),
      },
      {
        id: customer1Id,
        name: 'Samira Patel',
        email: 'customer@localmarket.com',
        passwordHash: hashPassword('market123'),
        role: 'customer',
        farmName: null,
        location: 'Downtown',
        createdAt: new Date().toISOString(),
      },
    ],
    products: [
      {
        id: 'prod-1',
        farmerId: farmer1Id,
        farmName: 'Green Valley Farm',
        name: 'Heirloom Cherokee Tomatoes',
        category: 'Vegetables',
        price: 4.5,
        unit: 'lb',
        stock: 34,
        organic: true,
        emoji: '🍅',
        description: 'Vine-ripened, juicy purple-red heirloom tomatoes harvested this morning.',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'prod-2',
        farmerId: farmer1Id,
        farmName: 'Green Valley Farm',
        name: 'Tuscan Lacinato Kale',
        category: 'Vegetables',
        price: 3.25,
        unit: 'bunch',
        stock: 22,
        organic: true,
        emoji: '🥬',
        description: 'Tender dark-green dino kale leaves, crisp and sweet after cool nights.',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'prod-3',
        farmerId: farmer1Id,
        farmName: 'Green Valley Farm',
        name: 'Rainbow Carrots',
        category: 'Vegetables',
        price: 3.75,
        unit: 'bunch',
        stock: 18,
        organic: true,
        emoji: '🥕',
        description: 'Sweet purple, yellow, and orange carrots with fresh tops still attached.',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'prod-4',
        farmerId: farmer2Id,
        farmName: 'Suncrest Orchard & Apiary',
        name: 'Honeycrisp Apples',
        category: 'Fruits',
        price: 3.99,
        unit: 'lb',
        stock: 45,
        organic: true,
        emoji: '🍎',
        description: 'Extra-crisp, balanced sweet-tart orchard apples.',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'prod-5',
        farmerId: farmer2Id,
        farmName: 'Suncrest Orchard & Apiary',
        name: 'Raw Wildflower Honey',
        category: 'Honey & Jams',
        price: 11.5,
        unit: '12 oz jar',
        stock: 15,
        organic: true,
        emoji: '🍯',
        description: 'Unfiltered, cold-extracted local honey from clover and meadow wildflowers.',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'prod-6',
        farmerId: farmer2Id,
        farmName: 'Suncrest Orchard & Apiary',
        name: 'Sun-Ripened Strawberries',
        category: 'Fruits',
        price: 5.5,
        unit: 'pint',
        stock: 20,
        organic: false,
        emoji: '🍓',
        description: 'Fragrant, deep-red berries picked at peak sweetness.',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'prod-7',
        farmerId: farmer3Id,
        farmName: 'Meadowbrook Dairy & Bakery',
        name: 'Pasture-Raised Brown Eggs',
        category: 'Dairy & Eggs',
        price: 6.25,
        unit: 'dozen',
        stock: 28,
        organic: true,
        emoji: '🥚',
        description: 'Rich amber yolks from hens roaming open clover pastures.',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'prod-8',
        farmerId: farmer3Id,
        farmName: 'Meadowbrook Dairy & Bakery',
        name: 'Country Sourdough Boule',
        category: 'Bakery',
        price: 7.5,
        unit: 'loaf',
        stock: 12,
        organic: false,
        emoji: '🍞',
        description: '24-hour fermented stone-milled wheat loaf with a blistered crust.',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'prod-9',
        farmerId: farmer1Id,
        farmName: 'Green Valley Farm',
        name: 'Fresh Sweet Basil',
        category: 'Herbs',
        price: 2.75,
        unit: 'bunch',
        stock: 30,
        organic: true,
        emoji: '🌿',
        description: 'Aromatic Genovese basil cut fresh for pesto, salads, and pasta.',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'prod-10',
        farmerId: farmer3Id,
        farmName: 'Meadowbrook Dairy & Bakery',
        name: 'Cultured Sea Salt Butter',
        category: 'Dairy & Eggs',
        price: 6.75,
        unit: '8 oz',
        stock: 14,
        organic: true,
        emoji: '🧈',
        description: 'Small-batch churned creamery butter with flaky sea salt.',
        createdAt: new Date().toISOString(),
      },
    ],
    orders: [
      {
        id: 'ord-1001',
        customerId: customer1Id,
        customerName: 'Samira Patel',
        customerEmail: 'customer@localmarket.com',
        items: [
          {
            productId: 'prod-1',
            name: 'Heirloom Cherokee Tomatoes',
            farmerId: farmer1Id,
            farmName: 'Green Valley Farm',
            price: 4.5,
            unit: 'lb',
            quantity: 2,
          },
          {
            productId: 'prod-8',
            name: 'Country Sourdough Boule',
            farmerId: farmer3Id,
            farmName: 'Meadowbrook Dairy & Bakery',
            price: 7.5,
            unit: 'loaf',
            quantity: 1,
          },
        ],
        total: 16.5,
        fulfillmentType: 'pickup',
        fulfillmentDetails: 'Saturday Market Stall #4 (9:00 AM - 1:00 PM)',
        status: 'Ready for Pickup',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
    ],
  };
}

function loadDb() {
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialData();
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function saveDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function sanitizeUser(user) {
  const { passwordHash, ...safe } = user;
  return safe;
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) {
        reject(new Error('Request body too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function getAuthUser(req, db) {
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return null;
  }
  const user = db.users.find((u) => u.id === session.userId);
  return user ? { user, token } : null;
}

function createSession(userId) {
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, {
    userId,
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
  return token;
}

async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;
  const method = req.method;
  const db = loadDb();

  // Auth: Register
  if (pathname === '/api/auth/register' && method === 'POST') {
    const body = await readJsonBody(req);
    const name = (body.name || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';
    const role = body.role === 'farmer' ? 'farmer' : 'customer';
    const farmName = role === 'farmer' ? (body.farmName || '').trim() : null;
    const location = (body.location || 'Local Area').trim();

    if (!name || !email || password.length < 6) {
      return sendJson(res, 400, { error: 'Name, valid email, and password (6+ chars) are required.' });
    }
    if (role === 'farmer' && !farmName) {
      return sendJson(res, 400, { error: 'Farm name is required for farmer accounts.' });
    }
    if (db.users.some((u) => u.email === email)) {
      return sendJson(res, 409, { error: 'An account with this email already exists.' });
    }

    const newUser = {
      id: `${role === 'farmer' ? 'farm' : 'cust'}-${crypto.randomBytes(4).toString('hex')}`,
      name,
      email,
      passwordHash: hashPassword(password),
      role,
      farmName,
      location,
      bio: role === 'farmer' ? 'Fresh local produce straight from our farm.' : undefined,
      createdAt: new Date().toISOString(),
    };
    db.users.push(newUser);
    saveDb(db);

    const token = createSession(newUser.id);
    return sendJson(res, 201, { token, user: sanitizeUser(newUser) });
  }

  // Auth: Login
  if (pathname === '/api/auth/login' && method === 'POST') {
    const body = await readJsonBody(req);
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';

    const user = db.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return sendJson(res, 401, { error: 'Invalid email or password.' });
    }

    const token = createSession(user.id);
    return sendJson(res, 200, { token, user: sanitizeUser(user) });
  }

  // Auth: Logout
  if (pathname === '/api/auth/logout' && method === 'POST') {
    const auth = getAuthUser(req, db);
    if (auth) sessions.delete(auth.token);
    return sendJson(res, 200, { ok: true });
  }

  // Auth: Current user
  if (pathname === '/api/auth/me' && method === 'GET') {
    const auth = getAuthUser(req, db);
    if (!auth) return sendJson(res, 401, { error: 'Not authenticated' });
    return sendJson(res, 200, { user: sanitizeUser(auth.user) });
  }

  // Farms directory
  if (pathname === '/api/farms' && method === 'GET') {
    const farms = db.users
      .filter((u) => u.role === 'farmer')
      .map((f) => ({
        id: f.id,
        farmName: f.farmName,
        ownerName: f.name,
        location: f.location || 'Local Area',
        bio: f.bio || 'Fresh local produce.',
        productCount: db.products.filter((p) => p.farmerId === f.id && p.stock > 0).length,
      }));
    return sendJson(res, 200, { farms });
  }

  // Products: List
  if (pathname === '/api/products' && method === 'GET') {
    const category = urlObj.searchParams.get('category');
    const search = (urlObj.searchParams.get('search') || '').trim().toLowerCase();
    const organic = urlObj.searchParams.get('organic');
    const farmerId = urlObj.searchParams.get('farmerId');

    let items = db.products;
    if (category && category !== 'All') {
      items = items.filter((p) => p.category === category);
    }
    if (organic === 'true') {
      items = items.filter((p) => p.organic);
    }
    if (farmerId) {
      items = items.filter((p) => p.farmerId === farmerId);
    }
    if (search) {
      items = items.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.farmName.toLowerCase().includes(search) ||
          p.description.toLowerCase().includes(search)
      );
    }
    return sendJson(res, 200, { products: items });
  }

  // Products: Create (Farmer only)
  if (pathname === '/api/products' && method === 'POST') {
    const auth = getAuthUser(req, db);
    if (!auth) return sendJson(res, 401, { error: 'Authentication required' });
    if (auth.user.role !== 'farmer') {
      return sendJson(res, 403, { error: 'Only farmer accounts can add produce.' });
    }

    const body = await readJsonBody(req);
    const name = (body.name || '').trim();
    const category = (body.category || 'Vegetables').trim();
    const price = Number(body.price);
    const unit = (body.unit || 'lb').trim();
    const stock = Number(body.stock);
    const organic = Boolean(body.organic);
    const emoji = (body.emoji || '🌾').trim();
    const description = (body.description || '').trim();

    if (!name || !Number.isFinite(price) || price <= 0 || !Number.isFinite(stock) || stock < 0) {
      return sendJson(res, 400, { error: 'Valid name, positive price, and non-negative stock are required.' });
    }

    const product = {
      id: `prod-${crypto.randomBytes(4).toString('hex')}`,
      farmerId: auth.user.id,
      farmName: auth.user.farmName || auth.user.name,
      name,
      category,
      price: Math.round(price * 100) / 100,
      unit,
      stock: Math.floor(stock),
      organic,
      emoji,
      description: description || `Fresh ${name.toLowerCase()} from ${auth.user.farmName}.`,
      createdAt: new Date().toISOString(),
    };
    db.products.unshift(product);
    saveDb(db);
    return sendJson(res, 201, { product });
  }

  // Products: Update or Delete by ID
  const productMatch = pathname.match(/^\/api\/products\/([^/]+)$/);
  if (productMatch && (method === 'PUT' || method === 'DELETE')) {
    const auth = getAuthUser(req, db);
    if (!auth) return sendJson(res, 401, { error: 'Authentication required' });

    const productId = productMatch[1];
    const index = db.products.findIndex((p) => p.id === productId);
    if (index === -1) return sendJson(res, 404, { error: 'Product not found' });

    const existing = db.products[index];
    if (existing.farmerId !== auth.user.id) {
      return sendJson(res, 403, { error: 'You can only modify your own farm produce.' });
    }

    if (method === 'DELETE') {
      db.products.splice(index, 1);
      saveDb(db);
      return sendJson(res, 200, { ok: true });
    }

    const body = await readJsonBody(req);
    const updated = {
      ...existing,
      name: body.name !== undefined ? String(body.name).trim() : existing.name,
      category: body.category !== undefined ? String(body.category).trim() : existing.category,
      price: body.price !== undefined ? Math.round(Number(body.price) * 100) / 100 : existing.price,
      unit: body.unit !== undefined ? String(body.unit).trim() : existing.unit,
      stock: body.stock !== undefined ? Math.max(0, Math.floor(Number(body.stock))) : existing.stock,
      organic: body.organic !== undefined ? Boolean(body.organic) : existing.organic,
      emoji: body.emoji !== undefined ? String(body.emoji).trim() : existing.emoji,
      description: body.description !== undefined ? String(body.description).trim() : existing.description,
    };

    if (!updated.name || !Number.isFinite(updated.price) || updated.price <= 0) {
      return sendJson(res, 400, { error: 'Invalid product fields.' });
    }

    db.products[index] = updated;
    saveDb(db);
    return sendJson(res, 200, { product: updated });
  }

  // Orders: List
  if (pathname === '/api/orders' && method === 'GET') {
    const auth = getAuthUser(req, db);
    if (!auth) return sendJson(res, 401, { error: 'Authentication required' });

    let orders;
    if (auth.user.role === 'farmer') {
      orders = db.orders.filter((o) =>
        o.items.some((item) => item.farmerId === auth.user.id)
      );
    } else {
      orders = db.orders.filter((o) => o.customerId === auth.user.id);
    }
    return sendJson(res, 200, { orders });
  }

  // Orders: Create
  if (pathname === '/api/orders' && method === 'POST') {
    const auth = getAuthUser(req, db);
    if (!auth) return sendJson(res, 401, { error: 'Please sign in to place an order.' });

    const body = await readJsonBody(req);
    const requestedItems = Array.isArray(body.items) ? body.items : [];
    const fulfillmentType = body.fulfillmentType === 'delivery' ? 'delivery' : 'pickup';
    const fulfillmentDetails = (body.fulfillmentDetails || '').trim();

    if (requestedItems.length === 0) {
      return sendJson(res, 400, { error: 'Your cart is empty.' });
    }

    const orderItems = [];
    let total = 0;

    for (const reqItem of requestedItems) {
      const qty = Math.floor(Number(reqItem.quantity));
      if (!Number.isFinite(qty) || qty <= 0) {
        return sendJson(res, 400, { error: 'Invalid item quantity.' });
      }
      const product = db.products.find((p) => p.id === reqItem.productId);
      if (!product) {
        return sendJson(res, 404, { error: `Product ${reqItem.productId} not found.` });
      }
      if (product.stock < qty) {
        return sendJson(res, 400, {
          error: `Only ${product.stock} ${product.unit} of ${product.name} left in stock.`,
        });
      }
      product.stock -= qty;
      const lineTotal = product.price * qty;
      total += lineTotal;
      orderItems.push({
        productId: product.id,
        name: product.name,
        farmerId: product.farmerId,
        farmName: product.farmName,
        price: product.price,
        unit: product.unit,
        quantity: qty,
      });
    }

    const order = {
      id: `ord-${Math.floor(1000 + Math.random() * 9000)}`,
      customerId: auth.user.id,
      customerName: auth.user.name,
      customerEmail: auth.user.email,
      items: orderItems,
      total: Math.round(total * 100) / 100,
      fulfillmentType,
      fulfillmentDetails:
        fulfillmentDetails ||
        (fulfillmentType === 'pickup'
          ? 'Saturday Market Central Pavilion (9:00 AM - 1:00 PM)'
          : 'Local Same-Day Farmstead Delivery'),
      status: 'Pending',
      createdAt: new Date().toISOString(),
    };

    db.orders.unshift(order);
    saveDb(db);
    return sendJson(res, 201, { order });
  }

  // Orders: Update status (Farmer only)
  const orderStatusMatch = pathname.match(/^\/api\/orders\/([^/]+)\/status$/);
  if (orderStatusMatch && method === 'PATCH') {
    const auth = getAuthUser(req, db);
    if (!auth) return sendJson(res, 401, { error: 'Authentication required' });
    if (auth.user.role !== 'farmer') {
      return sendJson(res, 403, { error: 'Only farmers can update order status.' });
    }

    const orderId = orderStatusMatch[1];
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) return sendJson(res, 404, { error: 'Order not found' });

    const involvesFarmer = order.items.some((i) => i.farmerId === auth.user.id);
    if (!involvesFarmer) {
      return sendJson(res, 403, { error: 'This order does not include your produce.' });
    }

    const body = await readJsonBody(req);
    const allowed = ['Pending', 'Confirmed', 'Ready for Pickup', 'Completed'];
    if (!allowed.includes(body.status)) {
      return sendJson(res, 400, { error: 'Invalid status value.' });
    }

    order.status = body.status;
    saveDb(db);
    return sendJson(res, 200, { order });
  }

  return sendJson(res, 404, { error: 'API route not found' });
}

function serveStatic(req, res, urlObj) {
  let reqPath = urlObj.pathname === '/' ? '/index.html' : urlObj.pathname;
  const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  const filePath = path.join(ROOT_DIR, safePath);

  if (!filePath.startsWith(ROOT_DIR) || path.basename(filePath) === 'db.json' || path.basename(filePath) === 'server.js') {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Not Found');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    });
    return res.end();
  }

  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  try {
    if (urlObj.pathname.startsWith('/api/')) {
      await handleApi(req, res, urlObj);
    } else {
      serveStatic(req, res, urlObj);
    }
  } catch (err) {
    console.error('Server error:', err);
    sendJson(res, 500, { error: err.message || 'Internal Server Error' });
  }
});

// Ensure initial DB exists on startup
loadDb();

server.listen(PORT, () => {
  console.log(`Local Farmer's Market running at http://localhost:${PORT}`);
});
