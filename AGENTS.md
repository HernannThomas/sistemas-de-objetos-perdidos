# AGENTS.md — Arquitectura y Orquestación Multi-Agente (ECC + Antigravity 2.0)

**Proyecto:** Custodia.Space — Sistema de Gestión, Custodia y Validación de Objetos Perdidos y Encontrados  
**Institución:** SENA Regional Huila · CIES Neiva · ADSO Ficha `3413988`  
**Stack:** React 19 · TypeScript 5.7 · Tailwind CSS v4 · Vite 6 · API REST (`/api/v1`) · JWT (`HS256`) + RBAC · MySQL/MariaDB XAMPP (`custodia_sena_db`)

---

## 1. Mapa de Dominio del Proyecto y Enrutamiento de Subagentes

Cada área del código cuenta con subagentes y *skills* dedicados de **ECC v2.2.3** instalados en `.agents/`:

| Dominio / Rutas del Proyecto | Subagentes Responsables (`invoke_subagent`) | Skills de Referencia (`.agents/skills/`) |
|---|---|---|
| **API REST, JWT y Autorización RBAC**<br>`vite.config.ts`, `src/services/apiClient.ts` | `security-reviewer`, `typescript-reviewer`, `silent-failure-hunter` | `api-design`, `backend-patterns`, `security-review`, `web-perimeter-owasp-2025-audit`, `error-handling` |
| **Base de Datos Relacional XAMPP MySQL**<br>`database/custodia_sena_xampp.sql`, `database/schema.sql`, `database/setup_xampp_mysql.mjs`, `database/db.json` | `database-reviewer`, `security-reviewer` | `mysql-patterns`, `database-migrations` |
| **Interfaz React 19, Portales y Modales**<br>`src/App.tsx`, `src/components/*.tsx`, `src/index.css` | `react-reviewer`, `a11y-architect`, `performance-optimizer` | `react-patterns`, `react-performance`, `frontend-patterns`, `frontend-a11y`, `vite-patterns` |
| **Calidad, Pruebas y Compilación**<br>`tsconfig.json`, `package.json` | `tdd-guide`, `build-error-resolver`, `code-reviewer`, `e2e-runner` | `coding-standards`, `typescript-patterns`, `tdd-workflow`, `react-testing`, `verification-loop` |
| **Documentación Institucional y OpenAPI**<br>`docs/*.md`, `docs/openapi.json`, `*.docx` | `doc-updater` | `api-design`, `git-workflow` |

---

## 2. Reglas Invariantes de Negocio y Seguridad (No Romper Nunca)

1. **Autenticación y Registro Seguro:**
   - Todos los endpoints protegidos en `/api/v1/...` exigen cabecera `Authorization: Bearer <JWT_TOKEN>` firmado con `HMAC-SHA256` (vigencia `8h`).
   - `POST /api/v1/auth/register` **siempre** asigna rol inicial `'user'` (Cliente) en el servidor, ignorando cualquier campo `role` enviado desde el cliente.
2. **Matriz Estricta RBAC (3 Roles):**
   - `user` (Cliente / Ciudadano): Catálogo público (`GET /api/v1/items/public`), reportes ciudadanos (`/api/v1/reports`) e intentos de reclamo (`POST /api/v1/items/:id/claim-attempt`). Prohibido (`403`) ver expedientes completos o gestionar usuarios.
   - `employee` (Custodio / Trabajador): CRUD completo sobre objetos en custodia (`/api/v1/items`) y reportes (`/api/v1/reports`), entrega con acta y desbloqueo de clientes. Prohibido (`403`) gestionar usuarios (`/api/v1/users`).
   - `admin` (Administrador — RF-02): Acceso total incluyendo CRUD exclusivo de usuarios y roles (`/api/v1/users`), con bloqueo contra autoeliminación de la propia cuenta activa.
3. **Bloqueo Individual por Cliente en Reclamos (`clientBlocked`):**
   - Los intentos fallidos de validación (`< 70%`) se contabilizan **individualmente por cliente** (`userId` / `userEmail`).
   - Al llegar a **4 intentos fallidos** en un mismo objeto, **solo ese cliente** queda bloqueado en ese producto; los demás clientes ven `0/4` intentos y los empleados/administradores jamás quedan bloqueados y pueden rehabilitar al cliente.
4. **Acceso Único en Landing Page:**
   - En la portada pública (`LandingPage.tsx`) solo debe existir **un único apartado** de acceso (*Iniciar Sesión* y *Crea tu cuenta*) en la barra superior, manteniendo el panel hero de bienvenida y la estética *Basic.Space*.
5. **Persistencia Transaccional Dual:**
   - Toda mutación CRUD sincroniza tanto el pool transaccional MySQL en XAMPP (`127.0.0.1:3306` → `custodia_sena_db`) como el respaldo local `database/db.json` (excluido del *watcher* de Vite para evitar recargas en bucle).

---

## 3. Flujo Operativo Estándar de Verificación (`verification-loop`)

Antes de dar por terminada cualquier tarea de código o subir cambios a GitHub:
1. Ejecutar verificación estática de tipos: `npx.cmd tsc --noEmit`
2. Ejecutar compilación de producción: `npm.cmd run build`
3. Ejecutar revisión multi-agente en paralelo (`security-reviewer` + `react-reviewer` / `typescript-reviewer` / `database-reviewer`) cuando se modifiquen rutas críticas.
