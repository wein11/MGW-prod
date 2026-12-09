// Validaciones del lado del cliente. Son funciones puras (reciben un valor y
// devuelven true/false) para reusarlas en todos los formularios. Los mensajes de error los arma cada página.

// Campo obligatorio: no vacío ni solo espacios.
export function isRequired(value) {
  return String(value ?? '').trim() !== ''
}

// Email con forma usuario@dominio.algo.
export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value ?? '').trim())
}

// BPM: entero entre 40 y 220 (mismo rango que muestra el wireframe).
export function isValidBpm(value) {
  const text = String(value ?? '').trim()
  if (!/^\d+$/.test(text)) return false // rechaza "12.5", "-3", "abc"
  const bpm = Number(text)
  return bpm >= 40 && bpm <= 220
}

// Links de audio: tienen que ser https. new URL() tira error si no es una URL.
export function isValidHttpsUrl(value) {
  try {
    const url = new URL(String(value ?? '').trim())
    return url.protocol === 'https:' && url.hostname.includes('.')
  } catch {
    return false
  }
}

// Contraseña: mínimo 8 caracteres (no se hace trim: un espacio cuenta).
export function isValidPassword(value) {
  return String(value ?? '').length >= 8
}

// Saca los espacios: "4111 1111" → "41111111". Es privada (no tiene export).
function digitsOnly(value) {
  return String(value ?? '').replace(/\s/g, '')
}

// Tarjeta: 16 dígitos y algoritmo de Luhn (detecta números mal tipeados).
export function isValidCardNumber(value) {
  const digits = digitsOnly(value)
  if (!/^\d{16}$/.test(digits)) return false
  let sum = 0
  for (let i = 0; i < digits.length; i++) {
    let digit = Number(digits[digits.length - 1 - i]) // recorre de derecha a izquierda
    if (i % 2 === 1) {
      digit *= 2
      if (digit > 9) digit -= 9
    }
    sum += digit
  }
  return sum % 10 === 0
}

// Tope de vencimiento: 20 años, como la mayoría de los formularios de pago.
export const MAX_CARD_YEARS = 20

// Vencimiento "AAAA-MM": válido si no venció y no pasa de MAX_CARD_YEARS.
export function isValidExpiry(value, today = new Date()) {
  const match = /^(\d{4})-(\d{2})$/.exec(String(value ?? '').trim())
  if (!match) return false
  const year = Number(match[1])
  const month = Number(match[2])
  if (month < 1 || month > 12) return false
  if (year > today.getFullYear() + MAX_CARD_YEARS) return false
  // El día 0 del mes siguiente es el último día del mes indicado.
  // (new Date usa meses de 0 a 11, por eso `month` ya es "el mes siguiente".)
  const lastDay = new Date(year, month, 0, 23, 59, 59)
  return lastDay >= today
}

// CVV: 3 o 4 dígitos (American Express usa 4).
export function isValidCvv(value) {
  return /^\d{3,4}$/.test(String(value ?? '').trim())
}

// Solo se muestran los últimos 4 dígitos: el número completo nunca se guarda.
export function maskCard(value) {
  return `•••• ${digitsOnly(value).slice(-4)}`
}
