/* =========================================================
   GeoMetropolitano · demo pública
   ---------------------------------------------------------
   Replica la lectura del mapa real (manzanas por oportunidad,
   locales, distritos y 3D) sobre los datos exportados del
   proyecto. Todo es estático: no hay backend ni base de datos.
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.GEOMETRO_CONFIG || {};
  var DISTRITOS = window.GEOMETRO_DISTRITOS || [];
  var IOC = (CFG.ioc && CFG.ioc.escala) || [[0, "#d73027"], [100, "#1a9850"]];
  var COLOR_BASE = (CFG.ioc && CFG.ioc.colorBase) || "#c9ccd3";
  var OPACIDAD = (CFG.ioc && CFG.ioc.opacidad) || 0.68;
  var PREC = (CFG.empresas && CFG.empresas.coloresPrecision) || {
    exacta: "#1a9850", zona: "#f0a30a", distrito: "#8a93a3",
  };
  var RUBROS = {
    ninguno: "Oportunidad base", cuidado: "Cuidado personal",
    gastronomia: "Gastronomía", alimentos: "Alimentos", salud: "Salud",
    financiero: "Financiero", automotriz: "Automotriz",
  };
  var USO = { 1: "comercio permitido", 2: "comercio condicionado", 3: "no permitido" };

  /* Fichas reales incluidas en la demo (idmanzana + rubro). */
  var FICHAS = {
    "150122009000020__gastronomia": 1,
    "150131004000170__salud": 1,
    "150140016000170__alimentos": 1,
    "150104004000260__cuidado": 1,
    "15013001200016D__financiero": 1,
    "150114011000490__automotriz": 1,
    "150122008000060__base": 1,
  };

  var DISPONIBLES = {
    "150101": 1, "150122": 1, "150131": 1, "150140": 1, "150114": 1,
    "150130": 1, "150104": 1, "150116": 1, "150113": 1, "150136": 1,
    "150141": 1, "150121": 1, "150112": 1, "150142": 1,
  };

  var state = {
    ubigeo: "150122",
    rubro: "gastronomia",
    manzanas: null,
    empresas: null,
    capas: { manzanas: true, empresas: false, distritos: true },
    threeD: false,
    cargando: 0,
    listo: false,
    cache: { manzanas: {}, empresas: {} },
  };

  var $ = function (sel) { return document.querySelector(sel); };
  var esc = function (v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var fmt = function (n) {
    return n == null ? "—" : Number(n).toLocaleString("es-PE");
  };

  /* ------------------------- colores ------------------------- */
  function hexToRgb(h) {
    h = String(h).replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function colorPara(valor) {
    if (typeof valor !== "number" || !isFinite(valor)) return COLOR_BASE;
    for (var i = IOC.length - 1; i >= 0; i--) {
      if (valor >= IOC[i][0]) {
        if (i === IOC.length - 1) return IOC[i][1];
        var a = IOC[i], b = IOC[i + 1];
        var t = (valor - a[0]) / (b[0] - a[0]);
        var ca = hexToRgb(a[1]), cb = hexToRgb(b[1]);
        return "rgb(" + [0, 1, 2].map(function (k) {
          return Math.round(ca[k] + (cb[k] - ca[k]) * t);
        }).join(",") + ")";
      }
    }
    return IOC[0][1];
  }
  function campo() {
    return state.rubro && state.rubro !== "ninguno" ? "ioc_" + state.rubro : "ioc_base";
  }

  /* ------------------------- mapa ------------------------- */
  var map = new maplibregl.Map({
    container: "demoMap",
    style: CFG.style || "https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json",
    center: CFG.center || [-77.0428, -12.0464],
    zoom: 11,
    minZoom: 9,
    maxZoom: 18,
    maxPitch: 60,
    attributionControl: false,
  });
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
  map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

  var firstSymbol = null;
  var buildingMeta = null;

  map.on("load", function () {
    var style = map.getStyle();
    (style.layers || []).some(function (l) {
      if (l.type === "symbol") { firstSymbol = l.id; return true; }
      return false;
    });
    buildingMeta = detectarEdificios(style);
    montarCapas();
    poblarSelector();
    state.listo = true;
    cargarDistrito(state.ubigeo, true);
  });

  function detectarEdificios(style) {
    var layers = style.layers || [];
    for (var i = 0; i < layers.length; i++) {
      var l = layers[i];
      var s = l["source-layer"] || "";
      if (s === "buildings" || /building/.test(s)) {
        return { source: l.source, "source-layer": s };
      }
    }
    var sources = style.sources || {};
    for (var k in sources) {
      if (sources[k] && sources[k].type === "vector") {
        return { source: k, "source-layer": "buildings" };
      }
    }
    return null;
  }

  function agregar(def) {
    if (firstSymbol && map.getLayer(firstSymbol)) map.addLayer(def, firstSymbol);
    else map.addLayer(def);
  }

  function montarCapas() {
    map.addSource("gm-distritos", {
      type: "geojson", data: "data/lima.geojson",
    });
    agregar({
      id: "gm-distritos-linea",
      type: "line",
      source: "gm-distritos",
      paint: {
        "line-color": "#2c313f",
        "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.7, 14, 1.6],
        "line-opacity": 0.34,
        "line-dasharray": [2, 2],
      },
    });
    agregar({
      id: "gm-distritos-sel",
      type: "line",
      source: "gm-distritos",
      filter: ["==", ["get", "ubigeo"], state.ubigeo],
      paint: {
        "line-color": "#e43540",
        "line-width": ["interpolate", ["linear"], ["zoom"], 9, 1.6, 14, 3.2],
        "line-opacity": 0.95,
      },
    });

    map.addSource("gm-manzanas", { type: "geojson", data: fc() });
    agregar({
      id: "gm-manzanas-relleno",
      type: "fill",
      source: "gm-manzanas",
      paint: {
        "fill-color": expresionColor(),
        "fill-opacity": state.capas.manzanas ? OPACIDAD : 0,
      },
    });
    agregar({
      id: "gm-manzanas-borde",
      type: "line",
      source: "gm-manzanas",
      paint: {
        "line-color": "rgba(255,255,255,0.42)",
        "line-width": ["interpolate", ["linear"], ["zoom"], 12, 0.3, 16, 0.9],
      },
    });

    map.addSource("gm-empresas", { type: "geojson", data: fc() });
    agregar({
      id: "gm-empresas-puntos",
      type: "circle",
      source: "gm-empresas",
      layout: { visibility: state.capas.empresas ? "visible" : "none" },
      paint: {
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 11, 3, 16, 6.5],
        "circle-color": [
          "match", ["get", "precision_coord"],
          "exacta", PREC.exacta, "zona", PREC.zona, "distrito", PREC.distrito,
          PREC.distrito,
        ],
        "circle-stroke-width": 1.1,
        "circle-stroke-color": "#ffffff",
        "circle-opacity": 0.92,
      },
    });

    if (buildingMeta) {
      agregar({
        id: "gm-edificios-3d",
        type: "fill-extrusion",
        source: buildingMeta.source,
        "source-layer": buildingMeta["source-layer"],
        layout: { visibility: "none" },
        paint: {
          "fill-extrusion-color": [
            "interpolate", ["linear"], ["coalesce", ["get", "render_height"], ["get", "height"], 10],
            0, "#f1f1f0", 15, "#e3e3e2", 40, "#d1d1d0", 80, "#bebebd",
          ],
          "fill-extrusion-height": [
            "coalesce", ["get", "render_height"], ["get", "height"], 10,
          ],
          "fill-extrusion-base": [
            "coalesce", ["get", "render_min_height"], ["get", "min_height"], 0,
          ],
          "fill-extrusion-opacity": 1,
        },
      });
    }

    map.on("click", "gm-manzanas-relleno", function (e) {
      if (!e.features || !e.features.length) return;
      popupManzana(e.features[0], e.lngLat);
    });
    map.on("click", "gm-empresas-puntos", function (e) {
      if (!e.features || !e.features.length) return;
      popupEmpresa(e.features[0], e.lngLat);
    });
    ["gm-manzanas-relleno", "gm-empresas-puntos"].forEach(function (id) {
      map.on("mouseenter", id, function () { map.getCanvas().style.cursor = "pointer"; });
      map.on("mouseleave", id, function () { map.getCanvas().style.cursor = ""; });
    });
  }

  function fc() { return { type: "FeatureCollection", features: [] }; }

  function expresionColor() {
    var stops = [];
    for (var i = 0; i < IOC.length; i++) { stops.push(IOC[i][0]); stops.push(IOC[i][1]); }
    return [
      "case",
      ["==", ["typeof", ["get", campo()]], "number"],
      ["interpolate", ["linear"], ["get", campo()]].concat(stops),
      COLOR_BASE,
    ];
  }

  /* ------------------------- UI ------------------------- */
  function poblarSelector() {
    var sel = $("#demoDistrito");
    if (!sel) return;
    var lista = DISTRITOS.filter(function (d) { return DISPONIBLES[d.u]; });
    lista.sort(function (a, b) { return a.n.localeCompare(b.n, "es"); });
    sel.innerHTML = lista.map(function (d) {
      return '<option value="' + d.u + '"' + (d.u === state.ubigeo ? " selected" : "") +
        ">" + esc(d.n) + "</option>";
    }).join("");
    sel.onchange = function () { cargarDistrito(sel.value, false); };

    var rubro = $("#demoRubro");
    if (rubro) {
      rubro.value = state.rubro;
      rubro.onchange = function () {
        state.rubro = rubro.value;
        pintarManzanas();
        filtrarEmpresas();
        renderPanel();
        actualizarLeyenda();
      };
    }

    Array.prototype.forEach.call(document.querySelectorAll(".chip-toggle[data-layer]"), function (b) {
      b.onclick = function () {
        var capa = b.getAttribute("data-layer");
        state.capas[capa] = !state.capas[capa];
        b.setAttribute("aria-pressed", state.capas[capa] ? "true" : "false");
        if (capa === "manzanas") {
          map.setPaintProperty("gm-manzanas-relleno", "fill-opacity", state.capas.manzanas ? OPACIDAD : 0);
        } else if (capa === "empresas") {
          map.setLayoutProperty("gm-empresas-puntos", "visibility", state.capas.empresas ? "visible" : "none");
        } else if (capa === "distritos") {
          ["gm-distritos-linea", "gm-distritos-sel"].forEach(function (id) {
            map.setLayoutProperty(id, "visibility", state.capas.distritos ? "visible" : "none");
          });
        }
      };
    });

    var b3d = $("#demo3d");
    if (b3d) {
      b3d.onclick = function () {
        state.threeD = !state.threeD;
        b3d.setAttribute("aria-pressed", state.threeD ? "true" : "false");
        if (map.getLayer("gm-edificios-3d")) {
          map.setLayoutProperty("gm-edificios-3d", "visibility", state.threeD ? "visible" : "none");
        }
        if (state.threeD) {
          map.easeTo({
            pitch: CFG.pitch3D || 55,
            bearing: CFG.bearing3D || -18,
            zoom: Math.max(map.getZoom(), (CFG.buildingsMinZoom || 15) + 0.3),
            duration: 900,
          });
          try {
            map.setLight(CFG.light3D || { anchor: "viewport", intensity: 0.4 });
          } catch (e) {}
        } else {
          map.easeTo({ pitch: 0, bearing: 0, duration: 900 });
          try {
            map.setLight(CFG.lightDefault || { anchor: "viewport", intensity: 0.35 });
          } catch (e) {}
        }
      };
    }
  }

  /* ------------------------- datos ------------------------- */
  function setCargando(on) {
    state.cargando += on ? 1 : -1;
    if (state.cargando < 0) state.cargando = 0;
    var el = $("#demoLoading");
    if (!el) return;
    if (state.cargando > 0) el.hidden = false;
    else el.hidden = true;
  }

  function getJSON(url) {
    return fetch(url, { cache: "force-cache" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status + " · " + url);
      return r.json();
    });
  }

  function cargarDistrito(ubigeo, inicial) {
    state.ubigeo = ubigeo;
    $("#demoDistrito").value = ubigeo;
    map.setFilter("gm-distritos-sel", ["==", ["get", "ubigeo"], ubigeo]);

    setCargando(true);
    var token = ubigeo + "|" + (state.peticion = (state.peticion || 0) + 1);

    var pManzanas = state.cache.manzanas[ubigeo]
      ? Promise.resolve(state.cache.manzanas[ubigeo])
      : getJSON("data/manzanas/" + ubigeo + ".json").then(function (j) {
          state.cache.manzanas[ubigeo] = j;
          return j;
        });

    var pEmpresas = state.cache.empresas[ubigeo]
      ? Promise.resolve(state.cache.empresas[ubigeo])
      : getJSON("data/empresas/" + ubigeo + ".json").then(function (j) {
          state.cache.empresas[ubigeo] = j;
          return j;
        });

    Promise.all([pManzanas, pEmpresas]).then(function (res) {
      if (state.peticion && token.indexOf("|" + state.peticion) === -1) return;
      state.manzanas = res[0];
      state.empresas = res[1];
      map.getSource("gm-manzanas").setData(state.manzanas || fc());
      map.getSource("gm-empresas").setData(state.empresas || fc());
      filtrarEmpresas();
      renderPanel();
      actualizarLeyenda();
      setCargando(false);

      var bb = bbox(state.manzanas);
      if (bb) {
        map.fitBounds([[bb[0], bb[1]], [bb[2], bb[3]]], {
          padding: { top: 70, bottom: 70, left: 70, right: 320 },
          maxZoom: 15.2,
          duration: inicial ? 0 : 700,
        });
      }
    }).catch(function (err) {
      setCargando(false);
      console.error(err);
      var el = $("#demoLoading");
      if (el) {
        el.hidden = false;
        el.innerHTML = '<div style="text-align:center;max-width:420px;padding:20px">' +
          "<b>No se pudo cargar el distrito.</b><br><span style=\"font-size:12px\">" +
          esc(err.message) + "</span></div>";
      }
    });
  }

  function bbox(geojson) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    var feats = (geojson && geojson.features) || [];
    function walk(c) {
      if (typeof c[0] === "number") {
        if (c[0] < x0) x0 = c[0];
        if (c[1] < y0) y0 = c[1];
        if (c[0] > x1) x1 = c[0];
        if (c[1] > y1) y1 = c[1];
      } else {
        for (var i = 0; i < c.length; i++) walk(c[i]);
      }
    }
    for (var i = 0; i < feats.length; i++) {
      if (feats[i].geometry) walk(feats[i].geometry.coordinates);
    }
    return x0 === Infinity ? null : [x0, y0, x1, y1];
  }

  function pintarManzanas() {
    if (map.getLayer("gm-manzanas-relleno")) {
      map.setPaintProperty("gm-manzanas-relleno", "fill-color", expresionColor());
    }
  }

  function filtrarEmpresas() {
    if (!map.getLayer("gm-empresas-puntos")) return;
    if (state.rubro && state.rubro !== "ninguno") {
      map.setFilter("gm-empresas-puntos", ["==", ["get", "rubro"], state.rubro]);
    } else {
      map.setFilter("gm-empresas-puntos", null);
    }
  }

  /* ------------------------- panel ------------------------- */
  function renderPanel() {
    var cat = null;
    for (var i = 0; i < DISTRITOS.length; i++) {
      if (DISTRITOS[i].u === state.ubigeo) { cat = DISTRITOS[i]; break; }
    }
    var nombre = cat ? cat.n : state.ubigeo;
    $("#panelNombre").textContent = nombre;
    $("#panelSub").textContent = "Datos reales · " +
      (state.rubro === "ninguno" ? "lectura base" : RUBROS[state.rubro]);

    var feats = (state.manzanas && state.manzanas.features) || [];
    var campoActual = campo();
    var suma = 0, cuenta = 0, validos = [];
    for (var j = 0; j < feats.length; j++) {
      var p = feats[j].properties || {};
      var v = p[campoActual];
      if (typeof v === "number" && isFinite(v)) {
        suma += v; cuenta += 1;
        validos.push({ f: feats[j], v: v, p: p });
      }
    }
    var empresas = (state.empresas && state.empresas.features) || [];
    var empFiltradas = empresas.filter(function (f) {
      return !state.rubro || state.rubro === "ninguno" ||
        (f.properties && f.properties.rubro === state.rubro);
    });

    $("#panelManzanas").textContent = fmt(feats.length);
    $("#panelEmpresas").textContent = fmt(empFiltradas.length);
    $("#panelPromedio").textContent = cuenta ? (suma / cuenta).toFixed(1) : "—";
    $("#panelRubro").textContent = state.rubro === "ninguno" ? "base" : RUBROS[state.rubro];

    validos.sort(function (a, b) { return b.v - a.v; });
    var top = validos.slice(0, 5);
    var lista = $("#panelTopList");
    if (!lista) return;
    lista.innerHTML = top.map(function (t, k) {
      var col = colorPara(t.v);
      return '<li data-id="' + esc(t.p.idmanzana) + '" title="Centrar en la manzana">' +
        '<span class="rank">' + (k + 1) + "</span>" +
        '<span class="bar"><i style="width:' + Math.max(4, Math.min(100, t.v)) +
        "%;background:" + col + '"></i></span>' +
        '<span class="val">' + (Math.round(t.v * 10) / 10) + "</span></li>";
    }).join("");

    Array.prototype.forEach.call(lista.querySelectorAll("li[data-id]"), function (li) {
      li.onclick = function () {
        var id = li.getAttribute("data-id");
        var t = top.filter(function (x) { return x.p.idmanzana === id; })[0];
        if (!t) return;
        var b = bbox({ features: [t.f] });
        if (b) map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: 90, maxZoom: 17, duration: 650 });
      };
    });
  }

  function actualizarLeyenda() {
    var t = $("#legendTitle");
    if (t) t.textContent = "Oportunidad · " +
      (state.rubro === "ninguno" ? "Base" : RUBROS[state.rubro]);
  }

  /* ------------------------- popups ------------------------- */
  function abrirPopup(html, lngLat) {
    new maplibregl.Popup({ offset: 12, maxWidth: "320px", closeOnClick: true, className: "gm-popup" })
      .setLngLat(lngLat)
      .setHTML(html)
      .addTo(map);
  }

  function fila(k, v) {
    return '<div class="pop-kv"><span>' + esc(k) + "</span><b>" + esc(v) + "</b></div>";
  }

  function popupManzana(f, lngLat) {
    var p = f.properties || {};
    var val = p[campo()];
    var col = colorPara(val);
    var etq = state.rubro === "ninguno" ? "Oportunidad base" : RUBROS[state.rubro];
    var score = "";
    if (typeof val === "number" && isFinite(val)) {
      score = '<div class="pop-score"><div class="pop-score-top"><span>' + esc(etq) +
        "</span><b style=\"color:" + col + '">' + (Math.round(val * 10) / 10) + "/100</b></div>" +
        '<div class="pop-bar"><i style="width:' + Math.max(0, Math.min(100, val)) +
        "%;background:" + col + '"></i></div></div>';
    }

    var filas =
      fila("Estrato", p.estrato != null ? p.estrato : "—") +
      fila("Población", p.n_pob != null ? fmt(p.n_pob) : "—") +
      fila("Hogares", p.n_hogar != null ? fmt(p.n_hogar) : "—") +
      fila("Accesibilidad", p.accesibilidad != null ? Math.round(p.accesibilidad) + "/100" : "—") +
      fila("Demanda cautiva", p.demanda != null ? Math.round(p.demanda) + "/100" : "—") +
      (p.uso_comercio != null ? fila("Comercio", USO[p.uso_comercio] || p.uso_comercio) : "") +
      (p.n_ancla_radio > 0 ? fila("Anclas en 500 m", p.n_ancla_radio) : "") +
      (state.rubro !== "ninguno" && p["sat_" + state.rubro] != null
        ? fila("Saturación " + RUBROS[state.rubro], Math.round(p["sat_" + state.rubro] * 100) + "%")
        : "");

    var key = p.idmanzana + "__" + (state.rubro === "ninguno" ? "base" : state.rubro);
    var hayFicha = !!FICHAS[key];
    var boton = hayFicha
      ? '<a class="pop-btn" href="ficha.html?idmanzana=' + encodeURIComponent(p.idmanzana) +
        (state.rubro === "ninguno" ? "" : "&rubro=" + encodeURIComponent(state.rubro)) +
        '" target="_blank" rel="noopener">Ver ficha completa →</a>'
      : '<div class="pop-note">En el sistema original esta manzana también genera su informe.</div>';

    abrirPopup(
      '<div class="pop">' +
        '<div class="pop-head"><div class="k">Manzana</div><h4>' + esc(p.idmanzana || "") + "</h4></div>" +
        '<div class="pop-rows">' + filas + "</div>" + score +
        '<div class="pop-badges"><span class="badge badge-uso">' +
          (state.rubro === "ninguno" ? "Lectura base" : esc(RUBROS[state.rubro])) +
        "</span></div>" +
        '<div class="pop-foot">' + boton + "</div>" +
      "</div>",
      [lngLat.lng, lngLat.lat]
    );
  }

  function popupEmpresa(f, lngLat) {
    var p = f.properties || {};
    var prec = p.precision_coord || "sin precisión";
    var badge = '<span class="badge badge-' + (prec === "exacta" ? "alta" : "baja") + '">' +
      esc(prec) + "</span>";
    abrirPopup(
      '<div class="pop">' +
        '<div class="pop-head"><div class="k">' + esc(RUBROS[p.rubro] || "Local") + "</div><h4>" +
          esc(p.nombre || "Local sin nombre") + "</h4></div>" +
        '<div class="pop-rows">' +
          (p.giro_nombre ? fila("Giro", p.giro_nombre) : "") +
          (p.direccion ? fila("Dirección", p.direccion) : "") +
          fila("Distrito", p.ubigeo || "—") +
          (p.fuente ? fila("Fuente", p.fuente) : "") +
        "</div>" +
        '<div class="pop-badges">' + badge +
          (p.en_limite ? '<span class="badge badge-baja">en límite</span>' : "") +
          (p.osm_id ? '<span class="badge badge-uso">OSM ' + esc(p.osm_id) + "</span>" : "") +
        "</div>" +
      "</div>",
      [lngLat.lng, lngLat.lat]
    );
  }

  /* Gancho de inspección para pruebas y para quien quiera auditar la demo. */
  window.GeoMetropolitanoDemo = {
    map: map,
    state: state,
    cargarDistrito: cargarDistrito,
  };
})();
