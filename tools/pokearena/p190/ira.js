/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import * as vfx from "../../vfx.js";
import { REGLAS } from "../../datos.js";
import { sonar } from "../../sonido.js";
import { suave } from "../../hud.js";
const h = {
    rabia: {
      borde: 3018853,
      hueco: 1973038,
      desde: 14202110,
      cuerpo: 11032055,
      lleno: 16007006,
      claro: 16622767,
      sombra: 10424889,
      luz: 16502760,
    },
    arena: {
      borde: 4396039,
      hueco: 2825492,
      desde: 15913627,
      cuerpo: 14251782,
      lleno: 14692894,
      claro: 16486972,
      sombra: 8330525,
      luz: 16707722,
    },
    bateria: {
      borde: 1841431,
      hueco: 2696484,
      desde: 7421714,
      cuerpo: 13273604,
      lleno: 16436245,
      claro: 16710083,
      sombra: 10576391,
      luz: 16777215,
    },
  },
  furiaDe = (t) => t?.est?.ira?.n ?? 0,
  R = (t) => t.tramos ?? (t.gasto ? Math.max(1, Math.round(100 / t.gasto)) : 1),
  celdasDe = (t) => {
    const a = t?.forma?.ira;
    return a?.clase === "bateria" ? Math.floor((furiaDe(t) * R(a)) / 100 + 1e-6) : 0;
  };
function ganarIra(luchador, a) {
  const ira2 = luchador.forma.ira;
  if (!ira2 || luchador.remoto || luchador.ko || !(a > 0)) return;
  const o = furiaDe(luchador),
    r = Math.min(100, o + a);
  ((luchador.iraT = luchador.t),
    (luchador.est.ira = {
      n: r,
      hasta: luchador.t + 30,
    }));
  const n = ira2.gasto ?? 100;
  if (o < n && r >= n) {
    const s = ira2.clase === "bateria";
    (vfx.textoFlotante(
      luchador.escena,
      luchador.x,
      luchador.y - luchador.alto - 22,
      s ? "FULLY CHARGED!" : ira2.gasto ? "FURY READY!" : "ENRAGED!",
      {
        color: s ? "#fde047" : ira2.gasto ? "#fdba74" : "#fda4af",
        dur: 900,
        sube: 10,
      },
    ),
      vfx.rafaga(
        luchador.escena,
        s ? "chispa" : "llama",
        luchador.x,
        luchador.y - luchador.alto * 0.5,
        h[ira2.clase].lleno,
        12,
      ),
      sonar(s ? "estado" : "surge", luchador.x, {
        tono: s ? 1.4 : 0.7,
        vol: 0.5,
      }));
  }
}
function I(t, a, e) {
  const o = !t.moviendo && !t.dash && !t.est.aturdido && !t.est.vuelo && !t.est.agarrado;
  if (((t.quietoT = o ? (t.quietoT ?? 0) + a : 0), t.quietoT < e.quieto || furiaDe(t) >= 100))
    return;
  const r = t.est.potencia?.reduce ? (e.blindado ?? 1) : 1;
  ganarIra(t, (100 / R(e) / e.cada) * r * a);
}
function cargarBateria(t, a) {
  if (!a.bateria) return a;
  const e = celdasDe(t);
  if (!e) return a;
  const o = {
    ...a,
    celdas: e,
  };
  for (const [r, n] of Object.entries(a.bateria))
    r === "aturde"
      ? (o.aturde = (a.aturde ?? 0) + n * e)
      : r === "golpes"
        ? (o.golpes = Math.round(a.golpes * (1 + n * e)))
        : typeof a[r] == "number" && (o[r] = a[r] * (1 + n * e));
  return o;
}
function cargarDisparando(t, a) {
  const ira2 = t.forma.ira;
  a === "lmb" && ira2?.disparar && ganarIra(t, ira2.disparar);
}
function gastarBateria(luchador, a) {
  const escena2 = luchador.escena;
  (luchador.remoto || delete luchador.est.ira,
    (luchador.quietoT = 0),
    !escena2.sim &&
      (vfx.rafaga(
        escena2,
        "chispa",
        luchador.x,
        luchador.y - luchador.alto * 0.5,
        h.bateria.lleno,
        6 + a * 4,
      ),
      vfx.rafaga(
        escena2,
        "chispa",
        luchador.x,
        luchador.y - luchador.alto * 0.5,
        16777215,
        2 + a * 2,
      ),
      a >= R(luchador.forma.ira) &&
        vfx.textoFlotante(escena2, luchador.x, luchador.y - luchador.alto - 30, "OVERCHARGED!", {
          color: "#fde047",
          dur: 800,
          sube: 10,
          retraso: 100,
        })));
}
function vivirIra(t, a) {
  const ira2 = t.forma.ira;
  ira2?.quieto != null && !t.remoto && !t.ko && I(t, a, ira2);
  const ira3 = t.est.ira;
  !ira2 ||
    !ira3 ||
    t.remoto ||
    (t.est.aguante
      ? (ira3.n = 100)
      : t.t - (t.iraT ?? 0) > ira2.espera && (ira3.n -= ira2.baja * a),
    (ira3.hasta = t.t + 30),
    ira3.n <= 0 && delete t.est.ira);
}
const factorIra = (t) => 1 + ((t?.forma?.ira?.mult ?? 0) * furiaDe(t)) / 100;
function gastaFuria(luchador) {
  const ira2 = luchador.forma.ira,
    ira3 = luchador.est.ira;
  return !ira2?.gasto || !ira3 || ira3.n < ira2.gasto
    ? !1
    : ((ira3.n -= ira2.gasto),
      vfx.rafaga(
        luchador.escena,
        "llama",
        luchador.x,
        luchador.y - luchador.alto * 0.5,
        h[ira2.clase].lleno,
        14,
      ),
      vfx.rafaga(
        luchador.escena,
        "chispa",
        luchador.x,
        luchador.y - luchador.alto * 0.5,
        h[ira2.clase].luz,
        8,
      ),
      !0);
}
function vaciarIra(t) {
  const a = furiaDe(t) / 100;
  return (delete t.est.ira, a);
}
function curar(luchador, a) {
  if (luchador.remoto || luchador.ko || !(a > 0)) return;
  const e = luchador.hp;
  ((luchador.hp = Math.min(
    luchador.hpMax,
    luchador.hp + a * REGLAS.vidaGlobal * (luchador.mods?.curas ?? 1),
  )),
    luchador.hp - e >= 0.5 &&
      vfx.textoFlotante(
        luchador.escena,
        luchador.x,
        luchador.y - luchador.alto - 12,
        `+${Math.max(1, Math.round(luchador.hp - e))}`,
        {
          color: "#86efac",
          tam: 10,
        },
      ));
}
const iraVisible = (luchador) =>
    !!luchador.forma?.ira &&
    furiaDe(luchador) > 0 &&
    !luchador.ko &&
    luchador.seVe &&
    !luchador.escena.sim,
  ALZA_IRA = 5,
  G = (t, a, e) => {
    const o = (r) => Math.round(((t >> r) & 255) + (((a >> r) & 255) - ((t >> r) & 255)) * e);
    return (o(16) << 16) | (o(8) << 8) | o(0);
  },
  RABIETA_VENTANA = 4;
function rabietaLista(t) {
  const ultimaHab2 = t.ultimaHab;
  if (t.kit?.esp?.forma !== "rabieta" || !ultimaHab2 || !(t.kit[ultimaHab2.slot]?.dano > 0))
    return !1;
  const e = t.t - ultimaHab2.t;
  return (
    e > 0.45 &&
    e < RABIETA_VENTANA &&
    !((t.acierto?.[ultimaHab2.slot] ?? -99) >= ultimaHab2.t - 0.01)
  );
}
const B = ["..#.#..", ".##.##.", "##...##", ".......", "##...##", ".##.##.", "..#.#.."];
function C(luchador) {
  if (!(rabietaLista(luchador) && !luchador.ko && luchador.seVe && !luchador.escena.sim)) {
    luchador.venaG && (luchador.venaG.destroy(), (luchador.venaG = null));
    return;
  }
  const e = (luchador.venaG ??= luchador.escena.add.graphics()),
    cabeza2 = luchador.cabeza(),
    r = Math.round(cabeza2.x) + 7,
    n = Math.round(cabeza2.y) - 8 - (Math.floor(luchador.t * 6) % 2);
  (e.clear(), e.setDepth(1900));
  for (const [s, M, p] of [
    [1, 1, 4524554],
    [0, 0, 15680580],
  ])
    (e.fillStyle(p, 1),
      B.forEach((g, y) => {
        for (let i = 0; i < g.length; i++) g[i] === "#" && e.fillRect(r + i + s, n + y + M, 1, 1);
      }));
}
function pintarIra(t) {
  C(t);
  const ira2 = t.forma.ira,
    e = furiaDe(t);
  if (!ira2 || !iraVisible(t)) {
    (t.iraG && (t.iraG.destroy(), (t.iraG = null)), (t.iraVista = null));
    return;
  }
  const o = (t.iraG ??= t.escena.add.graphics()),
    r = h[ira2.clase],
    n = t.t,
    s = (t.iraVista ??= {
      listo: [],
    }),
    M = suave(s, "n", e / 100, t.escena.dtReal ?? 1 / 60),
    p = R(ira2),
    g = 28,
    y = 2,
    i = 3,
    f = Math.floor((g - y * (p - 1)) / p),
    D = Math.round(t.x) - 14,
    c = Math.round(t.y - t.alto - t.salto - 9) - i - 3 - (t.pilasG ? 9 : 0);
  (o.clear(), o.setDepth(1900));
  for (let m = 0; m < p; m++) {
    const u = D + m * (f + y),
      v = Math.max(0, Math.min(1, M * p - m)),
      k = (e * p) / 100 >= m + 1 && v > 0.96;
    if (
      (o.fillStyle(r.borde, 1),
      o.fillRect(u, c - 1, f, i + 2),
      o.fillRect(u - 1, c, f + 2, i),
      o.fillStyle(r.hueco, 1),
      o.fillRect(u, c, f, i),
      !k)
    ) {
      s.listo[m] = null;
      const x = Math.round(f * v);
      if (x <= 0) continue;
      const b = G(r.desde, r.cuerpo, v);
      (o.fillStyle(b, 1),
        o.fillRect(u, c, x, i),
        o.fillStyle(G(b, 16777215, 0.45), 1),
        o.fillRect(u, c, x, 1),
        o.fillStyle(G(b, 0, 0.3), 1),
        o.fillRect(u, c + i - 1, x, 1));
      continue;
    }
    const S = (s.listo[m] ??= n);
    if (n - S < 0.12) {
      (o.fillStyle(16777215, 1), o.fillRect(u, c, f, i));
      continue;
    }
    (o.fillStyle(r.lleno, 1),
      o.fillRect(u, c, f, i),
      o.fillStyle(r.claro, 1),
      o.fillRect(u, c, f, 1),
      o.fillStyle(r.sombra, 1),
      o.fillRect(u, c + i - 1, f, 1));
    const A = Math.floor((((n - S) / 0.9) % 1) * (f + 8)) - 4;
    for (const [x, b] of [
      [0, 1],
      [-1, 0.5],
    ])
      A + x >= 0 && A + x < f && (o.fillStyle(r.luz, b), o.fillRect(u + A + x, c, 1, i - 1));
  }
}
export {
  ALZA_IRA,
  RABIETA_VENTANA,
  cargarBateria,
  cargarDisparando,
  celdasDe,
  curar,
  factorIra,
  furiaDe,
  ganarIra,
  gastaFuria,
  gastarBateria,
  iraVisible,
  pintarIra,
  rabietaLista,
  vaciarIra,
  vivirIra,
};
