export const WHATSAPP_PHONE = '18092824107'
export const WHATSAPP_BASE_URL = `https://wa.me/${WHATSAPP_PHONE}`

export type AppScreen = 'home' | 'cuota' | 'capacidad' | 'ahorro'

export const WHATSAPP_DEFAULT_TEXT: Record<AppScreen, string> = {
  home: 'Hola Karen, utilicé Mi Hipoteca RD y me gustaría recibir una asesoría personalizada.',
  cuota:
    'Hola Karen, utilicé Mi Hipoteca RD y me gustaría recibir asesoría para comprar una propiedad.',
  capacidad:
    'Hola Karen, calculé mi capacidad de compra en Mi Hipoteca RD y quiero conocer las propiedades disponibles dentro de mi presupuesto.',
  ahorro:
    'Hola Karen, utilicé Mi Hipoteca RD para calcular cuánto podría ahorrar abonando a capital y me gustaría recibir orientación personalizada.',
}

export function buildWhatsAppUrl(text: string): string {
  return `${WHATSAPP_BASE_URL}?text=${encodeURIComponent(text)}`
}

export function composeWhatsAppMessage(
  screen: AppScreen,
  summary: string | null,
  includeSummary: boolean,
): string {
  const base = WHATSAPP_DEFAULT_TEXT[screen]
  if (!includeSummary || !summary?.trim()) return base
  return `${base}\n\nResumen de mi simulación (compartido voluntariamente):\n${summary.trim()}`
}
