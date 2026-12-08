'use strict';

(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Meta = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var PROYECTO = {
    objetivo: 'Sandbox 3D de combate: arma magias combinando piezas y prueba contra el Dummy o el Rock monster.',
    fase: 5,
    fase_estado: 1,
    fases_completadas: 4,
    tipo: 'proyecto',
    aportes: [
      { stat: 'Programación', exp: 40, fuente: 'creacion' },
      { stat: 'Diseño', exp: 15, fuente: 'creacion' },
      { stat: 'Arte', exp: 3, fuente: 'creacion' }
    ]
  };

  function proyectoInt(n, lo, hi) {
    return typeof n === 'number' && Number.isInteger(n) && n >= lo && n <= hi;
  }

  function aportesValidos(lista) {
    if (!Array.isArray(lista)) return null;
    var out = [];
    var seen = {};
    for (var i = 0; i < lista.length; i++) {
      var it = lista[i];
      if (!it || typeof it !== 'object' || Array.isArray(it)) return null;
      var stat = it.stat, exp = it.exp, fuente = it.fuente;
      if (typeof stat !== 'string' || !stat.trim() || stat !== stat.trim() || stat.length > 32) return null;
      if (fuente !== 'creacion' && fuente !== 'uso') return null;
      if (!(Number.isInteger(exp) && exp >= 1 && exp <= 99)) return null;
      var key = stat + '\n' + fuente;
      if (seen[key]) return null;
      if (Object.keys(it).length !== 3) return null;
      seen[key] = true;
      out.push({ stat: stat, exp: exp, fuente: fuente });
    }
    return out;
  }

  function bloque(p) {
    if (!p || typeof p !== 'object') return null;
    if (typeof p.objetivo !== 'string' || !p.objetivo.trim()) return null;
    if (!proyectoInt(p.fase, 1, 7) || !proyectoInt(p.fase_estado, 0, 4) || !proyectoInt(p.fases_completadas, 0, 6)) return null;
    if (p.tipo !== 'proyecto' && p.tipo !== 'area' && p.tipo !== 'recurso' && p.tipo !== 'archivo') return null;
    var aportes = aportesValidos(p.aportes);
    if (!aportes) return null;
    return { objetivo: p.objetivo, fase: p.fase, fase_estado: p.fase_estado, fases_completadas: p.fases_completadas, tipo: p.tipo, aportes: aportes };
  }

  function publicarMeta() {
    var b = bloque(PROYECTO);
    if (!b) return false;
    try {
      localStorage.setItem('meta.v1.magic-sandbox', JSON.stringify(b));
      return true;
    } catch (e) { return false; }
  }

  return { publicarMeta: publicarMeta, PROYECTO: PROYECTO };
});
