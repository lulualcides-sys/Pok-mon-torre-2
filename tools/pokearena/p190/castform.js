/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import { REGLAS } from "../../datos.js";
import * as vfx from "../../vfx.js";
import { rivalesDe } from "../../habilidades.js";
import { marPrimigenio } from "../../nuevos9a.js";
import { CALIDAD } from "../../calidad.js";
import { elipse, corona, linea, punto } from "../../pixeles.js";
const aleatorioEntre = (t, a) => t + Math.random() * (a - t),
  dentroDeElipse = (t, a, o) => ((a.x - t.x) / o) ** 2 + ((a.y - t.y) / (o * 0.6)) ** 2 <= 1,
  PARTICULAS_CLIMA = {
    sol: {
      cada: 0.09,
      part: "llama",
      cols: [16638023, 16347926, 16708551],
      alto: [2, 16],
    },
  };
function radioClima(luchador, def2) {
  return !def2.radioMax || luchador.etapa < (luchador.def.evoluciones?.length ?? 99)
    ? def2
    : (def2._max ??= {
        ...def2,
        radio: def2.radioMax,
      });
}
function climaCastform(luchador, def, extra) {
  if (luchador.ko) return;
  const clima = radioClima(luchador, def),
    escena2 = luchador.escena,
    radio2 = clima.radio;
  if (clima.tipo === "lluvia") {
    (marPrimigenio(luchador, clima, extra),
      !luchador.remoto &&
        clima.cura &&
        (luchador.hp = Math.min(
          luchador.hpMax,
          luchador.hp + clima.cura * REGLAS.vidaGlobal * (luchador.curaMult ?? 1) * extra,
        )));
    return;
  }
  const c = PARTICULAS_CLIMA[clima.tipo];
  if (
    ((luchador.sigCopo = (luchador.sigCopo ?? 0) - extra),
    c && luchador.sigCopo <= 0 && !escena2.sim && !luchador.escondido)
  ) {
    luchador.sigCopo = c.cada;
    const e = Math.random() * Math.PI * 2,
      i = Math.sqrt(Math.random()) * radio2;
    vfx.rafaga(
      escena2,
      c.part,
      luchador.x + Math.cos(e) * i,
      luchador.y + Math.sin(e) * i * 0.6 - aleatorioEntre(...c.alto),
      c.cols[(Math.random() * c.cols.length) | 0],
      1,
    );
  }
  if (
    clima.tipo === "granizo" &&
    (!escena2.sim && !luchador.escondido && granizoCae(luchador, radio2, extra),
    luchador.marcaDesde !== luchador.formaAltDesde &&
      ((luchador.marcaDesde = luchador.formaAltDesde), (luchador.sigMarca = clima.marca)),
    (luchador.sigMarca -= extra),
    clima.marca && luchador.sigMarca <= 0)
  ) {
    luchador.sigMarca = clima.marca;
    for (const rival of rivalesDe(luchador))
      !rival ||
        rival.ko ||
        rival.est.vuelo ||
        rival.salto ||
        !dentroDeElipse(luchador, rival, radio2) ||
        rival.recibir(luchador, {
          silencioso: !0,
          tipo: "ICE",
          cargaEstado: 1,
          slot: "pasiva",
        });
  }
  if (
    (clima.tipo === "sol" &&
      clima.cadencia &&
      !luchador.remoto &&
      !(luchador.est.potencia?.hasta > luchador.t + 0.15) &&
      luchador.ponerEstado("potencia", 0.4, {
        nivel: 0,
        mult: 1,
        vel: 1,
        reduce: 0,
        cadencia: clima.cadencia,
        calor: 1,
        color: 16347926,
      }),
    (luchador.sigClima = (luchador.sigClima ?? 0) - extra),
    !(luchador.sigClima > 0))
  ) {
    luchador.sigClima = clima.cada;
    for (const rival of rivalesDe(luchador))
      !rival ||
        rival.ko ||
        rival.est.vuelo ||
        rival.salto ||
        !dentroDeElipse(luchador, rival, radio2) ||
        (clima.tipo === "sol"
          ? (rival.recibir(luchador, {
              silencioso: !0,
              tipo: "FIRE",
              quema: clima.quema,
              slot: "pasiva",
            }),
            escena2.sim ||
              vfx.rafaga(escena2, "llama", rival.x, rival.y - rival.alto * 0.4, 16486972, 2))
          : clima.tipo === "granizo" &&
            (rival.recibir(luchador, {
              dano: clima.dano,
              tipo: "ICE",
              puro: !0,
              tick: !0,
              ralentiza: {
                f: clima.frena,
                dur: clima.cada * 1.6,
              },
              slot: "pasiva",
            }),
            escena2.sim ||
              vfx.rafaga(escena2, "gota", rival.x, rival.y - rival.alto * 0.7, 14742270, 3)));
  }
}
const TAU = Math.PI * 2,
  PALETA_LLUVIA = [15792639, 12248829, 8246268, 3900150, 1920728, 1981066],
  PALETA_NIEVE = [16777215, 14742270, 12248829, 8246268, 3718648],
  PALETA_SOL = [16776160, 16638023, 16436245, 16486972, 16347926, 12730636],
  PALETA_FUEGO = [15680580, 16347926, 16436245, 4906624, 3718648, 8490232],
  _ = 10,
  O = 8,
  W = 0.45,
  S = 0.12,
  q = [2, 3, 3, 2, 1, 0, 0, 0];
function dibujarGota(graficos, gota) {
  if (gota.t < _) {
    const s = gota.h * (1 - gota.t / _),
      r = Math.round(gota.x - s * W),
      n = Math.round(gota.y - s);
    (punto(graficos, r, n, 14742270),
      punto(graficos, r, n - 1, 9684477),
      punto(graficos, r - 1, n - 2, 6333946),
      punto(graficos, r - 1, n - 3, PALETA_LLUVIA[3], 0.7));
    return;
  }
  const o = Math.min(4, (gota.t - _) | 0);
  (o < 2 &&
    graficos
      .fillStyle(PALETA_LLUVIA[1], 0.8)
      .fillRect(Math.round(gota.x) - 1, Math.round(gota.y), 3, 1),
    punto(graficos, gota.x - 2 - (o >> 1), gota.y - [1, 2, 2, 1, 0][o], PALETA_LLUVIA[1]),
    punto(graficos, gota.x + 2 + (o >> 1), gota.y - [1, 2, 3, 2, 1][o], PALETA_LLUVIA[1]));
}
function dibujarGranizo(graficos, granizo) {
  if (granizo.t < O) {
    const c = granizo.h * (1 - granizo.t / O),
      e = Math.round(granizo.x - c * S),
      i = Math.round(granizo.y - c);
    (punto(graficos, e, i - 3, PALETA_NIEVE[1], 0.35),
      punto(graficos, e, i - 2, PALETA_NIEVE[1], 0.6),
      punto(graficos, e, i, 16777215, 1, 2),
      punto(graficos, e + 1, i + 1, PALETA_NIEVE[3]));
    return;
  }
  const o = Math.min(q.length - 1, (granizo.t - O) | 0),
    s = Math.round(granizo.x + o * 0.4),
    r = Math.round(granizo.y - q[o]),
    n = o < 5 ? 1 : 1 - (o - 4) / 4;
  (punto(graficos, s, r, 16777215, n),
    punto(graficos, s + 1, r, PALETA_NIEVE[2], n),
    o < 2 &&
      (punto(graficos, granizo.x - 2 - o, granizo.y - o, PALETA_NIEVE[1]),
      punto(graficos, granizo.x + 3 + o, granizo.y - 1, PALETA_NIEVE[1])));
}
function ot(t) {
  const escena2 = t.escena;
  let _capaTiempo2 = t._capaTiempo;
  return (
    (_capaTiempo2?.vivo && _capaTiempo2.g.scene) ||
      (_capaTiempo2 = t._capaTiempo =
        {
          l: t,
          vivo: !0,
          m: [],
          acG: 0,
          acH: 0,
          ocio: 0,
          g: escena2.add.graphics().setDepth(1500),
          gd: escena2.add.graphics(),
          update(s) {
            const r = Math.min(4, s * 60),
              n = this.m;
            (this.g.clear(), this.gd.clear(), this.gd.setDepth((t.spr?.depth ?? 1e3) - 0.6));
            let c = 0;
            for (let e = 0; e < n.length; e++) {
              const i = n[e];
              (i.p(i.det ? this.gd : this.g, i), (i.t += r), i.t < i.vida && (n[c++] = i));
            }
            return (
              (n.length = c),
              (this.ocio = c ? 0 : this.ocio + s),
              this.ocio > 1 ? (this.destroy(), !1) : !0
            );
          },
          destroy() {
            this.vivo &&
              ((this.vivo = !1),
              (this.m.length = 0),
              this.g.destroy(),
              this.gd.destroy(),
              t._capaTiempo === this && (t._capaTiempo = null));
          },
        }),
    !escena2.efectos.includes(_capaTiempo2) &&
      !_capaTiempo2.pide &&
      ((_capaTiempo2.pide = !0),
      escena2.programar(0, () => {
        ((_capaTiempo2.pide = !1),
          _capaTiempo2.vivo &&
            !escena2.efectos.includes(_capaTiempo2) &&
            escena2.efectos.push(_capaTiempo2));
      })),
    _capaTiempo2
  );
}
function V(t, a, o, s, r, n) {
  const c = ot(t);
  for (c[s] += r * (CALIDAD.particulas ?? 1) * (a / 80) ** 2 * Math.min(4, o * 60); c[s] >= 1; ) {
    c[s]--;
    const e = Math.random() * TAU,
      i = Math.sqrt(Math.random()) * a,
      f = Math.round(t.x + Math.cos(e) * i),
      d = Math.round(t.y + Math.sin(e) * i * 0.6);
    c.m.push(n(f, d, d < t.y));
  }
}
const lluviaSesgada = (t, a, o) =>
    V(t, a, o, "acG", 0.9, (s, r, n) => ({
      t: 0,
      vida: _ + 5,
      x: s,
      y: r,
      h: aleatorioEntre(40, 70),
      det: n,
      p: dibujarGota,
    })),
  granizoCae = (t, a, o) =>
    V(t, a, o, "acH", 0.55, (s, r, n) => ({
      t: 0,
      vida: O + q.length,
      x: s,
      y: r,
      h: aleatorioEntre(50, 80),
      det: n,
      p: dibujarGranizo,
    })),
  m = (t, a = 0, o = 1) => (t < a ? a : t > o ? o : t),
  I = (t) => 1 - (1 - t) ** 3,
  C = (t) => t ** 3,
  st = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  N = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  g = (t, a = 0) => {
    const o = Math.sin(t * 127.1 + a * 311.7 + 0.5) * 43758.5453;
    return o - Math.floor(o);
  };
function z(t, a, o, s, r, n = 1, c = 1) {
  for (let e = 0; e < 6; e++) {
    const i = (e * Math.PI) / 3,
      f = a + Math.cos(i) * s,
      d = o + Math.sin(i) * s * c;
    if ((linea(t, a, o, f, d, r, n), s < 5)) continue;
    const M = a + Math.cos(i) * s * 0.6,
      u = o + Math.sin(i) * s * 0.6 * c;
    for (const p of [-1, 1])
      linea(
        t,
        M,
        u,
        M + Math.cos(i + p * 0.9) * s * 0.3,
        u + Math.sin(i + p * 0.9) * s * 0.3 * c,
        r,
        n,
      );
  }
}
const U = (t, a, o, s, r = 1) => {
  (punto(t, a, o, s, r),
    punto(t, a - 1, o, s, r),
    punto(t, a + 1, o, s, r),
    punto(t, a, o - 1, s, r),
    punto(t, a, o + 1, s, r));
};
function it(t, a, o, s, r, n) {
  for (let c = 0; c < r; c++) {
    const e = (s - o - c * 0.07) / 0.35;
    if (e <= 0 || e >= 1) continue;
    const i = 3 + 30 * I(e);
    corona(t, a.x, a.gy, i, i * 0.33, 1, n, (1 - e) * 0.9);
  }
}
function rt(t, a, o, s) {
  for (let r = -12; r <= 5; r++) {
    const n =
        r >= -2 ? Math.round(Math.sqrt(Math.max(0, 25 - r * r))) : Math.round(((r + 12) / 10) * 4),
      c = o + Math.round(r < 0 ? r * s : r);
    (t.fillStyle(PALETA_LLUVIA[3], 1).fillRect(a - n, c, 2 * n + 1, 1),
      punto(t, a + n, c, PALETA_LLUVIA[4]),
      punto(t, a - n, c, PALETA_LLUVIA[2]));
  }
  (punto(t, a - 2, o - 2, PALETA_LLUVIA[0]),
    punto(t, a - 2, o - 1, PALETA_LLUVIA[0]),
    punto(t, a - 1, o - 3, PALETA_LLUVIA[1]));
}
function X(t, a, o, s, r, n) {
  const c = o.k;
  if (a <= 0.36) {
    const f = (4 + 26 * (1 - C(m(a / 0.3)))) * c,
      d = f * 0.38,
      M = a > 0.3 ? 1 - (a - 0.3) / 0.06 : 1,
      u = Math.round(22 * c);
    for (let p = 0; p < u; p++) {
      const v = (p / u) * TAU + a * 2,
        b = Math.sin(v),
        x = b >= 0 ? s : r,
        A = Math.round(o.x + Math.cos(v) * f),
        D = Math.round(o.gy + b * d),
        E = Math.round((3 + g(p) * 4 + Math.sin(a * 45 + p * 1.7) * 1.5 + m(a / 0.3) * 4) * c);
      for (let k = 0; k < E; k++)
        punto(x, A, D - k, k < E * 0.35 ? n[5] : k < E * 0.7 ? n[3] : n[1], M);
      punto(x, A, D - E, n[0], M);
    }
  }
  const e = a < 0.3 ? C(m((a - 0.06) / 0.24)) * 1.08 : 1.08 * (1 - I(m((a - 0.3) / 0.2)));
  (t.calcar("fuego", ((a * 30) | 0) & 1 ? n[4] : n[3], e > 0.01 ? 1 : 0, [-0.2, e - 0.08]),
    t.calcar("borde", n[1], e > 0.01 && e < 1.06 ? 1 : 0, [e - 0.08, e]));
  const i = (a - 0.3) / 0.25;
  if (i > 0 && i < 1) {
    for (let f = 0; f < Math.round(10 * c); f++)
      s.fillStyle(f % 3 ? n[1] : n[0], 1 - i).fillRect(
        Math.round(o.x + (g(f) - 0.5) * 16 * c),
        Math.round(o.top + 4 - i * (18 + g(f, 1) * 20) * c),
        1,
        2 + (f % 2),
      );
    for (let f = 0; f < Math.round(10 * c); f++) {
      const d = g(f, 2) * TAU,
        M = (6 + 30 * I(i)) * c;
      punto(s, o.x + Math.cos(d) * M, o.cy + Math.sin(d) * M * 0.7, n[3], 1 - i);
    }
  }
}
const nt = {
  sol: {
    D: 0.55,
    ts: 0.3,
    pinta: (t, a, o, s, r) => X(t, a, o, s, r, PALETA_SOL),
  },
  lluvia: {
    D: 0.66,
    ts: 0.32,
    pinta(t, a, o, s, r, n) {
      if (
        (t.calcar("azul", PALETA_LLUVIA[3], a < 0.12 ? m(a / 0.12) : 0),
        t.ocultar(a >= 0.12 && a < 0.32),
        a >= 0.12 && a < 0.32)
      ) {
        let e,
          i = 1;
        if (a < 0.2) e = o.cy - 8 * I((a - 0.12) / 0.08);
        else {
          const f = (a - 0.2) / 0.12;
          ((e = o.cy - 8 + (o.gy - 4 - (o.cy - 8)) * C(f)), (i = 1 + 0.4 * f));
        }
        rt(s, o.x, Math.round(e), i);
      }
      if (a >= 0.32) {
        const e = m((a - 0.32) / 0.3),
          i = 0.3 * Math.exp(-5 * e) * Math.cos(e * 10);
        (t.escalar(1 - i * 0.8, 1 + i),
          t.calcar("claro", PALETA_LLUVIA[1], 0.7 * (1 - m((a - 0.32) / 0.2))));
      }
      const c = a - 0.32;
      if (c > 0 && c < 0.38)
        for (let e = 0; e < 14; e++) {
          const i = Math.PI + (e / 13) * Math.PI,
            f = 40 + g(e) * 30;
          punto(
            s,
            o.x + Math.cos(i) * f * c,
            o.gy - 3 + Math.sin(i) * f * c * 1.2 + 180 * c * c,
            e % 2 ? PALETA_LLUVIA[1] : PALETA_LLUVIA[2],
            1 - c / 0.38,
          );
        }
      it(n, o, 0.32, a, 3, PALETA_LLUVIA[1]);
      for (let e = 0; e < 3; e++) {
        const i = a - 0.45 - e * 0.06;
        if (i > 0) {
          const f = o.base - 2 + 120 * i * i;
          f < o.gy && punto(s, o.x - 4 + e * 4, f, PALETA_LLUVIA[2]);
        }
      }
    },
  },
  granizo: {
    D: 0.6,
    ts: 0.3,
    pinta(t, a, o, s, r, n) {
      const c = m(a / 0.3);
      if (a < 0.32)
        for (let i = 0; i < 18; i++) {
          const f = 26 + g(i) * 16,
            d = g(i, 1) * TAU;
          for (const [M, u] of [
            [-0.08, 0.35],
            [0, 1],
          ]) {
            const p = m(c + M),
              v = d + C(p) * 4,
              b = f * (1 - C(p)),
              x = Math.round(o.x + Math.cos(v) * b),
              A = Math.round(o.cy + Math.sin(v) * b * 0.75),
              D = Math.sin(v) < 0 ? r : s;
            u < 1
              ? punto(D, x, A, PALETA_NIEVE[2], u)
              : i % 3 === 0
                ? z(D, x, A, 2, PALETA_NIEVE[0])
                : U(D, x, A, i % 2 ? PALETA_NIEVE[0] : PALETA_NIEVE[1]);
          }
        }
      if ((t.calcar("blanco", 16777215, a < 0.3 ? C(c) * 0.9 : 1 - m((a - 0.3) / 0.2)), a > 0.28)) {
        const i = m((a - 0.28) / 0.08),
          f = 1 - m((a - 0.45) / 0.15);
        f > 0 &&
          (z(n, o.x, o.gy + 1, 20 * N(i), PALETA_NIEVE[3], f, 0.4),
          z(n, o.x, o.gy, 20 * N(i), PALETA_NIEVE[0], f, 0.4));
      }
      const e = m((a - 0.3) / 0.3);
      if (a >= 0.3 && e < 1) {
        for (let i = 0; i < 12; i++) {
          const f = (i / 12) * TAU + 0.2,
            d = 6 + 32 * I(e);
          punto(s, o.x + Math.cos(f) * d, o.cy + Math.sin(f) * d * 0.75, PALETA_NIEVE[0], 1 - e);
        }
        if (e < 0.4) {
          const i = 4 + 16 * I(e / 0.4);
          elipse(s, o.x, o.cy, i, i, 16777215, 0.7 * (1 - e / 0.4));
        }
      }
    },
  },
  normal: {
    D: 0.72,
    ts: 0.32,
    pinta(t, a, o, s, r) {
      const n = st(m(a / 0.3)),
        c = 1 - m((a - 0.45) / 0.27);
      if (c > 0)
        for (let f = 0; f < 6; f++) {
          const d = 31 - f,
            M = 0.5 / d;
          for (let u = Math.PI; u <= Math.PI + Math.PI * n; u += M)
            punto(r, o.x + Math.cos(u) * d, o.gy - 2 + Math.sin(u) * d * 1.18, PALETA_FUEGO[f], c);
        }
      if (a > 0.3)
        for (let f = 0; f < 8; f++) {
          const d = Math.PI + g(f) * Math.PI,
            M = (a - 0.3 - g(f, 1) * 0.2) / 0.2;
          M > 0 &&
            M < 1 &&
            U(
              s,
              o.x + Math.cos(d) * 28,
              o.gy - 2 + Math.sin(d) * 28 * 1.18,
              16777215,
              1 - Math.abs(M * 2 - 1),
            );
        }
      const e = a < 0.32 ? 0.6 * m(a / 0.2) : 0.5 * (1 - m((a - 0.32) / 0.25)),
        i = (a * 2.5) % 1;
      for (let f = 0; f < 6; f++) {
        const d = (f / 6 + i) % 1;
        t.calcar(`arco${f}`, PALETA_FUEGO[f], e, [
          d - (d < 0.02 ? 0.2 : 0),
          Math.min(1.2, d + 1 / 6),
        ]);
      }
      t.calcar("blanco", 16777215, a >= 0.32 ? 1 - m((a - 0.32) / 0.1) : 0);
    },
  },
};
function ct(t, a, o, s) {
  const spr2 = t.spr;
  if (o <= 0.01 || !spr2.visible || !spr2.frame) {
    a.setVisible(!1);
    return;
  }
  if (
    (a
      .setTexture(spr2.texture.key, spr2.frame.name)
      .setPosition(spr2.x, spr2.y)
      .setScale(spr2.scaleX, spr2.scaleY)
      .setFlipX(spr2.flipX)
      .setDepth(spr2.depth + 0.2)
      .setAlpha(o)
      .setVisible(!0),
    !s)
  ) {
    a.setCrop();
    return;
  }
  const height2 = spr2.frame.height,
    c = t.manif ?? {},
    e = height2 / 2 + (c.feet ?? 5),
    i = height2 / 2 + (c.head ?? -16),
    f = Math.max(0, Math.round(e - s[1] * (e - i))),
    d = Math.min(height2, Math.round(e - s[0] * (e - i)));
  if (d <= f) {
    a.setVisible(!1);
    return;
  }
  a.setCrop(0, f, spr2.frame.width, d - f);
}
function animarForecast(luchador, formaAnterior, formaNueva) {
  const anim = nt[luchador.def.formasAlt?.[formaNueva]?.clima?.tipo ?? "normal"];
  return luchador.escena.sim || !anim || formaAnterior === formaNueva || !luchador.spr
    ? !1
    : (ejecutarForecast(luchador, anim, {}), !0);
}
const ft = {
  fuego: PALETA_SOL,
  agua: PALETA_LLUVIA,
};
function animarPrimal(luchador, clima) {
  const paleta = ft[clima];
  return luchador.escena.sim || !paleta || !luchador.spr
    ? !1
    : (ejecutarForecast(
        luchador,
        {
          D: 0.55,
          ts: 0.3,
          pinta: (s, r, n, c, e) => X(s, r, n, c, e, paleta),
        },
        {
          cambia: !1,
          lento: 0.42 / 0.3,
          k: Math.max(1, luchador.alto / 30),
        },
      ),
      !0);
}
function ejecutarForecast(luchador, a, { cambia: o = !0, lento: s = 1, k: r = 1 }) {
  const escena2 = luchador.escena;
  luchador._forecast?.destroy();
  const c = escena2.add.graphics(),
    e = escena2.add.graphics(),
    i = escena2.add.graphics().setDepth(6),
    f = {},
    def2 = luchador.def,
    M = (luchador._forecast = {
      l: luchador,
      t: 0,
      vivo: !0,
      cambiado: !1,
      oculto: !1,
      escalado: !1,
      calcar(u, p, v, b) {
        let x = f[u];
        if (!x) {
          if (v <= 0.01) return;
          x = f[u] = escena2.add
            .sprite(0, 0, luchador.spr.texture.key, luchador.spr.frame.name)
            .setOrigin(0.5);
        }
        (x.col !== p && (x.setTintFill(p), (x.col = p)), ct(luchador, x, v, b));
      },
      ocultar(u) {
        u !== this.oculto &&
          ((this.oculto = u), luchador.enHumo || luchador.spr.setAlpha(u ? 0 : 1));
      },
      escalar(u, p) {
        ((this.escalado = !0), luchador.spr.setScale(luchador.escala * u, luchador.escala * p));
      },
      cambiar() {
        this.cambiado ||
          ((this.cambiado = !0),
          o &&
            luchador.def === def2 &&
            (luchador.cambiarForma(luchador.dexActual), escena2.hud?.alEvolucionar?.(luchador)));
      },
      update(u) {
        if (!this.vivo) return !1;
        if (luchador.def !== def2 || luchador.ko) return (this.destroy(), !1);
        this.t += u;
        const p = this.t / s;
        (p >= a.ts && this.cambiar(), c.clear(), e.clear(), i.clear());
        const spr2 = luchador.spr;
        if (
          (c.setDepth(spr2.depth + 1),
          e.setDepth(spr2.depth - 0.5),
          luchador.escondido || luchador.enHumo)
        )
          for (const b in f) f[b].setVisible(!1);
        else {
          const b = {
            x: Math.round(luchador.x),
            gy: Math.round(luchador.y),
            cy: Math.round(luchador.y - luchador.alto * 0.5),
            top: Math.round(luchador.y - luchador.alto),
            base: Math.round(luchador.y - luchador.alto * 0.15),
            k: r,
          };
          a.pinta(this, p, b, c, e, i);
        }
        return p >= a.D ? (this.destroy(), !1) : !0;
      },
      destroy() {
        if (this.vivo) {
          ((this.vivo = !1),
            this.cambiar(),
            this.oculto && ((this.oculto = !1), luchador.enHumo || luchador.spr.setAlpha(1)),
            this.escalado && luchador.spr.setScale(luchador.escala),
            c.destroy(),
            e.destroy(),
            i.destroy());
          for (const u in f) f[u].destroy();
          luchador._forecast === this && (luchador._forecast = null);
        }
      },
    });
  escena2.efectos.push(M);
}
export { animarForecast, animarPrimal, climaCastform, granizoCae, lluviaSesgada };
