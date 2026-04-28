# Crisis Datacenter Client

Interfaz de simulacion para gestion de crisis en un data center, desarrollada con:

- React + TypeScript + Vite
- React Router v7
- Zustand
- Socket.IO Client
- Tailwind CSS

## Flujo de pantallas

- `/`: Lobby para registrar jugador y seleccionar rol.
- `/ops/monitor`: Vista solo lectura (telemetria, logs y codigo de seguridad).
- `/ops/bridge`: Vista de accion (terminal y controles tecnicos).

## Variables de entorno

Crea un archivo `.env` en `client` si deseas cambiar el servidor de socket:

```bash
VITE_CRISIS_SOCKET_URL=http://localhost:4000
```

Si no se define, se usa `http://localhost:4000`.

## Instalacion y ejecucion

```bash
npm install
npm run dev
```

## Build de produccion

```bash
npm run build
```

