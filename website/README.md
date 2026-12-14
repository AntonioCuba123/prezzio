# Prezzio — sitio del Pricing Simulation Playbook

Landing en español, con Three.js 0.170.0, 240 agentes sintéticos y vista alternativa CSS3D cuando WebGL no está disponible. La demo es didáctica: WTP 30–80 UM, costo unitario 20 UM; no invoca el motor principal. No es una predicción.

## Estructura

- `web/`: interfaz, recursos visuales y formulario de descarga.
- `worker/index.js`: entrega el PDF solo por POST tras validar y registrar el correo.
- `drizzle/`: esquema de D1; guarda email, primera descarga, última descarga y contador; no incluye registros reales.
- `scripts/build.mjs`: genera un Worker autocontenido. Tres.js se instala solo dentro de este subproyecto, sin añadir dependencias al motor CLI.

## Compilar y desplegar

Desde `website/`, con Node 22+:

```sh
npm ci
PLAYBOOK_PDF_PATH=/ruta/privada/Prezzio_Pricing_Simulation_Playbook_2026.pdf npm run build
npm test
```

El PDF no está en Git: incluirlo en un repositorio público permitiría eludir el formulario de correo. El build generado también contiene el PDF, por lo que **no debe publicarse como archivo estático ni subirse a Git**.

Para Cloudflare Workers, crea una D1, copia `wrangler.example.toml` a `wrangler.toml` y reemplaza el ID de la base por el de tu instalación. Con Wrangler autenticado, aplica la migración `npx wrangler d1 migrations apply prezzio-leads --remote` y luego despliega con `npx wrangler deploy`. Configura el acceso público/privado según corresponda. El Worker requiere el binding `DB`.

En ChatGPT Sites, la versión desplegada usa el mismo Worker y D1 con el manifiesto de hosting de su proyecto; no se incluyen identificadores internos ni credenciales en este repositorio.

## Captación de leads

El correo se normaliza y se valida por formato. Solo si el registro en D1 se completa, se devuelve el PDF. Las descargas repetidas se contabilizan. El formulario informa del registro y no añade al usuario a una lista comercial de forma automática. No hay verificación de titularidad por OTP, CRM, ni panel administrativo. La base debe administrarse mediante las herramientas privadas del proveedor.
