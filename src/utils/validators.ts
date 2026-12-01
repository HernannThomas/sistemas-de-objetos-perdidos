/**
 * Utilidades centralizadas de validación de formularios y entradas de usuario
 * Proyecto: Custodia.Space · SENA Regional Huila (ADSO Ficha 3413988)
 */

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_DIGITS_REGEX = /^\d{7,15}$/;
const DOC_NUMBER_REGEX = /^[A-Za-z0-9-]{5,20}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim().toLowerCase());
}

export function normalizeDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export function isValidPhone(phone: string): boolean {
  const digits = normalizeDigits(phone);
  return PHONE_DIGITS_REGEX.test(digits);
}

export function isValidDocumentNumber(doc: string): boolean {
  return DOC_NUMBER_REGEX.test(doc.trim());
}

export function validateLoginForm(email: string, password: string): ValidationResult {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    return {
      valid: false,
      error: 'Por favor ingresa tu correo electrónico y tu contraseña.',
    };
  }
  if (!isValidEmail(cleanEmail)) {
    return {
      valid: false,
      error: 'El formato del correo electrónico no es válido (ej. usuario@misena.edu.co).',
    };
  }
  return { valid: true };
}

export function validateRegisterForm(input: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone?: string;
  idNumber?: string;
}): ValidationResult {
  const cleanName = input.name.trim();
  const cleanEmail = input.email.trim().toLowerCase();

  if (cleanName.length < 3) {
    return {
      valid: false,
      error: 'El nombre completo debe tener al menos 3 caracteres.',
    };
  }
  if (!isValidEmail(cleanEmail)) {
    return {
      valid: false,
      error: 'Ingresa un correo electrónico válido (ej. nombre@misena.edu.co).',
    };
  }
  if (input.phone && input.phone.trim() && !isValidPhone(input.phone)) {
    return {
      valid: false,
      error: 'El teléfono debe contener entre 7 y 15 dígitos numéricos.',
    };
  }
  if (input.idNumber && input.idNumber.trim() && !isValidDocumentNumber(input.idNumber)) {
    return {
      valid: false,
      error: 'El número de documento debe tener entre 5 y 20 caracteres alfanuméricos.',
    };
  }
  if (input.password.length < 6) {
    return {
      valid: false,
      error: 'La contraseña debe tener al menos 6 caracteres por seguridad.',
    };
  }
  if (input.password !== input.confirmPassword) {
    return {
      valid: false,
      error: 'Las contraseñas no coinciden. Por favor verifícalas.',
    };
  }
  return { valid: true };
}

export function validateCitizenReportForm(input: {
  fullName: string;
  phone: string;
  email?: string;
  title: string;
  photoError?: string | null;
}): ValidationResult {
  if (input.fullName.trim().length < 3) {
    return {
      valid: false,
      error: 'El nombre del declarante debe tener al menos 3 caracteres.',
    };
  }
  if (!isValidPhone(input.phone)) {
    return {
      valid: false,
      error: 'Ingresa un número de teléfono válido (entre 7 y 15 dígitos).',
    };
  }
  if (input.email && input.email.trim() && !isValidEmail(input.email)) {
    return {
      valid: false,
      error: 'El correo electrónico ingresado no tiene un formato válido.',
    };
  }
  if (input.title.trim().length < 3) {
    return {
      valid: false,
      error: 'El título descriptivo del objeto debe tener al menos 3 caracteres.',
    };
  }
  if (input.photoError) {
    return {
      valid: false,
      error: input.photoError,
    };
  }
  return { valid: true };
}

export function validateIntakeItemForm(input: {
  title: string;
  brand: string;
  distinctMarks: string;
  lockerNumber: string;
  photoError?: string | null;
}): ValidationResult {
  if (input.title.trim().length < 3) {
    return {
      valid: false,
      error: 'El título del artículo debe tener al menos 3 caracteres.',
    };
  }
  if (input.brand.trim().length < 2) {
    return {
      valid: false,
      error: 'La marca es obligatoria (mínimo 2 caracteres).',
    };
  }
  if (input.distinctMarks.trim().length < 5) {
    return {
      valid: false,
      error: 'Describe al menos una seña particular de 5 o más caracteres para validar propiedad.',
    };
  }
  if (!input.lockerNumber.trim()) {
    return {
      valid: false,
      error: 'Debes asignar un número de casillero físico en bóveda.',
    };
  }
  if (input.photoError) {
    return {
      valid: false,
      error: input.photoError,
    };
  }
  return { valid: true };
}

export function validateClaimantProtocol(input: {
  claimantName: string;
  idNumber: string;
  phone?: string;
  percentage: number;
}): ValidationResult {
  if (input.claimantName.trim().length < 3) {
    return {
      valid: false,
      error: 'Ingresa el nombre completo del reclamante (mínimo 3 caracteres).',
    };
  }
  if (!isValidDocumentNumber(input.idNumber)) {
    return {
      valid: false,
      error: 'Ingresa un número de documento válido (5 a 20 caracteres).',
    };
  }
  if (input.phone && input.phone.trim() && !isValidPhone(input.phone)) {
    return {
      valid: false,
      error: 'El teléfono ingresado no es válido (debe tener entre 7 y 15 dígitos).',
    };
  }
  if (input.percentage < 70) {
    return {
      valid: false,
      error: 'El protocolo exige un umbral mínimo del 70% de coincidencia para formalizar la entrega.',
    };
  }
  return { valid: true };
}
