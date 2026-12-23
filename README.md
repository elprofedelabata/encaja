# Encaja

App privada para dos personas: hacer fotos a los muebles que os gustan, organizarlos por habitación y ver en cuáles coincidís.

- **App:** React, TypeScript y Vite. Se instala en el móvil como PWA.
- **Servidor:** un archivo PHP (`public/api/index.php`) con SQLite. No hay que crear ninguna base de datos.
- **Fotos:** se reducen en el móvil antes de subirse (sin metadatos ni ubicación) y solo se ven con la sesión iniciada.

## Publicación

Cada cambio en `main` se prueba y se compila en GitHub Actions. El resultado va a la rama `deploy`, que es la que publica Hostinger. No edites `deploy` a mano.

### Primera vez en Hostinger

Requisitos: PHP 8.1 o posterior con `pdo_sqlite` y `mbstring`, y HTTPS activo.

1. Crea el subdominio y activa su certificado SSL. Su carpeta debe estar vacía.
2. En **Avanzado → Git**, conecta GitHub y elige este repo, la rama `deploy` y la carpeta del subdominio.
3. Abre la web. Verás la pantalla «Primera vez».
4. En el administrador de archivos, abre `encaja-datos/codigo-de-instalacion.php` (junto a `public_html`, no dentro) y copia el código.
5. Escribe el código y crea los dos accesos. El archivo del código se borra solo.

## Compartir desde otras apps (Android)

Encaja aparece en el menú Compartir si se instala **desde Chrome** (menú ⋮ → Instalar aplicación). Brave solo crea un acceso directo, y Android no lo incluye en ese menú.

## Datos y copia de seguridad

Las fotos y los datos están en `encaja-datos/`, fuera de la web, y las actualizaciones no los tocan. Para hacer una copia, descarga esa carpeta. Para restaurarla, vuelve a subirla al mismo sitio.

## Desarrollo

```bash
npm install
npm run api        # servidor PHP en el puerto 8080
npm run dev        # app, en otra terminal
npm run test:api   # pruebas del servidor
npm run build      # genera dist/
```
