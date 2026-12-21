/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import * as pixeles from "../../pixeles.js";
const E = 8843180,
  q = 2278750,
  j = 14482663,
  Y = 1332013,
  mezcla = (n, s, t) => {
    t = Math.max(0, Math.min(1, t));
    const o = (r) => Math.round(((n >> r) & 255) + (((s >> r) & 255) - ((n >> r) & 255)) * t);
    return (o(16) << 16) | (o(8) << 8) | o(0);
  },
  aclarado = (n) => mezcla(n, 16777215, 0.35);
function w(n, s, t, o, r) {
  ((s = Math.round(s)),
    (t = Math.round(t)),
    n.fillStyle(1332013, r),
    n.fillRect(s - 1, t - 3, 3, 7),
    n.fillRect(s - 3, t - 1, 7, 3),
    n.fillStyle(o, r),
    n.fillRect(s, t - 2, 1, 5),
    n.fillRect(s - 2, t, 5, 1));
}
class Brillo {
  constructor(
    s,
    { dur: t = 0.8, n: o = 14, R: r = 18, desde: h = 16777215, suelo: a = !0, cruces: d = 3 } = {},
  ) {
    ((r = Math.max(r, (s.ancho ?? 14) * 1.1)),
      Object.assign(this, {
        l: s,
        e: s.escena,
        dur: t,
        n: o,
        R: r,
        desde: h,
        suelo: a,
        cruces: d,
        t: 0,
        vivo: !0,
      }),
      (this.g = this.e.add.graphics()),
      (this.g2 = this.e.add.graphics()));
  }
  update(s) {
    const { l: t, dur: o, n: r, R: h } = this;
    if (((this.t += s), !this.vivo || this.t >= o || !t.spr || t.ko)) return this.destroy();
    const a = this.t / o,
      d = t.x,
      m = t.y,
      alto2 = t.alto;
    for (const [l, v] of [
      [this.g2, -1],
      [this.g, 1],
    ]) {
      if ((l.clear(), l.setDepth(t.spr.depth + v), this.suelo && v < 0 && a < 0.55)) {
        const i = a / 0.55,
          e = h * (1.2 - i * 0.8);
        pixeles.corona(l, d, m, e, e * 0.45, 2, mezcla(this.desde, E, i), 0.85 * (1 - i));
      }
      for (let i = 0; i < 2; i++) {
        const e = (a - 0.15 - i * 0.2) / 0.55;
        if (e <= 0 || e >= 1) continue;
        const R = Math.max(6, t.ancho ?? 14) * 0.75 * (1 - e * 0.3),
          p = m - e * alto2 * 1.05;
        for (let c = 0; c < 20; c++) {
          const u = (c / 20) * 6.283,
            f = Math.sin(u);
          f < 0 == v < 0 &&
            pixeles.punto(
              l,
              d + Math.cos(u) * R,
              p + f * R * 0.35,
              c % 4 ? (c % 2 ? E : j) : 16777215,
              (1 - e) * 0.95,
              2,
            );
        }
      }
      for (let i = 0; i < r; i++) {
        const e = i / r,
          R = a * 1.7 - e * 0.7;
        for (let p = 2; p >= 0; p--) {
          const c = R - p * 0.05;
          if (c <= 0 || c >= 1) continue;
          const u = e * 12.566 + c * 7,
            f = h * (1 - c * 0.55),
            x = Math.sin(u);
          if (x < 0 != v < 0) continue;
          const y = d + Math.cos(u) * f,
            M = m - 2 - c * alto2 * 1.05 + x * f * 0.4,
            D = (1 - c * 0.5) * (1 - p * 0.35);
          if (p) {
            pixeles.punto(l, y, M, mezcla(this.desde, q, c * 1.4), D, 1);
            continue;
          }
          (pixeles.punto(l, y - 1, M - 1, Y, D * 0.7, 4),
            pixeles.punto(l, y, M, mezcla(this.desde, c > 0.5 ? j : E, c * 1.4), D, 2));
        }
      }
      if (v > 0)
        for (let i = 0; i < this.cruces; i++) {
          const e = (a - 0.3 - i * 0.12) / 0.55;
          e <= 0 ||
            e >= 1 ||
            w(
              l,
              d + (i - (this.cruces - 1) / 2) * 11,
              m - alto2 * 0.7 - e * 16 - (i % 2) * 4,
              e < 0.15 ? 16777215 : E,
              1 - e * e,
            );
        }
    }
    return !0;
  }
  destroy() {
    return ((this.vivo = !1), this.g?.destroy(), this.g2?.destroy(), (this.g = this.g2 = null), !1);
  }
}
const brillar = (n, s) => {
  const t = n?.escena;
  t && !t.sim && t.efectos && t.programar(0, () => t.efectos.push(new Brillo(n, s)));
};
class Chupada {
  constructor(s, t, { desde: o = 10980346, n: r = 7, brillo: h = {} } = {}) {
    (Object.assign(this, {
      l: s,
      r: t,
      e: s.escena,
      desde: o,
      n: r,
      brillo: h,
      t: 0,
      vivo: !0,
      llego: !1,
    }),
      (this.g = this.e.add.graphics()));
  }
  update(s) {
    const { l: t, r: o, n: r } = this;
    if (
      ((this.t += s),
      !this.llego &&
        this.t >= 0.36 &&
        ((this.llego = !0),
        t.ko ||
          brillar(t, {
            dur: 0.75,
            n: 12,
            R: 15,
            desde: this.desde,
            suelo: !1,
            cruces: 2,
            ...this.brillo,
          })),
      !this.vivo || this.t >= 0.66 || !t.spr)
    )
      return this.destroy();
    const h = this.g,
      a = o.x,
      d = o.y - o.alto * 0.5,
      m = t.x,
      b = t.y - t.alto * 0.45,
      l = m - a,
      v = b - d,
      i = Math.hypot(l, v) || 1;
    (h.clear(), h.setDepth(Math.max(t.spr.depth, o.spr?.depth ?? 0) + 2));
    for (let e = 0; e < r; e++) {
      const R = (e % 2 ? 1 : -1) * (8 + ((e * 5) % 12)),
        p = (a + m) / 2 - (v / i) * R,
        c = (d + b) / 2 + (l / i) * R - 6;
      for (let u = 3; u >= 0; u--) {
        const f = (this.t - e * 0.03 - u * 0.022) / 0.3;
        if (f <= 0 || f >= 1) continue;
        const x = 1 - f,
          y = x * x * a + 2 * x * f * p + f * f * m,
          M = x * x * d + 2 * x * f * c + f * f * b,
          D = mezcla(this.desde, E, f * 1.3);
        if (u) {
          pixeles.punto(h, y, M, D, 0.9 - u * 0.22, 2);
          continue;
        }
        (pixeles.punto(h, y - 2, M - 2, 1973038, 0.8, 5),
          pixeles.punto(h, y - 1, M - 1, D, 1, 3),
          pixeles.punto(h, y - 1, M - 1, 16777215, 0.9, 1));
      }
    }
    return !0;
  }
  destroy() {
    return ((this.vivo = !1), this.g?.destroy(), (this.g = null), !1);
  }
}
const chupar = (n, s, t) => {
  const o = n?.escena;
  o && !o.sim && o.efectos && s?.spr && o.programar(0, () => o.efectos.push(new Chupada(n, s, t)));
};
export { Brillo, Chupada, aclarado, brillar, chupar, mezcla };
