/* =========================================================
   GeoMetropolitano · Informe interpretativo del lugar (H2)
   ---------------------------------------------------------
   Un unico payload de `api/?action=ficha` alimenta el modal del mapa
   y la pagina imprimible `ficha.html`. La API entrega las cifras para
   auditoria, pero este render solo muestra la lectura de negocio:
   nombre del lugar, donde esta, por que conviene y los 5 puntos
   criticos del distrito. Sin indices, decimales ni formulas.
   ========================================================= */
(function (global) {
  "use strict";

  var C = global.GEOMETRO_CONFIG || {};
  var ULTIMA = null;

  var RUBROS = {
    cuidado: "Cuidado personal", gastronomia: "Gastronomía",
    alimentos: "Alimentos", salud: "Salud",
    financiero: "Financiero", automotriz: "Automotriz"
  };

  /* Las siete filas de procedencia se escriben en lenguaje corriente.
     Las claves tecnicas se conservan para que la auditoria sepa que campo
     origino cada frase; las formulas siguen vivas en `action=ficha`. */
  var PROCEDENCIA_AMABLE = {
    "manzana.estrato": "Nivel socioeconómico de la manzana, según la clasificación oficial",
    "manzana.n_pob": "Población censal de la manzana",
    "manzana.pip": "Coincidencia entre el distrito declarado y el distrito real de la geometría",
    "manzana_indicador.accesibilidad": "Qué tantos servicios y vías hay cerca del punto",
    "manzana_indicador.alumnos_radio": "Alumnos de colegios cercanos en horario escolar",
    "manzana_indicador.uso_zona": "Zonificación oficial vigente",
    "manzana_score.ioc_base": "Valor general calculado por la aplicación a partir de mercado, nivel socioeconómico, entorno y accesibilidad"
  };

  function esc(v) {
    return String(v === null || v === undefined ? "" : v)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function tabla(cols, rows, cls) {
    var h = '<table class="ficha-tabla' + (cls ? " " + cls : "") + '"><thead><tr>';
    cols.forEach(function (c) { h += "<th>" + esc(c) + "</th>"; });
    h += "</tr></thead><tbody>";
    rows.forEach(function (r) {
      h += "<tr>";
      r.c.forEach(function (v) { h += "<td>" + esc(v) + "</td>"; });
      h += "</tr>";
    });
    return h + "</tbody></table>";
  }

  function seccion(n, titulo, cuerpo, cls) {
    return '<section class="ficha-secc' + (cls ? " " + cls : "") + '"><h3><em>' +
      n + "</em> " + esc(titulo) + "</h3>" + cuerpo + "</section>";
  }

  function rubroNombre(r) { return RUBROS[r] || (r ? r : "lectura general"); }

  /** Texto corto del encabezado, compartido por modal y pagina imprimible. */
  function encabezado(d) {
    var r = d.relato || {};
    var v = d.vial || {};
    return {
      titulo: r.titulo || ("Manzana " + d.idmanzana),
      sub: (d.ficha && d.ficha.distrito ? d.ficha.distrito : "Lima Metropolitana") +
        (v.nombre ? " · junto a " + v.nombre : "") +
        (d.rubro ? " · " + rubroNombre(d.rubro) : " · lectura general")
    };
  }

  /** Render puro: devuelve HTML, sin depender de donde se monte. */
  function render(d) {
    var r = d.relato || {};
    var crit = d.puntos_criticos || [];
    var h = "";

    /* 1 · Veredicto */
    h += seccion("1", "Veredicto",
      '<div class="ficha-vered">' +
        '<span class="ficha-badge">' + esc(r.nivel || "sin lectura") + "</span>" +
        '<p class="ficha-lead">' + esc(r.veredicto || "") + "</p>" +
        '<p class="ficha-compara">' + esc(r.comparacion || "") + "</p>" +
      "</div>", "ficha-s-vered");

    /* 2 · Nombre y ubicación del punto seleccionado */
    h += seccion("2", "Dónde está el punto seleccionado",
      '<div class="ficha-lugar">' +
        '<div class="ficha-lugar-icono" aria-hidden="true"></div>' +
        '<div><h4>' + esc(r.titulo || "") + "</h4>" +
        '<p>' + esc(r.ubicacion || "") + "</p></div>" +
      "</div>" +
      '<p class="ficha-ranking">' + esc(r.ranking_txt || "") + "</p>", "ficha-s-lugar");

    /* 3 · Señales que explican el veredicto */
    var senales = (r.senales || []).map(function (s, i) {
      return '<article class="ficha-senal ficha-senal-' + (i + 1) + '">' +
        "<h4>" + esc(s.titulo) + "</h4>" +
        '<span class="ficha-senal-nivel">' + esc(s.nivel) + "</span>" +
        "<p>" + esc(s.texto) + "</p>" +
        "</article>";
    }).join("");
    h += seccion("3", "Por qué conviene (o por qué no)",
      '<div class="ficha-senales">' + senales + "</div>", "ficha-s-senales");

    /* 4 · Recomendación y riesgos */
    var riesgos = (r.riesgos || []).map(function (x) {
      return "<li>" + esc(x) + "</li>";
    }).join("");
    h += seccion("4", "Qué conviene hacer ahora",
      '<div class="ficha-accion">' +
        "<h4>Recomendación</h4><p>" + esc(r.recomendacion || "") + "</p>" +
      "</div>" +
      '<div class="ficha-riesgos"><h4>Qué vigilar</h4><ul>' + riesgos + "</ul></div>" +
      '<p class="ficha-nota">' + esc(r.fuentes || "") + "</p>", "ficha-s-accion");

    /* 5 · Los cinco puntos que ya muestra el panel del distrito */
    var puntos = crit.map(function (p) {
      var ubi = p.ubicacion || "";
      if (p.referencia) ubi += " · " + p.referencia;
      return '<li class="ficha-top-item' + (p.seleccionada ? " ficha-top-sel" : "") + '">' +
        '<span class="ficha-top-orden">' + esc(p.orden) + "</span>" +
        '<div class="ficha-top-cuerpo">' +
          "<h4>" + esc(p.nombre) + "</h4>" +
          '<p class="ficha-top-ubi">' + esc(ubi) + "</p>" +
          '<p class="ficha-top-por">' + esc(p.porque) + "</p>" +
          '<span class="ficha-top-tag">' + esc(p.etiqueta) + "</span>" +
        "</div></li>";
    }).join("");
    h += seccion("5", "Puntos críticos del distrito",
      '<p class="ficha-nota">Son los cinco puntos que el panel ya destaca para ' +
        esc(d.rubro ? rubroNombre(d.rubro) : "la lectura general") +
        " en " + esc((d.ficha || {}).distrito || "el distrito") +
        ". El punto seleccionado se marca si aparece en la lista.</p>" +
        (puntos ? '<ol class="ficha-top">' + puntos + "</ol>"
                : '<p class="ficha-nota">No hay puntos con información suficiente para este rubro.</p>'),
      "ficha-s-criticos");

    /* 6 · Procedencia en lenguaje comprensible + trazabilidad minima */
    var filasProc = (d.procedencia || []).map(function (p) {
      return { c: [p.clave, PROCEDENCIA_AMABLE[p.clave] || p.descripcion,
                   p.fuente || "derivado", p.organizacion || "—", p.licencia || "—"] };
    });
    h += seccion("6", "De dónde salen los datos",
      '<p class="ficha-nota">' + esc(r.fuentes || "") + "</p>" +
      tabla(["Campo", "Qué mide", "Fuente", "Organización", "Licencia"],
            filasProc, "ficha-proc") +
      '<p class="ficha-nota">«derivado» significa que la aplicación calculó ese campo; ' +
      "no viene de una fuente externa. Los pesos y las fórmulas están documentados " +
      "en la API para auditoría; este informe se queda con la lectura de negocio.</p>",
      "ficha-s-fuentes");

    h += '<p class="ficha-pie">Informe v2 · Preparado por GeoMetropolitano · ' +
      esc(new Date().toLocaleString("es-PE")) + " · identificador técnico " +
      esc(d.idmanzana) + " (secuencia " + esc(d.secuencia) + ")</p>";
    return h;
  }

  /** Una sola peticion; valida tanto HTTP como el flag `ok` de la API. */
  function cargar(id, sec, rubro) {
    if (!C.api || !C.api.ficha) {
      return Promise.reject(new Error("falta api.ficha en js/config.js"));
    }
    return fetch(C.api.ficha(id, sec || 1, rubro), { headers: { Accept: "application/json" } })
      .then(function (r) {
        return r.json().then(function (j) {
          if (!r.ok || !j.ok) throw new Error(j.error || "HTTP " + r.status);
          return j;
        });
      });
  }

  function abrir(id, sec, rubro) {
    var modal = document.getElementById("fichaLugar");
    var cuerpo = document.getElementById("fichaContenido");
    if (!modal || !cuerpo) {
      return Promise.reject(new Error("no existe el modal #fichaLugar"));
    }
    modal.hidden = false;
    document.body.classList.add("ficha-abierta");
    cuerpo.innerHTML = '<p class="ficha-cargando">Preparando el informe…</p>';
    return cargar(id, sec, rubro).then(function (d) {
      ULTIMA = d;
      var cab = encabezado(d);
      document.getElementById("fichaTitulo").textContent = cab.titulo;
      document.getElementById("fichaSub").textContent = cab.sub;
      cuerpo.innerHTML = render(d);
      var enlace = document.getElementById("btnFichaCompleta");
      if (enlace) {
        enlace.href = "ficha.html?idmanzana=" + encodeURIComponent(d.idmanzana) +
          "&secuencia=" + encodeURIComponent(d.secuencia) +
          (d.rubro ? "&rubro=" + encodeURIComponent(d.rubro) : "");
      }
      document.dispatchEvent(new CustomEvent("geometro:ficha", { detail: d }));
      return d;
    }).catch(function (e) {
      cuerpo.innerHTML = '<p class="ficha-error">No se pudo preparar el informe: ' + esc(e.message) + "</p>";
      throw e;
    });
  }

  function cerrar() {
    var modal = document.getElementById("fichaLugar");
    if (modal) modal.hidden = true;
    document.body.classList.remove("ficha-abierta");
  }

  /** Pagina autonoma ficha.html: misma funcion render + barra de impresion. */
  function montarPagina() {
    var root = document.getElementById("fichaRoot");
    if (!root) return;
    var q = new URLSearchParams(location.search);
    var id = q.get("idmanzana") || "";
    var sec = q.get("secuencia") || "1";
    var rubro = q.get("rubro") || "";
    document.title = "Informe de oportunidad · GeoMetropolitano";
    if (!id) {
      root.innerHTML = '<p class="ficha-error">Falta el parámetro idmanzana.</p>';
      return;
    }
    root.innerHTML = '<p class="ficha-cargando">Preparando el informe…</p>';
    cargar(id, sec, rubro).then(function (d) {
      ULTIMA = d;
      var cab = encabezado(d);
      document.title = cab.titulo + " · GeoMetropolitano";
      root.innerHTML =
        '<div class="ficha-print-bar"><a href="index.html">← Volver al mapa</a>' +
        '<button type="button" id="btnFichaImprimir">Imprimir / guardar PDF</button></div>' +
        '<header class="ficha-page-head"><div class="ficha-kicker">Informe de oportunidad · GeoMetropolitano</div>' +
        '<h1>' + esc(cab.titulo) + "</h1>" +
        '<div class="ficha-sub">' + esc(cab.sub) + "</div></header>" + render(d);
      var b = document.getElementById("btnFichaImprimir");
      if (b) b.onclick = function () { global.print(); };
      document.dispatchEvent(new CustomEvent("geometro:ficha", { detail: d }));
    }).catch(function (e) {
      root.innerHTML = '<p class="ficha-error">No se pudo preparar el informe: ' + esc(e.message) + "</p>";
    });
  }

  function arranque() {
    var modal = document.getElementById("fichaLugar");
    if (modal) {
      var cerrarBtn = document.getElementById("btnFichaCerrar");
      if (cerrarBtn) cerrarBtn.onclick = cerrar;
      var backdrop = modal.querySelector("[data-cerrar-ficha]");
      if (backdrop) backdrop.onclick = cerrar;
      var imprimir = document.getElementById("btnFichaImprimir");
      if (imprimir) imprimir.onclick = function () { global.print(); };
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && !modal.hidden) cerrar();
      });
    }
    montarPagina();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", arranque);
  } else {
    arranque();
  }

  global.GeoFicha = {
    version: "2.0.0",
    abrir: abrir,
    cerrar: cerrar,
    cargar: cargar,
    render: render,
    ultima: function () { return ULTIMA; },
  };
})(window);
