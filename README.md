# Entrega Moodle - Crisis Datacenter

## Integrantes

- maria carrillo vidales

## Tematica elegida

Gestion de Data Center (Infraestructura Cloud)

## Enlace del repositorio

- URL GitHub: `https://github.com/Isa558/crisis-datacenter`

## Instrucciones basicas

Este repositorio tiene:

- Backend Socket.IO en `server`
- Frontend React en `client`

### 1) Iniciar backend (puerto 4000)

```bash
npm install
npm run dev:server
```

### 2) Iniciar frontend (puerto 5173)

```bash
cd client
npm install
npm run dev
```

## Funcionalidades implementadas

- React Router v7 con rutas:
  - `/` (Lobby)
  - `/ops/monitor` (Monitor)
  - `/ops/bridge` (Tecnico)
- Store global con Zustand sincronizado con Socket.IO.
- Navbar con nombre, rol, estado y boton **Abortar Mision**.
- UI tipo centro de mando con Tailwind y transicion visual en estado critico.
- Vista Monitor: barras de telemetria, logs y codigo de seguridad.
- Vista Tecnico: acciones operativas y terminal de comandos.
- Backend con simulacion de crisis y sincronizacion en tiempo real por Socket.IO.
