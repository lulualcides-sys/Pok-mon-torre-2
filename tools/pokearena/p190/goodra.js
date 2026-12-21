/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import { limitarCampo } from "../../config.js";
import * as vfx from "../../vfx.js";
import * as pixeles from "../../pixeles.js";
import * as marcas from "../../marcas.js";
import { sonar } from "../../sonido.js";
import { rivalesDe, tocaCuerpo, boca } from "../../habilidades.js";
const R = 4861299,
  M = 10980314,
  k = 14272757,
  F = 16777215,
  G = 8833419,
  E = (a) => Math.atan2(a.ay - a.y, a.ax - a.x);
let q = {};
const conAyudaGoodra = (a) => {
    q = a;
  },
  w = {
    baba: [R, M, k],
    lengua: [8591427, 16020150, 16502760],
  };
function j(a, t, o, s, i, n = 1, [e, r, f] = w.baba) {
  (pixeles.elipse(a, t, o, s + 1, i + 1, e, n),
    pixeles.elipse(a, t, o, s, i, r, n),
    pixeles.elipse(a, t - s * 0.2, o - i * 0.3, s * 0.6, i * 0.5, f, n),
    pixeles.punto(a, Math.round(t - s * 0.4), Math.round(o - i * 0.5), F, n, 2));
}
class C {
  constructor(t, o, s, i, n, e) {
    (Object.assign(this, {
      l: t,
      e: t.escena,
      p: o,
      x0: s,
      y0: i,
      x: n,
      y: e,
      t: 0,
      vivo: !0,
    }),
      (this.g = this.e.sim ? null : this.e.add.graphics()));
  }
  update(t) {
    const { l: o, p: s, e: i } = this;
    if (((this.t += t), !this.vivo || o.ko || this.t >= s.dura)) return this.destroy();
    if (this.t > 0.35) {
      const n = (e, r) =>
        !e.ko &&
        !e.est.vuelo &&
        !(e.salto > 8) &&
        Math.hypot(e.x - this.x, (e.y - this.y) * 1.3) < r;
      if (n(o, 18)) return (this.curar(), this.destroy());
      if (rivalesDe(o).some((e) => e && n(e, 12)))
        return (
          vfx.rafaga(i, "gota", this.x, this.y - 2, M, 6),
          sonar("disparoAgua", this.x, {
            tono: 1.8,
            vol: 0.3,
          }),
          this.destroy()
        );
    }
    return (this.pintar(), !0);
  }
  curar() {
    const { l: t, p: o, e: s } = this;
    if (!t.est.enfermo && !s.muerteSubita && t.hp < t.hpMax) {
      const i = t.hpMax * o.cura * (t.mods?.curas ?? 1);
      (t.remoto || (t.hp = Math.min(t.hpMax, t.hp + i)),
        vfx.textoFlotante(s, t.x, t.y - t.alto - 10, `+${Math.max(1, Math.round(i))}`, {
          color: "#86efac",
          tam: 10,
        }));
    }
    (vfx.rafaga(s, "gota", t.x, t.y - t.alto * 0.4, k, 6),
      vfx.rafaga(s, "chispa", t.x, t.y - t.alto * 0.5, 8843180, 5),
      sonar("estado", t.x, {
        tono: 1.3,
        vol: 0.5,
      }));
  }
  pintar() {
    const t = this.g;
    if (!t) return;
    const o = Math.min(1, this.t / 0.35),
      s = this.x0 + (this.x - this.x0) * o,
      i = this.y0 + (this.y - this.y0) * o,
      n = Math.sin(o * Math.PI) * 16;
    if (
      (t.clear(),
      t.setDepth(10 + Math.round(i)),
      this.p.dura - this.t < 1.5 && Math.floor(this.t * 8) % 2)
    )
      return;
    const e = o < 1 ? 0 : Math.sin(this.t * 5) * 0.8;
    (pixeles.elipse(t, s, i + 1, 7, 3, 0, 0.28), j(t, s, i - 3 - n, 6 + e, 4 - e * 0.6));
  }
  destroy() {
    return ((this.vivo = !1), this.g?.destroy(), (this.g = null), !1);
  }
}
function soltarBaba(luchador, t) {
  const baba2 = luchador.forma.baba,
    escena2 = luchador.escena;
  if (!baba2 || (luchador.babaHasta ?? -1) > luchador.t) return;
  ((luchador.babaHasta = luchador.t + 0.35), (luchador.babaN = (luchador.babaN ?? 0) + 1));
  const i = escena2.efectos.filter((l) => l instanceof C && l.l === luchador && l.vivo);
  for (; i.length >= baba2.max; ) i.shift().destroy();
  const n = luchador.babaN * 2.4,
    e = limitarCampo(t.x + Math.cos(n) * 34, t.y + Math.sin(n) * 24),
    r = t.x,
    f = t.y;
  escena2.programar(0, () => {
    luchador.ko || escena2.efectos.push(new C(luchador, baba2, r, f, e.x, e.y));
  });
}
class L {
  constructor(t, o, s, i) {
    (Object.assign(this, {
      l: t,
      e: t.escena,
      h: o,
      extra: s,
      ang: i,
      t: 0,
      largo: 8,
      vuelve: !1,
      cogido: null,
      vivo: !0,
      piel: w[o.lengua ? "lengua" : "baba"],
    }),
      (this.g = this.e.sim ? null : this.e.add.graphics().setDepth(1500)));
  }
  mano() {
    return boca(this.l, this.ang, 8, this.h.anim);
  }
  diana() {
    const { l: t, h: o } = this;
    return {
      x: t.x + Math.cos(this.ang) * o.alcance * 0.7,
      y: t.y + Math.sin(this.ang) * o.alcance * 0.7,
      radio: o.radio + 8,
      queda: 0.1,
    };
  }
  update(t) {
    const { l: o, h: s, e: i } = this;
    if (((this.t += t), !this.vivo || o.ko || (o.est.aturdido && !this.cogido)))
      return this.destroy();
    const n = Math.cos(this.ang),
      e = Math.sin(this.ang);
    if (this.vuelve) {
      const cogido2 = this.cogido;
      if (cogido2 && !cogido2.ko && this.t < (s.raiz ? 0.5 + s.raiz * 0.4 : 0.75)) {
        if (
          ((this.ang = Math.atan2(cogido2.y - o.y, cogido2.x - o.x)),
          (this.largo = Math.hypot(cogido2.x - o.x, cogido2.y - o.y)),
          !s.raiz && this.largo < s.deja + 6)
        )
          return this.destroy();
      } else this.largo -= s.vel * 1.3 * t;
      if (this.largo < 10 || this.t > 1.6) return this.destroy();
    } else {
      const r = o.x + n * this.largo,
        f = o.y + e * this.largo;
      this.largo = Math.min(s.alcance, this.largo + s.vel * t);
      const l = o.x + n * this.largo,
        u = o.y + e * this.largo;
      for (const h of q.paredes(i))
        h.vivo &&
          h.l !== o &&
          h.cruza(r, f, l, u, s.radio) &&
          (h.parar(l, u, s.dano), (this.vuelve = !0));
      if (!this.vuelve)
        for (const rival of rivalesDe(o)) {
          if (!rival || rival.ko || rival.est.vuelo || !tocaCuerpo(rival, l, u, s.radio)) continue;
          const dist = Math.hypot(rival.x - o.x, rival.y - o.y),
            d = s.raiz ? 0 : Math.max(0, dist - s.deja);
          (rival.recibir(o, {
            dano: s.dano,
            tipo: s.tipo,
            empuje: d / 0.55,
            dirX: -n,
            dirY: -e,
            aturde: s.aturde,
            ralentiza: s.raiz
              ? {
                  f: 1,
                  dur: s.raiz,
                }
              : null,
            slot: this.extra.slot,
            surge: this.extra.surge,
            desde: {
              x: o.x,
              y: o.y,
            },
            pesado: !0,
          }) === "golpe" &&
            (s.raiz &&
              vfx.textoFlotante(i, rival.x, rival.y - rival.alto - 20, "ROOTED!", {
                color: "#fbcfe8",
                dur: 900,
                sube: 10,
              }),
            (this.cogido = rival),
            vfx.rafaga(i, "gota", rival.x, rival.y - rival.alto * 0.5, this.piel[1], 9),
            sonar("golpe", rival.x, {
              tono: 0.8,
            })),
            (this.vuelve = !0));
          break;
        }
      this.largo >= s.alcance && (this.vuelve = !0);
    }
    return (this.pintar(), !0);
  }
  pintar() {
    const t = this.g;
    if (!t) return;
    const { l: o, t: s, h: i } = this,
      [n, e, r] = this.piel,
      f = this.mano(),
      l = Math.cos(this.ang),
      u = Math.sin(this.ang),
      h = Math.max(3, Math.ceil(this.largo / 5)),
      c = o.x + l * this.largo,
      d = o.y + u * this.largo,
      g = f.y - (f.alt ?? 0);
    t.clear();
    const x = [];
    for (let y = 0; y <= h; y++) {
      const b = y / h,
        v = Math.sin(b * 9 - s * 26) * 3 * Math.sin(b * Math.PI) * (this.cogido ? 0.4 : 1);
      x.push([
        f.x + (c - f.x) * b - u * v,
        g + (d - 10 - g) * b + l * v,
        (i.lengua ? 2.6 : 3.4) - 1.2 * Math.sin(b * Math.PI),
      ]);
    }
    (pixeles.cinta(t, x, 1.2, n),
      pixeles.cinta(t, x, 0, e),
      pixeles.cinta(
        t,
        x.map(([y, b, v]) => [y, b - v * 0.4, v * 0.3]),
        0,
        r,
      ),
      i.lengua ? j(t, c, d - 10, 5, 4, 1, this.piel) : j(t, c, d - 10, 7, 6),
      pixeles.elipse(t, c, d, 5, 2, 0, 0.25));
  }
  destroy() {
    return ((this.vivo = !1), this.g?.destroy(), (this.g = null), !1);
  }
}
function N(luchador, t, o) {
  const escena2 = luchador.escena,
    i = E(luchador);
  (luchador.animar(t.anim, t.lanzar + 0.3, t.lanzar),
    (luchador.accion = {
      hasta: luchador.t + t.lanzar + 0.22,
      bloquea: !0,
      lento: 0.35,
      angulo: i,
    }),
    escena2.programar(t.lanzar, () => {
      !luchador.ko &&
        !luchador.est.aturdido &&
        (escena2.efectos.push(new L(luchador, t, o, i)),
        sonar("disparoAgua", luchador.x, {
          tono: 0.7,
          vol: 0.7,
        }));
    }));
}
class S {
  constructor(t, o) {
    (Object.assign(this, {
      l: t,
      e: t.escena,
      dur: o,
      t: 0,
      vivo: !0,
      rastro: [],
    }),
      (this.g = this.e.sim ? null : this.e.add.graphics()));
  }
  update(t) {
    const { l: o } = this;
    if (((this.t += t), !this.vivo || o.ko || this.t >= this.dur)) return this.destroy();
    if (!this.g) return !0;
    (o.spr.setVisible(!1), o.sombra.setVisible(!1));
    const s = this.g,
      i = this.t / this.dur,
      n = Math.min(1, i * 5, (1 - i) * 5);
    (this.rastro.unshift([o.x, o.y]),
      (this.rastro.length = Math.min(this.rastro.length, 9)),
      s.clear(),
      s.setDepth(10 + Math.round(o.y)));
    for (let u = this.rastro.length - 1; u > 1; u -= 2)
      pixeles.elipse(s, this.rastro[u][0], this.rastro[u][1], 11 - u, 4 - u * 0.3, M, 0.6);
    const e = 9 + 7 * n,
      r = 4 + 2 * n;
    j(s, o.x, o.y - 1, e, r);
    const f = Math.round(Math.cos(o.angulo) * 5),
      l = Math.round(o.y - r - 1);
    for (const u of [-3, 3])
      (pixeles.elipse(s, o.x + f + u, l, 2, 2, R, 1),
        pixeles.punto(s, Math.round(o.x + f + u), l, G, 1, 1));
    return !0;
  }
  destroy() {
    const { l: t } = this;
    return (
      this.vivo &&
        this.g &&
        (t.ko || (t.spr.setVisible(!0), t.sombra.setVisible(!0)),
        vfx.rafaga(t.escena, "gota", t.x, t.y - 6, M, 7)),
      (this.vivo = !1),
      this.g?.destroy(),
      (this.g = null),
      !1
    );
  }
}
function charcoBaba(luchador, t) {
  const escena2 = luchador.escena;
  (luchador.ponerEstado("invul", t.dur + (t.sobra ?? 0.08)),
    escena2.programar(0, () => {
      luchador.ko || escena2.efectos.push(new S(luchador, t.dur + 0.06));
    }),
    vfx.rafaga(escena2, "gota", luchador.x, luchador.y - luchador.alto * 0.4, M, 9),
    sonar("disparoAgua", luchador.x, {
      tono: 1.4,
      vol: 0.6,
    }));
}
function T(luchador, t, o) {
  const escena2 = luchador.escena,
    def2 = luchador.def,
    n = t.n * t.vuelo;
  luchador.ponerEstado("blindaje", n, {
    reduce: t.blindaje,
  });
  const e = {
    x0: luchador.x,
    y0: luchador.y,
    x1: luchador.x,
    y1: luchador.y,
  };
  let r = -1,
    f = 0,
    l = null;
  const u = () => {
      r++;
      const c = E(luchador),
        d = Math.min(t.dist, Math.hypot(luchador.ax - luchador.x, luchador.ay - luchador.y)),
        g = limitarCampo(luchador.x + Math.cos(c) * d, luchador.y + Math.sin(c) * d);
      (Object.assign(e, {
        x0: luchador.x,
        y0: luchador.y,
        x1: g.x,
        y1: g.y,
      }),
        (luchador.angulo = c),
        l && (l.angulo = c),
        luchador.animar(t.anim, t.vuelo, null),
        sonar("salto", luchador.x, {
          tono: 0.8 + r * 0.08,
        }),
        vfx.rafaga(escena2, "gota", luchador.x, luchador.y, M, 5));
    },
    h = () => {
      const c = r === t.n - 1,
        d = t.radio + (c ? 8 : 0),
        g = luchador.x,
        x = luchador.y;
      (pixeles.onda(escena2, g, x, 8, d, M, {
        dur: 280,
        grosor: 4,
        prof: 11,
      }),
        pixeles.onda(escena2, g, x, 4, d * 0.75, k, {
          dur: 220,
          grosor: 2,
          prof: 11,
        }),
        marcas.aterrizaje(escena2, g, x + 1, d * 0.45, t),
        vfx.rafaga(escena2, "gota", g, x - 4, M, c ? 16 : 10),
        vfx.rafaga(escena2, "gota", g, x - 4, k, 5),
        escena2.sim || escena2.cameras.main.shake(c ? 160 : 90, c ? 0.007 : 0.004),
        sonar("golpeFuerte", g, {
          tono: c ? 0.6 : 0.8,
          vol: 0.8,
        }));
      for (const rival of rivalesDe(luchador)) {
        if (!rival || rival.ko || rival.est.vuelo || !tocaCuerpo(rival, g, x, d)) continue;
        const b = rival.x - g,
          v = rival.y - x,
          O = Math.hypot(b, v) || 1;
        rival.recibir(luchador, {
          desde: {
            x: g,
            y: x,
          },
          dano: t.dano * (c ? t.remate : 1),
          tipo: t.tipo,
          empuje: c ? 70 : 12,
          dirX: b / O,
          dirY: v / O,
          aturde: c ? t.aturde : 0,
          ralentiza: t.ralentiza,
          slot: o.slot,
          surge: o.surge,
          pesado: !0,
        });
      }
    };
  (u(),
    (l = luchador.accion =
      {
        hasta: luchador.t + n + 0.02,
        bloquea: !0,
        imparable: !0,
        lento: 0,
        angulo: luchador.angulo,
        update: (c) => {
          if (luchador.ko || luchador.def !== def2 || r >= t.n) return;
          f += c;
          const d = Math.min(1, (f - r * t.vuelo) / t.vuelo);
          ((luchador.x = e.x0 + (e.x1 - e.x0) * d),
            (luchador.y = e.y0 + (e.y1 - e.y0) * d),
            (luchador.salto = Math.round(Math.sin(d * Math.PI) * t.alto)),
            d >= 1 && ((luchador.salto = 0), r < t.n && h(), r < t.n - 1 ? u() : (r = t.n)));
        },
        fin: () => {
          luchador.salto = 0;
        },
      }));
}
function perfilGoodra(a, t, o) {
  if (t.forma === "brazoBaba") {
    ((a.alcance = t.alcance * 0.9),
      (a.ancho = t.radio + 5),
      (a.retardo = t.lanzar + o / t.vel),
      (a.danoTotal = t.dano + 4));
    return;
  }
  ((a.tipo = "area"),
    (a.alcance = t.dist + t.radio * 0.7),
    (a.ancho = t.radio),
    (a.sigue = 1),
    (a.retardo = t.vuelo),
    (a.danoTotal = t.dano * t.n * 0.75));
}
const FORMAS_GOODRA = {
  brazoBaba: N,
  botes: T,
};
export { FORMAS_GOODRA, charcoBaba, conAyudaGoodra, perfilGoodra, soltarBaba };
