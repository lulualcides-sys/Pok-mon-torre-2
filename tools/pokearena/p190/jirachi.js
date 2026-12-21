/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import { limitarCampo, RADIO } from "../../config.js";
import { REGLAS } from "../../datos.js";
import * as vfx from "../../vfx.js";
import * as pixeles from "../../pixeles.js";
import * as marcas from "../../marcas.js";
import { sonar } from "../../sonido.js";
import { generador } from "../../azar.js";
import { rivalesDe } from "../../habilidades.js";
const DESEOS_COLORES = {
    amarillo: {
      c: 16436245,
      l: 16707722,
      o: 8736014,
      hex: "#fde047",
      nombre: "WISH",
    },
    azul: {
      c: 6333946,
      l: 12573694,
      o: 1981066,
      hex: "#93c5fd",
      nombre: "SHELTER",
    },
    rosa: {
      c: 16020150,
      l: 16502760,
      o: 10295117,
      hex: "#f9a8d4",
      nombre: "SHOOTING STAR",
    },
    dorado: {
      c: 16498468,
      l: 16776171,
      o: 9584654,
      hex: "#fde68a",
      nombre: "MILLENNIUM WISH",
    },
  },
  ht = ["amarillo", "azul", "rosa"],
  nt = 13358561,
  N = 14870768,
  ct = 4674921,
  R = 16638023,
  W = 11817737,
  S = 16777215,
  Z = (o) => Math.atan2(o.ay - o.y, o.ax - o.x),
  _ = (o, a, t, s) => Math.hypot(o.x - a, (o.y - t) / 0.65) < s + RADIO * 0.6;
function objetivoMasCercano(o) {
  let a = null,
    t = 1 / 0;
  for (const rival of rivalesDe(o)) {
    if (!rival || rival.ko) continue;
    const dist = Math.hypot(rival.x - o.ax, rival.y - o.ay);
    dist < t && ((t = dist), (a = rival));
  }
  return a;
}
function Y(o, a, t, s, e) {
  let i = t - o,
    r = s - a,
    dist = Math.hypot(i, r);
  return (
    dist < 2 && ((i = t - e.x), (r = s - e.y), (dist = Math.hypot(i, r) || 1)),
    [i / dist, r / dist]
  );
}
function j(o, a, t, s, e, i, r = 1, c = -Math.PI / 2) {
  const n = [];
  for (let h = 0; h < 10; h++) {
    const d = c + (h * Math.PI) / 5,
      f = h % 2 ? s * 0.45 : s;
    n.push(a + Math.cos(d) * f, t + Math.sin(d) * f);
  }
  (pixeles.poligono(o, n, e, r), i != null && pixeles.contorno(o, n, i, r));
}
class Tanzaku {
  constructor(a, t, s = null) {
    ((this.l = a),
      (this.e = a.escena),
      (this.c = t),
      (this.t = 0),
      (this.vivo = !0),
      (this.dashVisto = null),
      (this.g = this.e.sim ? null : this.e.add.graphics()),
      s
        ? ((this.az = s.az), (this.tiras = [...s.tiras]), (this.espera = s.espera))
        : this.reiniciar());
  }
  ajustar(a) {
    this.c = a;
  }
  reiniciar() {
    ((this.az = generador(385 + 7919 * (this.e.numRonda ?? 1) + 104729 * (this.l.lado ?? 0))),
      (this.tiras = []),
      (this.espera = 0));
    for (let a = 0; a < 22; a++) this.az();
    for (; this.tiras.length < this.c.max; ) this.tiras.push(this.sorteo(!1));
  }
  sorteo(a = !0) {
    const t = this.az(),
      s = this.az();
    return a && this.c.dorada && t < 1 / this.c.dorada
      ? "dorado"
      : ht[Math.min(2, Math.floor(s * 3))];
  }
  guardar() {
    return {
      az: this.az,
      tiras: [...this.tiras],
      espera: this.espera,
    };
  }
  colocar() {
    ((this.c = this.l.forma.tanzaku ?? this.l.def.tanzaku ?? this.c), this.reiniciar());
  }
  get siguiente() {
    return this.tiras[0] ?? null;
  }
  get cuantas() {
    return this.tiras.length;
  }
  gastar(a = !1) {
    !this.tiras.length && a && this.tiras.push(this.sorteo());
    const t = this.tiras.shift() ?? null;
    return (t && this.tiras.length === this.c.max - 1 && (this.espera = 0), t);
  }
  gastarTodas(a = !1) {
    const t = [];
    for (; this.tiras.length; ) t.push(this.tiras.shift());
    return (!t.length && a && t.push(this.sorteo()), (this.espera = 0), t);
  }
  update(a) {
    const t = this.l;
    if (!this.vivo) return;
    ((this.t += a),
      t.ko ||
        (this.tiras.length < this.c.max
          ? ((this.espera += a),
            this.espera >= this.c.recarga &&
              ((this.espera = 0),
              this.tiras.push(this.sorteo()),
              !this.e.sim &&
                t.seVe &&
                (vfx.rafaga(
                  this.e,
                  "estrella",
                  t.x,
                  t.y - t.alto - 6,
                  DESEOS_COLORES[this.siguiente]?.c ?? R,
                  5,
                ),
                sonar("confirmar", t.x, {
                  tono: 1.6,
                  vol: 0.4,
                }))))
          : (this.espera = 0)));
    const dash2 = t.dash;
    (dash2 &&
      dash2 !== this.dashVisto &&
      dash2.def?.polvo &&
      !t.ko &&
      this.e.efectos.push(new dt(t, dash2.def.polvo, dash2)),
      (this.dashVisto = dash2 ?? null),
      this.dibujar());
  }
  dibujar() {
    const { l: a, g: t } = this;
    if (!t || (t.clear(), !a.seVe || a.ko || a.cambiando)) return;
    t.setDepth(a.spr.depth - 1).setAlpha(a.spr.alpha);
    const s = a.y - a.salto - a.alto,
      e = Math.max(5, Math.round(a.alto * 0.32)),
      i = [
        {
          x: 0,
          y: s,
          a: -Math.PI / 2 - 0.14,
        },
        {
          x: -e,
          y: s + 5,
          a: -Math.PI / 2 - 0.62,
        },
        {
          x: e,
          y: s + 5,
          a: -Math.PI / 2 + 0.62,
        },
      ],
      r = this.t,
      c = (n, h, d, f) => {
        const x = f ? 6 : 5,
          l = f ? 17 : 13,
          p = n.a + Math.sin(r * 2.1 + h * 2.3) * 0.2,
          y = Math.cos(p),
          E = Math.sin(p),
          M = -E,
          m = y,
          b = Math.sin(r * 3.4 + h * 1.9) * 2.2,
          z = a.x + n.x + Math.cos(n.a) * 2,
          w = n.y + Math.sin(n.a) * 2,
          A = (T, D, L) => [z + y * T + M * (D + L), w + E * T + m * (D + L)],
          H = l * 0.5,
          O = x / 2,
          q = [
            ...A(0, -O, 0),
            ...A(H, -O, b * 0.4),
            ...A(l, -O, b),
            ...A(l, O, b),
            ...A(H, O, b * 0.4),
            ...A(0, O, 0),
          ].map(Math.round);
        (f &&
          pixeles.elipse(
            t,
            Math.round(z + y * H),
            Math.round(w + E * H),
            7,
            10,
            d.c,
            0.16 + 0.08 * Math.sin(r * 4),
          ),
          pixeles.poligono(t, q, d.c, 1));
        {
          const [T, D] = A(1.5, -O + 1, 0),
            [L, X] = A(1.5, O - 1, 0);
          pixeles.linea(t, Math.round(T), Math.round(D), Math.round(L), Math.round(X), d.o, 0.55);
        }
        pixeles.contorno(t, q, d.o, 1);
        const [g, v] = A(1, -O + 1, 0),
          [I, P] = A(l - 2, -O + 1, b * 0.85);
        pixeles.linea(t, Math.round(g), Math.round(v), Math.round(I), Math.round(P), d.l, 0.9);
        for (const T of f ? [0.36, 0.5, 0.64, 0.78] : [0.42, 0.58, 0.74]) {
          const [D, L] = A(l * T, 0.5, b * T),
            [X, ot] = A(l * T, 0.5 - (x > 5 ? 1.5 : 1), b * T);
          pixeles.linea(
            t,
            Math.round(X),
            Math.round(ot),
            Math.round(D),
            Math.round(L),
            1841431,
            0.8,
          );
        }
        if (
          (pixeles.linea(
            t,
            Math.round(a.x + n.x),
            Math.round(n.y),
            Math.round(z),
            Math.round(w),
            S,
            0.8,
          ),
          pixeles.punto(t, Math.round(z) - 1, Math.round(w) - 1, S, 1, 2),
          f && Math.sin(r * 5) > 0.9)
        ) {
          const [T, D] = A(l + 1, 0, b);
          (t.fillStyle(S, 1),
            t.fillRect(Math.round(T) - 1, Math.round(D), 3, 1),
            t.fillRect(Math.round(T), Math.round(D) - 1, 1, 3));
        }
      };
    for (let length2 = this.tiras.length; length2 < this.c.max; length2++) {
      const h = i[length2],
        d = Math.round(a.x + h.x),
        f = Math.round(h.y),
        x = length2 === this.tiras.length ? this.espera / this.c.recarga : 0;
      if (
        (pixeles.linea(
          t,
          d,
          f,
          d + Math.round(Math.cos(h.a) * 7),
          f + Math.round(Math.sin(h.a) * 7),
          14870768,
          0.6,
        ),
        x > 0)
      ) {
        const l = Math.round(d + Math.cos(h.a) * 9),
          p = Math.round(f + Math.sin(h.a) * 9),
          y = 1 + Math.round(x * 2);
        (t.fillStyle(16710083, 0.35 + 0.5 * x),
          t.fillRect(l - y, p, 2 * y + 1, 1),
          t.fillRect(l, p - y, 1, 2 * y + 1));
      }
    }
    for (let n = this.tiras.length - 1; n >= 0; n--)
      c(i[n], n, DESEOS_COLORES[this.tiras[n]], n === 0);
  }
  destroy() {
    ((this.vivo = !1), this.g?.destroy());
  }
}
class dt {
  constructor(a, t, s) {
    ((this.l = a),
      (this.e = a.escena),
      (this.P = t),
      (this.dash = s),
      (this.def0 = a.def),
      (this.t = 0),
      (this.puntos = []),
      (this.golpes = new Map()),
      (this.ux = a.x),
      (this.uy = a.y),
      (this.anda = 0),
      (this.g = this.e.sim ? null : this.e.add.graphics().setDepth(7)),
      this.soltar(a.x, a.y));
  }
  soltar(a, t) {
    this.puntos.push({
      x: a,
      y: t,
      nace: this.t,
      hasta: this.t + this.P.vida,
      fase: this.puntos.length * 1.3,
    });
  }
  update(a) {
    const { l: t, P: s, e } = this;
    if (((this.t += a), t.def !== this.def0)) return this.destroy();
    if (this.dash && t.dash === this.dash && !t.ko) {
      const i = t.x - this.ux,
        r = t.y - this.uy,
        dist = Math.hypot(i, r),
        n = s.paso ?? 10;
      for (this.anda += dist; this.anda >= n && dist > 0; ) {
        this.anda -= n;
        const h = 1 - this.anda / dist;
        this.soltar(this.ux + i * h, this.uy + r * h);
      }
      ((this.ux = t.x), (this.uy = t.y));
    } else this.dash = null;
    this.puntos = this.puntos.filter((i) => i.hasta > this.t);
    for (const rival of rivalesDe(t))
      !rival ||
        rival.ko ||
        rival.est.vuelo ||
        (this.golpes.get(rival) ?? -9) > this.t - s.cada ||
        (this.puntos.some((r) => _(rival, r.x, r.y, s.ancho * 0.7)) &&
          (this.golpes.set(rival, this.t),
          rival.recibir(t, {
            dano: s.dano,
            tipo: "STEEL",
            ligero: !0,
            tick: !0,
            slot: "esp",
            surge: !1,
          }),
          e.sim || vfx.rafaga(e, "estrella", rival.x, rival.y - 6, R, 2)));
    return (this.pintar(), this.dash !== null || this.puntos.length > 0);
  }
  pintar() {
    const { g: a, P: t } = this;
    a &&
      (a.clear(),
      this.puntos.forEach((s, e) => {
        const i = this.t - s.nace,
          r = (s.hasta - this.t) / t.vida,
          c = Math.round(s.x),
          n = Math.round(s.y),
          h = e % 3 === 0,
          d = i < 0.12 ? 0.6 + (i / 0.12) * 0.7 : i < 0.2 ? 1.3 - ((i - 0.12) / 0.08) * 0.3 : 1,
          f = Math.min(1, r * 2.5),
          x = 0.75 + 0.25 * Math.sin(this.t * 10 + s.fase * 2);
        pixeles.elipse(a, c, n + 1, t.ancho * 0.5, t.ancho * 0.26, 10980346, 0.14 * f);
        const l = (h ? 4.5 : 3) * d * (0.55 + 0.45 * Math.min(1, r * 1.6)),
          p = n - 3 - (h ? 1 : 0),
          y = e % 5 === 2 ? 12573694 : R,
          E = e % 5 === 2 ? 1981066 : W;
        if (
          (l >= 2.5
            ? j(a, c, p, l, y, E, f * x, -Math.PI / 2 + Math.sin(this.t * 2 + s.fase) * 0.35)
            : pixeles.punto(a, c, p, y, f * x, 2),
          pixeles.punto(a, c, p, S, f),
          h)
        ) {
          const m = Math.round(2 + 3 * Math.max(0, Math.sin(this.t * 7 + s.fase)));
          m > 2 &&
            (a.fillStyle(S, f * 0.9),
            a.fillRect(c - m - 3, p, 2 * m + 7, 1),
            a.fillRect(c, p - m - 3, 1, 2 * m + 7));
        }
        const M = (i * 1.2 + s.fase) % 1;
        pixeles.punto(
          a,
          c + Math.round(Math.sin(s.fase * 5) * 4),
          p - 3 - Math.round(M * 10),
          e % 2 ? 16708551 : 12891645,
          f * (1 - M),
        );
      }));
  }
  destroy() {
    return (this.g?.destroy(), !1);
  }
}
function ondaGravedad(luchador, def, extra) {
  const escena2 = luchador.escena,
    e = Z(luchador),
    i = def.carga ?? 0.15,
    r = Math.min(def.alcance, Math.hypot(luchador.ax - luchador.x, luchador.ay - luchador.y)),
    c = limitarCampo(luchador.x + Math.cos(e) * r, luchador.y + Math.sin(e) * r);
  if (
    (luchador.animar(def.anim, i + 0.3, i),
    (luchador.accion = {
      hasta: luchador.t + i + 0.1,
      bloquea: !0,
      lento: 0.5,
      angulo: e,
    }),
    !escena2.sim)
  ) {
    sonar("psiquico", luchador.x, {
      tono: 0.7,
      vol: 0.8,
    });
    const n = escena2.add.graphics().setDepth(1500);
    let h = 0;
    escena2.efectos.push({
      update(d) {
        if (((h += d), n.clear(), h >= i)) return this.destroy();
        const f = h / i;
        return (
          pixeles.corona(
            n,
            c.x,
            c.y,
            def.radio * (1 - f * 0.8),
            def.radio * (1 - f * 0.8) * 0.6,
            1,
            10980346,
            0.7,
          ),
          pixeles.elipse(n, c.x, c.y - 4, 2 + f * 2, 2 + f * 2, 1973067, 0.9),
          pixeles.punto(n, c.x, c.y - 5, R, 0.9),
          !0
        );
      },
      destroy() {
        return (n.destroy(), !1);
      },
    });
  }
  escena2.programar(i, () => {
    luchador.ko ||
      luchador.est.aturdido ||
      (escena2.sim ||
        (pixeles.onda(escena2, c.x, c.y, def.radio, 6, 12891645, {
          dur: 260,
          grosor: 2,
          sy: 0.62,
          prof: 1500,
        }),
        sonar("estallido", c.x, {
          tono: 0.5,
          vol: 0.6,
          normal: "descarga",
        })),
      escena2.efectos.push(new OndaGravedad(luchador, def, extra, c.x, c.y)));
  });
}
class OndaGravedad {
  constructor(a, t, s, e, i) {
    ((this.l = a),
      (this.e = a.escena),
      (this.h = t),
      (this.extra = s),
      (this.x = e),
      (this.y = i),
      (this.def0 = a.def),
      (this.t = 0),
      (this.prox = t.cada),
      (this.fin = !1),
      (this.g = this.e.sim ? null : this.e.add.graphics().setDepth(7)),
      (this.gb = this.e.sim ? null : this.e.add.graphics().setDepth(Math.round(i) + 10)));
  }
  update(a) {
    const { l: t, h: s, e } = this;
    if (((this.t += a), t.def !== this.def0)) return this.destroy();
    for (; this.prox <= this.t && this.prox <= s.dur; ) {
      this.prox += s.cada;
      for (const rival of rivalesDe(t)) {
        if (!rival || rival.ko || rival.est.vuelo || !_(rival, this.x, this.y, s.radio)) continue;
        const r = this.x - rival.x,
          c = this.y - rival.y,
          n = Math.hypot(r, c) || 1,
          h = n < 6 ? 0 : s.tira * Math.min(1, n / (s.radio * 0.6));
        rival.recibir(t, {
          dano: s.dano,
          tipo: s.tipo,
          tick: !0,
          ligero: !0,
          empuje: h,
          dirX: r / n,
          dirY: c / n,
          ralentiza: {
            f: s.frena,
            dur: s.cada + 0.25,
          },
          gravedad: {
            dur: s.cada + 0.25,
            queda: s.dashQueda ?? 0.02,
          },
          surge: !1,
          slot: this.extra.slot,
        }) === "golpe" &&
          this.g &&
          vfx.rafaga(e, "chispa", rival.x, rival.y - rival.alto * 0.5, 12891645, 2);
      }
    }
    if (!this.fin && this.t >= s.dur) {
      if (((this.fin = !0), !e.sim)) {
        for (let i = 0; i < 3; i++)
          pixeles.onda(
            e,
            this.x,
            this.y,
            4 + i * 4,
            s.radio * (0.9 + i * 0.25),
            [16638023, 8490232, 12891645][i],
            {
              dur: 280 + i * 70,
              grosor: 4 - i,
              sy: 0.62,
              prof: 1500,
            },
          );
        (pixeles.onda(e, this.x, this.y - 14, 2, 22, S, {
          dur: 200,
          grosor: 3,
          sy: 1,
          prof: 1501,
        }),
          vfx.rafaga(e, "estrella", this.x, this.y - 14, R, 14),
          vfx.rafaga(e, "chispa", this.x, this.y - 14, 12891645, 10),
          e.cameras.main.shake(120, 0.004),
          sonar("estallido", this.x, {
            tono: 0.7,
            vol: 0.7,
            normal: "descarga",
          }));
      }
      for (const rival of rivalesDe(t)) {
        if (!rival || rival.ko || rival.est.vuelo || !_(rival, this.x, this.y, s.radio * 0.8))
          continue;
        const [r, c] = Y(this.x, this.y, rival.x, rival.y, t);
        rival.recibir(t, {
          dano: s.final,
          tipo: s.tipo,
          empuje: 40,
          dirX: r,
          dirY: c,
          surge: this.extra.surge,
          slot: this.extra.slot,
        });
      }
      return this.destroy();
    }
    return (this.pintar(), !0);
  }
  pintar() {
    const { g: a, gb: t, h: s } = this;
    if (!a) return;
    (a.clear(), t.clear());
    const e = this.t,
      i = Math.round(this.x),
      r = Math.round(this.y),
      c = Math.min(1, e / 0.18),
      n = s.dur - e,
      h = n < 0.25 ? n / 0.25 : 1,
      d = c * (0.35 + 0.65 * h),
      f = r - 8 + Math.round(Math.sin(e * 5)),
      x = Math.max(2, Math.round(7 * d)),
      l = s.radio * 1.15 * (0.6 + 0.4 * c),
      p = 0.72;
    (pixeles.corona(a, i, r, s.radio, s.radio * 0.62, 1, 8141549, 0.3 * d),
      pixeles.elipse(a, i, r, x * 1.4, x * 0.55, 0, 0.3 * d),
      pixeles.elipse(a, i, f, l, l * p, 4988309, 0.16 * d, 1),
      pixeles.elipse(a, i, f, l * 0.55, l * 0.55 * p, 7153881, 0.14 * d),
      pixeles.corona(a, i, f, l, l * p, 1, 10980346, 0.5 * d));
    for (let M = 0; M < 3; M++) {
      const m = 1 - ((e * 1.3 + M / 3) % 1),
        b = x + (l - x) * m;
      pixeles.corona(
        t,
        i,
        f,
        b,
        b * p,
        1,
        M === 1 ? 12891645 : 9133302,
        0.55 * (1 - m * 0.5) * d * Math.min(1, m * 4),
      );
    }
    for (let M = 0; M < 14; M++) {
      const m = 1 - ((e * 1.1 + M * 0.071) % 1),
        b = (M * 0.449 * 6.28) / 2.82 + e * 2.2 + (1 - m) * 2.6,
        z = x + 2 + (l - x) * m,
        w = b - 0.28,
        A = z + 7 * (0.4 + m);
      pixeles.linea(
        t,
        i + Math.cos(b) * z,
        f + Math.sin(b) * z * p,
        i + Math.cos(w) * A,
        f + Math.sin(w) * A * p,
        M % 4 === 0 ? 16708551 : M % 2 ? 12891645 : 10980346,
        (0.25 + 0.65 * (1 - m)) * d,
      );
    }
    for (let M = 0; M < 8; M++) {
      const m = 1 - ((e * 0.8 + M * 0.125) % 1),
        b = M * 2.39 + e * 1.5 + (1 - m) * 3,
        z = x + (s.radio - x) * m,
        w = i + Math.cos(b) * z,
        A = r + Math.sin(b) * z * 0.62 + (f - r) * (1 - m) - Math.sin((1 - m) * Math.PI) * 4;
      pixeles.punto(t, w, A, M % 3 ? 7893356 : 14078929, (0.5 + 0.5 * (1 - m)) * d, M % 2 ? 2 : 1);
    }
    const y = e * 6,
      E = (M) => {
        for (let m = 0; m < 24; m++) {
          const b = y + (m / 24) * Math.PI * 2,
            z = Math.sin(b);
          z > 0 === M &&
            pixeles.punto(
              t,
              i + Math.cos(b) * x * 2.3,
              f + z * x * 0.6,
              m % 4 ? 12891645 : S,
              0.95 * d,
              m % 3 ? 1 : 2,
            );
        }
      };
    (E(!1),
      pixeles.elipse(t, i, f, x + 3, x + 3, 8141549, 0.35 * d),
      pixeles.elipse(t, i, f, x + 1, x + 1, 14538494, d),
      pixeles.elipse(t, i, f, x, x, 985636, d),
      pixeles.elipse(t, i - 1, f - 1, x * 0.45, x * 0.45, 3018853, d),
      pixeles.punto(t, i - Math.round(x * 0.45), f - Math.round(x * 0.45), R, d, 2),
      E(!0));
  }
  destroy() {
    return (this.g?.destroy(), this.gb?.destroy(), !1);
  }
}
function deseo(luchador, deseos, extra) {
  const tanzaku2 = luchador.tanzaku,
    escena2 = luchador.escena,
    i = tanzaku2 ? tanzaku2.gastar(luchador.remoto) : null;
  if (!i)
    return (
      luchador.humano &&
        luchador.avisar(
          "sinTanzaku",
          () =>
            vfx.textoFlotante(escena2, luchador.x, luchador.y - luchador.alto - 6, "NO WISH TAGS", {
              color: "#9aa0b4",
            }),
          0.8,
        ),
      !1
    );
  (luchador.animar(deseos.anim, 0.55, null),
    (luchador.accion = {
      hasta: luchador.t + 0.3,
      bloquea: !0,
      lento: 0.4,
    }),
    xt(luchador, deseos, extra, i));
}
function xt(o, a, t, s) {
  const escena2 = o.escena,
    i = DESEOS_COLORES[s],
    r = s === "dorado";
  (escena2.sim ||
    (vfx.textoFlotante(escena2, o.x, o.y - o.alto - 18, i.nombre, {
      color: i.hex,
      dur: 900,
      sube: 10,
    }),
    vfx.rafaga(escena2, "estrella", o.x, o.y - o.alto * 0.7, i.c, r ? 12 : 7),
    pixeles.onda(escena2, o.x, o.y, 4, 24, i.c, {
      dur: 300,
      grosor: 2,
      sy: 0.6,
      prof: 1500,
    }),
    sonar("confirmar", o.x, {
      tono: r ? 1.5 : 1.2,
      vol: 0.8,
    })),
    (s === "amarillo" || r) && deseoAmarillo(o, a.amarillo),
    (s === "azul" || r) && deseoAzul(o, a.azul),
    (s === "rosa" || r) && deseoRosa(o, a.rosa, t));
}
function deseoAmarillo(luchador, deseo2) {
  const escena2 = luchador.escena;
  if (!escena2.sim) {
    const s = escena2.add.graphics().setDepth(1500);
    let e = 0;
    escena2.efectos.push({
      update(i) {
        if (((e += i), s.clear(), e >= deseo2.espera || luchador.ko)) return this.destroy();
        for (let r = 0; r < 3; r++) {
          const c = e * 3 + r * 2.09,
            n = (e * 0.9 + r / 3) % 1,
            h = luchador.x + Math.cos(c) * 9,
            d = luchador.y - luchador.alto * 0.2 - n * (luchador.alto + 10);
          (s.fillStyle(16707722, 1 - n),
            s.fillRect(Math.round(h) - 1, Math.round(d), 3, 1),
            s.fillRect(Math.round(h), Math.round(d) - 1, 1, 3));
        }
        return !0;
      },
      destroy() {
        return (s.destroy(), !1);
      },
    });
  }
  luchador.programar(deseo2.espera, () => {
    if (
      luchador.ko ||
      (escena2.sim ||
        (vfx.rafaga(
          escena2,
          "estrella",
          luchador.x,
          luchador.y - luchador.alto * 0.5,
          16707722,
          10,
        ),
        pixeles.onda(escena2, luchador.x, luchador.y, 4, 28, 16707722, {
          dur: 320,
          grosor: 2,
          sy: 0.6,
          prof: 1500,
        }),
        sonar("confirmar", luchador.x, {
          tono: 1.7,
          vol: 0.7,
        })),
      luchador.remoto)
    )
      return;
    const s = luchador.hp;
    ((luchador.hp = Math.min(luchador.hpMax, luchador.hp + luchador.hpMax * deseo2.cura)),
      vfx.textoFlotante(
        escena2,
        luchador.x,
        luchador.y - luchador.alto - 4,
        `+${Math.max(1, Math.round(luchador.hp - s))}`,
        {
          color: "#86efac",
          tam: 10,
        },
      ));
  });
}
function deseoAzul(luchador, deseo2) {
  const escena2 = luchador.escena,
    s = luchador.est.escudo ? (luchador.escudo ?? 0) : 0;
  if (
    (luchador.ponerEstado("escudo", deseo2.dur),
    (luchador.escudo = Math.max(s, deseo2.absorbe * REGLAS.vidaGlobal)),
    !escena2.sim)
  ) {
    sonar("escudo", luchador.x);
    for (let e = 0; e < 2; e++)
      pixeles.onda(escena2, luchador.x, luchador.y, 6, 20 + e * 6, e ? 12573694 : 6333946, {
        dur: 260 + e * 80,
        grosor: 2,
        sy: 0.6,
        prof: 1500,
      });
    vfx.rafaga(escena2, "estrella", luchador.x, luchador.y - luchador.alto * 0.5, 9684477, 8);
  }
}
class EstrellaDeseo {
  constructor(a, t, s, e, i) {
    ((this.l = a),
      (this.e = a.escena),
      (this.R = t),
      (this.extra = s),
      (this.x = e),
      (this.y = i),
      (this.t = 0),
      (this.def0 = a.def),
      (this.cayo = !1),
      (this.g = this.e.sim ? null : this.e.add.graphics().setDepth(1500)));
  }
  diana() {
    return {
      x: this.x,
      y: this.y,
      radio: this.R.radio,
      queda: Math.max(0, this.R.aviso - this.t),
    };
  }
  update(a) {
    const { l: t, R: s, e, g: i } = this;
    if (((this.t += a), t.ko || t.def !== this.def0)) return this.destroy();
    if (!this.cayo && this.t >= s.aviso) {
      ((this.cayo = !0),
        e.sim ||
          (vfx.rafaga(e, "estrella", this.x, this.y - 6, 16502760, 10),
          vfx.rafaga(e, "chispa", this.x, this.y - 4, 16020150, 8),
          pixeles.onda(e, this.x, this.y, 4, s.radio * 1.1, 16361684, {
            dur: 280,
            grosor: 3,
            sy: 0.62,
            prof: 1500,
          }),
          e.cameras.main.shake(100, 0.004),
          sonar("golpeFuerte", this.x, {
            tono: 1.3,
            vol: 0.8,
          })));
      for (const rival of rivalesDe(t)) {
        if (!rival || rival.ko || rival.est.vuelo || !_(rival, this.x, this.y, s.radio)) continue;
        const [c, n] = Y(this.x, this.y, rival.x, rival.y, t);
        rival.recibir(t, {
          dano: s.dano,
          tipo: "PSYCHIC",
          aturde: s.aturde,
          empuje: 30,
          dirX: c,
          dirY: n,
          surge: this.extra.surge,
          slot: this.extra.slot,
          pesado: !0,
        });
      }
    }
    if (i) {
      if ((i.clear(), this.cayo)) return this.t > s.aviso + 0.05 ? this.destroy() : !0;
      const r = this.t / s.aviso,
        c = Math.round(this.x),
        n = Math.round(this.y),
        h = 1 + Math.sin(this.t * 22) * 0.06;
      (pixeles.corona(i, c, n, s.radio * h, s.radio * 0.6 * h, 2, 16020150, 0.6 + 0.3 * r),
        pixeles.elipse(i, c, n, s.radio * 0.8 * r, s.radio * 0.8 * r * 0.6, 16361684, 0.18, 1));
      const d = Math.max(0, (this.t - (s.aviso - 0.28)) / 0.28);
      if (d > 0) {
        const f = c + (1 - d) * 70,
          x = n - (1 - d) * 190;
        for (let l = 4; l >= 1; l--) {
          const p = Math.max(0, d - l * 0.06);
          j(i, c + (1 - p) * 70, n - (1 - p) * 190, 3 - l * 0.4, 16361684, null, 0.5 - l * 0.1);
        }
        (j(i, f, x, 6, 16502760, 12458077, 1, this.t * 6), pixeles.punto(i, f, x, S));
      }
    }
    return !0;
  }
  destroy() {
    return (this.g?.destroy(), !1);
  }
}
function deseoRosa(o, a, t) {
  const s = objetivoMasCercano(o),
    e = s ? s.x : o.ax,
    i = s ? s.y : o.ay,
    r = limitarCampo(e, i);
  o.escena.efectos.push(new EstrellaDeseo(o, a, t, r.x, r.y));
}
const Q = 0.35,
  B = 0.28;
function tt(o, a, t, s, e, i, r, c) {
  if (s < 0 || s > c) return;
  const n = s / c,
    h = 1 - n,
    d = e * (0.6 + 0.6 * Math.sqrt(n)),
    f = -Math.PI / 2 + n * 0.6;
  (pixeles.elipse(o, a, t, d * 1.4, d * 0.8, r, 0.45 * h),
    j(o, a, t - 2, d, i, null, h, f),
    j(o, a, t - 2, d * 0.5, S, null, h, f));
}
function st(o, a, t, s, e) {
  ((a = Math.round(a)),
    (t = Math.round(t)),
    o.fillStyle(s, e),
    o.fillRect(a - 1, t, 3, 1),
    o.fillRect(a, t - 1, 1, 3));
}
function at(o, a, t, s, e, i, r, c, n, h = 3) {
  const d = Math.max(1, Math.floor(Math.hypot(s - a, e - t) / h)),
    f = Math.floor(d * i),
    x = Math.floor(r * 20);
  for (let l = 1; l < f; l++) {
    const p = (l + x) % 3 === 0;
    pixeles.punto(o, a + ((s - a) * l) / d, t + ((e - t) * l) / d, p ? S : c, p ? n : n * 0.7);
  }
}
function J(o, a, t, s, e, i, r, c = 50, n = 200) {
  if (s <= 0) return;
  s = Math.min(1, s);
  const h = (l) => {
    const p = l * l;
    return [a + c * (1 - p), t - n * (1 - p)];
  };
  for (let l = 10; l >= 1; l--) {
    const p = s - l * 0.04;
    if (p <= 0) continue;
    const [y, E] = h(p),
      M = Math.max(1, Math.round(e * 0.7 - l * 0.35));
    (o.fillStyle(l < 3 ? S : l < 6 ? i : r, 1 - l / 11),
      o.fillRect(Math.round(y - M / 2), Math.round(E - M / 2), M, M));
  }
  const [d, f] = h(s),
    x = -Math.PI / 2 + s * 6;
  (pixeles.elipse(o, d, f, e + 3, e + 3, i, 0.25),
    j(o, d, f, e, i, null, 1, x),
    j(o, d, f, e * 0.5, S, null, 1, x));
}
class mt {
  constructor(a) {
    ((this.l = a),
      (this.e = a.escena),
      (this.t = 0),
      (this.dur = 0.55),
      (this.x = a.x),
      (this.y = a.y - a.salto - a.alto - 4),
      (this.g = this.e.sim ? null : this.e.add.graphics().setDepth(1600)));
  }
  pos(a) {
    const t = Math.min(1, a / this.dur),
      s = 1 - (1 - t) ** 2;
    return [this.x + Math.sin(a * 14) * 2 * (1 - t), this.y - 130 * s];
  }
  update(a) {
    const { e: t, g: s } = this;
    if (((this.t += a), this.t >= this.dur)) {
      if (!t.sim) {
        const [n, h] = this.pos(this.dur);
        vfx.rafaga(t, "estrella", n, h, R, 4);
      }
      return this.destroy();
    }
    if (!s) return !0;
    s.clear();
    const e = this.t;
    for (let n = 6; n >= 1; n--) {
      const h = e - n * 0.03;
      if (h < 0) continue;
      const [d, f] = this.pos(h);
      pixeles.punto(s, d, f, n < 3 ? 16708551 : R, 0.8 * (1 - n / 7));
    }
    const [i, r] = this.pos(e),
      c = 1 + 0.3 * Math.sin(e * 40);
    return (
      pixeles.elipse(s, i, r, 4 * c, 4 * c, R, 0.3),
      j(s, i, r, 3 * c, R, null),
      pixeles.punto(s, i, r, S),
      !0
    );
  }
  destroy() {
    return (this.g?.destroy(), !1);
  }
}
class bt {
  constructor(a, t, s, e, i) {
    ((this.l = a),
      (this.e = a.escena),
      (this.h = t),
      (this.extra = s),
      (this.r = e),
      (this.def0 = a.def),
      (this.t = 0));
    const r = e ?? {
      x: a.ax,
      y: a.ay,
    };
    ((this.x = r.x),
      (this.y = r.y),
      (this.fijo = !1),
      (this.haces = []),
      (this.cols = i),
      (this.nHaces = i.length),
      (this.cayo = !1),
      (this.rayoT = null),
      (this.rayoPego = !1),
      (this.fin = t.espera + 0.9 + this.nHaces * 0.12),
      (this.g = this.e.sim ? null : this.e.add.graphics().setDepth(7)),
      (this.gc = this.e.sim ? null : this.e.add.graphics().setDepth(1600)));
  }
  diana() {
    return {
      x: this.x,
      y: this.y,
      radio: this.h.radio,
      queda: Math.max(0, this.h.espera - this.t),
    };
  }
  fijar() {
    const { h: a, e: t } = this;
    this.fijo = !0;
    const s = generador((Math.round(this.x) * 73856093) ^ (Math.round(this.y) * 19349663) ^ 385),
      nHaces2 = this.nHaces,
      i = s() * Math.PI * 2;
    for (let r = 0; r < nHaces2; r++) {
      const c = i + (r * Math.PI * 2) / nHaces2 + (s() - 0.5) * 0.5,
        n = a.radio * 0.95 + s() * 12,
        h = limitarCampo(this.x + Math.cos(c) * n, this.y + Math.sin(c) * n * 0.7);
      this.haces.push({
        x: h.x,
        y: h.y,
        cae: a.espera + 0.1 + r * 0.12,
        cayo: !1,
        t0: 0,
        col: DESEOS_COLORES[this.cols[r]] ?? DESEOS_COLORES.dorado,
      });
    }
    t.sim ||
      (sonar("confirmar", this.x, {
        tono: 0.8,
        vol: 0.9,
      }),
      vfx.rafaga(t, "estrella", this.x, this.y - 4, R, 8));
  }
  golpe(a, t, s, e, i, r = DESEOS_COLORES.dorado) {
    const { l: c, h: n, e: h } = this;
    h.sim ||
      (pixeles.onda(h, a, t, 4, s * (i ? 1.2 : 1.3), i ? 16639626 : r.c, {
        dur: i ? 420 : 300,
        grosor: i ? 4 : 2,
        sy: 0.62,
        prof: 1500,
      }),
      vfx.rafaga(h, "estrella", a, t - 8, i ? R : r.c, i ? 12 : 6),
      vfx.rafaga(h, "chispa", a, t - 6, i ? N : r.l, i ? 10 : 4),
      i && vfx.rafaga(h, "polvo", a, t, 13358561, 8),
      marcas.sagrado(h, a, t, s * (i ? 0.7 : 0.6)),
      sonar(i ? "descarga" : "golpe", a, {
        tono: i ? 0.55 : 1,
        vol: i ? 1.2 : 0.7,
      }),
      i ? h.cameras.main.shake(260, 0.012) : h.cameras.main.shake(80, 0.003));
    for (const rival of rivalesDe(c)) {
      if (!rival || rival.ko || rival.est.vuelo || !_(rival, a, t, s)) continue;
      const [f, x] = Y(a, t, rival.x, rival.y, c);
      rival.recibir(c, {
        dano: e,
        tipo: "STEEL",
        empuje: i ? 55 : 25,
        dirX: f,
        dirY: x,
        aturde: i ? n.aturde : void 0,
        surge: !1,
        slot: "e",
        pesado: i,
      });
    }
  }
  update(a) {
    const { l: t, h: s, e } = this;
    if (((this.t += a), t.ko || t.def !== this.def0)) return this.destroy();
    if (!this.fijo) {
      if (this.t >= s.mira) this.fijar();
      else if (this.r && !this.r.ko) {
        const r = this.r.x - this.x,
          c = this.r.y - this.y,
          dist = Math.hypot(r, c),
          h = Math.min(dist, (s.sigue ?? 300) * a);
        dist > 0.01 && ((this.x += (r / dist) * h), (this.y += (c / dist) * h));
      }
    }
    const i = limitarCampo(this.x, this.y);
    ((this.x = i.x),
      (this.y = i.y),
      s.rayo &&
        this.rayoT === null &&
        this.t >= s.espera - s.rayo.antes &&
        ((this.rayoT = this.t),
        e.sim ||
          sonar("haz", this.x, {
            tono: 1.4,
            vol: 0.7,
            normal: "rayo",
          })),
      this.rayoT !== null &&
        !this.rayoPego &&
        this.t >= this.rayoT + s.rayo.viaje &&
        ((this.rayoPego = !0), this.golpe(this.x, this.y, s.radio * 0.7, s.rayo.dano, !1)),
      !this.cayo &&
        this.t >= s.espera &&
        ((this.cayo = !0), this.golpe(this.x, this.y, s.radio, s.dano, !0)));
    for (const hac of this.haces)
      !hac.cayo &&
        this.t >= hac.cae &&
        ((hac.cayo = !0),
        (hac.t0 = this.t),
        this.golpe(hac.x, hac.y, s.haz.radio, s.haz.dano, !1, hac.col));
    return this.t >= this.fin ? this.destroy() : (this.pintar(), !0);
  }
  pintar() {
    const { g: a, gc: t, h: s } = this;
    if (!a) return;
    (a.clear(), t.clear());
    const e = this.t,
      radio2 = s.radio,
      r = Math.round(this.x),
      c = Math.round(this.y),
      n = Math.PI * 2;
    if (!this.cayo) {
      const h = s.espera - e,
        d = this.fijo && h < 0.14 ? 1 - ((0.14 - h) / 0.14) * 0.85 : 1;
      for (let p = 0; p < 40; p++) {
        const y = (p / 40) * n + e * 0.6;
        pixeles.punto(
          a,
          r + Math.cos(y) * radio2 * d,
          c + Math.sin(y) * radio2 * 0.62 * d,
          R,
          this.fijo ? 0.8 : 0.5,
        );
      }
      const f = [];
      for (let p = 0; p < 5; p++) {
        const y = -Math.PI / 2 + (p * n) / 5;
        f.push([r + Math.cos(y) * radio2 * 0.82 * d, c + Math.sin(y) * radio2 * 0.82 * 0.62 * d]);
      }
      if (!this.fijo) f.forEach(([p, y], E) => st(a, p, y, R, 0.35 + 0.25 * Math.sin(e * 8 + E)));
      else {
        const p = ((e - s.mira) / Math.max(0.1, s.espera - s.mira)) * 0.4,
          y = [0, 2, 4, 1, 3, 0],
          E = Math.max(0, Math.min(1, (p - 0.22) / 0.14)) * 5;
        for (let M = 0; M < 5; M++) {
          const m = Math.min(1, E - M);
          if (m <= 0) break;
          const [b, z] = f[y[M]],
            [w, A] = f[y[M + 1]];
          at(a, b, z, w, A, m, e, 16708551, 0.9);
        }
        f.forEach(([M, m], b) => {
          if (p < b * 0.045) return;
          const z = 1 + 0.4 * Math.sin(e * 25 + b);
          (j(a, M, m, 4 * z, R, null), j(a, M, m, 2 * z, S, null));
        });
      }
      const x = 1 + 0.2 * Math.sin(e * 10),
        l = this.fijo ? 1 : 0.6;
      (j(a, r, c, 5 * x, R, null, l), pixeles.punto(a, r, c, S, l));
    }
    for (const hac of this.haces)
      if (!hac.cayo) {
        const d = 1 + 0.3 * Math.sin(e * 18 + hac.x);
        (this.cayo || at(a, r, c, hac.x, hac.y, 1, e, hac.col.l, 0.55, 4),
          j(a, hac.x, hac.y, 4 * d, hac.col.c, null),
          j(a, hac.x, hac.y, 2 * d, S, null, 0.9));
      }
    if (
      (this.rayoT !== null &&
        e < this.rayoT + s.rayo.viaje &&
        J(t, this.x, this.y, (e - this.rayoT) / s.rayo.viaje, 5, R, 16486972),
      !this.cayo && e >= s.espera - Q)
    ) {
      const h = (e - (s.espera - Q)) / Q,
        d = 4 + 18 * h * h;
      (pixeles.elipse(a, r, c, d, d * 0.55, 725024, 0.2 + 0.35 * h),
        J(t, this.x, this.y, h, 10, R, 16486972, 60, 220));
    }
    if (this.cayo) {
      const h = e - s.espera;
      tt(t, r, c, h, radio2 * 0.5, R, 16708551, 0.4);
      const d = generador(385);
      for (let x = 0; x < 16; x++) {
        const l = (d() - 0.5) * radio2 * 0.9,
          p = 60 + d() * 120,
          y = d() * 0.3,
          E = (h - y) / 0.5;
        E >= 0 && E <= 1 && st(t, r + l * (1 - E * 0.3), c - p * (h - y), x % 3 ? R : S, 1 - E);
      }
      const f = h / 0.8;
      if (f < 1)
        for (let x = 0; x < 10; x++) {
          const l = (x / 10) * n + h * 1.5,
            p = radio2 * (0.5 + f * 0.9);
          j(t, r + Math.cos(l) * p, c + Math.sin(l) * p * 0.62, 3 * (1 - f) + 1.5, R, null, 1 - f);
        }
    }
    for (const hac of this.haces)
      hac.cayo
        ? tt(t, hac.x, hac.y, e - hac.t0, s.haz.radio * 0.45, hac.col.c, hac.col.l, 0.3)
        : e >= hac.cae - B &&
          J(t, hac.x, hac.y, (e - (hac.cae - B)) / B, 4, hac.col.c, hac.col.l, 25, 160);
  }
  destroy() {
    return (this.g?.destroy(), this.gc?.destroy(), !1);
  }
}
function doomDesire(luchador, def, extra) {
  const escena2 = luchador.escena,
    e = objetivoMasCercano(luchador),
    tanzaku2 = luchador.tanzaku,
    c = (tanzaku2 ? tanzaku2.gastarTodas(luchador.remoto) : []).flatMap((n) =>
      n === "dorado" ? [n, n] : [n],
    );
  (luchador.animar(def.anim, 0.6, null),
    (luchador.accion = {
      hasta: luchador.t + 0.35,
      bloquea: !0,
      lento: 0.3,
      angulo: Z(luchador),
    }),
    escena2.sim ||
      (sonar("psiquico", luchador.x, {
        tono: 0.5,
        vol: 1.1,
      }),
      vfx.rafaga(escena2, "estrella", luchador.x, luchador.y - luchador.alto * 0.6, R, 6),
      escena2.efectos.push(new mt(luchador)),
      c.length &&
        vfx.textoFlotante(
          escena2,
          luchador.x,
          luchador.y - luchador.alto - 18,
          `STARS +${c.length}`,
          {
            color: "#fde68a",
            dur: 900,
            sube: 10,
          },
        )),
    escena2.efectos.push(new bt(luchador, def, extra, e, c)));
}
const DESVIOS_DOOM = [-0.55, 0.35, -0.15, 0.7, 0.05, -0.85, 0.5];
class DoomDesire {
  constructor(a, t, s, e, i, r = !1, c = null, n = !1, h = !1) {
    ((this.l = a),
      (this.e = a.escena),
      (this.ang = t),
      (this.final = s),
      (this.lanzar = e),
      (this.alcance = i),
      (this.cola = r),
      (this.pal = c ?? {
        c: N,
        m: nt,
        o: ct,
        b: S,
      }),
      (this.angI = n ? Math.atan2(Math.sin(t) - 1.4, Math.cos(t)) : t),
      (this.sube = n),
      (this.rayos = h),
      (this.t = 0),
      (this.dur = s ? 0.34 : 0.22),
      (this.def0 = a.def),
      (this.pego = !1),
      (this.g = this.e.add.graphics().setDepth(1500)));
  }
  update(a) {
    const { l: t, e: s, g: e, ang: i, final: r } = this;
    if (
      ((this.t += a),
      t.ko ||
        t.def !== this.def0 ||
        (!this.pego && t.est.aturdido) ||
        this.t > this.lanzar + this.dur)
    )
      return this.destroy();
    const c = Math.cos(i),
      n = Math.sin(i),
      h = -n,
      d = c,
      f = t.x + c * 4,
      x = t.y - t.salto - t.alto * 0.7 + n * 2;
    e.clear();
    const l = this.t < this.lanzar,
      p = l ? this.t / this.lanzar : 1,
      y = l ? 0 : (this.t - this.lanzar) / this.dur;
    if (!l && !this.pego) {
      this.pego = !0;
      const rival2 = t.rival,
        v =
          rival2 &&
          !rival2.ko &&
          Math.hypot(rival2.x - t.x, rival2.y - t.y) < this.alcance + RADIO + 10;
      ((this.ix = v ? rival2.x - c * 5 : f + c * this.alcance * 0.6),
        (this.iy =
          (v ? rival2.y - rival2.salto - rival2.alto * 0.5 - n * 3 : x + n * this.alcance * 0.4) -
          (this.sube ? 2 : 0)));
      const I = this.ix,
        P = this.iy;
      r &&
        !this.cola &&
        (pixeles.onda(s, I, P, 4, 30, this.pal.c, {
          dur: 300,
          grosor: 3,
          sy: 0.7,
          prof: 1500,
        }),
        vfx.rafaga(s, "estrella", I, P, R, 6));
    }
    if (l && this.cola) return !0;
    if (l) {
      for (let g = 0; g < 4; g++) {
        const v = i + g * (Math.PI / 2) + p * 2.2,
          I = 20 * (1 - p) + 3;
        pixeles.punto(
          e,
          f + Math.cos(v) * I,
          x + Math.sin(v) * I * 0.8,
          g % 2 ? S : N,
          0.4 + 0.6 * p,
          2,
        );
      }
      return !0;
    }
    const E = (1 - y) * 0.85;
    if (!this.cola)
      for (let g = -1; g <= 1; g++) {
        const v = g * 6,
          I = f - c * (8 + Math.abs(g) * 3) + h * v,
          P = x - n * (8 + Math.abs(g) * 3) + d * v + 4,
          T = (g ? 10 : 16) * (1 - y * 0.5);
        pixeles.linea(e, I, P, I - c * T, P - n * T, g ? N : S, E);
      }
    const M = this.ix,
      m = this.iy,
      pal2 = this.pal,
      angI2 = this.angI,
      w = 6 + y * this.alcance * (r ? 0.55 : 0.4),
      A = r ? 1.1 : 0.85;
    for (let g = -10; g <= 10; g++) {
      const v = angI2 + (g / 10) * A,
        I = 1 - Math.abs(g) / 11;
      pixeles.punto(
        e,
        M + Math.cos(v) * w,
        m + Math.sin(v) * w * 0.75,
        I > 0.5 ? pal2.b : pal2.c,
        (1 - y) * (0.4 + 0.6 * I),
        I > 0.6 && y < 0.5 ? 2 : 1,
      );
    }
    const H = r ? 7 : 4;
    for (let g = 0; g < H; g++) {
      const v = angI2 + DESVIOS_DOOM[g] * 1.4,
        I = y * (14 + (g % 3) * 6) * (r ? 1.4 : 1),
        P = M + Math.cos(v) * I,
        T = m + Math.sin(v) * I * 0.8 + y * y * 8,
        D = (g % 2 ? 3.5 : 5) * (1 - y * 0.4),
        L = [
          P + Math.cos(v) * D,
          T + Math.sin(v) * D,
          P - Math.sin(v) * D * 0.35,
          T + Math.cos(v) * D * 0.35,
          P - Math.cos(v) * D,
          T - Math.sin(v) * D,
          P + Math.sin(v) * D * 0.35,
          T - Math.cos(v) * D * 0.35,
        ];
      (pixeles.poligono(e, L, g % 2 ? pal2.b : pal2.m, 1 - y),
        pixeles.contorno(e, L, pal2.o, (1 - y) * 0.9));
    }
    const O = y < 0.25 ? y / 0.25 : 1 - (y - 0.25) / 0.75,
      q = (r ? 13 : 9) * (this.sube ? 1.22 : 1) * (0.4 + 0.6 * O);
    if (r && !this.cola) {
      const g = 20 * (0.5 + 0.5 * Math.min(1, y * 5));
      j(e, M, m, g, R, W, Math.min(1, 1.6 * (1 - y)), -Math.PI / 2 + y * 0.5);
    }
    if (q > 2) {
      const g = [];
      for (let v = 0; v < 8; v++) {
        const I = angI2 + Math.PI / 4 + (v * Math.PI) / 4,
          P = v % 2 ? q * 0.28 : q;
        g.push(M + Math.cos(I) * P, m + Math.sin(I) * P);
      }
      (pixeles.poligono(e, g, pal2.c, 1 - y * 0.6),
        pixeles.contorno(e, g, pal2.o, 1 - y * 0.6),
        pixeles.elipse(e, M, m, q * 0.3, q * 0.3, pal2.b, 1 - y * 0.4));
    }
    if (this.rayos && y < 0.75)
      for (let g = 0; g < 4; g++) {
        const v = angI2 + Math.PI / 4 + (g * Math.PI) / 2 + (g % 2 ? 0.2 : -0.2),
          I = q * 0.5,
          P = q * 0.6 + 6 + y * 14;
        vfx.rayoQuebrado(
          e,
          Math.round(M + Math.cos(v) * I),
          Math.round(m + Math.sin(v) * I * 0.8),
          Math.round(M + Math.cos(v) * P),
          Math.round(m + Math.sin(v) * P * 0.8),
          {
            color: pal2.m,
            nucleo: pal2.b,
            nucleoRama: pal2.c,
            grosor: 2,
            ramas: 0,
            desv: 3,
            paso: 4,
          },
        );
      }
    return !0;
  }
  destroy() {
    return (this.g?.destroy(), !1);
  }
}
function cabezazoAcero(o, a, t, s, e, i = {}) {
  const escena2 = o.escena;
  if (escena2.sim) return;
  const c = i.cabezazo === "mini",
    n = i.cabezazo === "cola" || c,
    h = vfx.FX_ATAQUE[i.aspecto] ? vfx.PALETAS_VFX[i.aspecto] : null;
  escena2.efectos.push(
    new DoomDesire(
      o,
      a,
      t && !c,
      s,
      e,
      n,
      h && {
        b: h[0],
        c: h[1],
        m: h[2],
        o: h[4],
      },
    ),
  );
}
const MAPA_CLANG = {
  fuego: {
    c: 16765286,
    m: 16747034,
    o: 8138002,
    b: 16775116,
  },
};
function clangGolpe(o, a, t) {
  const escena2 = o.escena;
  if (escena2.sim) return;
  const e = t.clang === !0 ? vfx.paletaDe(t) : t.clang,
    i = vfx.PALETAS_VFX[e],
    r =
      MAPA_CLANG[e] ??
      (i
        ? {
            b: i[0],
            c: i[1],
            m: i[2],
            o: i[4],
          }
        : null);
  escena2.efectos.push(
    new DoomDesire(o, a, !0, 0, t.alcance, !0, r, !!t.clangSube, !!t.clangRayos),
  );
}
function perfilJirachi(perfil, def, dist) {
  switch (def.forma) {
    case "ondaGravedad":
      ((perfil.alcance = def.alcance + def.radio * 0.6),
        (perfil.ancho = def.radio),
        (perfil.retardo = (def.carga ?? 0.15) + 0.05));
      break;
    case "deseo":
      perfil.tipo = "buff";
      break;
    case "doomDesire":
      ((perfil.alcance = def.alcance),
        (perfil.ancho = def.radio),
        (perfil.retardo = def.espera),
        (perfil.sigue = 0.6),
        (perfil.danoTotal = def.dano + def.haz.dano * 1.2));
      break;
  }
}
function decideDeseo(o, luchador, t) {
  const tanzaku2 = luchador.tanzaku,
    e = tanzaku2?.siguiente,
    i = luchador.kit.q;
  if (!e || !i?.rosa) return !1;
  const r = luchador.hp / luchador.hpMax,
    c = !!t.peligro,
    n = t.rivalMele && t.d < 90;
  if (luchador.ultiLista && tanzaku2.cuantas <= 3 && r > 0.45 && !c) return !1;
  const h = t.d < (i.alcance ?? 240) && !t.rInvul;
  switch (e) {
    case "amarillo":
      return r < 0.65 && (!c || r < 0.4);
    case "azul":
      return c || n;
    case "rosa":
      return h && (t.vendido || t.clavado > 0.4 || o.azar() < 0.5);
    case "dorado":
      return r < 0.55 || c || h;
  }
  return !1;
}
function decideDoom(o, a, t) {
  const tanzaku2 = a.tanzaku,
    e = t.r;
  return (
    (tanzaku2?.cuantas ?? 0) >= 2 ||
    !!e.est.lento ||
    !!e.est.aturdido ||
    t.clavado > 0.5 ||
    a.t - (o.ultiDesde ?? a.t) > 5
  );
}
const FORMAS_JIRACHI = {
  ondaGravedad: ondaGravedad,
  deseo: deseo,
  doomDesire: doomDesire,
};
export {
  FORMAS_JIRACHI,
  Tanzaku,
  cabezazoAcero,
  clangGolpe,
  decideDeseo,
  decideDoom,
  perfilJirachi,
};
