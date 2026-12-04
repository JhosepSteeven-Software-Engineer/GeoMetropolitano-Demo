# GeoMetropolitano

## Documentación completa del proyecto

**Proyecto:** GeoMetropolitano — Mapa de oportunidad comercial de Lima Metropolitana  
**Carpeta:** `Huamani_Jhosep-GeoMetropolitano`  
**Organización:** DEVIOZ Company  
**Autor:** Jhosep Steeven Huamani García  
**Contexto:** Proyecto académico UCV / EXPOTEC, desarrollado para DEVIOZ Company  
**Versión del documento:** 2026-12-03  
**Repositorio de la empresa:** https://github.com/DeviozCompany/Proyectos/tree/main/Huamani_Jhosep-GeoMetropolitano  
**Repositorio de desarrollo:** https://github.com/JhosepSteeven-Software-Engineer/GeoMetropolitano

> Documento de entrega. Describe el proyecto, su funcionamiento, instalación,
> operación, seguridad y limitaciones. No contiene credenciales ni datos privados.

---

## Ficha rápida

| Dato | Valor |
|---|---|
| Cobertura | 43 distritos de Lima Metropolitana |
| Manzanas | 92.655 cargadas; 92.652 evaluadas por el modelo |
| Locales | 17.967 empresas geolocalizadas |
| Anclas | 53.756 servicios de proximidad |
| Colegios | ~10.007 locales MINEDU/ESCALE |
| Zonificación | 108.602 polígonos; 89.189 manzanas (96,3 %) |
| Rubros | 6: cuidado, gastronomía, alimentos, salud, financiero y automotriz |
| Índice | IOC de 0 a 100, 4 dimensiones + ajuste por rubro |
| Stack | PHP 8.2, MySQL/MariaDB, MapLibre GL JS y JavaScript vanilla |
| Entrega | Código, esquema, dump comprimido y documentación |

---

## Contenido

1. Descripción y objetivo
2. Tecnologías utilizadas
3. Funcionamiento general (incluye diagrama Mermaid)
4. Áreas principales
5. Perfiles, permisos y conceptos clave
6. Uso básico
7. Requisitos
8. Instalación paso a paso
9. Rutas y endpoints
10. Estructura del proyecto
11. Configuración y seguridad
12. Limitaciones y verificación
13. Autor y contexto de la entrega
14. Publicación y actualizaciones
15. Validación de esta documentación

---

## 1. Descripción y objetivo

GeoMetropolitano es una aplicación web de análisis territorial para **Lima
Metropolitana**. Convierte los datos de **43 distritos y 92.655 manzanas** en un
índice de oportunidad comercial de 0 a 100 (`ioc_base`) y en una **ficha
interpretativa** que explica, en lenguaje de negocio, si un punto conviene o no
para un rubro determinado.

No es un mapa de calor: es una cadena de explicación **dato → señal → lectura →
recomendación → fuente**. Cada número que aparece en la ficha puede rastrearse
hasta la tabla, la fórmula y el dataset que lo produjo.

La plataforma permite:

- Explorar los 43 distritos de Lima Metropolitana sobre un mapa vectorial 2D/3D.
- Colorear las manzanas por **oportunidad comercial** del rubro seleccionado.
- Consultar población, locales, calidad de vivienda, accesibilidad y anclas
  cercanas de una manzana.
- Ver la **zonificación vigente** de la manzana y si el comercio está permitido,
  condicionado o prohibido.
- Abrir una **ficha interpretativa** de seis secciones, pensada para decidir.
- Imprimir o guardar la ficha en **PDF A4**.
- Auditar el cálculo: competencia, descuento, bono de demanda, comparadores y
  procedencia de cada campo.
- Repetir la ingesta de datos con un ETL de 15 pasos y verificar el resultado.

### 1.1 Índice de oportunidad

El índice base combina cuatro dimensiones, cada una expresada en percentil 0–100:

```text
ioc_base = 0,35·Mercado + 0,25·NSE + 0,20·Ecosistema + 0,20·Accesibilidad
```

El ajuste por rubro es explícito y auditable:

```text
ioc_<rubro> = clamp(0..100, ioc_base − 30·sat_<rubro> + 12·afin_<rubro>·dem/100)
```

- `sat_<rubro>`: percentil de competidores **activos** del rubro dentro de la
  manzana. Descuenta hasta 30 puntos.
- `dem`: percentil de alumnos de colegios MINEDU a **≤300 m** del centroide.
  Es población cautiva en horario escolar, no residentes ni flujo peatonal.
- `afin_<rubro>`: gastronomía 1,00 · cuidado 0,60 · alimentos 0,50 · salud 0,35 ·
  financiero 0,20 · automotriz 0,05. El bono máximo es 12 puntos y se escala por
  afinidad: un colegio favorece la comida, no la venta de autos.

La **Accesibilidad** cuenta anclas activas (salud, educación, transporte,
servicios, ocio, deporte y turismo) a **≤500 m** del centroide, también en
percentil.

### 1.2 Qué no es

- No es un sistema en tiempo real: trabaja sobre cortes de datos fechados.
- No emite permisos municipales: la zonificación es referencial y debe
  verificarse con la municipalidad correspondiente.
- No mide flujo peatonal ni ventas: la demanda escolar es una aproximación.
- No usa los alquileres de Urbania para recomendar: esos datos son
  demostrativos y se documentan solo como límite.

---

## 2. Tecnologías utilizadas

| Tecnología | Función en el proyecto |
|---|---|
| **PHP 8.2+ nativo** | API JSON, instalador, ETL y utilidades. Sin Laravel, Symfony ni Composer en producción. |
| **MySQL 5.7+ / MariaDB 10.4+** | Base de datos InnoDB con columnas `GEOMETRY`, índices espaciales y `ST_AsGeoJSON`. |
| **HTML5, CSS3 y JavaScript vanilla** | Interfaz sin frameworks JS ni build de frontend. |
| **MapLibre GL JS 3.6.2** | Motor WebGL del mapa, capas vectoriales, 3D de edificios y popups. |
| **CARTO Voyager / OpenFreeMap** | Estilo base del mapa y respaldo si CARTO no responde. |
| **gzip + cabeceras HTTP** | Compresión de respuestas grandes y caché pública de 600 s. |
| **Apache / LiteSpeed + `.htaccess`** | Endurecimiento, bloqueo de carpetas sensibles y revalidación de assets. |
| **PHP CLI** | ETL de 15 pasos (`tools/importar.php`) y auditoría de robustez. |
| **Node.js 20 (solo herramientas)** | Verificación de API, interfaz y PDF; no es necesario para servir la app. |
| **Chrome headless + CDP** | Generación del PDF A4 con `Page.printToPDF`, sin librerías externas. |
| **GitHub Actions** | `php -l`, `node --check`, arranque del CLI y carga de `db/schema.sql` en MariaDB 10.4. |

> **Nota:** la aplicación es 100 % PHP + HTML/CSS/JS. Node solo se usa en
> `tools/` para las pruebas y el PDF; el hosting no necesita Node ni cron.

---

## 3. Funcionamiento general

### 3.1 Cadena de datos

1. **Fuentes en crudo** (`stratos/`, `censo/`, `vias/`, `anclas/`, `uso/`): INEI,
   CENEPRED, RENIPRESS, OpenStreetMap, MINEDU/ESCALE y OGIT/MML. No se versionan
   porque pesan ~530 MB y son re-descargables.
2. **ETL** (`tools/importar.php`): 15 pasos que crean el esquema, cargan
   distritos, manzanas, vías, negocios, rubros, anclas, censo, uso de suelo,
   indicadores, scoring, catálogo y auditoría.
3. **Feature store**: `manzana_indicador` (41 columnas) y `manzana_score`
   (26 columnas) concentran todo lo que la API necesita por manzana.
4. **API** (`api/index.php`): responde JSON con CORS abierto, gzip y caché.
5. **UI** (`index.html`, `js/app.js`, `css/app.css`): mapa, capas, paneles,
   popups y ficha.

Pasos del ETL:

```text
esquema → distritos → manzanas → vias → negocio → rubros → osm → empresa
→ censo → anclas → uso → indicadores → scoring → catalogo → auditoria
```

### 3.2 Diagrama de flujo

```mermaid
flowchart TD
    A["Fuentes crudas<br/>INEI · CENEPRED · MINEDU · RENIPRESS · OSM · OGIT"] --> B["ETL<br/>tools/importar.php (15 pasos)"]
    B --> C["MySQL / MariaDB<br/>22 tablas"]
    C --> D["API JSON<br/>api/index.php"]
    D --> E["Mapa 2D/3D<br/>index.html + js/app.js"]
    E --> F["Ficha interpretativa<br/>js/ficha.js"]
    F --> G["PDF A4<br/>ficha.html o reporte_pdf.mjs"]
    C --> H["Catálogo y diccionario<br/>api/?action=fuentes"]
```

### 3.3 Flujo de uso

1. El usuario abre la aplicación y el mapa carga los 43 distritos.
2. Selecciona un distrito (o lo busca por dirección) y enciende la capa de
   **manzanas por oportunidad** o la de **locales comerciales**.
3. Elige un **rubro** en la barra superior. La capa se recolorea con
   `ioc_<rubro>` y descuenta la competencia activa.
4. Hace clic en una manzana: ve población, locales del entorno, calidad de
   vivienda, accesibilidad, anclas cercanas y zonificación.
5. Pulsa **«Ver ficha completa →»** y recibe un informe de seis secciones.
6. Imprime o guarda la ficha en PDF A4.
7. Si necesita auditar, consulta la API (`ficha`, `scoring`, `fuentes`) o el
   catálogo de columnas.

### 3.4 Ficha interpretativa

El endpoint `api/?action=ficha&idmanzana=<id>[&secuencia=1][&rubro=...]`
devuelve un único payload con dos capas:

- **Lectura de negocio**: `lugar` (nombre real tomado de MINEDU, RENIPRESS u
  OpenStreetMap), `vial` (vía de referencia), `puntos_criticos` (los mismos
  cinco del panel) y `relato` (veredicto, ubicación, cuatro señales,
  recomendación y riesgos).
- **Auditoría**: `ficha`, `comparacion`, `entorno`, `procedencia` y `metodo`
  conservan todos los números, fórmulas y fuentes.

La ficha tiene seis secciones: veredicto; dónde está el punto; por qué conviene
o no; qué hacer ahora; puntos críticos del distrito; y procedencia de los datos.
Las distancias se expresan con palabras («a pocos pasos», «a una cuadra») y el
cuerpo principal no muestra decimales ni fórmulas.

Dos vistas comparten el mismo renderizador (`js/ficha.js`):

- `#fichaLugar` en `index.html`: modal cerrable con Esc, con enlace al informe
  autónomo e impresión/PDF.
- `ficha.html?idmanzana=<id>&rubro=<rubro>`: página imprimible con `@media
  print` en A4 (`css/ficha.css`), sin dependencias del mapa.
- `node tools/reporte_pdf.mjs <id> [rubro] [salida.pdf]`: PDF vía Chrome
  headless. La salida de prueba para San Isidro es un PDF 1.4 de 3 páginas A4
  (~131 KB) con las seis secciones y la procedencia completa.

### 3.5 Rendimiento

- La API sirve con **gzip** las respuestas de más de 1 KB: el GeoJSON de un
  distrito baja de ~1,9 MB a ~274 KB.
- `Cache-Control: public, max-age=600` porque la base solo cambia con una
  importación.
- Las importaciones masivas usan transacciones: `anclas` tarda ~8 s en vez de
  ~130 s.
- Overpass y el padrón MINEDU se cachean **7 días** en `anclas/.cache-*.json` y
  son reanudables por distrito.
- La consulta de zonificación de un punto (`api/?action=uso&lat=&lng=`) tarda
  ~6 ms porque el `MBRContains` va solo en la subconsulta y aprovecha el índice
  espacial.

---

## 4. Áreas principales

| Área | Capacidades disponibles |
|---|---|
| **Mapa y capas** | Mapa vectorial 2D/3D, etiquetas, edificios, distritos, manzanas y locales; capas encendidas por filtro. |
| **Distritos** | 43 distritos, búsqueda por dirección, panel con manzanas, locales y Top 5 de oportunidades. |
| **Manzanas** | Polígonos con estrato, población, vivienda, accesibilidad, demanda y uso de suelo. |
| **Locales comerciales** | 17.967 empresas geolocalizadas, filtros por giro, zona y precisión de coordenada. |
| **Oportunidad por rubro** | Seis rubros (cuidado, gastronomía, alimentos, salud, financiero, automotriz) con índice ajustado por competencia y demanda. |
| **Ficha interpretativa** | Informe de seis secciones para decidir, con nombres reales, vía de referencia y cinco puntos críticos. |
| **Informe PDF** | Página imprimible A4 y generación con Chrome headless. |
| **Catálogo de fuentes** | `api/?action=fuentes`: estado, filas, fecha, licencia y diccionario de las 291 columnas del modelo. |
| **Padrón MINEDU** | 10.007 locales activos con alumnos, docentes y secciones (`minedu_local`). |
| **Zonificación** | 108.602 polígonos de uso de suelo y permiso de comercio en 89.189 manzanas (96,3 %). |
| **ETL y auditoría** | 15 pasos de ingesta, 71 comprobaciones de base y pruebas de robustez. |
| **Instalación** | Instalador web para hosting con clave privada, importación reanudable y autodestrucción. |
| **Verificación** | 154 comprobaciones de API + 68 de interfaz + puerta `f7` de punta a punta. |

---

## 5. Perfiles, permisos y conceptos clave

GeoMetropolitano **no tiene cuentas de usuario ni login**. La interfaz y la API
son de **solo lectura** y no contienen datos personales. Esto es deliberado: el
producto es un tablero analítico público, no un sistema transaccional.

| Perfil | Acceso principal |
|---|---|
| **Visitante / analista de negocio** | Abre el mapa, consulta distritos, manzanas, fichas y PDF. No necesita registro. |
| **Administrador de datos** | Ejecuta el ETL, importa el dump y corre las verificaciones por CLI. Requiere acceso al servidor y a la base. |
| **Instalador** | Usa `instalar.php` una sola vez con la **clave privada** de `db/CLAVE.txt`. La clave no se versiona. |
| **Desarrollador** | Modifica el código, ejecuta `tools/` y la integración continua. No tiene un panel de administración web. |

Reglas de acceso:

- La UI y la API solo **leen**; no hay endpoints de escritura, borrado ni carga.
- Las escrituras ocurren únicamente por **CLI** (`tools/importar.php`) o por el
  **instalador**, que se autodestruye al terminar.
- `config/conexion.php` guarda las credenciales y nunca se sirve por HTTP.
- `db/CLAVE.txt`, `config/conexion.php`, `instalado.lock` e `INSTALACION.md`
  están bloqueados por `.htaccess` y/o excluidos de Git.
- **No existe panel administrativo web.** La administración de datos es por CLI
  (`tools/importar.php`) y la instalación es por `instalar.php`.

### 5.1 Estados y niveles de dato

| Nivel | Significado |
|---|---|
| `confianza = alta` | Manzana con censo completo; el índice usa las cuatro dimensiones. |
| `confianza = baja` | Manzana sin censo; el índice se renormaliza con Ecosistema + Accesibilidad y no inventa población. |
| `uso_comercio = 0` | Comercio no permitido en la zonificación. |
| `uso_comercio = 1` | Comercio condicionado; requiere revisión municipal. |
| `uso_comercio = 2` | Comercio de pleno derecho según la capa OGIT. |
| `oportunidad < 0,7` | Alta (poca competencia relativa). |
| `oportunidad 0,7–1,3` | Media. |
| `oportunidad > 1,3` | Baja (rubro muy atendido). |
| `pip = 1` | Centroide dentro del distrito declarado. |
| `pip = 2` | Borde: el polígono toca su distrito. |
| `pip = 3` | Centroide en otro distrito de Lima. |
| `pip = 4` | Fuera de Lima Metropolitana. |

### 5.2 Conceptos clave

| Concepto | Qué significa en este sistema |
|---|---|
| **Manzana** | Unidad territorial mínima del análisis. Cada fila de `manzana` tiene un polígono, un distrito, un estrato y un identificador `idmanzana`. |
| **Estrato** | Nivel socioeconómico de la manzana (1 = menor, 5 = mayor), tomado de INEI 2020. |
| **IOC** | Índice de Oportunidad Comercial de 0 a 100. `ioc_base` combina Mercado, NSE, Ecosistema y Accesibilidad; `ioc_<rubro>` aplica competencia y demanda. |
| **Percentil** | Posición relativa de un valor dentro de Lima (0 = el más bajo, 100 = el más alto). Evita comparar unidades distintas. |
| **Mercado** | Componente del índice que resume la actividad comercial y la población del entorno. |
| **NSE** | Componente socioeconómico derivado del estrato de la manzana. |
| **Ecosistema** | Componente que mide la vitalidad del entorno comercial (locales, giros y servicios). |
| **Accesibilidad** | Componente que mide anclas activas a ≤500 m del centroide. |
| **Ancla** | Servicio de proximidad geolocalizado: salud (RENIPRESS), educación, transporte, servicios, ocio, deporte o turismo (OpenStreetMap). |
| **Demanda** | Percentil de alumnos de colegios MINEDU a ≤300 m. Es población cautiva en horario escolar, no flujo peatonal. |
| **Saturación** | Percentil de competidores activos del rubro dentro de la manzana. Se usa como descuento de hasta 30 puntos. |
| **Afinidad** | Peso de 0 a 1 que indica cuánto favorece la demanda escolar a cada rubro (gastronomía 1,00 … automotriz 0,05). |
| **Rubro** | Categoría comercial del selector: cuidado, gastronomía, alimentos, salud, financiero o automotriz. |
| **Zonificación** | Capa oficial de uso de suelo de la OGIT. `uso_comercio` resume si el comercio está prohibido (0), condicionado (1) o permitido (2). |
| **Confianza** | `alta` si la manzana tiene censo; `baja` si no lo tiene y el índice se renormaliza sin inventar población. |
| **PIP** | Posición de la manzana respecto de su distrito: dentro, borde, otro distrito de Lima o fuera de Lima. |

---

## 6. Uso básico

### Visitante / analista

1. Abrir `index.html` en el navegador (local) o la URL publicada.
2. Elegir un distrito en el selector o buscar una dirección.
3. Encender **Manzanas por oportunidad** o **Locales comerciales**.
4. Seleccionar un **rubro** para recolorear por `ioc_<rubro>`.
5. Hacer clic en una manzana y revisar el popup.
6. Pulsar **«Ver ficha completa →»** para leer el informe.
7. Usar **Imprimir / guardar PDF** o abrir `ficha.html` para el A4.

### Administrador de datos

```bash
# Desde la raíz del proyecto
php tools/importar.php esquema      # crear tablas (--recrear para limpiar)
php tools/importar.php anclas       # RENIPRESS + OSM + padrón MINEDU
php tools/importar.php uso          # zonificación OGIT
php tools/importar.php indicadores  # feature store + demanda MINEDU a 300 m
php tools/importar.php scoring      # ioc_base 4D + ajuste por rubro
php tools/importar.php catalogo     # fuentes + diccionario de datos
php tools/importar.php auditoria    # 71 comprobaciones
```

### Desarrollador

```bash
node tools/api-check.mjs   # 154 comprobaciones de la API
node tools/verify.mjs      # 68 comprobaciones de la interfaz
node tools/f7.mjs          # API + interfaz + PDF, de punta a punta
php tools/robustez.php     # sensibilidad de pesos, TOP-N y demanda
node tools/reporte_pdf.mjs 150131001000010 gastronomia ficha.pdf
```

---

## 7. Requisitos para instalación local

| Requisito | Valor mínimo / nota |
|---|---|
| PHP | 8.2 o superior con `mysqli`, `json`, `zlib` y `mbstring` |
| MySQL / MariaDB | 5.7+ / 10.4+ con InnoDB y funciones espaciales |
| Servidor web | Apache o LiteSpeed con `.htaccess` y `Options -Indexes` |
| Espacio | ~120 MB para la app + base de datos instalada |
| Navegador | Chrome, Edge o Firefox modernos (WebGL) |
| Opcional | Node.js 20 y Chrome/Chromium para las verificaciones y el PDF |
| Datos | Dump `db/geometropolitano.sql.gz` o las carpetas crudas para el ETL |

> Sin Node ni Chrome la aplicación funciona igual; solo se pierden las
> verificaciones automáticas y la generación de PDF por CLI.

---

## 8. Instalación paso a paso

### 8.1 Preparar XAMPP / LAMPP

1. Instalar XAMPP (Windows) o LAMPP (Linux) y arrancar **Apache** y **MySQL**.
2. Copiar el proyecto a:

   ```text
   C:\xampp\htdocs\GeoMetropolitano        (Windows)
   /opt/lampp/htdocs/GeoMetropolitano      (Linux)
   ```

3. Verificar que Apache permita `.htaccess` (`AllowOverride All`).

### 8.2 Crear la base de datos

Desde phpMyAdmin o la consola de MySQL:

```sql
CREATE DATABASE geometropolitano
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 8.3 Opción A · Importar el dump (rápido)

El dump ya contiene las 22 tablas y los datos de entrega (≈50 MB comprimido,
≈142 MB descomprimido):

```bash
gunzip < db/geometropolitano.sql.gz | mysql -u root -p geometropolitano
```

También puede importarse con phpMyAdmin (fichero `.gz`).

### 8.4 Opción B · Ejecutar el ETL (desde fuentes crudas)

Requiere las carpetas `censo/`, `stratos/`, `vias/`, `anclas/` y `uso/` con los
datos originales (no versionados, ~530 MB):

```bash
php tools/importar.php esquema
php tools/importar.php anclas
php tools/importar.php uso
php tools/importar.php indicadores
php tools/importar.php scoring
php tools/importar.php catalogo
php tools/importar.php auditoria
```

### 8.5 Configurar la conexión

Si se usa el usuario/clave por defecto de XAMPP, no hace falta nada. Si no,
crear `config/conexion.php` (nunca se versiona):

```php
<?php
return [
    'host'    => 'localhost',
    'puerto'  => 3306,
    'base'    => 'geometropolitano',
    'usuario' => 'root',
    'clave'   => 'TU_CONTRASENA',
    'url'     => 'http://localhost/GeoMetropolitano',
];
```

### 8.6 Abrir y verificar

```text
http://localhost/GeoMetropolitano/
http://localhost/GeoMetropolitano/api/?action=salud
```

La segunda URL debe responder JSON con `"ok": true`, el nombre de la base y los
conteos de distritos, manzanas, empresas y anclas.

### 8.7 Instalación en hosting (Hostinger / LiteSpeed)

La guía detallada está en [`INSTALACION.md`](INSTALACION.md). Resumen:

1. Subir el ZIP completo a `public_html/GeoMetropolitano/` y extraerlo.
2. Crear una base MySQL **vacía** y anotar host, nombre, usuario y clave.
3. Abrir `https://TU-DOMINIO/GeoMetropolitano/instalar.php`.
4. Introducir la **clave privada** de `db/CLAVE.txt` y los datos de la base.
5. Importar el dump con la barra de progreso (reanudable).
6. Finalizar: el instalador escribe `config/conexion.php`, crea
   `instalado.lock`, verifica los conteos y **se autodestruye**.
7. Comprobar la portada y `api/?action=salud`.

> El instalador **nunca sobrescribe** una base con tablas: responde `409` a
> propósito. La clave privada no se versiona; se entrega por un canal aparte.

### 8.8 Demostración local

No hay una URL de demostración pública dentro de este repositorio. La demo se
prepara en local con el dump de entrega:

1. Importar `db/geometropolitano.sql.gz` (sección 8.3).
2. Abrir `http://localhost/GeoMetropolitano/`.
3. Recorrer: distrito → rubro → clic en manzana → ficha → PDF.
4. Usar `ficha.html?idmanzana=150131001000010&rubro=gastronomia` como ejemplo
   de informe imprimible.

El dump contiene los datos de entrega. Los alquileres de Urbania que aparecen
en el modelo son **demostrativos** y no se usan para recomendar. Si más adelante
se publica una URL de demo, debe añadirse aquí y en `INSTALACION.md`.

---

## 9. Rutas principales de ejecución

| Pantalla / recurso | URL local |
|---|---|
| Mapa principal | `http://localhost/GeoMetropolitano/` o `/index.html` |
| Ficha imprimible | `/ficha.html?idmanzana=150131001000010&rubro=gastronomia` |
| Ayuda de la API | `/api/?action=ayuda` |
| Salud de la API | `/api/?action=salud` |
| Catálogo de fuentes | `/api/?action=fuentes` |

### 9.1 Endpoints de la API

| Endpoint | Parámetros | Devuelve |
|---|---|---|
| `salud` | — | Estado de la BD, conteos, rubros y última importación. |
| `distritos` | — | Los 43 distritos sin geometría. |
| `distritos_geojson` | — | `FeatureCollection` de los 43 distritos. |
| `manzanas_geojson` | `ubigeo`, `real`, `estrato` | Manzanas del distrito con indicadores y score. |
| `empresas_geojson` | `ubigeo`, `giro`, `zona`, `real`, `rubro` | Locales; con `rubro`, polígono + margen de 100 m. |
| `resumen` | `ubigeo` | Población, manzanas y empresas del distrito. |
| `indicadores` | `ubigeo` | Capa analítica agregada por estrato. |
| `scoring` | `ubigeo`, `rubro` | Índice de oportunidad por estrato. |
| `fuentes` | — | Catálogo de datasets y diccionario de columnas. |
| `minedu` | `ubigeo` | Alumnos/docentes por local y distrito. |
| `saturacion` | `ubigeo` o `idmanzana` + `secuencia` + `rubro` | Entorno, competidores y oportunidad. |
| `ficha` | `idmanzana`, `secuencia`, `rubro` | Informe completo + auditoría. |
| `uso` | `lat`+`lng`, `idmanzana` o `ubigeo` | Zonificación y permiso de comercio. |
| `ayuda` | — | Lista de endpoints, rubros y notas. |

Radios de entorno por rubro: gastronomía 600 m · salud 500 m · alimentos 500 m ·
cuidado 400 m · automotriz 800 m · financiero 1200 m · otros 400 m · sin rubro
400 m.

---

## 10. Estructura del proyecto

```text
GeoMetropolitano/
├── index.html                 # Mapa principal y modal de la ficha
├── ficha.html                 # Informe imprimible A4
├── instalar.php               # Instalador web para hosting (se autodestruye)
├── .htaccess                  # Endurecimiento Apache/LiteSpeed
├── api/
│   └── index.php              # API JSON (14 acciones, CORS, gzip, caché)
├── config/
│   ├── .htaccess              # 403 para credenciales
│   └── conexion.php           # Credenciales (NO se versiona)
├── css/
│   ├── app.css                # Interfaz del mapa
│   └── ficha.css              # Estilos de ficha y @media print A4
├── js/
│   ├── config.js              # Identidad, cámara, rangos, rubros y API
│   ├── app.js                 # Mapa, capas, paneles, popups y 3D
│   └── ficha.js               # Renderizador único de la ficha
├── data/
│   ├── lima.geojson           # Geometría de los 43 distritos
│   └── distritos.js           # Catálogo liviano para el selector
├── db/
│   ├── .htaccess              # 403 para dumps
│   ├── schema.sql             # 13 tablas base (CI)
│   └── geometropolitano.sql.gz# Dump de entrega (22 tablas)
├── tools/
│   ├── importar.php           # ETL de 15 pasos
│   ├── api-check.mjs          # 154 comprobaciones de API
│   ├── verify.mjs             # 68 comprobaciones de interfaz
│   ├── f7.mjs                 # Puerta completa API + UI + PDF
│   ├── robustez.php           # Sensibilidad y TOP-N
│   ├── reporte_pdf.mjs        # PDF A4 vía Chrome headless
│   ├── clave.php              # Genera el hash de la clave privada
│   └── publicar_devioz.sh     # Sincroniza con el repo de la empresa
├── .github/workflows/ci.yml   # CI: sintaxis, CLI y esquema en MariaDB
├── README.md                  # Este documento
├── INSTALACION.md             # Guía de hosting
├── DIFUSION.md                # Contexto y kit de difusión
├── EXPOSICION_EXPOTEC.md      # Guion de exposición
├── PLAN_FICHA_NEGOCIO.md      # Plan de la ficha interpretativa
├── MAÑANA.md                  # Bitácora de decisiones y números
└── Cronograma_Proyecto_UCV.xlsx
```

**No versionados** (`.gitignore`): `censo/`, `stratos/`, `vias/`, `anclas/`,
`uso/`, `config/conexion.php`, `db/CLAVE.txt`, `db/geometropolitano.sql`,
`hostinger/`, `instalado.lock`, `*.zip`, `*.log` y `node_modules/`.

**Tablas del dump (22):** `distrito`, `manzana`, `via`, `fuente`, `ancla`,
`minedu_local`, `importacion_log`, `diccionario`, `manzana_censo`,
`manzana_indicador`, `manzana_score`, `uso_suelo`, `uso_zona`, `empresa`,
`giro`, `giro_config`, `servicio`, `precio`, `zona`, `zona_estrato`,
`alquiler_distrito`, `geo_cache`.

---

## 11. Configuración y seguridad

- La app **no expone escritura por HTTP**: no hay login, registro, carga de
  archivos ni endpoints de modificación.
- Las credenciales viven en `config/conexion.php`, con permisos `0640`; el
  archivo está excluido de Git y bloqueado por `config/.htaccess`.
- `db/.htaccess` devuelve **403** a todo; la raíz bloquea `*.sql`, dumps,
  `.git/`, `instalado.lock`, `CLAVE.txt`, `INSTALACION.md`, `.env*` y logs.
- El instalador exige una **clave privada** (`password_verify` contra
  `CLAVE_HASH`), no sobrescribe bases con tablas, conserva el progreso de la
  importación y se borra al finalizar.
- La API valida parámetros con **whitelist**, sirve geometrías con
  `ST_AsGeoJSON` y no concatena SQL libre.
- `CORS` es abierto (`*`) a propósito: son datos públicos de solo lectura. En
  producción conviene poner la app detrás de **HTTPS** y valorar un límite de
  tasa en el servidor.
- `serialize_precision = -1` evita que las coordenadas se impriman con 50
  decimales y multiplica el tamaño de las respuestas.
- Los assets se sirven con `Cache-Control: no-cache, must-revalidate` para que
  una entrega nueva no quede oculta por la caché del navegador.
- Los datos crudos y los dumps con datos reales **no se versionan**; el dump de
  entrega se publica solo porque el proyecto lo requiere.
- Antes de publicar, revisar que no entren `config/conexion.php`,
  `db/CLAVE.txt`, `hostinger/`, logs ni respaldos.

---

## 12. Limitaciones y consideraciones

- Los datos son **cortes fechados** (INEI 2017/2020, OGIT 03-2026, MINEDU,
  RENIPRESS, OpenStreetMap); no hay actualización en tiempo real.
- **21.382 manzanas no tienen censo**. Sus indicadores de población quedan en
  `NULL` y su confianza es `baja`; el modelo no inventa habitantes.
- La **demanda** es población escolar a ≤300 m, no flujo peatonal ni consumo
  real. Sirve para comparar manzanas, no para prometer ventas.
- La **zonificación** es referencial: la clase oficial y el nivel de comercio
  deben confirmarse con la municipalidad antes de invertir.
- Los **alquileres de Urbania** son demostrativos y no se usan para recomendar.
- La **competencia** se basa en locales activos del registro; un local cerrado
  o no registrado puede alterar el descuento.
- El mapa requiere **WebGL**; navegadores muy antiguos o equipos sin aceleración
  pueden degradar la experiencia 3D.
- El PDF por CLI requiere **Chrome/Chromium**; sin él, la app sigue funcionando
  y el navegador puede imprimir la página A4.
- El dump pesa ≈50 MB comprimido y ≈142 MB descomprimido; la importación por
  web tarda unos minutos y es reanudable.
- El proyecto está probado en **XAMPP/LAMPP y Hostinger (LiteSpeed)**. Otro
  hosting debe comprobar `.htaccess`, `Options -Indexes` y las funciones
  espaciales de MySQL/MariaDB.
- No hay autenticación ni panel de administración; si en el futuro se agrega
  escritura, habrá que incorporar sesiones, roles y auditoría.

### 12.1 Verificación y pruebas

```bash
php tools/importar.php auditoria   # 71 comprobaciones, 8 avisos conocidos
node tools/api-check.mjs           # 154 comprobaciones de API
node tools/verify.mjs              # 68 comprobaciones de interfaz
node tools/f7.mjs                  # puerta completa (6/6)
php tools/robustez.php             # sensibilidad de pesos y TOP-N
```

Estado reportado por la documentación de la entrega: **`f7` → 6/6**,
auditoría de base limpia, 0 fallos en API e interfaz, e informe PDF
interpretativo generado y validado. Esta sesión de documentación no volvió a
ejecutar esas pruebas.

La CI de GitHub ejecuta `php -l`, `node --check`, el arranque del CLI y la carga
de `db/schema.sql` en MariaDB 10.4. La puerta completa se corre en local porque
necesita los datos crudos y Chrome headless.

En el monorepo de la empresa, el workflow raíz
`.github/workflows/geo-metropolitano.yml` ejecuta los mismos jobs y solo se
dispara cuando cambia `Huamani_Jhosep-GeoMetropolitano/**`. Los workflows que
están dentro de una subcarpeta no son ejecutados por GitHub.

---

## 13. Autor y entrega

**Proyecto:** GeoMetropolitano — Mapa de oportunidad comercial de Lima
Metropolitana  
**Organización:** DEVIOZ Company  
**Autor:** Jhosep Steeven Huamani García  
**Arquitectura:** PHP 8.2+ nativo, MySQL/MariaDB, HTML/CSS/JS vanilla y
MapLibre GL JS  
**Repositorio de la empresa:**
`https://github.com/DeviozCompany/Proyectos/tree/main/Huamani_Jhosep-GeoMetropolitano`  
**Repositorio personal de origen:**
`https://github.com/JhosepSteeven-Software-Engineer/GeoMetropolitano`

**Alcance de esta documentación:** describe el código, el esquema, el ETL, la
API, la ficha interpretativa y el flujo de instalación de la versión actual.
Los datos crudos de 530 MB no forman parte del repositorio; el dump comprimido
sí se incluye para que la entrega sea autocontenida.

> Documento generado a partir de la estructura real del proyecto: `api/`,
> `js/`, `db/`, `tools/`, `instalar.php`, `INSTALACION.md` y `MAÑANA.md`.
> Verificar siempre la zonificación y las fuentes oficiales antes de tomar una
> decisión comercial.

### 13.1 Contexto de la entrega

Proyecto académico de la **UCV** (ver `Cronograma_Proyecto_UCV.xlsx`) presentado
en **EXPOTEC** (`EXPOSICION_EXPOTEC.md`) y desarrollado para **DEVIOZ Company**.
La entrega incluye código, esquema, dump comprimido y documentación; los datos
crudos de 530 MB se obtienen por separado porque son re-descargables.

---

## 14. Publicación y actualizaciones en el repositorio de la empresa

El proyecto se publica como una carpeta dentro del monorepo
[`DeviozCompany/Proyectos`](https://github.com/DeviozCompany/Proyectos):

```text
Proyectos/
└── Huamani_Jhosep-GeoMetropolitano/
    └── (este proyecto)
```

### 14.1 Regla de oro

Solo se publica lo que está **commiteado** en el repositorio de desarrollo. Así
nunca se filtran `config/conexion.php`, `db/CLAVE.txt`, `hostinger/`, los datos
crudos ni los respaldos.

### 14.2 Sincronización automática

Con un clon del monorepo en `~/ProyectosDevioz`:

```bash
tools/publicar_devioz.sh
```

El script:

1. Exige que el repo de desarrollo esté limpio (sin cambios sin commitear).
2. Actualiza el clon del monorepo con `git pull --ff-only`.
3. Exporta `git archive HEAD` a la carpeta `Huamani_Jhosep-GeoMetropolitano/`.
4. Commitea y hace `push` a `main`.

Opciones:

```bash
tools/publicar_devioz.sh /ruta/al/clon        # otra ubicación del monorepo
tools/publicar_devioz.sh /ruta/al/clon --no-push  # solo commit local
```

### 14.3 Sincronización manual

```bash
git clone https://github.com/DeviozCompany/Proyectos.git ~/ProyectosDevioz
git -C ~/ProyectosDevioz pull --ff-only
rm -rf ~/ProyectosDevioz/Huamani_Jhosep-GeoMetropolitano
mkdir -p ~/ProyectosDevioz/Huamani_Jhosep-GeoMetropolitano
git archive HEAD | tar -x -C ~/ProyectosDevioz/Huamani_Jhosep-GeoMetropolitano
cd ~/ProyectosDevioz
git add Huamani_Jhosep-GeoMetropolitano
git commit -m "feat: actualiza GeoMetropolitano"
git push origin main
```

### 14.4 Antes de publicar

- [ ] `git status` limpio en el repo de desarrollo.
- [ ] `node tools/f7.mjs` en verde (si hay datos y Chrome).
- [ ] `php tools/importar.php auditoria` sin fallos.
- [ ] README y `INSTALACION.md` actualizados.
- [ ] Ningún archivo de credenciales, dump crudo ni backup en el commit.

---

## 15. Validación de esta documentación

**Verificado contra el repositorio:**

- Las rutas, scripts, tablas y endpoints citados existen en el proyecto:
  `api/index.php` (14 acciones), `tools/importar.php`, `db/schema.sql`,
  `db/geometropolitano.sql.gz` (22 tablas), `instalar.php`, `js/` y `css/`.
- Los comandos de instalación, ETL y verificación coinciden con los archivos
  reales de `tools/`.
- El diagrama Mermaid usa `flowchart TD` con etiquetas entre comillas; GitHub
  lo renderiza. No se pudo previsualizar el render dentro de esta sesión.
- No se incluyeron credenciales, tokens ni valores reales de configuración.

**No verificado en esta sesión:**

- No se ejecutó una instalación completa, el ETL ni `node tools/f7.mjs`; esas
  pruebas requieren los datos crudos, una base cargada y/o Chrome headless.
- Las cifras de 154 comprobaciones de API, 68 de interfaz, `f7` 6/6 y 71
  comprobaciones de auditoría provienen de la documentación y los scripts del
  proyecto, no de una corrida nueva.
- No se confirmó una URL pública de demostración.
- La sigla **UCV** se mantuvo tal cual: los documentos del proyecto no
  incluyen el nombre completo de la institución.

Documentación actualizada el **2026-12-03**.
