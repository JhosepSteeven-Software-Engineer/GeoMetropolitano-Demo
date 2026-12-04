# GeoMetropolitano · Demo pública

Vista estática de **GeoMetropolitano**, el mapa de oportunidad comercial de Lima
Metropolitana. Esta demo existe para que el diseño y la lectura del sistema se
puedan abrir desde cualquier navegador, sin instalar PHP ni MySQL.

**Demo:** https://jhosepsteeven-software-engineer.github.io/GeoMetropolitano-Demo/

## Qué se puede ver

- **Mapa interactivo real** con MapLibre GL JS, mapa base CARTO Voyager, manzanas
  coloreadas por el índice IOC, locales geolocalizados, límites distritales y
  vista 3D de edificios.
- **14 distritos** con geometrías y atributos reales exportados del sistema:
  Lima, Miraflores, San Isidro, Santiago de Surco, La Molina, San Borja,
  Barranco, Lince, Jesús María, San Miguel, Surquillo, Pueblo Libre,
  Independencia y Villa El Salvador.
- **Seis fichas interpretativas reales**, una por rubro, generadas con la API
  original y servidas como páginas estáticas imprimibles en A4.
- **Capturas reales** de la aplicación en ejecución y un **PDF de ejemplo**.
- **Documentación completa** en HTML y Markdown.

## Fidelidad de la demo

La aplicación original es PHP + MySQL/MariaDB y calcula las respuestas en
servidor. Esta demo no reimplementa ese backend: conserva la interfaz y la
lógica de lectura del mapa, y sirve **respuestas reales ya calculadas** desde
archivos estáticos. Por eso:

| Aspecto | Sistema original | Esta demo |
|---|---|---|
| Distritos | 43 | 14 representativos |
| Manzanas | 92.655 | 18,3 MB de geometrías reales |
| Fichas | Cualquier manzana | 6 fichas reales + 1 lectura base |
| Backend | PHP 8.2 + MySQL/MariaDB | Sin backend (GitHub Pages) |
| Datos | Consultas SQL en vivo | JSON exportado del sistema |

La demo incluye un adaptador (`js/static-api.js`) que intercepta únicamente la
acción `ficha` y la resuelve contra `data/fichas/`. Si una manzana no tiene una
ficha incluida, la página lo explica con un mensaje claro; no inventa datos.

## Estructura

```text
index.html                 Portada, mapa interactivo, galería y fichas
ficha.html                 Página imprimible de una ficha real
css/showcase.css           Estilos del sitio
css/ficha.css              Estilos de la ficha y reglas @media print
js/showcase.js             Mapa, capas, panel y popups de la demo
js/config.js               Configuración real del proyecto (escalas, rubros)
js/ficha.js                Renderizador real de la ficha
js/static-api.js           Adaptador estático para la acción `ficha`
data/manzanas/<ubigeo>.json Geometrías reales por distrito
data/empresas/<ubigeo>.json Locales reales por distrito
data/fichas/*.json         Respuestas reales de `api/?action=ficha`
data/lima.geojson          Límites de los 43 distritos
data/distritos.json        Catálogo y métricas por distrito
assets/                    Capturas reales y PDF de ejemplo
docs/                      Documentación completa
vendor/                    MapLibre GL JS 3.6.2 (servido localmente)
```

## Datos y fuentes

- **INEI**: censo, población y vivienda por manzana.
- **CENEPRED / SISMID**: estratos socioeconómicos.
- **MINEDU / ESCALE**: 10.007 locales educativos.
- **RENIPRESS**: establecimientos de salud.
- **OpenStreetMap**: 17.967 locales comerciales geolocalizados.
- **OGIT / Municipalidad de Lima**: zonificación y uso de suelo.

Las cifras, nombres de lugares y coordenadas provienen de la base de datos del
proyecto. No se incluyeron credenciales, datos personales ni el archivo
`config/conexion.php`.

## Índice de oportunidad

```text
ioc_base   = 0,35·Mercado + 0,25·NSE + 0,20·Ecosistema + 0,20·Accesibilidad
ioc_rubro  = clamp(0..100, ioc_base − 30·sat_rubro + 12·afin_rubro·dem/100)
```

- `sat_rubro`: competencia activa del rubro en la manzana (descuenta hasta 30).
- `dem`: alumnos de colegios MINEDU a ≤300 m (bono máximo de 12 puntos).
- `afin_rubro`: gastronomía 1,00 · cuidado 0,60 · alimentos 0,50 · salud 0,35 ·
  financiero 0,20 · automotriz 0,05.

## Repositorios

- **Desarrollo:** https://github.com/JhosepSteeven-Software-Engineer/GeoMetropolitano
- **Empresa:** https://github.com/DeviozCompany/Proyectos/tree/main/Huamani_Jhosep-GeoMetropolitano

## Autor

**Jhosep Steeven Huamani García**  
Proyecto académico UCV / EXPOTEC · DEVIOZ Company · 2026
