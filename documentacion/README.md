# Documentación Institucional en Word — Custodia.Space (SENA ADSO Ficha 3413988)

Esta carpeta organiza todos los entregables en formato Microsoft Word (`.docx`) del proyecto **Sistema de Gestión, Custodia y Validación de Objetos Perdidos y Encontrados**, clasificados por cada sección y fase de desarrollo:

---

## 📁 `01_Analisis_SRS_y_Casos_de_Uso/` (Sección 1 — Levantamiento y Requisitos)
- **SRS_Sistema_Objetos_Perdidos_Hernann_Manchola.docx** — Especificación de Requisitos de Software (RF-01 a RF-11, roles y alcance).
- **casos de usos.docx** — Diagramas y especificación detallada de Casos de Uso (CU-01 a CU-08).
- **SISTEMA DE OBJETOS PERDIDOS.docx** — Documento base consolidado del proyecto formativo.

---

## 📁 `02_API_REST_Autenticacion_y_Endpoints/` (Sección 2 — Backend API REST, JWT, RBAC y CRUD)
- **Documentacion_Endpoints_API_REST_Hernann_Manchola.docx** — Documentación técnica completa de los 20 endpoints (`/api/v1`), autenticación Bearer JWT (`HS256`), matriz de roles RBAC (`user`, `employee`, `admin`), persistencia en MySQL XAMPP (`custodia_sena_db`) y ejemplos JSON / `cURL`.

---

## 📁 `03_Interfaces_Integracion_Validaciones_y_Pruebas/` (Sección 3 — Frontend, Integración y Validaciones)
- **Guia_Desarrollo_Integracion_y_Pruebas_SENA_Hernann_Manchola.docx** — Bitácora técnica paso a paso de la construcción de interfaces en React 19, integración con la API REST, validaciones centralizadas (`src/utils/validators.ts`) y pruebas de integración.

---

## 📁 `04_entrgable_pruebas/` (Sección 4 — Pruebas Funcionales, Usabilidad, Correcciones y Despliegue)
- **Informe_Pruebas_Correcciones_y_Despliegue_Hernann_Manchola.docx** — Evidencia completa de pruebas funcionales (`11/11 PASS`), auditoría de usabilidad y accesibilidad, registro de errores corregidos, despliegue en la nube (Netlify), contenedorización Docker y flujo GitHub (`dev` → `QA` → `main`).
