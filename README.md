# MI HIPOTECA RD

Calculadora hipotecaria móvil para República Dominicana. Funciona como Progressive Web App (PWA), sin registro y con cálculos locales en el navegador.

Incluye solo tres herramientas:

1. **Calcula tu cuota hipotecaria**
2. **¿Cuánto puedo comprar?**
3. **Ahorra intereses de tu hipoteca**

Los resultados son estimados. No son una oferta ni una aprobación bancaria.

## Requisitos

- Node.js 22 o superior
- npm

## Instalación

```bash
npm install
```

## Desarrollo local

```bash
npm run dev
```

Abre la URL que muestre Vite, normalmente `http://localhost:5173`.

## Pruebas

```bash
npm test
```

## Compilación de producción

```bash
npm run build
npm run preview
```

La vista previa de producción suele quedar en `http://localhost:4173`.

## GitHub Pages

La app usa `base: './'` y rutas relativas en el manifiesto, los iconos y el service worker. Así puede publicarse en una URL como `https://<usuario>.github.io/mi-hipoteca-rd/` sin romper archivos ni el alcance del PWA.

El flujo `.github/workflows/deploy.yml` construye `dist/` y lo despliega a GitHub Pages en cada push a `main`. En el repositorio, activa Pages con la fuente **GitHub Actions**.

## Tasas bancarias de referencia

Las tasas verificadas viven en `src/data/verified-bank-rates.json` y se publican a través de `src/data/bankRates.ts`. **No inventes tasas, promociones, fechas ni URLs.**

La verificación actual es del `2026-12-19` e incluye 12 registros oficiales. Banco BHD aparece en las fuentes como “Sin tasa numérica pública verificable — usar tasa personalizada”.

La tasa personalizada siempre está disponible. En las calculadoras 1 y 2 se pueden elegir tasas verificadas que coincidan con la moneda, o tasas cuya moneda no está especificada / promedios del sistema.

Para actualizar una tasa:

1. Vuelve a verificarla en la fuente oficial del banco o del regulador.
2. Edita solo `src/data/verified-bank-rates.json` con el número, la fecha y el enlace exactos.
3. No completes a mano un dato que la fuente no publique.
4. Ejecuta:

```bash
npm test
npm run build
```

Si una entrada no tiene entidad, tasa, tipo, período fijo, fechas y enlace oficial `https`, la interfaz no la trata como verificada.

## Instalar en el teléfono

La app es una PWA. En Android/Chrome puede aparecer el botón **Instalar app**. En iPhone, abre la página en Safari, toca Compartir y elige **Agregar a pantalla de inicio**. El botón **Instalar en tu teléfono** explica ambos caminos.

## Privacidad

- No hay login ni cuentas de usuario.
- Los cálculos ocurren en el dispositivo.
- La app no guarda ingresos, deudas ni resultados.
- El botón de WhatsApp nunca adjunta el resumen de una simulación a menos que la persona marque la casilla de consentimiento.

## Identidad visual

- Crema `#FAF6F0` / `#F3ECE1`
- Dorado `#C5A059` / `#B08A3E`
- Blanco `#FFFFFF`
- Negro `#141414`
- Títulos: Playfair Display
- Texto, controles y números: Montserrat
