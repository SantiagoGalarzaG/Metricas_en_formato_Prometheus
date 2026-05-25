#!/bin/bash
# ─────────────────────────────────────────────────────────────
# Script de tráfico sintético — Actividad Monitoreo
# Genera requests automáticos a todos los endpoints de la API
# Uso: chmod +x generate-traffic.sh && ./generate-traffic.sh
# ─────────────────────────────────────────────────────────────

BASE_URL="http://localhost:4000"
DELAY=0.5   # segundos entre requests
CICLOS=0

echo "🚀 Iniciando generador de tráfico hacia $BASE_URL"
echo "   Presiona Ctrl+C para detener"
echo ""

while true; do
  CICLOS=$((CICLOS + 1))
  echo "── Ciclo $CICLOS ──────────────────────────────────"

  # GET / — endpoint raíz
  STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/")
  echo "  GET /              → $STATUS"
  sleep $DELAY

  # GET /api/datos — rápido
  STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/datos")
  echo "  GET /api/datos     → $STATUS"
  sleep $DELAY

  # GET /api/usuarios
  STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/usuarios")
  echo "  GET /api/usuarios  → $STATUS"
  sleep $DELAY

  # GET /api/productos
  STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/productos")
  echo "  GET /api/productos → $STATUS"
  sleep $DELAY

  # GET /api/estado — health check
  STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/estado")
  echo "  GET /api/estado    → $STATUS"
  sleep $DELAY

  # GET /api/lento — solo en algunos ciclos para no bloquear el script
  if (( CICLOS % 3 == 0 )); then
    echo "  GET /api/lento     → (esperando 2-3s...)"
    STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/lento")
    echo "  GET /api/lento     → $STATUS"
  fi

  # GET /api/error — genera errores 500 para ver tasa de errores en Grafana
  if (( CICLOS % 5 == 0 )); then
    STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/api/error")
    echo "  GET /api/error     → $STATUS (error simulado)"
  fi

  echo ""
  sleep 1
done
