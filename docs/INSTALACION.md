# GeoMetropolitano · instalación en hosting (DEVIOZ)

Guía para montar el sitio en el hosting y publicarlo en
`https://devioz.com/GeoMetropolitano/`. No hace falta tocar código: todo se
instala desde el navegador con la **clave privada**.

---

## 1. Requisitos

| Requisito | Valor mínimo / nota |
|---|---|
| PHP | 8.2 o superior (mysqli) |
| MySQL o MariaDB | 5.7+ / 10.4+ (InnoDB) |
| Espacio | ~120 MB (proyecto + base de datos) |
| Subida de ficheros | el ZIP completo pesa ~50 MB (Hostinger permite hasta 1024 MB) |
| Otros | sin composer, cron ni node: solo subir y abrir el instalador |

En Hostinger (plan Premium, LiteSpeed) funciona tal cual. Si el servidor es
otro, comprueba `Options -Indexes` y `.htaccess` habilitados.

## 2. Entregables

| Fichero | Para qué sirve |
|---|---|
| `GeoMetropolitano-completo.zip` | Todo el sitio listo: app + instalador + `db/geometropolitano.sql.gz`. Un solo upload. |
| `GeoMetropolitano-diferencial.zip` | Solo lo nuevo respecto de la versión auditada: `instalar.php`, `.htaccess`, `db/.htaccess`, `INSTALACION.md`. Para quien ya tenga la app subida. |
| `geometropolitano.sql.gz` | La base de datos (50 MB comprimidos, 142 MB al descomprimir; incluye `minedu_local` y las columnas de demanda) suelta, por si prefieres importarla con phpMyAdmin. |
| `db/CLAVE.txt` | La **clave privada** de instalación. Guárdala fuera del servidor. |
| `INSTALACION.md` | Este documento. |

> `INSTALACION.md` y `CLAVE.txt` **no se sirven por HTTP**: el `.htaccess` de
> la raíz los bloquea. Puedes dejarlos subidos; solo son para quien tenga
> acceso al panel/FTP.

## 3. Instalación (camino normal: el instalador web)

1. **Sube el ZIP completo** desde el panel de Hostinger (Archivo → Cargar) o
   por FTP a `public_html/GeoMetropolitano/` y extráelo ahí. Debe quedar la
   estructura `GeoMetropolitano/index.html`, `GeoMetropolitano/api/`,
   `GeoMetropolitano/instalar.php`, `GeoMetropolitano/db/…`, etc.

2. **Crea la base de datos** en el panel: Base de datos MySQL → crear
   (nombre, usuario y contraseña). Anota host (`localhost`), puerto `3306`,
   nombre completo de la BD, usuario y contraseña. Déjala **vacía**.

3. **Abre el instalador**: `https://devioz.com/GeoMetropolitano/instalar.php`

4. **Paso 1 — Comprobar y preparar.** Rellena la clave privada (está en
   `db/CLAVE.txt`), los datos de la BD y la URL pública. El instalador
   comprueba la conexión, crea la BD si no existe y **no toca nada si la BD ya
   tiene tablas** (devuelve aviso «409» a propósito: nunca sobrescribe datos).

5. **Paso 2 — Importar base de datos.** Botón «Importar»: carga
   `db/geometropolitano.sql.gz` por trozos con barra de progreso
   (~2–4 minutos). Si se interrumpe (cierre de pestaña, caída de red), vuelve
   a pulsar: **el progreso se conserva** y continúa donde estaba.

6. **Paso 3 — Finalizar instalación.** Verifica que las 22 tablas existen con
   sus filas (43 distritos, 92.655 manzanas, 17.967 empresas…), escribe
   `config/conexion.php` (credenciales que usa la app), crea `instalado.lock`
   (bloquea reinstalaciones) y **borra `instalar.php`**.

7. **Comprueba**: abre `https://devioz.com/GeoMetropolitano/` (la interfaz) y
   `https://devioz.com/GeoMetropolitano/api/?action=salud` (debe responder
   JSON con `"ok":true` y el nombre de tu BD).

## 4. Alternativa: importar con phpMyAdmin

Si prefieres phpMyAdmin en vez del instalador web:

1. Crea la BD y **ábrela** en phpMyAdmin (Importar) → fichero
   `geometropolitano.sql.gz` → Continuar. El `.gz` comprimido cuenta para el
   límite de importación de Hostinger (200 MB; el fichero pesa 54,9 MB).
2. Escribe `config/conexion.php` a mano (plantilla) y **borra `instalar.php`**:

   ```php
   <?php
   return [
       'host'     => 'localhost',
       'puerto'   => 3306,
       'base'     => 'u123456789_geometropolitano',
       'usuario'  => 'u123456789_usuario',
       'clave'    => 'TU_CONTRASENA',
       'url'      => 'https://devioz.com/GeoMetropolitano',
   ];
   ```

3. Verifica igual que en el paso 7 (`api/?action=salud`).

Nota: si la BD queda con tablas y luego abres `instalar.php`, este responde
«409: la base ya contiene N tabla(s)» y no continúa (es el comportamiento
esperado, no es un error).

## 5. Permisos y configuración incluidas

- `config/.htaccess` y `db/.htaccess` → **403** para todo lo que haya en esas
  carpetas (credenciales, dumps). La raíz añade `Options -Indexes`, bloqueo de
  `.git/`, `*.sql`, `instalado.lock`, `CLAVE.txt` e `INSTALACION.md`.
- `config/conexion.php` se escribe con permisos `0640`. Si el instalador
  avisa de que `config/` no es escribible, dale permisos de escritura al
  usuario del hosting (en Hostinger el dueño de los archivos es ya el usuario
  de PHP, no debería pasar).
- No subas nunca: `.git/`, `tools/`, `MAÑANA.md`, `node_modules/`.

## 6. Problemas frecuentes

| Síntoma | Causa y solución |
|---|---|
| Página en blanco en `instalar.php` | PHP < 8.2 o error de sintaxis. Revisa `Error logs` del panel y la versión de PHP. |
| «clave privada incorrecta» (403) | La clave no coincide con `db/CLAVE.txt`. |
| «la base ya contiene N tabla(s)» (409) | Esa BD no está vacía: usa otra BD o bórrala; nunca se sobrescribe. |
| «falta db/geometropolitano.sql(.gz)» | Sube el dump junto al instalador, en `db/`. |
| «ya instalado» (410) | Ya quedó instalado. Para repetirlo: borra `instalado.lock`, `config/conexion.php` y la BD, y vuelve a subir `instalar.php`. |
| «la importación está incompleta» (409) | Pulsa «Importar» de nuevo; retoma donde iba. |
| 403 en `/db/…` o `/.git/…` | Correcto: están bloqueados por `.htaccess`. |
| Página en blanco en `api/?action=salud` | Mira `config/conexion.php` (¿existe? ¿la BD es la correcta?) y los logs de PHP. |

## 7. Desinstalar / reinstalar

1. Borrar `instalado.lock`.
2. Borrar `config/conexion.php`.
3. Borrar (o vaciar) la base de datos desde el panel.
4. Volver a subir `instalar.php` (o usar solo `config/conexion.php` a mano).

## 8. Contenido que instala (verificación)

Tras el paso 3, la BD debe tener exactamente 22 tablas. Conteos de control:

| Tabla | Filas |
|---|---|
| `distrito` | 43 |
| `manzana` | 92.655 |
| `empresa` | 17.967 |
| `ancla` | 53.756 |
| `minedu_local` | ~10.007 |
| `uso_suelo` | 108.602 |
| `via` | 1.375 |

La app solo **lee** estas tablas en producción (la caché `geo_cache` crece con
el uso).

---

Dudas o incidencias: contacta con DEVIOZ indicando la URL y el mensaje del
instalador (todos los errores del instalador son en castellano y nombran la
causa).
