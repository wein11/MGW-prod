// Ayudas para formularios.

// Lleva el foco al primer campo con error. El id de cada campo = su clave en errors.
export function focusFirstError(errors) {
  const firstKey = Object.keys(errors)[0]
  // ?. = "si existe": si no encuentra el elemento, no hace nada (no rompe).
  if (firstKey) document.getElementById(firstKey)?.focus()
}

// true si el objeto de errores tiene al menos una clave.
export function hasErrors(errors) {
  return Object.keys(errors).length > 0
}
