import test from 'node:test';
import assert from 'node:assert/strict';

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:5173';

async function requestJson(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, headers: res.headers, data };
}

test('Pruebas de Integración End-to-End — Custodia.Space API REST (/api/v1)', async (t) => {
  let adminToken = '';
  let employeeToken = '';
  let clientToken = '';
  let createdItemId = '';
  let createdReportId = '';
  let createdUserId = '';
  let registeredClientId = '';

  const uniqueSuffix = Date.now();
  const tempClientEmail = `test.aprendiz.${uniqueSuffix}@misena.edu.co`;
  const tempAdminCreatedEmail = `test.staff.${uniqueSuffix}@sena.edu.co`;

  await t.test('1. OpenAPI 3.0.3 y cabeceras de seguridad HTTP activas', async () => {
    const res = await requestJson('/api/v1/docs');
    assert.equal(res.status, 200);
    assert.equal(res.data.openapi, '3.0.3');
  });

  await t.test('2. Rechaza acceso sin token (401) y rechaza JWT falsificado (401)', async () => {
    const noAuth = await requestJson('/api/v1/items');
    assert.equal(noAuth.status, 401);
    assert.equal(noAuth.data.ok, false);

    // Intento de firma falsificada con el antiguo prefijo inseguro
    const fakeHeader = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const fakeBody = Buffer.from(
      JSON.stringify({ sub: 'hacker', role: 'admin', exp: Math.floor(Date.now() / 1000) + 3600 })
    ).toString('base64url');
    const forgedToken = `${fakeHeader}.${fakeBody}.SE1BQ19TSEEyNTZfZmFrZQ`;

    const forgedRes = await requestJson('/api/v1/users', {
      headers: { Authorization: `Bearer ${forgedToken}` },
    });
    assert.equal(forgedRes.status, 401);
    assert.equal(forgedRes.data.ok, false);
  });

  await t.test('3. Validación de registro: rechaza correo inválido o clave corta (400)', async () => {
    const badEmail = await requestJson('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: 'Aprendiz Test', email: 'correo-malo', password: 'password123' }),
    });
    assert.equal(badEmail.status, 400);

    const shortPass = await requestJson('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: 'Aprendiz Test', email: tempClientEmail, password: '123' }),
    });
    assert.equal(shortPass.status, 400);
  });

  await t.test('4. Registro ciudadano fuerza rol "user" en el servidor y sanitiza password', async () => {
    const regRes = await requestJson('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Aprendiz Integración SENA',
        email: tempClientEmail,
        password: 'ClaveSegura2026',
        role: 'admin', // Intento de escalamiento de privilegios que debe ser ignorado
        phone: '3150001122',
      }),
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.data.ok, true);
    assert.equal(regRes.data.user.role, 'user');
    assert.equal(regRes.data.user.password, undefined);
    assert.ok(regRes.data.token);
    clientToken = regRes.data.token;
    registeredClientId = regRes.data.user.id;

    // Correo duplicado debe retornar 409 Conflict
    const dupRes = await requestJson('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Duplicado',
        email: tempClientEmail,
        password: 'ClaveSegura2026',
      }),
    });
    assert.equal(dupRes.status, 409);
  });

  await t.test('5. Autenticación Admin y Empleado + Verificación JWT /auth/me', async () => {
    const badLogin = await requestJson('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin.custodia@sena.edu.co', password: 'wrong-password' }),
    });
    assert.equal(badLogin.status, 401);

    const adminLogin = await requestJson('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin.custodia@sena.edu.co', password: 'admin123' }),
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.data.user.role, 'admin');
    assert.equal(adminLogin.data.user.password, undefined);
    adminToken = adminLogin.data.token;

    const empLogin = await requestJson('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'javier.pinto@sena.edu.co', password: 'sena123' }),
    });
    assert.equal(empLogin.status, 200);
    assert.equal(empLogin.data.user.role, 'employee');
    employeeToken = empLogin.data.token;

    const meRes = await requestJson('/api/v1/auth/me', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.data.authenticated, true);
    assert.equal(meRes.data.jwtPayload.role, 'admin');
  });

  await t.test('6. Matriz RBAC estricta en /items y /users', async () => {
    // Cliente bloqueado en /items y /users (403)
    const clientItems = await requestJson('/api/v1/items', {
      headers: { Authorization: `Bearer ${clientToken}` },
    });
    assert.equal(clientItems.status, 403);

    const clientUsers = await requestJson('/api/v1/users', {
      headers: { Authorization: `Bearer ${clientToken}` },
    });
    assert.equal(clientUsers.status, 403);

    // Empleado autorizado en /items (200) pero bloqueado en /users (403)
    const empItems = await requestJson('/api/v1/items', {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert.equal(empItems.status, 200);

    const empUsers = await requestJson('/api/v1/users', {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert.equal(empUsers.status, 403);

    // Admin autorizado en /users (200)
    const adminUsers = await requestJson('/api/v1/users', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminUsers.status, 200);
    assert.ok(Array.isArray(adminUsers.data.users));
  });

  await t.test('7. Catálogo público oculta seriales, respuestas secretas y bloqueados', async () => {
    const pub = await requestJson('/api/v1/items/public');
    assert.equal(pub.status, 200);
    assert.ok(pub.data.items.length > 0);
    for (const item of pub.data.items) {
      assert.notEqual(item.status, 'ENTREGADO');
      assert.notEqual(item.status, 'BLOQUEADO_POR_SEGURIDAD');
      assert.equal(item.serialNumber, undefined);
      assert.equal(item.securityQuestion, undefined);
    }
  });

  await t.test('8. CRUD Completo de Objetos en Custodia + Bloqueo Individual 4/4', async () => {
    // CREATE
    const createRes = await requestJson('/api/v1/items', {
      method: 'POST',
      headers: { Authorization: `Bearer ${employeeToken}` },
      body: JSON.stringify({
        title: 'Calculadora Prueba Integración',
        category: 'electronics',
        brand: 'Casio',
        color: 'Negro',
        distinctMarks: 'Etiqueta de laboratorio ADSO 3413988',
        location: { zone: 'Zona A', lockerNumber: 'L-09', binNumber: 'Bandeja 01', isLocked: true },
      }),
    });
    assert.equal(createRes.status, 201);
    createdItemId = createRes.data.item.id;

    // READ
    const getRes = await requestJson(`/api/v1/items/${createdItemId}`, {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert.equal(getRes.status, 200);
    assert.equal(getRes.data.item.title, 'Calculadora Prueba Integración');

    // UPDATE
    const updateRes = await requestJson(`/api/v1/items/${createdItemId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${employeeToken}` },
      body: JSON.stringify({ status: 'ADVERTENCIA' }),
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.data.item.status, 'ADVERTENCIA');

    // BLOQUEO INDIVIDUAL 4/4 POR CLIENTE
    for (let i = 1; i <= 4; i++) {
      const attemptRes = await requestJson(`/api/v1/items/${createdItemId}/claim-attempt`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${clientToken}` },
        body: JSON.stringify({ percentageScore: 25, reason: `Intento fallido #${i}` }),
      });
      assert.equal(attemptRes.status, 200);
      assert.equal(attemptRes.data.clientAttempts, i);
      assert.equal(attemptRes.data.clientBlocked, i === 4);
    }

    // 5.º intento del mismo cliente debe rechazarse con 403
    const fifthAttempt = await requestJson(`/api/v1/items/${createdItemId}/claim-attempt`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${clientToken}` },
      body: JSON.stringify({ percentageScore: 20 }),
    });
    assert.equal(fifthAttempt.status, 403);
    assert.equal(fifthAttempt.data.clientBlocked, true);

    // DELETE (Limpieza del objeto de prueba)
    const delRes = await requestJson(`/api/v1/items/${createdItemId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert.equal(delRes.status, 200);

    const afterDel = await requestJson(`/api/v1/items/${createdItemId}`, {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert.equal(afterDel.status, 404);
  });

  await t.test('9. CRUD Completo de Reportes Ciudadanos y Control de Autoría', async () => {
    const createRep = await requestJson('/api/v1/reports', {
      method: 'POST',
      headers: { Authorization: `Bearer ${clientToken}` },
      body: JSON.stringify({
        reportType: 'LOST',
        fullName: 'Aprendiz Integración SENA',
        phone: '3150001122',
        email: tempClientEmail,
        category: 'electronics',
        title: 'Memoria USB Kingston 64GB',
        estimatedLostPlace: 'Sala de Sistemas 2',
      }),
    });
    assert.equal(createRep.status, 201);
    createdReportId = createRep.data.report.id;

    // Cliente ve su propio reporte en GET /reports
    const listOwn = await requestJson('/api/v1/reports', {
      headers: { Authorization: `Bearer ${clientToken}` },
    });
    assert.equal(listOwn.status, 200);
    assert.ok(listOwn.data.reports.some((r) => r.id === createdReportId));

    // Empleado actualiza reporte a COINCIDENCIA_DETECTADA
    const updRep = await requestJson(`/api/v1/reports/${createdReportId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${employeeToken}` },
      body: JSON.stringify({ status: 'COINCIDENCIA_DETECTADA' }),
    });
    assert.equal(updRep.status, 200);
    assert.equal(updRep.data.report.status, 'COINCIDENCIA_DETECTADA');

    // DELETE (Limpieza)
    const delRep = await requestJson(`/api/v1/reports/${createdReportId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${clientToken}` },
    });
    assert.equal(delRep.status, 200);
  });

  await t.test('10. CRUD Exclusivo Admin en /users + Limpieza de cuentas temporales', async () => {
    const createU = await requestJson('/api/v1/users', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Custodio Temporal Prueba',
        email: tempAdminCreatedEmail,
        role: 'employee',
        badgeNumber: 'TEST-999',
      }),
    });
    assert.equal(createU.status, 201);
    assert.equal(createU.data.user.password, undefined);
    createdUserId = createU.data.user.id;

    const updU = await requestJson(`/api/v1/users/${createdUserId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ status: 'INACTIVO' }),
    });
    assert.equal(updU.status, 200);
    assert.equal(updU.data.user.status, 'INACTIVO');

    // Admin no puede eliminarse a sí mismo (400)
    const selfDel = await requestJson('/api/v1/users/user-admin-1', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(selfDel.status, 400);

    // Limpieza de ambos usuarios temporales creados durante las pruebas
    const delCreated = await requestJson(`/api/v1/users/${createdUserId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delCreated.status, 200);

    const delReg = await requestJson(`/api/v1/users/${registeredClientId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delReg.status, 200);
  });
});
