/* =========================================================
   GeoMetropolitano - configuracion central
   Cambia aqui nombre, limites, estilo y rangos de color.
   ========================================================= */
(function (global) {
  "use strict";

  var GEOMETRO_CONFIG = {
    /* --- Identidad (cambiable) --- */
    appName: "GeoMetropolitano",
    appSubtitle: "Lima Metropolitana",
    brandMark: "GM",

    /* --- Camara inicial sobre Lima --- */
    center: [-77.0428, -12.0464],
    zoom: 11,
    minZoom: 10,
    maxZoom: 18,
    maxPitch: 55,
    maxBounds: [
      [-77.3, -12.55],
      [-76.6, -11.5],
    ],

    /* --- Mapa base unico (sin satelite ni mono) --- */
    styleName: "Voyager",
    style: "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
    // Respaldo si CARTO no responde (mismo esquema openmaptiles):
    styleFallback: "https://tiles.openfreemap.org/styles/positron",

    /* --- Vista 3D --- */
    buildingsMinZoom: 15,
    pitch3D: 55,
    bearing3D: -18,
    // Luz direccional suave: sombra diagonal en las caras, sin contraste duro
    light3D: { anchor: "viewport", color: "#ffffff", intensity: 0.4, position: [1.5, 90, 60] },
    lightDefault: { anchor: "viewport", color: "#ffffff", intensity: 0.35, position: [1.5, 90, 40] },

    /* --- Acabado de los edificios ---
       2D: gris neutro translucido, para que el coropleta de estratos se asome
           en vez de ver "huecos" blancos planos encima de las manzanas.
       3D: gris neutro por altura + degradado vertical y sombra proyectada al
           suelo, que es lo que da el relieve volumetrico. */
    edificios: {
      dosD: {
        color: "#e9e7e1",
        colorTop: "#f5f3ef",
        borde: "#cfcbc6",
        opacidad: 0.55,
        opacidadTop: 0.72,
        transparenteEn: 13,
        opacoEn: 16,
      },
      tresD: {
        // [altura de render, color] de claro a oscuro segun render_height
        escala: [
          [0, "#f1f1f0"],
          [15, "#e3e3e2"],
          [40, "#d1d1d0"],
          [80, "#bebebd"],
        ],
        opacidad: 1,
      },
      // sombra suave proyectada al suelo (solo en vista 3D)
      sombra: {
        color: "#2f3642",
        opacidad: 0.16,
        desplazamiento: [7, 7],
      },
    },

    /* --- Distritos --- */
    distritosGeoJSON: "data/lima.geojson",

    /* Rangos tematicos: cuando tu backend entregue la propiedad "valor"
       numerica, la capa de distritos se colorea sola con esta escala. */
    rangos: {
      propiedad: "valor",
      // [valor, color] de menor a mayor
      escala: [
        [0, "#fff3e6"],
        [25, "#fdd0b4"],
        [50, "#f8a37a"],
        [75, "#ef6a4a"],
        [100, "#e43540"],
      ],
      colorBase: "rgba(44, 49, 63, 0.06)",
      opacidadRangos: 0.55,
    },

    /* --- Manzanas por estrato (F6) --- */
    estratos: {
      propiedad: "estrato",
      // colores por estrato 1..5 (1 = menor NSE, 5 = mayor)
      colores: ["#d73027", "#fc8d59", "#fee08b", "#91cf60", "#1a9850"],
      opacidad: 0.68,
    },

    /* --- Oportunidad comercial (F4/F5) ---
       Pintado de manzanas por ioc_<rubro> (o ioc_base sin rubro). Escala 0-100. */
    ioc: {
      escala: [
        [0, "#d73027"],
        [25, "#fc8d59"],
        [50, "#fee08b"],
        [75, "#91cf60"],
        [100, "#1a9850"],
      ],
      colorBase: "#c9ccd3",
      opacidad: 0.68,
    },

    /* --- Empresas por precision de coordenada (F6) --- */
    empresas: {
      coloresPrecision: { exacta: "#1a9850", zona: "#f0a30a", distrito: "#8a93a3" },
      // radio del punto al hacer zoom (px)
      radio: [3, 6.5],
    },

    /* --- Rubros del selector de comercios (G5) ---
       "ninguno" deja la capa de locales en 0 puntos; los demas cargan
       bajo demanda desde la API (poligono del distrito + margen de 100 m). */
    rubros: [
      { slug: "ninguno", nombre: "Ninguno" },
      { slug: "cuidado", nombre: "Cuidado personal" },
      { slug: "gastronomia", nombre: "Gastronomía" },
      { slug: "alimentos", nombre: "Alimentos" },
      { slug: "salud", nombre: "Salud" },
      { slug: "financiero", nombre: "Financiero" },
      { slug: "automotriz", nombre: "Automotriz" },
    ],

    /* --- Backend: API propia sobre la BD geometropolitano (F5) ---
       Ver api/?action=ayuda  -> endpoints disponibles. */
    api: {
      habilitada: true,
      base: "api/?action=",
      manzanas: function (ubigeo) {
        return "api/?action=manzanas_geojson&ubigeo=" + encodeURIComponent(ubigeo);
      },
      empresas: function (ubigeo, rubro) {
        var u = "api/?action=empresas_geojson&ubigeo=" + encodeURIComponent(ubigeo);
        if (rubro && rubro !== "ninguno") u += "&rubro=" + encodeURIComponent(rubro);
        return u;
      },
      saturacion: function (idmanzana, secuencia, rubro) {
        var u = "api/?action=saturacion&idmanzana=" + encodeURIComponent(idmanzana) +
          "&secuencia=" + encodeURIComponent(secuencia || 1);
        if (rubro && rubro !== "ninguno") u += "&rubro=" + encodeURIComponent(rubro);
        return u;
      },
      resumen: function (ubigeo) {
        return "api/?action=resumen&ubigeo=" + encodeURIComponent(ubigeo);
      },
      // Ficha del lugar (una sola llamada: manzana + score + entorno + procedencia)
      ficha: function (idmanzana, secuencia, rubro) {
        var u = "api/?action=ficha&idmanzana=" + encodeURIComponent(idmanzana) +
          "&secuencia=" + encodeURIComponent(secuencia || 1);
        if (rubro && rubro !== "ninguno") u += "&rubro=" + encodeURIComponent(rubro);
        return u;
      },
    },
  };

  global.GEOMETRO_CONFIG = GEOMETRO_CONFIG;
})(window);
