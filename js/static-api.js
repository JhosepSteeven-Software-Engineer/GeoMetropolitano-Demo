/* =========================================================
   GeoMetropolitano · adaptador estático para la demo pública
   ---------------------------------------------------------
   La app original consulta `api/?action=...`. En GitHub Pages no
   hay PHP ni MySQL, así que este archivo intercepta únicamente la
   acción `ficha` y la sirve desde `data/fichas/*.json`, que son
   respuestas reales capturadas del sistema original.
   ========================================================= */
(function () {
  "use strict";

  var nativeFetch = window.fetch ? window.fetch.bind(window) : null;

  function jsonResponse(data, status) {
    return new Response(JSON.stringify(data), {
      status: status || 200,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }

  window.fetch = function (input, init) {
    var url = typeof input === "string" ? input : (input && input.url) || "";

    if (url.indexOf("action=ficha") === -1) {
      return nativeFetch(input, init);
    }

    var q = url.indexOf("?");
    var params = new URLSearchParams(q >= 0 ? url.slice(q + 1) : "");
    var id = params.get("idmanzana") || "";
    var rubro = params.get("rubro") || "base";
    var sec = params.get("secuencia") || "1";
    var file = "data/fichas/" + encodeURIComponent(id) + "__" +
      encodeURIComponent(rubro) + "__" + encodeURIComponent(sec) + ".json";

    return nativeFetch(file, init).then(function (r) {
      if (r.ok) return r;
      return jsonResponse({
        ok: false,
        error: "Esta ficha no forma parte de la demostración pública. " +
          "En el sistema original cualquier manzana genera su informe.",
      }, 404);
    });
  };
})();
