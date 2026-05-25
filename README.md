# 📊 Monitoreo y Observabilidad con Prometheus + Grafana

**Nombre:** Deyvid Santiago Galarza Gonzalez  
**Código:** 202210034601  
**Asignatura:** Herramientas y visualización de datos  

---

## 🧩 ¿Qué hace este proyecto?

API REST construida con **Node.js + Express** que expone métricas en formato Prometheus. El stack completo incluye:

| Servicio    | Descripción                              | Puerto |
|-------------|------------------------------------------|--------|
| API REST    | 7 endpoints con métricas instrumentadas  | 4000   |
| Prometheus  | Recolección y almacenamiento de métricas | 9090   |
| Grafana     | Visualización y dashboards               | 4001   |
| Loki        | Agregación y consulta de logs            | 3100   |
| Promtail    | Recolector de logs de contenedores       | —      |

---

## 🚀 Inicio rápido

### Requisitos
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) instalado y corriendo

### Levantar el stack completo

```bash
# Clonar el repositorio
git clone https://github.com/SantiagoGalarzaG/Metricas_en_formato_Prometheus.git
cd mi-monitoreo

# Levantar todos los servicios
docker-compose up -d

# Verificar que los 3 servicios están corriendo
docker-compose ps
```

### Acceder a los servicios

| Servicio   | URL                        | Credenciales     |
|------------|----------------------------|------------------|
| API        | http://localhost:4000      | —                |
| Prometheus | http://localhost:9090      | —                |
| Grafana    | http://localhost:4001      | admin / admin    |

### Detener y limpiar

```bash
# Detener servicios
docker-compose down

# Detener y borrar volúmenes (reset completo)
docker-compose down -v
```

---

## 🔌 Endpoints de la API

| Método | Endpoint         | Descripción                           | Tiempo aprox. |
|--------|-----------------|---------------------------------------|---------------|
| GET    | `/`             | Info general y lista de endpoints     | < 10ms        |
| GET    | `/api/datos`    | Retorna 5 registros simulados         | < 20ms        |
| GET    | `/api/usuarios` | Lista usuarios y actualiza gauge      | < 20ms        |
| GET    | `/api/productos`| Catálogo de productos con precios     | < 20ms        |
| GET    | `/api/estado`   | Health check con memoria y uptime     | < 10ms        |
| GET    | `/api/lento`    | Simula procesamiento pesado (2-3s)    | 2000–3000ms   |
| GET    | `/api/error`    | Genera error 500 controlado           | < 10ms        |
| GET    | `/metrics`      | Métricas en formato Prometheus        | < 10ms        |

---

## 📈 Métricas implementadas

### Métricas personalizadas

| Nombre | Tipo | Descripción |
|--------|------|-------------|
| `http_requests_total` | Counter | Total de requests por endpoint, método y código HTTP |
| `http_request_duration_seconds` | Histogram | Latencia con buckets para calcular p50/p95/p99 |
| `http_requests_in_progress` | Gauge | Requests siendo procesados en este instante |
| `active_users_total` | Gauge | Usuarios activos simulados (actualizado en /api/usuarios) |
| `api_errors_total` | Counter | Errores totales por endpoint y tipo |

### Métricas del sistema (automáticas)
`prom-client` recolecta automáticamente: uso de CPU, memoria heap, event loop lag, handles activos, entre otras.

---

## 🔍 Queries PromQL útiles

```promql
# Requests por segundo (últimos 5 minutos)
rate(http_requests_total[5m])

# Latencia promedio por endpoint
rate(http_request_duration_seconds_sum[5m])
/ rate(http_request_duration_seconds_count[5m])

# Percentil 95 de latencia
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))

# Tasa de errores (HTTP 5xx)
sum(rate(http_requests_total{status_code=~"5.."}[5m]))
/ sum(rate(http_requests_total[5m]))

# Requests activos en este momento
http_requests_in_progress

# Requests por endpoint
sum by (endpoint) (rate(http_requests_total[1m]))
```

---

## 📊 Dashboard de Grafana — configuración automática

El dashboard se carga **automáticamente** al hacer `docker-compose up`. No se necesita configuración manual.

1. Abrir http://localhost:4001 (admin/admin)
2. Ir a **Dashboards → Browse → API Monitoreo — Dashboard**

### Paneles incluidos (5 paneles)

| Panel | Query PromQL | Tipo |
|-------|-------------|------|
| Throughput — Requests/seg | `sum by (endpoint) (rate(http_requests_total[1m]))` | Time series |
| Latencia — Promedio y p95 | `rate(..._sum[5m]) / rate(..._count[5m])` + `histogram_quantile(0.95,...)` | Time series |
| Tasa de Errores HTTP 5xx | `sum(rate(...{status_code=~"5.."}[5m])) / sum(rate(...[5m]))` | Stat |
| Requests Activos | `sum(http_requests_in_progress)` | Gauge |
| Usuarios Activos Simulados | `active_users_total` | Stat |

---

## 🎯 Script de tráfico sintético

```bash
# Opción 1: Python (recomendado, multiplataforma)
pip install requests
python3 scripts/generate-traffic.py

# Opción 2: Bash (Linux/Mac)
chmod +x scripts/generate-traffic.sh
./scripts/generate-traffic.sh
```

El script genera requests a todos los endpoints, incluyendo:
- Requests normales en loop continuo
- Endpoint lento cada 3 ciclos
- Errores simulados cada 5 ciclos

---

## 🚨 Alertas configuradas (bonus)

Definidas en `prometheus/alerts.yml`:

| Alerta | Condición | Severidad |
|--------|-----------|-----------|
| `AltaTasaDeErrores` | Errores > 10% en 5min | warning |
| `AltaLatencia` | Latencia promedio > 2s | warning |
| `APINoDisponible` | API sin respuesta por 30s | critical |

Ver alertas activas en: http://localhost:9090/alerts

---

## 📋 Logging centralizado (Loki + Promtail)

El stack incluye logging centralizado con **Loki** y **Promtail**:

| Servicio  | Descripción                                      | Puerto |
|-----------|--------------------------------------------------|--------|
| Loki      | Almacenamiento y consulta de logs                | 3100   |
| Promtail  | Agente que recolecta logs de los contenedores    | 9080   |

Promtail descubre automáticamente todos los contenedores Docker y envía sus logs a Loki. El panel **"Logs — API Monitoreo"** en Grafana muestra los logs en tiempo real.

---

## 🏗️ Estructura del proyecto

```
mi-monitoreo/
├── docker-compose.yml
├── README.md
├── api/
│   ├── Dockerfile
│   ├── package.json
│   └── server.js
├── prometheus/
│   ├── prometheus.yml
│   └── alerts.yml
├── grafana/
│   ├── provisioning/
│   │   ├── datasources/prometheus.yml
│   │   └── dashboards/dashboard.yml
│   └── dashboards/
│       └── api-monitoring.json
├── loki/
│   └── loki.yml
├── promtail/
│   └── promtail.yml
└── scripts/
    ├── generate-traffic.sh
    └── generate-traffic.py
```

---

## 💡 Decisiones de diseño

- **Histogram en lugar de Summary**: permite calcular percentiles en el servidor de consultas (Grafana), no en la app.
- **Labels en todas las métricas**: `endpoint`, `method` y `status_code` permiten hacer drill-down en Grafana.
- **`/api/error` intencional**: facilita demostrar la tasa de errores en el dashboard sin depender de fallos reales.
- **`collectDefaultMetrics()`**: métricas del runtime de Node.js sin código adicional (memoria heap, GC, event loop).
