# Portfolio · Nicolás Fuksman

Versión web de mi portfolio personal: matemática, dibujo, ajedrez, Modelo Legislativo e inglés.

## Cómo está hecho

- **HTML, CSS y JavaScript**, sin frameworks.
- **[Vite](https://vite.dev)** para correrlo en desarrollo y armar la versión final.
- **[GSAP](https://gsap.com)** para las animaciones (con ScrollTrigger para las que se activan al bajar).
- Tipografías **Inter** y **Playfair Display**, servidas desde el propio sitio.
- Publicado en **Vercel**: cada vez que se sube un cambio a GitHub, la web se actualiza sola.

## Estructura

```
index.html        → el contenido de todas las secciones
src/style.css     → los estilos (colores, tamaños, versión celular)
src/main.js       → las animaciones y la interacción
public/img        → fotos y dibujos
public/svg        → íconos de la portada (birrete, trofeo, medalla…)
```

## Correrlo en tu compu

```bash
npm install
npm run dev
```

Y abrir la dirección que aparece en la terminal.
