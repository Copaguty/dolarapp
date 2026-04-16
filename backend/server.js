/**
 * DólarApp - Servidor Principal
 * Práctica 4: Metodologías Ágiles y CVDS - Calidad de Software
 * Arquitectura: REST API con Express.js
 */

const express = require("express");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || "dolarapp_secret_key_2024";

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── Base de datos en memoria (simula persistencia) ───────────────────────────
const db = {
  users: [],
  offers: [],
  exchangeRates: {
    referencial: { value: 6.96, updatedAt: new Date().toISOString() },
    paralelo:    { value: 8.5,  updatedAt: new Date().toISOString() },
    librecambista: { value: 8.2, updatedAt: new Date().toISOString() },
  },
};

// Seed: usuario de prueba
(async () => {
  const hash = await bcrypt.hash("password123", 10);
  db.users.push({
    id: uuidv4(),
    name: "Usuario Demo",
    email: "demo@dolarapp.bo",
    password: hash,
    phone: "+591 70000000",
    createdAt: new Date().toISOString(),
  });
})();

// ─── Utilidades ──────────────────────────────────────────────────────────────
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Token requerido" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(403).json({ error: "Token inválido" });
  }
};

// ─── RUTAS: AUTENTICACIÓN ────────────────────────────────────────────────────

// POST /api/auth/register
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ error: "Nombre, email y contraseña son requeridos" });

    if (db.users.find((u) => u.email === email))
      return res.status(409).json({ error: "El email ya está registrado" });

    if (password.length < 6)
      return res.status(400).json({ error: "La contraseña debe tener al menos 6 caracteres" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: uuidv4(),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      phone: phone || "",
      createdAt: new Date().toISOString(),
    };

    db.users.push(newUser);
    const token = jwt.sign({ id: newUser.id, email: newUser.email }, JWT_SECRET, { expiresIn: "24h" });

    res.status(201).json({
      message: "Usuario registrado exitosamente",
      token,
      user: { id: newUser.id, name: newUser.name, email: newUser.email, phone: newUser.phone },
    });
  } catch (err) {
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

// POST /api/auth/login
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password)
      return res.status(400).json({ error: "Email y contraseña son requeridos" });

    const user = db.users.find((u) => u.email === email.toLowerCase().trim());
    if (!user) return res.status(401).json({ error: "Credenciales inválidas" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: "Credenciales inválidas" });

    const token = jwt.sign({ id: user.id, email: user.email }, JWT_SECRET, { expiresIn: "24h" });

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone },
    });
  } catch (err) {
    res.status(500).json({ error: "Error interno del servidor" });
  }
});

// GET /api/auth/me
app.get("/api/auth/me", authenticateToken, (req, res) => {
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: "Usuario no encontrado" });
  res.json({ id: user.id, name: user.name, email: user.email, phone: user.phone });
});

// ─── RUTAS: TIPOS DE CAMBIO (RF1) ────────────────────────────────────────────

// GET /api/rates  — Obtener todos los tipos de cambio
app.get("/api/rates", (req, res) => {
  res.json({
    rates: db.exchangeRates,
    lastUpdate: new Date().toISOString(),
  });
});

// PUT /api/rates  — Actualizar tipo de cambio (requiere auth)
app.put("/api/rates", authenticateToken, (req, res) => {
  const { referencial, paralelo, librecambista } = req.body;
  const now = new Date().toISOString();

  if (referencial !== undefined) {
    if (isNaN(referencial) || referencial <= 0)
      return res.status(400).json({ error: "Valor de dólar referencial inválido" });
    db.exchangeRates.referencial = { value: parseFloat(referencial), updatedAt: now };
  }
  if (paralelo !== undefined) {
    if (isNaN(paralelo) || paralelo <= 0)
      return res.status(400).json({ error: "Valor de dólar paralelo inválido" });
    db.exchangeRates.paralelo = { value: parseFloat(paralelo), updatedAt: now };
  }
  if (librecambista !== undefined) {
    if (isNaN(librecambista) || librecambista <= 0)
      return res.status(400).json({ error: "Valor de librecambista inválido" });
    db.exchangeRates.librecambista = { value: parseFloat(librecambista), updatedAt: now };
  }

  res.json({ message: "Tipos de cambio actualizados", rates: db.exchangeRates });
});

// ─── RUTAS: OFERTAS (RF2 & RF3) ──────────────────────────────────────────────

// GET /api/offers  — Listar ofertas (con filtros)
app.get("/api/offers", (req, res) => {
  const { type, city, minAmount, maxAmount, page = 1, limit = 10 } = req.query;

  let filtered = db.offers.filter((o) => o.active);

  if (type && ["compra", "venta"].includes(type)) {
    filtered = filtered.filter((o) => o.type === type);
  }
  if (city) {
    filtered = filtered.filter((o) =>
      o.city.toLowerCase().includes(city.toLowerCase())
    );
  }
  if (minAmount) filtered = filtered.filter((o) => o.amount >= parseFloat(minAmount));
  if (maxAmount) filtered = filtered.filter((o) => o.amount <= parseFloat(maxAmount));

  // Ordenar por fecha descendente
  filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  // Paginación
  const total = filtered.length;
  const start = (parseInt(page) - 1) * parseInt(limit);
  const paginated = filtered.slice(start, start + parseInt(limit));

  res.json({
    offers: paginated,
    pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / limit) },
  });
});

// GET /api/offers/:id  — Detalle de una oferta
app.get("/api/offers/:id", (req, res) => {
  const offer = db.offers.find((o) => o.id === req.params.id);
  if (!offer) return res.status(404).json({ error: "Oferta no encontrada" });
  res.json(offer);
});

// POST /api/offers  — Crear oferta (requiere auth)
app.post("/api/offers", authenticateToken, (req, res) => {
  const { type, amount, rate, city, description, contactMethod, contactInfo } = req.body;

  if (!type || !["compra", "venta"].includes(type))
    return res.status(400).json({ error: "Tipo debe ser 'compra' o 'venta'" });
  if (!amount || isNaN(amount) || amount <= 0)
    return res.status(400).json({ error: "Monto inválido" });
  if (!rate || isNaN(rate) || rate <= 0)
    return res.status(400).json({ error: "Tipo de cambio inválido" });
  if (!city || city.trim().length < 2)
    return res.status(400).json({ error: "Ciudad requerida" });

  const user = db.users.find((u) => u.id === req.user.id);
  const newOffer = {
    id: uuidv4(),
    type,
    amount: parseFloat(amount),
    rate: parseFloat(rate),
    city: city.trim(),
    description: description ? description.trim() : "",
    contactMethod: contactMethod || "chat",
    contactInfo: contactInfo || user.phone,
    userId: req.user.id,
    userName: user.name,
    active: true,
    createdAt: new Date().toISOString(),
  };

  db.offers.push(newOffer);
  res.status(201).json({ message: "Oferta publicada exitosamente", offer: newOffer });
});

// PUT /api/offers/:id  — Actualizar oferta (solo el dueño)
app.put("/api/offers/:id", authenticateToken, (req, res) => {
  const idx = db.offers.findIndex((o) => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Oferta no encontrada" });
  if (db.offers[idx].userId !== req.user.id)
    return res.status(403).json({ error: "No tienes permiso para editar esta oferta" });

  const allowed = ["amount", "rate", "city", "description", "contactMethod", "contactInfo", "active"];
  allowed.forEach((key) => {
    if (req.body[key] !== undefined) db.offers[idx][key] = req.body[key];
  });
  db.offers[idx].updatedAt = new Date().toISOString();

  res.json({ message: "Oferta actualizada", offer: db.offers[idx] });
});

// DELETE /api/offers/:id  — Desactivar oferta
app.delete("/api/offers/:id", authenticateToken, (req, res) => {
  const idx = db.offers.findIndex((o) => o.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Oferta no encontrada" });
  if (db.offers[idx].userId !== req.user.id)
    return res.status(403).json({ error: "No tienes permiso" });

  db.offers[idx].active = false;
  res.json({ message: "Oferta eliminada exitosamente" });
});

// GET /api/offers/user/my  — Mis ofertas
app.get("/api/offers/user/my", authenticateToken, (req, res) => {
  const myOffers = db.offers
    .filter((o) => o.userId === req.user.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ offers: myOffers });
});

// ─── RUTA: CALCULADORA ────────────────────────────────────────────────────────
app.post("/api/calculate", (req, res) => {
  const { amount, fromCurrency, toCurrency, rateType } = req.body;

  if (!amount || isNaN(amount) || amount <= 0)
    return res.status(400).json({ error: "Monto inválido" });

  const rate = db.exchangeRates[rateType]?.value;
  if (!rate) return res.status(400).json({ error: "Tipo de cambio no válido" });

  let result;
  if (fromCurrency === "BOB" && toCurrency === "USD") {
    result = parseFloat(amount) / rate;
  } else if (fromCurrency === "USD" && toCurrency === "BOB") {
    result = parseFloat(amount) * rate;
  } else {
    return res.status(400).json({ error: "Par de monedas no soportado" });
  }

  res.json({
    amount: parseFloat(amount),
    result: parseFloat(result.toFixed(2)),
    rate,
    rateType,
    fromCurrency,
    toCurrency,
  });
});

// ─── RUTA: HEALTH CHECK ───────────────────────────────────────────────────────
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    service: "DólarApp API",
    version: "1.0.0",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

// ─── Manejo de rutas no encontradas ──────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: "Ruta no encontrada" });
});

// ─── Manejo global de errores ─────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Error interno del servidor" });
});

// ─── Iniciar servidor ─────────────────────────────────────────────────────────
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`✅ DólarApp API corriendo en http://localhost:${PORT}`);
    console.log(`📋 Health check: http://localhost:${PORT}/api/health`);
  });
}

module.exports = app;
