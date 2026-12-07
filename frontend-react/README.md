# Frontend React + Backend Laravel + MongoDB (API de Libros)

Frontend desarrollado en React + Vite + Bootstrap 5 tomando el diseño y flujo de `Proyecto-2-Final`, conectado a `backend-laravel` + MongoDB.

## Vistas principales

1. **Login (`/login`)** — Inicio de sesión contra MongoDB (`POST /api/login`).
2. **Registro (`/registro`)** — Creación de cuentas en MongoDB (`POST /api/register`).
3. **API de Libros (`/libros` y `/libro/:id`)** — Consume el catálogo externo (`GET /api/catalogo-libros`, puerto `8001`) y cuenta con CRUD completo de libros en MongoDB (`GET/POST/PUT/DELETE /api/libros`) como respaldo o gestión propia.

## Cómo ejecutar

### 1. Backend Laravel + MongoDB (puerto 8000)
Dentro de `backend-laravel`:

```powershell
podman compose -f podman-compose.yml up -d --build
```

### 2. Frontend React (puerto 5173)
Dentro de `frontend-react`:

```powershell
npm.cmd install
npm.cmd run dev
```
