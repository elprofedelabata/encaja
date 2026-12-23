# Encaja

App privada para dos personas: hacer fotos a los muebles que os gustan, organizarlos por habitación y ver en cuáles coincidís.

- **App:** React, TypeScript y Vite. Se instala en el móvil como PWA.
- **Servidor:** un archivo PHP (`public/api/index.php`) con SQLite. No hay que crear ninguna base de datos.
- **Fotos:** se reducen en el móvil antes de subirse (sin metadatos ni ubicación) y solo se ven con la sesión iniciada.

## Instalar en Hostinger

Requisitos: PHP 8.1 o posterior con `pdo_sqlite` y `mbstring`, y HTTPS activo.

1. Crea el subdominio (por ejemplo, `encaja.tudominio.es`) y activa su certificado SSL.
2. Sube el contenido de `dist/` (o del zip) a la carpeta del subdominio, incluidos los archivos `.htaccess`.
3. Abre la web. Verás la pantalla «Primera vez».
4. En el administrador de archivos, abre `api/private/codigo-de-instalacion.php` y copia el código.
5. Escribe el código y crea los dos accesos. El archivo del código se borra solo.

## Actualizar

Sube los archivos nuevos encima de los antiguos. **No borres `api/private/`**: ahí están las fotos y los datos.

## Copia de seguridad

Descarga la carpeta `api/private/`. Para restaurarla, vuelve a subirla al mismo sitio.

## Desarrollo

```bash
npm install
npm run api        # servidor PHP en el puerto 8080
npm run dev        # app, en otra terminal
npm run test:api   # pruebas del servidor
npm run build      # genera dist/
```
