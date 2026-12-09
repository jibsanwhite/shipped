# Seguridad y privacidad

## Qué hace Shipped con tus datos

- La app **no envía nada a ningún servidor**. Se abre como archivo o como sitio estático y todo ocurre en el navegador.
- `datos.js` se carga como script local. No hay peticiones de red, ni analítica, ni cookies.
- El generador corre en tu máquina: lee mapas y repos, y escribe un archivo. No sube nada.

## Qué no debe entrar en el repo

`datos.js`, `perfil.json` y `mapas/` están en `.gitignore` porque contienen nombres de proyectos, de negocios y actividad real. Tampoco deben entrar:

- Tokens, claves, IPs de infraestructura ni rutas locales.
- Capturas de pantalla con datos de clientes.
- Mapas reales, aunque parezcan inofensivos: los nombres de las casillas describen tu trabajo.

Antes de publicar un sitio con datos reales, recuerda que **todo lo que subes es visible para cualquiera**, incluido el historial de Git.

## Títulos y HTML

Los textos de `datos.js` se escapan antes de insertarse en la página. Si compartes un `datos.js` con otra persona, no puede ejecutar código en tu navegador a través de un título.

## Reportar un problema

Abre un aviso privado en [Security advisories](https://github.com/jibsanwhite/shipped/security/advisories/new). No uses un issue público si el fallo expone datos o permite ejecutar código.

## Alcance

Shipped es una herramienta local y sin backend. No hay autenticación, ni permisos, ni datos en servidor: lo que publiques lo decide tu despliegue.
