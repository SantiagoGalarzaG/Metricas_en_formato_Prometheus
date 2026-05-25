#!/usr/bin/env python3
"""
Script de tráfico sintético — Actividad Monitoreo
Uso: pip install requests && python3 generate-traffic.py
"""

import requests
import time
import random

BASE_URL = "http://localhost:4000"
ENDPOINTS = [
    "/",
    "/api/datos",
    "/api/usuarios",
    "/api/productos",
    "/api/estado",
]
ENDPOINTS_LENTOS = ["/api/lento"]
ENDPOINTS_ERROR  = ["/api/error"]

ciclo = 0

print(f"🚀 Iniciando generador de tráfico hacia {BASE_URL}")
print("   Presiona Ctrl+C para detener\n")

while True:
    ciclo += 1
    print(f"── Ciclo {ciclo} " + "─" * 40)

    # Requests normales
    for ep in ENDPOINTS:
        try:
            r = requests.get(BASE_URL + ep, timeout=5)
            print(f"  GET {ep:<20} → {r.status_code}")
        except Exception as e:
            print(f"  GET {ep:<20} → ERROR ({e})")
        time.sleep(0.4)

    # Endpoint lento: cada 3 ciclos
    if ciclo % 3 == 0:
        try:
            print(f"  GET /api/lento          → (esperando 2-3s...)", end="", flush=True)
            r = requests.get(BASE_URL + "/api/lento", timeout=10)
            print(f"\r  GET /api/lento          → {r.status_code}")
        except Exception as e:
            print(f"\r  GET /api/lento          → ERROR ({e})")

    # Endpoint de error: cada 5 ciclos
    if ciclo % 5 == 0:
        try:
            r = requests.get(BASE_URL + "/api/error", timeout=5)
            print(f"  GET /api/error          → {r.status_code} (error simulado)")
        except Exception as e:
            print(f"  GET /api/error          → ERROR ({e})")

    print()
    time.sleep(1)
