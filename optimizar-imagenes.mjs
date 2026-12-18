// optimizar-imagenes.mjs — pasa las fotos de Images/ a .webp en site/assets/img/, con el Chrome del computador.
// Uso (con el servidor corriendo: node serve.mjs):  node optimizar-imagenes.mjs
// Si el sitio está en otro puerto:  PUERTO=4321 node optimizar-imagenes.mjs
// En el Inicio cada foto se usa una sola vez. La carta usa recortes de las mismas (CARTA). Para agregar una, suma una línea.
import { createRequire } from 'module';
import { writeFile } from 'fs/promises';
import { join } from 'path';

const ruta = process.env.PUPPETEER_RUTA || '/Users/luka/Desktop/development/herramientas-web';
const puppeteer = createRequire(join(ruta, '/'))('puppeteer');

// [origen, nombre, anchos, recorte opcional { x, y, w, h } en px del original, desenfoque opcional (fracción del ancho)]
const FOTOS = [
  ['cafe2.jpg', 'hero-cappuccino', [1639, 900]],
  ['local-terraza-horizontal.jpg', 'terraza-ame', [1600, 900]],
  ['cafe.jpg', 'dos-cafes', [1080, 700]],
];
// Carta: solo secciones con una foto que muestre lo que ofrecen (las demás llevan falta: en carta.js).
// [sección, origen, recorte apaisado (panel y celular), recorte vertical (pantalla completa)], cada uno { x, y, w, h }
// En computador la foto ocupa una columna de ~0,64 de proporción: los recortes nuevos usan esa medida, centrados en el producto.
const r = (x, y, w, h) => ({ x, y, w, h });
const CARTA = [
  ['cafe', 'cafe3.jpg', r(40, 1010, 1000, 600), r(0, 0, 1365, 1706)],
  ['desayunos', 'omellete.jpg', r(0, 700, 1560, 936), r(300, 0, 1550, 2048)],
  ['empanadas', 'medialuna.jpg', r(124, 400, 1800, 1080), r(390, 300, 1119, 1748)],
  ['sandwiches', 'hamburguesa.jpg', r(60, 500, 1900, 1140), r(50, 0, 1310, 2048)],
  ['ensaladas', 'ensalada.jpg', r(0, 250, 1638, 983), r(160, 0, 1310, 2048)],
  ['platos', 'pique-macho.jpg', r(0, 420, 2048, 1229), r(345, 0, 1310, 2048)],
  ['postres', 'torta.jpg', r(440, 400, 1460, 876), r(560, 200, 1180, 1336)],
  ['bebidas', 'bebida-sin-alcohol.jpg', r(0, 400, 1638, 983), r(535, 150, 1070, 1673)],
  ['cocteles', 'copa.jpg', r(300, 380, 1240, 744), r(230, 200, 1300, 1760)],
  ['cafe-grano', 'bolsa-cafe-reir.jpg', r(0, 240, 800, 480), r(90, 175, 400, 625)],
];
const LOGO = { x: 206, y: 400, w: 668, h: 280 };

const browser = await puppeteer.launch({ headless: true, channel: 'chrome' });
try {
  const page = await browser.newPage();
  await page.goto(`http://localhost:${process.env.PUERTO || 3000}/site/`, { waitUntil: 'domcontentloaded' });

  const exportar = async (salida, opciones) => {
    const datos = await page.evaluate(async ({ origen, ancho, alto, r, tipo, calidad, modo, desenfoque }) => {
      const img = new Image();
      img.src = `/Images/${origen}`;
      await img.decode();
      const c = r || { x: 0, y: 0, w: img.width, h: img.height };
      const lienzo = document.createElement('canvas');
      lienzo.width = ancho;
      lienzo.height = alto || Math.round((ancho * c.h) / c.w);
      const g = lienzo.getContext('2d');
      g.imageSmoothingQuality = 'high';
      if (modo === 'icono') {
        g.fillStyle = '#1b100a';
        g.fillRect(0, 0, ancho, ancho);
        g.fillStyle = '#fdfaf4';
        g.translate(ancho * 0.16, ancho * 0.14);
        const k = (ancho * 0.68) / 77;
        // La "É" del logo, con las medidas del original
        for (const [x, y, w, h] of [[0, 29, 25, 126], [0, 29, 77, 25], [0, 79, 77, 25], [0, 129, 77, 26]]) {
          g.fillRect(x * k, y * k * 0.68, w * k, h * k * 0.68);
        }
        g.beginPath();
        g.moveTo(31 * k, 0); g.lineTo(60 * k, 0); g.lineTo(41 * k, 13 * k * 0.9); g.lineTo(18 * k, 13 * k * 0.9);
        g.fill();
      } else if (desenfoque) {
        // Se dibuja un poco más grande para que el borde no se aclare con el desenfoque
        const d = Math.ceil(ancho * desenfoque), m = d * 3;
        g.filter = `blur(${d}px)`;
        g.drawImage(img, c.x, c.y, c.w, c.h, -m, -m, lienzo.width + 2 * m, lienzo.height + 2 * m);
      } else {
        g.drawImage(img, c.x, c.y, c.w, c.h, 0, 0, lienzo.width, lienzo.height);
      }
      if (modo === 'logo') {
        // Negro sobre blanco -> marfil sobre transparente
        const d = g.getImageData(0, 0, lienzo.width, lienzo.height);
        for (let i = 0; i < d.data.length; i += 4) {
          d.data[i + 3] = 255 - d.data[i];
          d.data[i] = 253; d.data[i + 1] = 250; d.data[i + 2] = 244;
        }
        g.putImageData(d, 0, 0);
      }
      return lienzo.toDataURL(tipo, calidad).split(',')[1];
    }, { tipo: 'image/webp', calidad: 0.8, ...opciones });
    const bytes = Buffer.from(datos, 'base64');
    await writeFile(join('site/assets/img', salida), bytes);
    console.log(salida, `${Math.round(bytes.length / 1024)} KB`);
  };

  for (const [origen, nombre, anchos, r, desenfoque] of FOTOS) {
    for (const ancho of anchos) await exportar(`${nombre}-${ancho}.webp`, { origen, ancho, r, desenfoque, calidad: desenfoque ? 0.72 : 0.8 });
  }
  for (const [id, origen, apaisada, vertical] of CARTA) {
    await exportar(`menu-${id}.webp`, { origen, ancho: Math.min(900, apaisada.w), r: apaisada });
    await exportar(`menu-grande-${id}.webp`, { origen, ancho: Math.min(1300, vertical.w), r: vertical });
  }
  await exportar('logo-ame.webp', { origen: 'logo.jpg', ancho: 668, r: LOGO, modo: 'logo', calidad: 0.95 });
  await exportar('icono-180.png', { origen: 'logo.jpg', ancho: 180, alto: 180, modo: 'icono', tipo: 'image/png' });
  // Open Graph: JPG, porque WhatsApp no siempre muestra WebP
  await exportar('compartir.jpg', { origen: 'cafe2.jpg', ancho: 1200, alto: 630, r: { x: 0, y: 920, w: 1639, h: 860 }, tipo: 'image/jpeg', calidad: 0.82 });
} finally {
  await browser.close();
}
