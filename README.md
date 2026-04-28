# Entrega Moodle - Crisis Datacenter

## Integrantes

- Nombre completo 1
- Nombre completo 2

## Tematica elegida

Gestion de Data Center (Infraestructura Cloud)

## Enlace del repositorio

- URL GitHub: `https://github.com/usuario/crisis-datacenter`

## Instrucciones basicas

Este repositorio tiene el frontend en `client`.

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

