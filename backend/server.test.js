/**
 * DólarApp - Tests Unitarios e Integración
 * Práctica 4 - Testing (criterio 15%)
 * Framework: Jest + Supertest
 */

const request = require("supertest");
const app = require("./server");

let authToken = "";
let offerId = "";

// ─── TESTS: Autenticación ─────────────────────────────────────────────────────
describe("AUTH - Registro y Login", () => {
  test("POST /api/auth/register - Registra usuario correctamente", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Test User",
      email: "test@dolarapp.bo",
      password: "test123",
      phone: "+591 71111111",
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("token");
    expect(res.body.user.email).toBe("test@dolarapp.bo");
  });

  test("POST /api/auth/register - Rechaza email duplicado", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Test User",
      email: "test@dolarapp.bo",
      password: "test123",
    });
    expect(res.status).toBe(409);
    expect(res.body).toHaveProperty("error");
  });

  test("POST /api/auth/register - Rechaza contraseña corta", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Usuario",
      email: "nuevo@test.bo",
      password: "123",
    });
    expect(res.status).toBe(400);
  });

  test("POST /api/auth/login - Login exitoso", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "test@dolarapp.bo",
      password: "test123",
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("token");
    authToken = res.body.token;
  });

  test("POST /api/auth/login - Rechaza credenciales inválidas", async () => {
    const res = await request(app).post("/api/auth/login").send({
      email: "test@dolarapp.bo",
      password: "wrongpassword",
    });
    expect(res.status).toBe(401);
  });

  test("GET /api/auth/me - Retorna perfil del usuario autenticado", async () => {
    const res = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("email");
  });

  test("GET /api/auth/me - Rechaza sin token", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });
});

// ─── TESTS: Tipos de Cambio (RF1) ─────────────────────────────────────────────
describe("RF1 - Tipos de Cambio", () => {
  test("GET /api/rates - Retorna los tres tipos de cambio", async () => {
    const res = await request(app).get("/api/rates");
    expect(res.status).toBe(200);
    expect(res.body.rates).toHaveProperty("referencial");
    expect(res.body.rates).toHaveProperty("paralelo");
    expect(res.body.rates).toHaveProperty("librecambista");
  });

  test("GET /api/rates - Cada tasa tiene value y updatedAt", async () => {
    const res = await request(app).get("/api/rates");
    const { rates } = res.body;
    expect(rates.referencial).toHaveProperty("value");
    expect(rates.referencial).toHaveProperty("updatedAt");
    expect(typeof rates.referencial.value).toBe("number");
  });

  test("PUT /api/rates - Actualiza tipos de cambio con auth", async () => {
    const res = await request(app)
      .put("/api/rates")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ paralelo: 9.0 });
    expect(res.status).toBe(200);
    expect(res.body.rates.paralelo.value).toBe(9.0);
  });

  test("PUT /api/rates - Rechaza valor negativo", async () => {
    const res = await request(app)
      .put("/api/rates")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ referencial: -5 });
    expect(res.status).toBe(400);
  });

  test("PUT /api/rates - Rechaza sin autenticación", async () => {
    const res = await request(app).put("/api/rates").send({ paralelo: 10 });
    expect(res.status).toBe(401);
  });
});

// ─── TESTS: Ofertas (RF2 & RF3) ───────────────────────────────────────────────
describe("RF2 - Publicación de Ofertas", () => {
  test("POST /api/offers - Crea oferta de venta correctamente", async () => {
    const res = await request(app)
      .post("/api/offers")
      .set("Authorization", `Bearer ${authToken}`)
      .send({
        type: "venta",
        amount: 500,
        rate: 8.5,
        city: "La Paz",
        description: "Dólares físicos billete",
        contactMethod: "telefono",
      });
    expect(res.status).toBe(201);
    expect(res.body.offer).toHaveProperty("id");
    expect(res.body.offer.type).toBe("venta");
    offerId = res.body.offer.id;
  });

  test("POST /api/offers - Rechaza tipo inválido", async () => {
    const res = await request(app)
      .post("/api/offers")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ type: "intercambio", amount: 100, rate: 8.5, city: "Cochabamba" });
    expect(res.status).toBe(400);
  });

  test("POST /api/offers - Rechaza monto negativo", async () => {
    const res = await request(app)
      .post("/api/offers")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ type: "compra", amount: -100, rate: 8.5, city: "Santa Cruz" });
    expect(res.status).toBe(400);
  });

  test("POST /api/offers - Rechaza sin autenticación", async () => {
    const res = await request(app)
      .post("/api/offers")
      .send({ type: "venta", amount: 100, rate: 8.5, city: "La Paz" });
    expect(res.status).toBe(401);
  });
});

describe("RF3 - Consulta de Ofertas", () => {
  test("GET /api/offers - Lista ofertas disponibles", async () => {
    const res = await request(app).get("/api/offers");
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("offers");
    expect(Array.isArray(res.body.offers)).toBe(true);
  });

  test("GET /api/offers - Filtra por tipo de oferta", async () => {
    const res = await request(app).get("/api/offers?type=venta");
    expect(res.status).toBe(200);
    res.body.offers.forEach((o) => expect(o.type).toBe("venta"));
  });

  test("GET /api/offers - Paginación funciona", async () => {
    const res = await request(app).get("/api/offers?page=1&limit=5");
    expect(res.status).toBe(200);
    expect(res.body.pagination).toHaveProperty("total");
    expect(res.body.pagination).toHaveProperty("pages");
  });

  test("GET /api/offers/:id - Retorna oferta específica", async () => {
    const res = await request(app).get(`/api/offers/${offerId}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(offerId);
  });

  test("GET /api/offers/:id - 404 para oferta inexistente", async () => {
    const res = await request(app).get("/api/offers/id-falso-99999");
    expect(res.status).toBe(404);
  });

  test("DELETE /api/offers/:id - Elimina oferta propia", async () => {
    const res = await request(app)
      .delete(`/api/offers/${offerId}`)
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
  });
});

// ─── TESTS: Calculadora ───────────────────────────────────────────────────────
describe("Calculadora de Divisas", () => {
  test("POST /api/calculate - BOB a USD correctamente", async () => {
    const res = await request(app)
      .post("/api/calculate")
      .send({ amount: 100, fromCurrency: "BOB", toCurrency: "USD", rateType: "referencial" });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("result");
    expect(res.body.result).toBeGreaterThan(0);
  });

  test("POST /api/calculate - USD a BOB correctamente", async () => {
    const res = await request(app)
      .post("/api/calculate")
      .send({ amount: 100, fromCurrency: "USD", toCurrency: "BOB", rateType: "paralelo" });
    expect(res.status).toBe(200);
    expect(res.body.result).toBeGreaterThan(100);
  });

  test("POST /api/calculate - Rechaza monto inválido", async () => {
    const res = await request(app)
      .post("/api/calculate")
      .send({ amount: -50, fromCurrency: "BOB", toCurrency: "USD", rateType: "referencial" });
    expect(res.status).toBe(400);
  });

  test("POST /api/calculate - Rechaza tipo de cambio inválido", async () => {
    const res = await request(app)
      .post("/api/calculate")
      .send({ amount: 100, fromCurrency: "BOB", toCurrency: "USD", rateType: "mercado_negro" });
    expect(res.status).toBe(400);
  });
});

// ─── TESTS: Health & General ──────────────────────────────────────────────────
describe("Health Check & General", () => {
  test("GET /api/health - Servidor activo", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("OK");
  });

  test("GET /ruta-inexistente - 404 correcto", async () => {
    const res = await request(app).get("/api/ruta-que-no-existe");
    expect(res.status).toBe(404);
  });
});
