import crypto from 'node:crypto';
import dbSeed from '../../database/db.json';
import openApiDoc from '../../docs/openapi.json';

type Role = 'admin' | 'employee' | 'user';

interface DbState {
  metadata: Record<string, any>;
  tables: {
    usuarios: Array<Record<string, any>>;
    objetos_custodia: Array<Record<string, any>>;
    reportes_ciudadanos: Array<Record<string, any>>;
  };
}

// Estado en memoria cálida de la función serverless inicializado desde database/db.json
const state: DbState = JSON.parse(JSON.stringify(dbSeed));

function getJwtSecret(): string {
  const netlifyEnv = (globalThis as any).Netlify?.env?.get?.('JWT_SECRET');
  return netlifyEnv || process.env.JWT_SECRET || 'custodia_space_sena_adso_3413988_2026';
}

function signJwt(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const body = Buffer.from(
    JSON.stringify({
      ...payload,
      iat: now,
      exp: now + 28800,
      iss: 'custodia.space.sena.edu.co',
    })
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', getJwtSecret())
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

function verifyJwt(authHeader: string | null): {
  valid: boolean;
  payload?: Record<string, any>;
  error?: string;
} {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { valid: false, error: '401 Unauthorized: Token Bearer no proporcionado.' };
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { valid: false, error: '401 Unauthorized: Formato de token JWT inválido.' };
  }
  const [header, body, sig] = parts;
  try {
    const parsedHeader = JSON.parse(Buffer.from(header, 'base64url').toString('utf-8'));
    if (parsedHeader.alg !== 'HS256' || parsedHeader.typ !== 'JWT') {
      return { valid: false, error: '401 Unauthorized: Algoritmo JWT no permitido.' };
    }
    const expectedBuf = crypto
      .createHmac('sha256', getJwtSecret())
      .update(`${header}.${body}`)
      .digest();
    const actualBuf = Buffer.from(sig, 'base64url');
    if (
      actualBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(actualBuf, expectedBuf)
    ) {
      return { valid: false, error: '401 Unauthorized: Firma criptográfica JWT inválida.' };
    }
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
    if (typeof decoded.exp !== 'number' || decoded.exp < Math.floor(Date.now() / 1000)) {
      return { valid: false, error: '401 Unauthorized: El token JWT ha expirado.' };
    }
    return { valid: true, payload: decoded };
  } catch {
    return { valid: false, error: '401 Unauthorized: No se pudo decodificar el payload del JWT.' };
  }
}

function getPermissionsForRole(role: string): string[] {
  if (role === 'admin') {
    return [
      'items:read:full',
      'items:write',
      'items:deliver',
      'items:unlock_client',
      'reports:read',
      'reports:write',
      'reports:triage',
      'users:read',
      'users:write',
      'users:edit_role',
      'audit:read',
      'database:manage',
    ];
  }
  if (role === 'employee') {
    return [
      'items:read:full',
      'items:write',
      'items:deliver',
      'items:unlock_client',
      'reports:read',
      'reports:write',
      'reports:triage',
      'audit:read',
      'database:read',
    ];
  }
  return ['items:read:public', 'items:claim_attempt', 'reports:read:own', 'reports:write'];
}

function sanitizeUser(u: Record<string, any>) {
  const { password: _p, ...safe } = u;
  return safe;
}

function jsonResponse(status: number, data: unknown): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
    },
  });
}

async function parseJsonBody(req: Request): Promise<Record<string, any>> {
  try {
    return (await req.json()) as Record<string, any>;
  } catch {
    return {};
  }
}

export default async (req: Request): Promise<Response> => {
  const urlObj = new URL(req.url);
  const fullPath = urlObj.pathname;
  const method = req.method.toUpperCase();
  const authHeader = req.headers.get('authorization');

  // Canal /api/db
  if (fullPath === '/api/db') {
    if (method === 'GET') {
      return jsonResponse(200, {
        ...state,
        metadata: {
          ...state.metadata,
          engine: 'Netlify Serverless Cloud API + Local Storage',
          lastUpdated: new Date().toISOString(),
        },
      });
    }
    if (method === 'POST') {
      const body = await parseJsonBody(req);
      if (body?.tables) {
        state.tables = body.tables;
      }
      return jsonResponse(200, { ok: true, cloud: true, database: 'custodia_sena_db' });
    }
  }

  const route = fullPath.replace(/^\/api\/v1/, '') || '/';

  // GET /api/v1/docs
  if (route === '/docs' && method === 'GET') {
    return jsonResponse(200, openApiDoc);
  }

  // POST /api/v1/auth/login
  if (route === '/auth/login' && method === 'POST') {
    const { email, password } = await parseJsonBody(req);
    const cleanEmail = String(email || '').toLowerCase().trim();
    const user = state.tables.usuarios.find(
      (u) => String(u.email).toLowerCase().trim() === cleanEmail
    );
    if (!user) {
      return jsonResponse(401, { ok: false, error: 'Credenciales inválidas.' });
    }
    if (user.status === 'INACTIVO') {
      return jsonResponse(403, {
        ok: false,
        error: 'Esta cuenta se encuentra inactiva por disposición administrativa.',
      });
    }
    if (user.password && user.password !== password) {
      return jsonResponse(401, { ok: false, error: 'La contraseña ingresada es incorrecta.' });
    }
    const permissions = getPermissionsForRole(user.role);
    const token = signJwt({
      sub: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      permissions,
    });
    return jsonResponse(200, {
      ok: true,
      token,
      tokenType: 'Bearer',
      expiresIn: '8h',
      permissions,
      user: sanitizeUser(user),
    });
  }

  // POST /api/v1/auth/register
  if (route === '/auth/register' && method === 'POST') {
    const { name, email, password, phone, idNumber } = await parseJsonBody(req);
    const cleanEmail = String(email || '').toLowerCase().trim();
    if (!name || !cleanEmail || !password) {
      return jsonResponse(400, { ok: false, error: 'Nombre, correo y contraseña son obligatorios.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
      return jsonResponse(400, { ok: false, error: 'El formato del correo electrónico no es válido.' });
    }
    if (String(password).length < 6) {
      return jsonResponse(400, { ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' });
    }
    if (state.tables.usuarios.some((u) => String(u.email).toLowerCase().trim() === cleanEmail)) {
      return jsonResponse(409, { ok: false, error: 'Ya existe una cuenta registrada con este correo.' });
    }
    const newUser = {
      id: 'user-client-' + Date.now(),
      name: String(name).trim(),
      email: cleanEmail,
      password: String(password),
      role: 'user' as Role,
      badgeNumber: 'CLIENTE-' + Math.floor(1000 + Math.random() * 9000),
      rank: 'Cliente / Ciudadano',
      phone: phone ? String(phone).trim() : undefined,
      idNumber: idNumber ? String(idNumber).trim() : undefined,
      department: 'Comunidad Educativa y Clientes',
      createdAt: new Date().toLocaleDateString('es-CO'),
      status: 'ACTIVO',
    };
    state.tables.usuarios.unshift(newUser);
    const permissions = getPermissionsForRole('user');
    const token = signJwt({
      sub: newUser.id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role,
      permissions,
    });
    return jsonResponse(201, {
      ok: true,
      token,
      tokenType: 'Bearer',
      expiresIn: '8h',
      permissions,
      user: sanitizeUser(newUser),
    });
  }

  // GET /api/v1/auth/me
  if (route === '/auth/me' && method === 'GET') {
    const v = verifyJwt(authHeader);
    if (!v.valid || !v.payload) return jsonResponse(401, { ok: false, error: v.error });
    return jsonResponse(200, {
      ok: true,
      authenticated: true,
      jwtPayload: v.payload,
      permissions: getPermissionsForRole(v.payload.role),
    });
  }

  // GET /api/v1/items/public
  if (route === '/items/public' && method === 'GET') {
    const publicItems = state.tables.objetos_custodia
      .filter((i) => i.status !== 'ENTREGADO' && i.status !== 'BLOQUEADO_POR_SEGURIDAD')
      .map((i) => ({
        id: i.id,
        trackingCode: i.trackingCode,
        title: i.title,
        category: i.category,
        brand: i.brand,
        color: i.color,
        status: i.status,
        registeredAt: i.registeredAt,
        lockerNumber: i.location?.lockerNumber,
        photo: i.evidencePhotos?.[0]?.url,
        securityQuestionLabel: i.securityQuestion?.label,
      }));
    return jsonResponse(200, {
      ok: true,
      endpoint: 'GET /api/v1/items/public',
      accessLevel: 'PUBLIC',
      total: publicItems.length,
      items: publicItems,
    });
  }

  // /api/v1/items (GET, POST)
  if (route === '/items') {
    const v = verifyJwt(authHeader);
    if (!v.valid || !v.payload) return jsonResponse(401, { ok: false, error: v.error });
    if (v.payload.role !== 'employee' && v.payload.role !== 'admin') {
      return jsonResponse(403, { ok: false, error: '403 Forbidden (RBAC): Se requiere rol employee o admin.' });
    }
    if (method === 'GET') {
      return jsonResponse(200, {
        ok: true,
        endpoint: 'GET /api/v1/items',
        total: state.tables.objetos_custodia.length,
        items: state.tables.objetos_custodia,
      });
    }
    if (method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body?.title || !body?.brand) {
        return jsonResponse(400, { ok: false, error: 'Título y marca son obligatorios.' });
      }
      const created = {
        ...body,
        id: body.id || `SOP-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        trackingCode: body.trackingCode || body.id || `SOP-2026-${Math.floor(1000 + Math.random() * 9000)}`,
        status: body.status || 'EN_CUSTODIA',
        registeredAt: body.registeredAt || new Date().toISOString(),
        failedAttempts: body.failedAttempts || [],
        timeline: body.timeline || [],
        evidencePhotos: body.evidencePhotos || [],
      };
      state.tables.objetos_custodia.unshift(created);
      return jsonResponse(201, { ok: true, endpoint: 'POST /api/v1/items', item: created });
    }
  }

  // POST /api/v1/items/:id/claim-attempt
  if (route.startsWith('/items/') && route.endsWith('/claim-attempt') && method === 'POST') {
    const v = verifyJwt(authHeader);
    if (!v.valid || !v.payload) return jsonResponse(401, { ok: false, error: v.error });
    const itemId = decodeURIComponent(route.replace('/items/', '').replace('/claim-attempt', '').trim());
    const idx = state.tables.objetos_custodia.findIndex(
      (i) => i.id === itemId || i.trackingCode === itemId
    );
    if (idx === -1) return jsonResponse(404, { ok: false, error: `Objeto '${itemId}' no encontrado.` });
    const item = state.tables.objetos_custodia[idx];
    const priorFails = (item.failedAttempts || []).filter(
      (a: any) => a.userId === v.payload!.sub || a.userEmail === v.payload!.email
    ).length;
    if (v.payload.role === 'user' && priorFails >= 4) {
      return jsonResponse(403, {
        ok: false,
        clientAttempts: priorFails,
        clientBlocked: true,
        error: '403 Forbidden: Tu cuenta ya alcanzó el límite de 4 intentos fallidos.',
      });
    }
    const attempt = await parseJsonBody(req);
    const newAtt = {
      id: 'att-' + Date.now(),
      timestamp: new Date().toLocaleString('es-CO'),
      userId: v.payload.sub,
      userEmail: v.payload.email,
      claimantName: attempt.claimantName || v.payload.name,
      idType: attempt.idType || 'CC',
      idNumber: attempt.idNumber || 'Cliente',
      phone: attempt.phone || 'N/A',
      percentageScore: Number(attempt.percentageScore || 0),
      reason: attempt.reason || 'Validación insuficiente (< 70%)',
      officer: 'API REST Cloud',
    };
    item.failedAttempts = [...(item.failedAttempts || []), newAtt];
    const count = item.failedAttempts.filter(
      (a: any) => a.userId === v.payload!.sub || a.userEmail === v.payload!.email
    ).length;
    return jsonResponse(200, {
      ok: true,
      clientAttempts: count,
      clientBlocked: count >= 4,
      attempt: newAtt,
    });
  }

  // /api/v1/items/:id
  if (route.startsWith('/items/')) {
    const v = verifyJwt(authHeader);
    if (!v.valid || !v.payload) return jsonResponse(401, { ok: false, error: v.error });
    if (v.payload.role !== 'employee' && v.payload.role !== 'admin') {
      return jsonResponse(403, { ok: false, error: '403 Forbidden (RBAC).' });
    }
    const itemId = decodeURIComponent(route.replace('/items/', '').trim());
    const idx = state.tables.objetos_custodia.findIndex(
      (i) => i.id === itemId || i.trackingCode === itemId
    );
    if (idx === -1) return jsonResponse(404, { ok: false, error: `Objeto '${itemId}' no encontrado.` });
    if (method === 'GET') return jsonResponse(200, { ok: true, item: state.tables.objetos_custodia[idx] });
    if (method === 'PUT' || method === 'PATCH') {
      const { id: _id, ...updates } = await parseJsonBody(req);
      state.tables.objetos_custodia[idx] = { ...state.tables.objetos_custodia[idx], ...updates };
      return jsonResponse(200, { ok: true, item: state.tables.objetos_custodia[idx] });
    }
    if (method === 'DELETE') {
      const removed = state.tables.objetos_custodia.splice(idx, 1)[0];
      return jsonResponse(200, { ok: true, deletedId: removed.id });
    }
  }

  // /api/v1/reports
  if (route === '/reports') {
    const v = verifyJwt(authHeader);
    if (!v.valid || !v.payload) return jsonResponse(401, { ok: false, error: v.error });
    if (method === 'GET') {
      const isStaff = v.payload.role === 'admin' || v.payload.role === 'employee';
      const visible = isStaff
        ? state.tables.reportes_ciudadanos
        : state.tables.reportes_ciudadanos.filter(
            (r) => String(r.email || '').toLowerCase() === String(v.payload!.email || '').toLowerCase()
          );
      return jsonResponse(200, { ok: true, total: visible.length, reports: visible });
    }
    if (method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body?.title || !body?.fullName) {
        return jsonResponse(400, { ok: false, error: 'Título y nombre son obligatorios.' });
      }
      const newRep = {
        ...body,
        id: body.id || 'REP-2026-' + Math.floor(1000 + Math.random() * 9000),
        reportedAt: body.reportedAt || new Date().toLocaleString('es-CO'),
        status: body.status || 'PENDIENTE_REVISION',
      };
      state.tables.reportes_ciudadanos.unshift(newRep);
      return jsonResponse(201, { ok: true, report: newRep });
    }
  }

  // /api/v1/reports/:id
  if (route.startsWith('/reports/')) {
    const v = verifyJwt(authHeader);
    if (!v.valid || !v.payload) return jsonResponse(401, { ok: false, error: v.error });
    const repId = decodeURIComponent(route.replace('/reports/', '').trim());
    const idx = state.tables.reportes_ciudadanos.findIndex((r) => r.id === repId);
    if (idx === -1) return jsonResponse(404, { ok: false, error: `Reporte '${repId}' no encontrado.` });
    if (method === 'PUT' || method === 'PATCH') {
      const { id: _id, ...updates } = await parseJsonBody(req);
      state.tables.reportes_ciudadanos[idx] = { ...state.tables.reportes_ciudadanos[idx], ...updates };
      return jsonResponse(200, { ok: true, report: state.tables.reportes_ciudadanos[idx] });
    }
    if (method === 'DELETE') {
      state.tables.reportes_ciudadanos.splice(idx, 1);
      return jsonResponse(200, { ok: true, deletedId: repId });
    }
  }

  // /api/v1/users (Exclusivo Admin)
  if (route === '/users') {
    const v = verifyJwt(authHeader);
    if (!v.valid || !v.payload) return jsonResponse(401, { ok: false, error: v.error });
    if (v.payload.role !== 'admin') return jsonResponse(403, { ok: false, error: '403 Forbidden: Exclusivo admin.' });
    if (method === 'GET') {
      return jsonResponse(200, {
        ok: true,
        total: state.tables.usuarios.length,
        users: state.tables.usuarios.map(sanitizeUser),
      });
    }
    if (method === 'POST') {
      const body = await parseJsonBody(req);
      if (!body?.name || !body?.email) {
        return jsonResponse(400, { ok: false, error: 'Nombre y correo son obligatorios.' });
      }
      const created = {
        id: body.id || 'user-' + Date.now(),
        name: String(body.name).trim(),
        email: String(body.email).toLowerCase().trim(),
        password: body.password || '123456',
        role: body.role || 'user',
        badgeNumber: body.badgeNumber,
        department: body.department || 'Comunidad Educativa y Clientes',
        phone: body.phone,
        status: body.status || 'ACTIVO',
        createdAt: new Date().toLocaleDateString('es-CO'),
      };
      state.tables.usuarios.unshift(created);
      return jsonResponse(201, { ok: true, user: sanitizeUser(created) });
    }
  }

  if (route.startsWith('/users/')) {
    const v = verifyJwt(authHeader);
    if (!v.valid || !v.payload) return jsonResponse(401, { ok: false, error: v.error });
    if (v.payload.role !== 'admin') return jsonResponse(403, { ok: false, error: '403 Forbidden: Exclusivo admin.' });
    const uid = decodeURIComponent(route.replace('/users/', '').trim());
    const idx = state.tables.usuarios.findIndex((u) => u.id === uid);
    if (idx === -1) return jsonResponse(404, { ok: false, error: `Usuario '${uid}' no encontrado.` });
    if (method === 'PUT' || method === 'PATCH') {
      const { id: _id, ...updates } = await parseJsonBody(req);
      state.tables.usuarios[idx] = { ...state.tables.usuarios[idx], ...updates };
      return jsonResponse(200, { ok: true, user: sanitizeUser(state.tables.usuarios[idx]) });
    }
    if (method === 'DELETE') {
      if (v.payload.sub === uid) return jsonResponse(400, { ok: false, error: 'No puedes eliminar tu propia cuenta.' });
      state.tables.usuarios.splice(idx, 1);
      return jsonResponse(200, { ok: true, deletedId: uid });
    }
  }

  return jsonResponse(404, { ok: false, error: `Endpoint no encontrado: ${method} ${fullPath}` });
};

export const config = {
  path: ['/api/v1/*', '/api/db'],
};
