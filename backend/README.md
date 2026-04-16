# 💵 DólarApp – Plataforma de Conversión y Mercado de Cambio Bolivia

**Práctica 4 – Ingeniería de Software**  
Metodologías Ágiles y CVDS | Calidad de Software  
Ing. Maritza Torrico

---

## 📋 Descripción del Proyecto

DólarApp es una plataforma web que permite a ciudadanos bolivianos consultar tipos de cambio,
publicar ofertas de compra/venta de divisas y contactarse entre sí.

---

## 🏗️ Arquitectura

```
dolarapp/
├── backend/           ← API REST (Node.js + Express)
│   ├── server.js      ← Servidor principal (rutas, lógica)
│   ├── server.test.js ← 28 tests unitarios/integración
│   └── package.json
└── frontend/
    └── index.html     ← App React (todo en un archivo)
```

**Patrón:** Cliente-Servidor (REST API + SPA)  
**Autenticación:** JWT (JSON Web Tokens)  
**Base de datos:** In-Memory (simula persistencia)

---

## 🚀 Instrucciones de Ejecución

### 1. Iniciar el Backend

```bash
cd backend
npm install
npm start
# → API corriendo en http://localhost:3001
```

### 2. Abrir el Frontend

```bash
# Opción A: Abrir directamente en el navegador
open frontend/index.html

# Opción B: Servir con Python
cd frontend
python3 -m http.server 3000
# → Abrir http://localhost:3000
```

### 3. Ejecutar los Tests

```bash
cd backend
npm test
# → 28 tests, todos PASS ✅
```

---

## ✅ Requerimientos Funcionales Implementados

| RF  | Descripción                     | Estado |
|-----|---------------------------------|--------|
| RF1 | Consulta de tipos de cambio     | ✅ |
| RF2 | Publicación de ofertas          | ✅ |
| RF3 | Contacto entre usuarios         | ✅ |

## 🛡️ Requerimientos No Funcionales

| RNF  | Descripción        | Implementación                      |
|------|--------------------|-------------------------------------|
| RNF1 | Seguridad          | JWT, bcrypt, validación de inputs   |
| RNF2 | Disponibilidad     | Health check, manejo de errores     |
| RNF3 | Usabilidad         | UI intuitiva, responsive, feedback  |

---

## 🧪 Cobertura de Tests (ISO/IEC 25010)

```
Tests: 28 passed
✓ Autenticación (registro, login, perfil)
✓ RF1: Tipos de cambio (lectura y actualización)
✓ RF2: Creación de ofertas con validaciones
✓ RF3: Listado, filtrado y paginación
✓ Calculadora de divisas
✓ Health check y manejo de errores 404
```

---

## 🔌 Endpoints API

| Método | Ruta               | Descripción               | Auth |
|--------|--------------------|---------------------------|------|
| POST   | /api/auth/register | Registrar usuario         | No   |
| POST   | /api/auth/login    | Iniciar sesión            | No   |
| GET    | /api/auth/me       | Perfil del usuario        | Sí   |
| GET    | /api/rates         | Tipos de cambio           | No   |
| PUT    | /api/rates         | Actualizar tasas          | Sí   |
| GET    | /api/offers        | Listar ofertas            | No   |
| POST   | /api/offers        | Crear oferta              | Sí   |
| DELETE | /api/offers/:id    | Eliminar oferta           | Sí   |
| POST   | /api/calculate     | Calculadora de divisas    | No   |
| GET    | /api/health        | Estado del servidor       | No   |

---

## 👤 Usuario de Prueba

```
Email:    demo@dolarapp.bo
Password: password123
```

---

## 📊 Calidad ISO/IEC 25010

| Característica | Implementación                              |
|----------------|---------------------------------------------|
| Funcionalidad  | RF1, RF2, RF3 completamente implementados   |
| Seguridad      | JWT + bcrypt + validación de datos          |
| Fiabilidad     | Manejo de errores + 28 tests automáticos    |
| Usabilidad     | UI responsive, feedback visual, formularios |
| Mantenibilidad | Código modular, comentado, estructurado     |

---

## ⚖️ Reflexión Ética

> *"Si tu aplicación facilita transacciones informales de dinero, ¿hasta qué punto eres 
> responsable de los riesgos que enfrentan los usuarios?"*

DólarApp actúa como plataforma de **información y conexión**, no como intermediario financiero.
La responsabilidad del desarrollador incluye: proteger datos personales, no almacenar 
información financiera sensible, mostrar avisos claros sobre riesgos del mercado informal, 
y cumplir con la normativa local vigente (Ley 393 de Servicios Financieros, Bolivia).
