// Formatos de presentación compartidos, para que fechas y precios se vean
// igual en todas las pantallas.

// '2026-10-12' -> '12/10/2026'. Se parte el string a mano: new Date() correría un día por la zona horaria.
export function formatDate(isoDate) {
  const [year, month, day] = isoDate.split('-')
  return `${day}/${month}/${year}`
}

// 15000 -> '$15.000'. toLocaleString('es-AR') pone el punto de miles.
export function formatPrice(amount) {
  return `$${amount.toLocaleString('es-AR')}`
}

// 1 -> '1 comentario', 3 -> '3 comentarios'
// pluralWord es opcional: por defecto agrega una "s".
export function plural(count, singular, pluralWord = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralWord}`
}
