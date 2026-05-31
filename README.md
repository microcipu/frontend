# Nexus Observe — Real-Time DevOps Dashboard

A full-stack, real-time DevOps observability platform built as a bridge project demonstrating advanced frontend engineering, REST APIs, message brokering, and WebSocket streaming.

## Architecture

```
┌──────────────────────────────────────────────────────────┐
│ Symfony 7 (PHP)  ←→  RabbitMQ  ←→  Node.js WS Gateway  │
│         REST API              AMQP               ws://   │
└─────────────────────────┬────────────────────────────────┘
                          │ WebSockets
                 ┌────────▼────────┐
                 │  React + TypeScript SPA  │
                 │  (Vite, Custom SVG Charts, Glassmorphic UI)
                 └─────────────────┘
```

## Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Custom SVG charts |
| Backend API | Symfony 7, PHP 8.2 |
| Message Broker | RabbitMQ 3 (AMQP) |
| WebSocket Gateway | Node.js (`ws` + `amqplib`) |
| Orchestration | Docker Compose |

## Quick Start

### Prerequisites
- Docker Desktop

### Run the full stack

```bash
# 1. Start the backend services (RabbitMQ, Symfony API, WebSocket Gateway)
docker compose up -d --build

# 2. Start the metrics simulation daemon
docker exec -d devops_backend php bin/console app:simulate-metrics

# 3. Start the frontend (in a new terminal)
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** to view the dashboard.

| Service | URL |
|---|---|
| Dashboard | http://localhost:5173 |
| Symfony REST API | http://localhost:8000 |
| WebSocket Gateway | ws://localhost:8080 |
| RabbitMQ Admin UI | http://localhost:15672 (guest/guest) |

## Features

- **Real-time SVG Charts** — Custom-built line charts with hover tooltips, no chart library dependency
- **Sparklines** — Per-metric mini graphs in metric cards (CPU, RAM, Network, Disk)
- **Live Log Terminal** — Filterable monospace console streaming system events
- **Incident Management** — Active alerts panel with REST-API-backed one-click resolution
- **Simulation Controls** — Inject DB Outage or Traffic Surge incidents on demand
- **Auto-reconnect WebSocket** — Exponential backoff reconnection with connection status badge
- **Glassmorphic Dark UI** — Premium dark theme with backdrop-filter glass panels

## Project Structure

```
├── backend/              Symfony 7 REST API + metrics simulator
│   ├── src/
│   │   ├── Command/SimulateMetricsCommand.php
│   │   ├── Controller/IncidentController.php
│   │   └── Service/RabbitMqService.php
│   └── Dockerfile
├── websocket-server/     Node.js AMQP → WebSocket bridge
│   ├── server.js
│   └── Dockerfile
├── frontend/             React + TypeScript SPA
│   └── src/
│       ├── components/
│       └── hooks/useWebSocket.ts
└── docker-compose.yml
```
