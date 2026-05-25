const express = require('express');
const client = require('prom-client');

const app = express();
const PORT = process.env.PORT || 4000;

// ─────────────────────────────────────────────
// 1. REGISTRO DE MÉTRICAS
// ─────────────────────────────────────────────

// Recolecta métricas del sistema: CPU, memoria, event loop, etc.
const register = new client.Registry();
client.collectDefaultMetrics({ register });

// COUNTER — total de requests recibidos (nunca baja)
const httpRequestsTotal = new client.Counter({
  name: 'http_requests_total',
  help: 'Total de requests HTTP recibidos',
  labelNames: ['method', 'endpoint', 'status_code'],
  registers: [register],
});

// HISTOGRAM — latencia en segundos (permite calcular p50, p95, p99)
const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duración de requests HTTP en segundos',
  labelNames: ['method', 'endpoint', 'status_code'],
  buckets: [0.01, 0.05, 0.1, 0.3, 0.5, 1, 2, 3, 5],
  registers: [register],
});

// GAUGE — requests en curso en este momento (sube y baja)
const httpRequestsInProgress = new client.Gauge({
  name: 'http_requests_in_progress',
  help: 'Requests HTTP actualmente en procesamiento',
  labelNames: ['method', 'endpoint'],
  registers: [register],
});

// GAUGE — usuarios simulados conectados (métrica de negocio personalizada)
const activeUsers = new client.Gauge({
  name: 'active_users_total',
  help: 'Usuarios activos simulados en el sistema',
  registers: [register],
});

// COUNTER — errores totales por tipo
const errorsTotal = new client.Counter({
  name: 'api_errors_total',
  help: 'Total de errores generados por la API',
  labelNames: ['endpoint', 'error_type'],
  registers: [register],
});

// ─────────────────────────────────────────────
// 2. MIDDLEWARE — mide latencia en cada request
// ─────────────────────────────────────────────
app.use((req, res, next) => {
  // Ignorar el endpoint /metrics para no contaminar las métricas de la API
  if (req.path === '/metrics') return next();

  const end = httpRequestDuration.startTimer();
  httpRequestsInProgress.inc({ method: req.method, endpoint: req.path });

  res.on('finish', () => {
    const labels = {
      method: req.method,
      endpoint: req.path,
      status_code: res.statusCode,
    };
    const duration = end(labels);
    httpRequestsTotal.inc(labels);
    httpRequestsInProgress.dec({ method: req.method, endpoint: req.path });
    console.log(`${req.method} ${req.path} ${res.statusCode} ${Math.round((duration || 0) * 1000)}ms`);
  });

  next();
});

// ─────────────────────────────────────────────
// 3. ENDPOINTS DE LA API
// ─────────────────────────────────────────────

// GET / — Endpoint raíz con info general
app.get('/', (req, res) => {
  res.json({
    servicio: 'API de Monitoreo',
    version: '1.0.0',
    status: 'ok',
    endpoints: ['/', '/api/datos', '/api/lento', '/api/usuarios', '/api/productos', '/api/estado', '/api/error', '/metrics'],
    timestamp: new Date().toISOString(),
  });
});

// GET /api/datos — Respuesta rápida con datos simulados
app.get('/api/datos', (req, res) => {
  const datos = Array.from({ length: 5 }, (_, i) => ({
    id: i + 1,
    valor: Math.floor(Math.random() * 1000),
    categoria: ['A', 'B', 'C'][i % 3],
    timestamp: new Date().toISOString(),
  }));
  res.json({ status: 'ok', count: datos.length, datos });
});

// GET /api/lento — Simula procesamiento pesado (2–3 segundos)
app.get('/api/lento', async (req, res) => {
  const delay = 2000 + Math.random() * 1000; // entre 2000ms y 3000ms
  await new Promise((resolve) => setTimeout(resolve, delay));
  res.json({
    status: 'ok',
    mensaje: 'Procesamiento pesado completado',
    tiempo_ms: Math.round(delay),
    resultado: Math.floor(Math.random() * 9999),
  });
});

// GET /api/usuarios — Lista de usuarios simulados (bonus: endpoint extra)
app.get('/api/usuarios', (req, res) => {
  const nombres = ['Ana García', 'Carlos López', 'María Torres', 'Juan Pérez', 'Sofía Ramírez'];
  const usuarios = nombres.map((nombre, i) => ({
    id: i + 1,
    nombre,
    rol: i === 0 ? 'admin' : 'usuario',
    activo: Math.random() > 0.2,
  }));
  // Actualiza el gauge de usuarios activos
  const activos = usuarios.filter((u) => u.activo).length;
  activeUsers.set(activos);

  res.json({ status: 'ok', total: usuarios.length, activos, usuarios });
});

// GET /api/productos — Catálogo de productos (bonus: endpoint extra)
app.get('/api/productos', (req, res) => {
  const productos = [
    { id: 1, nombre: 'Laptop Pro', precio: 2500000, stock: 15 },
    { id: 2, nombre: 'Monitor 4K', precio: 1200000, stock: 8 },
    { id: 3, nombre: 'Teclado Mecánico', precio: 350000, stock: 32 },
    { id: 4, nombre: 'Mouse Inalámbrico', precio: 180000, stock: 45 },
    { id: 5, nombre: 'Webcam HD', precio: 220000, stock: 12 },
  ];
  res.json({ status: 'ok', count: productos.length, productos });
});

// GET /api/estado — Health check del servicio (bonus: endpoint extra)
app.get('/api/estado', (req, res) => {
  const uptime = process.uptime();
  res.json({
    status: 'healthy',
    uptime_segundos: Math.floor(uptime),
    memoria_mb: Math.round(process.memoryUsage().rss / 1024 / 1024),
    pid: process.pid,
    timestamp: new Date().toISOString(),
  });
});

// GET /api/error — Genera errores controlados para ver tasa de errores en Grafana
app.get('/api/error', (req, res) => {
  errorsTotal.inc({ endpoint: '/api/error', error_type: 'simulado' });
  res.status(500).json({
    status: 'error',
    mensaje: 'Error simulado para pruebas de monitoreo',
    codigo: 500,
  });
});

// ─────────────────────────────────────────────
// 4. ENDPOINT /metrics — Lo consume Prometheus
// ─────────────────────────────────────────────
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});

// ─────────────────────────────────────────────
// 5. ARRANQUE
// ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✅ API corriendo en http://localhost:${PORT}`);
  console.log(`📊 Métricas disponibles en http://localhost:${PORT}/metrics`);
});
