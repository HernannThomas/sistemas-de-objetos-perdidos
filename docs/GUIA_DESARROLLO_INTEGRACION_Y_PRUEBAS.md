# Guía Técnica y de Aprendizaje SENA: Desarrollo de Interfaces, Integración API REST, Validaciones y Pruebas de Integración

- **Proyecto:** Custodia.Space — Sistema de Gestión, Custodia y Validación de Objetos Perdidos y Encontrados
- **Programa / Ficha:** Tecnólogo en Análisis y Desarrollo de Software (ADSO) · Ficha `3413988`
- **Aprendiz / Autor:** Hernann Thomas Manchola Bocanegra
- **Instructor:** Javier Pinto
- **Institución:** Servicio Nacional de Aprendizaje (SENA) — CIES Neiva, Regional Huila (2026)

---

## 1. Construcción de Interfaces de Usuario (Frontend React 19 + Tailwind CSS v4)

### 1.1 Lógica de Diseño y Decisiones Tomadas
Para que el aplicativo sea intuitivo tanto para ciudadanos (clientes) como para el personal de custodia y administración, se adoptó una arquitectura visual minimalista inspirada en galerías editoriales (*Basic.Space*):
- **Jerarquía Visual Clara:** Barra superior azul cobalto (`#0700ff`) para contexto institucional, superficies limpias (`#ffffff` / `#f7f7f7`), tarjetas de productos con bordes definidos (`2px`) y botones tipo píldora (`rounded-full`) para acciones primarias.
- **Separación por Contextos de Rol:**
  - [LandingPage.tsx](file:///c:/Users/Hernann%20thomas/OneDrive/Desktop/SISTEMAS%20DE%20OBJETOS%20PERDIDOS/src/components/LandingPage.tsx): Portada pública con panel *hero* de bienvenida, catálogo en vivo y un único apartado de acceso (*Iniciar Sesión* / *Crea tu cuenta*).
  - [LoginScreen.tsx](file:///c:/Users/Hernann%20thomas/OneDrive/Desktop/SISTEMAS%20DE%20OBJETOS%20PERDIDOS/src/components/LoginScreen.tsx): Autenticación y registro ciudadano con visibilidad de contraseña y mensajes de error en línea.
  - [CitizenPortal.tsx](file:///c:/Users/Hernann%20thomas/OneDrive/Desktop/SISTEMAS%20DE%20OBJETOS%20PERDIDOS/src/components/CitizenPortal.tsx): Portal del Cliente para consultar objetos en custodia, radicar reportes (`LOST` / `FOUND`), validar propiedad (`>= 70%`) y chatear en tiempo real con custodia.
  - [App.tsx](file:///c:/Users/Hernann%20thomas/OneDrive/Desktop/SISTEMAS%20DE%20OBJETOS%20PERDIDOS/src/App.tsx) + paneles administrativos ([WarehouseMatrix.tsx](file:///c:/Users/Hernann%20thomas/OneDrive/Desktop/SISTEMAS%20DE%20OBJETOS%20PERDIDOS/src/components/WarehouseMatrix.tsx), [UsersRoleManager.tsx](file:///c:/Users/Hernann%20thomas/OneDrive/Desktop/SISTEMAS%20DE%20OBJETOS%20PERDIDOS/src/components/UsersRoleManager.tsx), [AuditLedger.tsx](file:///c:/Users/Hernann%20thomas/OneDrive/Desktop/SISTEMAS%20DE%20OBJETOS%20PERDIDOS/src/components/AuditLedger.tsx)): Consola operativa para Empleados y Administradores.

---

## 2. Integración Frontend ↔ API REST (`/api/v1`) y Base de Datos MySQL

### 2.1 Lógica de Comunicación
Toda la comunicación entre React y el servidor se centralizó en [apiClient.ts](file:///c:/Users/Hernann%20thomas/OneDrive/Desktop/SISTEMAS%20DE%20OBJETOS%20PERDIDOS/src/services/apiClient.ts) y [database.ts](file:///c:/Users/Hernann%20thomas/OneDrive/Desktop/SISTEMAS%20DE%20OBJETOS%20PERDIDOS/src/services/database.ts):
1. Al iniciar sesión (`POST /api/v1/auth/login`), el backend en [vite.config.ts](file:///c:/Users/Hernann%20thomas/OneDrive/Desktop/SISTEMAS%20DE%20OBJETOS%20PERDIDOS/vite.config.ts) verifica credenciales y emite un **JWT firmado con HMAC-SHA256 (`HS256`)** válido por 8 horas.
2. El cliente almacena el token y la función `apiRequest()` lo inyecta automáticamente en la cabecera `Authorization: Bearer <token>`.
3. En cada petición protegida, el servidor valida el algoritmo `HS256` y la firma en tiempo constante (`crypto.timingSafeEqual`), además del rol RBAC (`user`, `employee`, `admin`).
4. Las mutaciones persisten de manera transaccional en **MySQL XAMPP (`custodia_sena_db`)** mediante `mysql.createPool` (`beginTransaction` / `commit` / `rollback`) y sincronizan `database/db.json`.

```typescript
// Fragmento real de src/services/apiClient.ts
export async function apiRequest<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ status: number; ok: boolean; data: T }> {
  const token = getStoredJwtToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(endpoint, { ...options, headers });
  const data = (await res.json().catch(() => ({}))) as T;
  return { status: res.status, ok: res.ok, data };
}
```

---

## 3. Validaciones en Formularios y Entradas de Usuario

Se implementó una arquitectura de **doble validación (Frontend + Backend)** para garantizar integridad de datos sin duplicar lógica:
- **Módulo centralizado en Frontend:** [src/utils/validators.ts](file:///c:/Users/Hernann%20thomas/OneDrive/Desktop/SISTEMAS%20DE%20OBJETOS%20PERDIDOS/src/utils/validators.ts).
- **Validación estricta en Servidor:** [vite.config.ts](file:///c:/Users/Hernann%20thomas/OneDrive/Desktop/SISTEMAS%20DE%20OBJETOS%20PERDIDOS/vite.config.ts) (formato de correo, longitud mínima de contraseña, límite de cuerpo `2 MB`, bloqueo de autoeliminación/autodegradación de Admin y control de intentos 4/4).

| Formulario / Módulo | Reglas Validadas | Respuesta ante Error |
|---|---|---|
| **Inicio de Sesión** (`LoginScreen.tsx`) | Correo con formato `@dominio.ext` y contraseña no vacía. | Mensaje de error en pantalla antes de enviar la petición. |
| **Registro de Cuenta** (`LoginScreen.tsx` + `POST /auth/register`) | Nombre `>= 3` chars, email válido, teléfono `7-15` dígitos, documento `5-20` chars, clave `>= 6` chars y confirmación idéntica. | Banner de error en frontend / `400 Bad Request` o `409 Conflict` en API. |
| **Reportes Ciudadanos** (`CitizenPortal.tsx`) | Nombre `>= 3`, teléfono válido, correo opcional válido, título `>= 3` y foto `<= 500 KB`. | Alerta preventiva y bloqueo de envío. |
| **Ingreso a Bóveda** (`RapidIntakeModal.tsx`) | Título `>= 3`, marca `>= 2`, señas `>= 5`, casillero asignado y foto `<= 500 KB`. | Validación previa al sellado RFID/precinto. |
| **Validación de Propiedad** (`CitizenPortal.tsx` y `ValidationProtocolModal.tsx`) | Respuestas con longitud mínima (`>= 3` chars) evitando falsos positivos de 1 letra, umbral `>= 70%`, documento válido y bloqueo individual al 4.º fallo. | Registro del fallo (`POST /items/:id/claim-attempt`) y bloqueo `403` solo para ese cliente al 4.º intento. |

```typescript
// Fragmento real de src/utils/validators.ts
export function validateRegisterForm(input: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone?: string;
  idNumber?: string;
}): ValidationResult {
  if (input.name.trim().length < 3) {
    return { valid: false, error: 'El nombre completo debe tener al menos 3 caracteres.' };
  }
  if (!isValidEmail(input.email)) {
    return { valid: false, error: 'Ingresa un correo electrónico válido (ej. nombre@misena.edu.co).' };
  }
  if (input.password.length < 6) {
    return { valid: false, error: 'La contraseña debe tener al menos 6 caracteres por seguridad.' };
  }
  if (input.password !== input.confirmPassword) {
    return { valid: false, error: 'Las contraseñas no coinciden. Por favor verifícalas.' };
  }
  return { valid: true };
}
```

---

## 4. Funcionalidades Principales Implementadas

1. **Autenticación JWT y RBAC (3 Roles):** `user` (Cliente), `employee` (Custodio) y `admin` (Administrador RF-02).
2. **CRUD Completo de Objetos, Reportes y Usuarios:** Crear, Consultar, Actualizar y Eliminar sincronizado con MySQL XAMPP y `database/db.json`.
3. **Protocolo de Validación (70%) y Bloqueo Individual 4/4:** Cada cliente tiene hasta 4 intentos por objeto; el bloqueo aplica exclusivamente a la cuenta que falló, sin afectar a otros ciudadanos ni al personal.
4. **Control Físico de Casilleros (`L-01`–`L-30`), Precintos y Bitácora SHA-256.**
5. **Notificaciones en Tiempo Real y Chat Directo** entre Cliente y Custodio.

---

## 5. Pruebas de Integración y Resultados Obtenidos

Se implementó la suite automatizada [tests/integration/api.integration.test.mjs](file:///c:/Users/Hernann%20thomas/OneDrive/Desktop/SISTEMAS%20DE%20OBJETOS%20PERDIDOS/tests/integration/api.integration.test.mjs) ejecutada mediante `npm run test:integration` contra el servidor real en `http://localhost:5173`.

### Resultados Reales Ejecutados (`11/11` Pruebas Exitosas — `0` Fallos)
- `npx tsc --noEmit`: **0 errores de tipos**.
- `npm run test:integration`: **11 pruebas ejecutadas, 11 PASS, 0 FAIL** (`883.7 ms`).
  1. Especificación OpenAPI `3.0.3` y cabeceras HTTP activas (`200 OK`).
  2. Rechazo sin token y rechazo de JWT falsificado (`401 Unauthorized`).
  3. Validación de registro con correo inválido o contraseña corta (`400 Bad Request`).
  4. Registro ciudadano fuerza `role: "user"`, omite `password` en respuesta (`201`) y bloquea duplicados (`409`).
  5. Autenticación Admin y Empleado + verificación criptográfica en `/api/v1/auth/me` (`200 OK`).
  6. Matriz RBAC estricta (`403` para cliente/empleado en `/users`, `200` para admin).
  7. Catálogo público `/items/public` oculta seriales, preguntas secretas y objetos bloqueados/entregados.
  8. Ciclo CRUD completo en `/items` (`201` -> `200` -> `200` -> `200` -> `404`) + bloqueo individual al 4.º intento y rechazo `403` en el 5.º.
  9. Ciclo CRUD completo en `/reports` con control de autoría.
  10. Ciclo CRUD exclusivo Admin en `/users` + bloqueo de autoeliminación (`400`) y limpieza de datos temporales.
