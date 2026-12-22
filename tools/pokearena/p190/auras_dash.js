import * as vfx from "../../vfx.js";
import * as marcas from "../../marcas.js";
import { CALIDAD } from "../../calidad.js";
const v = Math.PI * 2,
  u = (f, a) => f + Math.random() * (a - f),
  $ = (f) => vfx.PALETAS_VFX[vfx.paletaDe(f)] ?? vfx.PALETAS_VFX.fuego,
  B = (f, a) => {
    const s = a.golpeados && [...a.golpeados][0];
    return s
      ? {
          x: (s.x + f.x) / 2,
          y: s.y - s.alto * 0.5,
          r: s,
        }
      : {
          x: f.x,
          y: f.y - f.alto * 0.5,
        };
  };
class A {
  constructor(a, s, t) {
    const escena2 = a.escena;
    (Object.assign(this, {
      l: a,
      h: s,
      e: escena2,
      t: 0,
      vivo: !0,
      dash: a.dash,
      partes: [],
      pego: null,
    }),
      (this.c = Math.cos(t)),
      (this.s = Math.sin(t)),
      (this.P = $(s)),
      (this.R = Math.round(Math.max(10, a.alto * 0.55))),
      (this.detras = escena2.add.graphics()),
      (this.delante = escena2.add.graphics()),
      (this.encima = escena2.add.graphics()));
  }
  centro() {
    const a = this.l;
    return {
      x: a.x,
      y: a.y - a.alto * 0.5 - a.salto,
    };
  }
  enDash() {
    const a = this.l;
    return !!a.dash && a.dash === this.dash && !a.ko;
  }
  pinta(a, s, t, h) {
    (a.fillStyle(this.P[Math.max(0, Math.min(5, h))], 1),
      a.fillRect(Math.round(s), Math.round(t), 1, 1));
  }
  update(a) {
    if (!this.vivo) return !1;
    const { l: s } = this;
    this.t += a;
    const t = this.enDash(),
      h = !!this.dash.golpeado;
    (h &&
      !this.pego &&
      ((this.pego = {
        ...B(s, this.dash),
        t: 0,
      }),
      this.alPegar(this.pego)),
      this.pego && (this.pego.t += a));
    const i = t && !h;
    i && this.soltar(a);
    for (const part of this.partes)
      ((part.t += a),
        (part.vy += (part.g ?? 0) * a),
        (part.x += part.vx * a),
        (part.y += part.vy * a));
    ((this.partes = this.partes.filter((r) => r.t < r.vida)),
      [this.detras, this.delante, this.encima].forEach((r) => r.clear()),
      this.detras.setDepth(s.spr.depth - 1),
      this.delante.setDepth(s.spr.depth + 1),
      this.encima.setDepth(Math.max(s.spr.depth, this.pego?.r?.spr?.depth ?? 0) + 2));
    const e = this.pintar(i, a);
    return !i && !this.partes.length && !e ? this.destroy() : !0;
  }
  destroy() {
    this.vivo = !1;
    for (const a of ["detras", "delante", "encima"]) (this[a]?.destroy(), (this[a] = null));
    return !1;
  }
}
function H(f, a, s, t, h, i, o) {
  const e = h * 0.62,
    r = h * 1.9,
    n = Math.cos(i),
    c = Math.sin(i),
    l = Math.ceil(r + e) + 1,
    p = Math.floor(o * 2.2),
    d = Math.round(s),
    y = Math.round(t);
  for (let x = -l; x <= l; x++)
    for (let M = -l; M <= l; M++) {
      const m = M * n + x * c,
        g = -(-M * c + x * n);
      let b;
      if (g <= 0) {
        if (Math.hypot(m, g) > e) continue;
        b = e;
      } else if (((b = e * Math.pow(Math.max(0, 1 - g / r), 1.25)), Math.abs(m) > b)) continue;
      const P = d + M,
        R = y + x;
      if (o > 0.65 && (P + R) & 1) continue;
      const k = Math.abs(m) / Math.max(b, 0.6),
        E = g / r,
        D =
          k > 0.82 || (g <= 0 && Math.hypot(m, g) > e - 0.9)
            ? h > 2.6
              ? 4
              : 3
            : k < 0.4 && E < 0.45
              ? 0
              : k < 0.7
                ? 1
                : 2;
      f.pinta(a, P, R, D + p);
    }
}
class Manto extends A {
  constructor(a, s, t) {
    (super(a, s, t), (this.cuota = 0), (this.tilt = -0.55 * this.c));
  }
  soltar(a) {
    const { R: s, c: t, s: h } = this,
      centro2 = this.centro();
    for (this.cuota += a * 120 * (CALIDAD.particulas ?? 1); this.cuota >= 1; this.cuota--) {
      const o = Math.random() * v,
        e = Math.cos(o) * s * 0.75,
        r = Math.sin(o) * s * 0.95,
        n = u(40, 110);
      this.partes.push({
        x: centro2.x + e,
        y: centro2.y + r,
        vx: -t * n,
        vy: -h * n * 0.6 - u(30, 75),
        t: 0,
        vida: u(0.16, 0.28),
        s0: u(2.6, 4.2),
        delante: (e * t + r * h) / s > 0.26,
      });
    }
  }
  alPegar(a) {
    for (let s = 0; s < 10; s++) {
      const t = Math.atan2(this.s, this.c) + u(-1.4, 1.4),
        h = u(60, 140);
      this.partes.push({
        x: a.x,
        y: a.y,
        vx: Math.cos(t) * h,
        vy: Math.sin(t) * h - 40,
        t: 0,
        vida: u(0.2, 0.32),
        s0: u(3, 4.5),
        delante: !0,
        golpe: !0,
      });
    }
  }
  pintar() {
    for (const part of this.partes) {
      const s = part.t / part.vida;
      H(
        this,
        part.golpe ? this.encima : part.delante ? this.delante : this.detras,
        part.x,
        part.y,
        part.s0 * (1 - s * 0.55),
        this.tilt,
        s,
      );
    }
    return !1;
  }
}
const F = 0.26;
function T(f, a, s, t, h = 1, i = 0) {
  const o = 1 - (1 - s.t / F) ** 2,
    e = 3 + o * (t * 0.6 + 10) * h,
    r = 5 * (1 - o) + 1,
    n = Math.ceil(e + r);
  for (let c = Math.floor(s.y - n); c <= s.y + n; c++)
    for (let l = Math.floor(s.x - n); l <= s.x + n; l++) {
      const p = Math.hypot(l - s.x, c - s.y) - e;
      Math.abs(p) > r / 2 ||
        (o > 0.5 && (l + c) & 1) ||
        f.pinta(a, l, c, (p > r / 2 - 1 ? (o < 0.4 ? 4 : 5) : p < -r / 2 + 1 ? 1 : 0) + i);
    }
  if (s.t < 0.07)
    for (let c = -3; c <= 3; c++)
      for (let l = -3; l <= 3; l++)
        Math.abs(l) + Math.abs(c) <= 3 &&
          f.pinta(a, s.x + l, s.y + c, Math.abs(l) + Math.abs(c) < 2 ? 0 : 1 + i);
}
class GiroEstela extends A {
  constructor(a, s, t) {
    (super(a, s, t), (this.cuota = 0), (this.alfa = 0));
    const h = `giro_${String(a.dexSin ?? a.dex).replace("-", "_")}`,
      i = vfx.hojaCargada(a.escena, h, s.aspecto),
      o = a.manif?.anims?.Rotate;
    i &&
      o &&
      s.anim === "Rotate" &&
      ((this.hj = i),
      (this.nRot = o.durations.length),
      (this.img = a.escena.add.image(0, 0, i.clave, 0).setOrigin(0, 0).setVisible(!1)),
      (this.dash.sinEstela = !0));
  }
  soltar(a) {
    marcas.giroSuelo(this.e, this.l);
    const { R: s } = this,
      centro2 = this.centro(),
      h = s + 6;
    for (this.cuota += a * 40 * (CALIDAD.particulas ?? 1); this.cuota >= 1; this.cuota--) {
      const i = Math.random() < 0.5 ? -1 : 1;
      this.partes.push({
        x: centro2.x + i * h * 0.8,
        y: centro2.y + s * 0.4,
        vx: -this.c * u(40, 100) + i * 20,
        vy: -u(50, 120),
        g: 450,
        t: 0,
        vida: u(0.2, 0.3),
        grande: !0,
      });
    }
  }
  alPegar(a) {
    for (let s = 0; s < 12; s++) {
      const t = (s / 12) * v;
      this.partes.push({
        x: a.x,
        y: a.y,
        vx: Math.cos(t) * 110 - Math.sin(t) * 60,
        vy: Math.sin(t) * 80 + Math.cos(t) * 40,
        t: 0,
        vida: 0.24,
        grande: s % 2 === 0,
        golpe: !0,
      });
    }
    for (let s = 0; s < 5; s++) {
      const t = u(-2.6, -0.5);
      this.partes.push({
        x: a.x + u(-4, 4),
        y: a.y + u(-3, 3),
        vx: Math.cos(t) * u(50, 110),
        vy: Math.sin(t) * u(60, 120),
        g: 380,
        t: 0,
        vida: u(0.3, 0.42),
        diente: !0,
        golpe: !0,
      });
    }
  }
  pegarEstela(a, s) {
    const { l: t, img: h } = this;
    if (!h) return !1;
    const spr2 = t.spr,
      o = Number(spr2.frame?.name),
      e = spr2.texture?.key === `pmd-${t.dex}-Rotate` && Number.isFinite(o);
    if (
      ((this.alfa = a && e ? Math.min(1, this.alfa + s / 0.08) : Math.max(0, this.alfa - s / 0.08)),
      !this.alfa || !e)
    )
      return (h.setVisible(!1), this.alfa > 0);
    const r = Math.floor(o / this.nRot),
      n = (o % this.nRot) % 8,
      scaleX2 = spr2.scaleX;
    return (
      h
        .setFrame(r * 8 + n)
        .setScale(scaleX2)
        .setAlpha(this.alfa)
        .setVisible(!0)
        .setDepth(spr2.depth - 1),
      h.setPosition(
        Math.round(spr2.x - spr2.displayOriginX * scaleX2 - this.hj.marco[0] * scaleX2),
        Math.round(spr2.y - spr2.displayOriginY * scaleX2 - this.hj.marco[1] * scaleX2),
      ),
      this.alfa > 0
    );
  }
  pintar(a, s) {
    const { R: t } = this;
    let h = this.pegarEstela(a, s);
    const pego2 = this.pego,
      encima2 = this.encima;
    pego2 && pego2.t < F && ((h = !0), T(this, encima2, pego2, t));
    for (const part of this.partes) {
      const r = part.t / part.vida,
        n = part.golpe ? encima2 : this.delante;
      if (part.diente) {
        const l = r < 0.5 ? 2 : 3;
        for (const [p, d] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1],
        ])
          this.pinta(n, part.x + p, part.y + d, p + d === 2 ? 4 : l);
        continue;
      }
      const c = Math.min(4, Math.floor(r * 5));
      (this.pinta(n, part.x, part.y, c),
        part.grande &&
          r < 0.3 &&
          (this.pinta(n, part.x + 1, part.y, c + 1), this.pinta(n, part.x, part.y + 1, c + 1)));
    }
    return h;
  }
  destroy() {
    return (this.img?.destroy(), (this.img = null), super.destroy());
  }
}
const q = (f, a) => {
  const s = Math.sin(f * 12.9898 + a * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
class FundaAgua extends A {
  constructor(a, s, t) {
    (super(a, s, t), (this.dash.sinEstela = !0), (this.cuota = 0));
  }
  k() {
    return Math.max(0.5, Math.min(1, this.t / ((this.dash.dur || 0.2) * 0.3)));
  }
  soltar(a) {
    const { R: s, c: t, s: h } = this,
      centro2 = this.centro();
    for (this.cuota += a * 60 * (CALIDAD.particulas ?? 1); this.cuota >= 1; this.cuota--) {
      const o = u(-0.7, 0.7) * s,
        e = centro2.x - t * s * 1.6 - h * o,
        r = centro2.y - h * s * 1.6 + t * o;
      this.partes.push({
        x: e,
        y: r,
        vx: -t * u(20, 50),
        vy: -h * u(20, 50) - u(15, 40),
        t: 0,
        vida: u(0.3, 0.45),
        burbuja: !0,
      });
    }
  }
  alPegar(a) {
    const angulo = Math.atan2(this.s, this.c);
    for (let t = 0; t < 14; t++) {
      const h = (t / 14) * v,
        i = u(90, 130);
      this.partes.push({
        x: a.x,
        y: a.y,
        vx: Math.cos(h) * i,
        vy: Math.sin(h) * i * 0.75,
        g: 160,
        t: 0,
        vida: u(0.22, 0.3),
        grande: t % 2 === 0,
        golpe: !0,
      });
    }
    for (let t = 0; t < 12; t++) {
      const h = angulo + u(-1.1, 1.1),
        i = u(60, 130);
      this.partes.push({
        x: a.x + u(-3, 3),
        y: a.y + u(-3, 3),
        vx: Math.cos(h) * i,
        vy: Math.sin(h) * i * 0.6 - u(70, 140),
        g: 520,
        t: 0,
        vida: u(0.32, 0.46),
        gota: !0,
        golpe: !0,
      });
    }
  }
  arco(a, s, t, h, i, o) {
    const { c: e, s: r } = this,
      n = 1.05,
      c = Math.ceil(h + i + 4);
    for (let l = Math.floor(t - c); l <= t + c; l++)
      for (let p = Math.floor(s - c); p <= s + c; p++) {
        const d = p - s,
          y = l - t,
          x = d * e + y * r,
          M = -d * r + y * e,
          angulo = Math.atan2(M, x);
        if (Math.abs(angulo) > n) continue;
        const g = i * (1 - (Math.abs(angulo) / n) ** 2),
          b = Math.hypot(x, M) - h - Math.sin(angulo * 9 + o) * 1.1;
        if (!(g < 0.6)) {
          if (b > g / 2 && b <= g / 2 + 1.3) {
            q(p, l) < 0.5 && this.pinta(a, p, l, 0);
            continue;
          }
          Math.abs(b) > g / 2 || this.pinta(a, p, l, b > g / 2 - 1 ? 5 : b < -g / 2 + 1 ? 2 : 0);
        }
      }
  }
  cinta(a, s, t) {
    const { R: h, c: i, s: o } = this,
      e = s * Math.cos(1.05) + 2,
      r = h * 3.4;
    for (let n = 0; n <= r; n++) {
      const c = n / r,
        l = n * 0.32 - this.t * 55 + t,
        p = Math.sin(l) * h * 1.05 * (1 - c * 0.3),
        d = e - n,
        y = Math.cos(l) > 0,
        x = Math.round(a.x + i * d - o * p),
        M = Math.round(a.y + o * d + i * p);
      if (c > 0.6 && q(x, M) < (c - 0.6) * 2.2) continue;
      const m = y ? this.delante : this.detras;
      (this.pinta(m, x, M - 1, c < 0.3 ? 0 : y ? 1 : 2),
        this.pinta(m, x, M, y ? 2 : 3),
        c < 0.8 && (this.pinta(m, x, M + 1, y ? 3 : 4), this.pinta(m, x, M + 2, 5)));
    }
  }
  pintar(a) {
    const pego2 = this.pego,
      encima2 = this.encima;
    let h = !1;
    if (a) {
      const centro2 = this.centro(),
        o = this.k(),
        e = (this.R + 5) * o;
      (this.cinta(centro2, e, 0),
        this.cinta(centro2, e, Math.PI),
        this.arco(
          this.delante,
          Math.round(centro2.x),
          Math.round(centro2.y),
          e,
          6.4 * o,
          this.t * 60,
        ));
    }
    pego2 && pego2.t < F && ((h = !0), T(this, encima2, pego2, this.R, 1.3, 2));
    for (const part of this.partes) {
      const o = part.t / part.vida,
        e = part.golpe ? encima2 : this.delante;
      if (part.burbuja) {
        const n = o < 0.5 ? 1 : 2;
        (this.pinta(e, part.x, part.y, n),
          this.pinta(e, part.x + 1, part.y, n + 2),
          this.pinta(e, part.x, part.y + 1, n + 2),
          this.pinta(e, part.x + 1, part.y + 1, n + 2));
        continue;
      }
      if (part.gota) {
        const n = o < 0.45 ? 1 : o < 0.8 ? 2 : 3;
        (this.pinta(e, part.x, part.y, n),
          this.pinta(e, part.x, part.y + 1, n + 1),
          o < 0.5 && this.pinta(e, part.x + 1, part.y, n + 1));
        continue;
      }
      const r = Math.min(4, 1 + Math.floor(o * 4));
      (this.pinta(e, part.x, part.y, r),
        part.grande &&
          o < 0.4 &&
          (this.pinta(e, part.x + 1, part.y, r + 1), this.pinta(e, part.x, part.y + 1, r + 1)));
    }
    return h;
  }
}
function J(f, a, s, t, h, i = 0) {
  ((s = Math.round(s)), (t = Math.round(t)));
  for (let o = -h; o <= h; o++) {
    const e = Math.abs(o),
      r = i + (e < h * 0.35 ? 0 : e < h * 0.7 ? 1 : 2);
    (f.pinta(a, s + o, t, r), f.pinta(a, s, t + o, r));
  }
  if (h >= 4)
    for (const [o, e] of [
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1],
    ])
      f.pinta(a, s + o, t + e, i + 1);
}
const K = 0.12,
  Q = 0.08,
  W = 0.14,
  Z = 0.16,
  tt = 0.03;
class Parpadeo extends A {
  constructor(a, s, t) {
    (super(a, s, t), (this.dash.sinEstela = !0), (this.brillos = []));
    const centro2 = this.centro();
    this.brillos.push({
      x: centro2.x,
      y: centro2.y,
      t0: 0,
      vida: K,
      s: 12,
      base: 0,
    });
    for (let i = 0; i < 16; i++) {
      const o = Math.random() * v,
        e = u(40, 130);
      this.partes.push({
        x: centro2.x,
        y: centro2.y,
        vx: Math.cos(o) * e,
        vy: Math.sin(o) * e,
        t: 0,
        vida: u(0.25, 0.4),
        grande: Math.random() < 0.5,
      });
    }
    ((this.oculto = a.spr.visible),
      this.oculto && a.spr.setVisible(!1),
      (this.asomas = [0.38, 0.68]),
      (this.silueta = null));
  }
  mostrar() {
    (this.oculto && this.l.spr?.active && this.l.spr.setVisible(!0),
      (this.oculto = !1),
      this.silueta?.destroy(),
      (this.silueta = null));
  }
  soltar() {
    const { l: a } = this,
      s = this.dash.dur || 0.15;
    if (this.asomas.length && this.t >= this.asomas[0] * s) {
      this.asomas.shift();
      const spr2 = a.spr,
        centro2 = this.centro();
      (this.silueta?.destroy(),
        (this.silueta = this.e.add
          .image(spr2.x, spr2.y, spr2.texture.key, spr2.frame.name)
          .setOrigin(spr2.originX, spr2.originY)
          .setScale(spr2.scaleX, spr2.scaleY)
          .setFlipX(spr2.flipX)
          .setDepth(spr2.depth)
          .setTintFill(this.P[1])
          .setAlpha(0.85)),
        (this.silueta.t0 = this.t),
        this.brillos.push({
          x: centro2.x,
          y: centro2.y,
          t0: this.t,
          vida: Q,
          s: 6,
          base: 1,
        }));
    }
  }
  alPegar(a) {
    this.brillos.push({
      x: a.x,
      y: a.y,
      t0: this.t,
      vida: Z,
      s: 15,
      base: 0,
    });
    for (let s = 0; s < 10; s++) {
      const t = (s / 10) * v,
        h = u(80, 130);
      this.partes.push({
        x: a.x,
        y: a.y,
        vx: Math.cos(t) * h,
        vy: Math.sin(t) * h,
        t: 0,
        vida: 0.25,
        grande: !0,
      });
    }
  }
  pintar(a) {
    if (
      (this.silueta &&
        this.t - this.silueta.t0 > tt &&
        (this.silueta.destroy(), (this.silueta = null)),
      !a && this.oculto)
    ) {
      this.mostrar();
      const centro2 = this.centro();
      this.brillos.push({
        x: centro2.x,
        y: centro2.y - this.R * 0.4,
        t0: this.t,
        vida: W,
        s: 9,
        base: 0,
      });
    }
    const encima2 = this.encima;
    this.brillos = this.brillos.filter((t) => this.t - t.t0 < t.vida);
    for (const brillo of this.brillos)
      J(
        this,
        encima2,
        brillo.x,
        brillo.y,
        Math.round(brillo.s * (1 - (this.t - brillo.t0) / brillo.vida)) + 1,
        brillo.base,
      );
    for (const part of this.partes) {
      const h = part.t / part.vida,
        i = Math.min(4, Math.floor(h * 5));
      (this.pinta(encima2, part.x, part.y, i),
        part.grande &&
          h < 0.3 &&
          (this.pinta(encima2, part.x + 1, part.y, i + 1),
          this.pinta(encima2, part.x, part.y + 1, i + 1)));
    }
    return this.oculto || this.brillos.length > 0;
  }
  destroy() {
    return (this.mostrar(), super.destroy());
  }
}
const V = (f, a, s) => {
    const t = Math.sin(f * 127.1 + a * 311.7 + s * 74.7) * 43758.5453;
    return t - Math.floor(t);
  },
  O = 0.14;
function j(f, a, s, t, h, i, o, e, r, n = !1) {
  const c = h - s,
    l = i - t,
    p = Math.hypot(c, l) || 1,
    d = -l / p,
    y = c / p;
  let x = s,
    M = t;
  for (let m = 1; m <= e; m++) {
    const g = m / e,
      b = m === e ? 0 : (V(o, m, 11) - 0.5) * 2 * r,
      P = s + c * g + d * b,
      R = t + l * g + y * b,
      k = Math.ceil(Math.hypot(P - x, R - M)) + 1;
    for (let E = 0; E <= k; E++) {
      const D = Math.round(x + ((P - x) * E) / k),
        S = Math.round(M + ((R - M) * E) / k);
      (n && (D + S) & 1) || (f.pinta(a, D + 1, S, 2), f.pinta(a, D, S + 1, 2), f.pinta(a, D, S, 0));
    }
    ((x = P), (M = R));
  }
}
class BolaRayo extends A {
  constructor(a, s, t) {
    (super(a, s, t), (this.descarga = null));
  }
  soltar() {}
  alPegar(a) {
    this.descarga = {
      x: a.x,
      y: a.y,
      t0: this.t,
    };
    for (let s = 0; s < 10; s++) {
      const t = (s / 10) * v + Math.random() * 0.3,
        h = u(90, 150);
      this.partes.push({
        x: a.x,
        y: a.y,
        vx: Math.cos(t) * h,
        vy: Math.sin(t) * h,
        t: 0,
        vida: u(0.28, 0.36),
      });
    }
  }
  pintar(a) {
    const s = Math.floor(this.t * 30);
    if (a) {
      const i = this.dash.dur || 0.2,
        o = Math.max(0.5, Math.min(1, this.t / (i * 0.3))),
        { x: e, y: r } = this.centro(),
        n = Math.round((this.R + 4) * o);
      for (let p = -n; p <= n; p++)
        for (let d = -n; d <= n; d++)
          Math.hypot(d, p) > n - 2 ||
            V(d + s, p, 3) > 0.12 ||
            this.pinta(this.detras, e + d, r + p, 1);
      const delante2 = this.delante,
        l = Math.ceil(n * 7);
      for (let p = 0; p < l; p++) {
        const d = (p / l) * v,
          y = Math.sin(d * 5 + this.t * 70) * 0.8,
          x = Math.round(e + Math.cos(d) * (n + y)),
          M = Math.round(r + Math.sin(d) * (n + y));
        V(x, M, s) < 0.18 ||
          (this.pinta(delante2, x, M, (p + s) % 3 === 0 ? 0 : 1),
          this.pinta(delante2, x - Math.sign(Math.cos(d)), M, 3));
      }
      for (let p = 0; p < 3; p++) {
        const d = V(s, p, 5) * v,
          y = d + (V(s, p, 6) - 0.5) * 1.6;
        j(
          this,
          delante2,
          e + Math.cos(d) * n,
          r + Math.sin(d) * n,
          e + Math.cos(y) * n * 0.35,
          r + Math.sin(y) * n * 0.35,
          s * 7 + p,
          3,
          3,
        );
      }
    }
    const encima2 = this.encima,
      descarga2 = this.descarga;
    if (descarga2 && this.t - descarga2.t0 < O) {
      const i = (this.t - descarga2.t0) / O,
        o = Math.floor(this.t * 40);
      for (let e = 0; e < 6; e++) {
        const r = (e / 6) * v + 0.3,
          n = 10 + i * 12;
        j(
          this,
          encima2,
          descarga2.x,
          descarga2.y,
          descarga2.x + Math.cos(r) * n,
          descarga2.y + Math.sin(r) * n,
          o * 5 + e,
          3,
          3,
          i > 0.5,
        );
      }
    }
    for (const part of this.partes)
      this.pinta(encima2, part.x, part.y, Math.min(4, Math.floor((part.t / part.vida) * 5)));
    return !!descarga2 && this.t - descarga2.t0 < O;
  }
}
const C = 3,
  Y = 0.12;
class CopiasGiro extends A {
  constructor(a, s, t) {
    (super(a, s, t), (this.dash.sinEstela = !0));
    const spr2 = a.spr;
    ((this.copias = Array.from(
      {
        length: C,
      },
      () =>
        this.e.add
          .image(spr2.x, spr2.y, spr2.texture.key, spr2.frame.name)
          .setTintFill(this.P[1])
          .setVisible(!1),
    )),
      (this.lance = null));
  }
  calcar(a) {
    const spr2 = this.l.spr;
    a.setTexture(spr2.texture.key, spr2.frame.name)
      .setOrigin(spr2.originX, spr2.originY)
      .setScale(spr2.scaleX, spr2.scaleY)
      .setFlipX(spr2.flipX);
  }
  soltar() {}
  alPegar(a) {
    this.lance = {
      x: a.x,
      y: a.y + this.l.alto * 0.5,
      t0: this.t,
      desde: this.copias.map((s) => ({
        x: s.x,
        y: s.y,
      })),
    };
    for (let s = 0; s < 10; s++) {
      const t = (s / 10) * v + Math.random() * 0.3,
        h = u(90, 150);
      this.partes.push({
        x: a.x,
        y: a.y,
        vx: Math.cos(t) * h,
        vy: Math.sin(t) * h,
        t: 0,
        vida: u(0.24, 0.32),
        grande: Math.random() < 0.5,
      });
    }
  }
  pintar(a) {
    const { l: s } = this,
      spr2 = s.spr;
    if (a) {
      const i = this.dash.dur || 0.2,
        o = Math.max(0.3, Math.min(1, this.t / (i * 0.3))),
        e = (this.R + 8) * o;
      this.copias.forEach((r, n) => {
        const c = this.t * 20 + n * (v / C),
          l = Math.sin(c);
        (this.calcar(r),
          r
            .setPosition(Math.round(spr2.x + Math.cos(c) * e), Math.round(spr2.y + l * e * 0.3))
            .setDepth(spr2.depth + (l > 0 ? 1 : -1))
            .setAlpha(l > 0 ? 0.6 : 0.4)
            .setVisible(spr2.visible));
      });
    } else if (this.lance && this.t - this.lance.t0 < Y) {
      const i = (this.t - this.lance.t0) / Y,
        lance2 = this.lance;
      this.copias.forEach((e, r) => {
        const n = lance2.desde[r];
        e.setPosition(
          Math.round(n.x + (lance2.x - n.x) * i),
          Math.round(n.y + (lance2.y - n.y) * i),
        )
          .setDepth(spr2.depth + 1)
          .setAlpha(0.55 * (1 - i));
      });
    } else this.copias.forEach((i) => i.setVisible(!1));
    const encima2 = this.encima;
    for (const part of this.partes) {
      const o = part.t / part.vida,
        e = Math.min(4, Math.floor(o * 5));
      (this.pinta(encima2, part.x, part.y, e),
        part.grande &&
          o < 0.3 &&
          (this.pinta(encima2, part.x + 1, part.y, e + 1),
          this.pinta(encima2, part.x, part.y + 1, e + 1)));
    }
    return !!this.lance && this.t - this.lance.t0 < Y;
  }
  destroy() {
    for (const a of this.copias ?? []) a.destroy();
    return ((this.copias = []), super.destroy());
  }
}
function I(f, a, s, t, h, i, o, e, r = !1) {
  if (h < 1) return;
  const n = Math.round(s),
    c = Math.round(t),
    l = Math.ceil(h + o),
    p = Math.ceil(i + o);
  for (let d = -p; d <= p; d++)
    for (let y = -l; y <= l; y++) {
      const x = Math.sqrt((y / h) ** 2 + (d / Math.max(1, i)) ** 2);
      Math.abs(x - 1) * h > o / 2 || (r && (y + d) & 1) || f.pinta(a, n + y, c + d, e);
    }
}
function st(f, a, s, t, h, i, o, e, r) {
  const n = Math.max(4, Math.round(Math.hypot(o - s, e - t) * 1.3));
  for (let c = 0; c <= n; c++) {
    const l = c / n,
      p = 1 - l;
    f.pinta(a, p * p * s + 2 * p * l * h + l * l * o, p * p * t + 2 * p * l * i + l * l * e, r);
  }
}
function G(f, a, s, t, h, i, o, e, r) {
  const n = Math.ceil(e * 2.4) + 6;
  for (let c = 0; c <= n; c++) {
    const l = -1.2 + (2.4 * c) / n,
      p = Math.cos(l) * o,
      d = Math.sin(l) * e;
    (f.pinta(a, s + p * h - d * i, t + p * i + d * h, r),
      f.pinta(a, s + (p - 1) * h - d * i, t + (p - 1) * i + d * h, r),
      Math.abs(l) < 0.9 && f.pinta(a, s + (p - 2) * h - d * i, t + (p - 2) * i + d * h, 0));
  }
}
const w = [
    [0.035, 2, 0.65],
    [0.07, 3, 0.45],
    [0.105, 4, 0.3],
  ],
  z = 0.25;
function N(f, a, s, t, h, i, o, e, r, n) {
  const c = Math.ceil((e - o) * Math.max(h, i) * 1.5) + 4;
  for (let l = 0; l <= c; l++) {
    const p = o + ((e - o) * l) / c,
      d = Math.sin((Math.PI * l) / c);
    for (const y of d > 0.35 ? [0, -1] : [0]) {
      const x = Math.round(s + Math.cos(p) * (h + y)),
        M = Math.round(t + Math.sin(p) * (i + y));
      (n > 0.6 && (x + M) & 1) || f.pinta(a, x, M, y ? r - 1 : r + (n > 0.5 ? 1 : 0));
    }
  }
}
class Ecos extends A {
  constructor(a, s, t, h = null) {
    (super(a, s, t),
      (this.op = h),
      h
        ? (this.dash = {
            dur: h.dur ?? 0.2,
            golpeado: !1,
            golpeados: new Set(),
          })
        : this.dash && (this.dash.sinEstela = !0));
    const spr2 = a.spr;
    ((this.rastro = []),
      (this.fin = null),
      (this.cuota = 0),
      (this.ecos = w.map(([, o]) =>
        this.e.add
          .image(spr2.x, spr2.y, spr2.texture.key, spr2.frame.name)
          .setTintFill(this.P[o])
          .setVisible(!1),
      )));
  }
  enDash() {
    return this.op ? !this.l.ko && this.op.vivo() : super.enDash();
  }
  update(a) {
    const s = this.op;
    if (s && this.vivo) {
      if (s.ang) {
        const h = s.ang();
        ((this.c = Math.cos(h)), (this.s = Math.sin(h)));
      }
      const t = s.golpe?.();
      t && !this.dash.golpeado && ((this.dash.golpeado = !0), this.dash.golpeados.add(t));
    }
    return super.update(a);
  }
  soltar(a) {
    const spr2 = this.l.spr,
      centro2 = this.centro(),
      { c: h, s: i, R: o } = this;
    for (
      this.rastro.push({
        t: this.t,
        x: spr2.x,
        y: spr2.y,
        key: spr2.texture.key,
        f: spr2.frame.name,
        sx: spr2.scaleX,
        sy: spr2.scaleY,
        flip: spr2.flipX,
        ox: spr2.originX,
        oy: spr2.originY,
      }),
        this.rastro.length > 30 && this.rastro.shift(),
        this.cuota += a * 20 * (CALIDAD.particulas ?? 1);
      this.cuota >= 1;
      this.cuota--
    ) {
      const e = u(-1, 1) * o;
      this.partes.push({
        x: centro2.x - h * o * 0.8 - i * e,
        y: centro2.y - i * o * 0.8 + h * e,
        vx: -h * 20,
        vy: -i * 20 - 10,
        t: 0,
        vida: 0.4,
        i: 1,
      });
    }
  }
  alPegar(a) {
    for (let s = 0; s < 10; s++) {
      const t = u(0, v);
      this.partes.push({
        x: a.x,
        y: a.y,
        vx: Math.cos(t) * 90,
        vy: Math.sin(t) * 60,
        frena: 5,
        t: 0,
        vida: 0.35,
        i: 1 + (s % 2),
        golpe: !0,
      });
    }
  }
  pintar(a) {
    const s = this.R;
    !a && this.fin == null && (this.fin = this.t);
    const t = this.fin == null ? 1 : Math.max(0, 1 - (this.t - this.fin) / 0.2);
    this.ecos.forEach((i, o) => {
      const [e, , r] = w[o],
        n = [...this.rastro].reverse().find((c) => c.t <= (this.fin ?? this.t) - e);
      if (
        !n ||
        t <= 0 ||
        !this.l.spr.visible ||
        Math.hypot(n.x - this.l.spr.x, n.y - this.l.spr.y) < 3
      ) {
        i.setVisible(!1);
        return;
      }
      i.setTexture(n.key, n.f)
        .setOrigin(n.ox, n.oy)
        .setScale(n.sx, n.sy)
        .setFlipX(n.flip)
        .setPosition(Math.round(n.x), Math.round(n.y))
        .setDepth(this.l.spr.depth - 1 - o)
        .setAlpha(r * t)
        .setVisible(!0);
    });
    for (const part of this.partes) {
      if (part.frena) {
        const o = Math.exp(-part.frena * 0.016);
        ((part.vx *= o), (part.vy *= o));
      }
      this.pinta(
        part.golpe ? this.encima : this.detras,
        part.x,
        part.y,
        part.i + Math.floor((part.t / part.vida) * 2),
      );
    }
    const pego2 = this.pego;
    if (pego2 && pego2.t < z) {
      const i = pego2.t / z,
        o = pego2.r ? Math.max(10, pego2.r.alto * 0.6) : s;
      return (
        N(
          this,
          this.encima,
          pego2.x,
          pego2.y,
          o * 0.6 + o * 0.8 * i,
          o * 0.75 + o * 0.6 * i,
          -2.4 + i,
          -0.4 + i,
          1,
          i,
        ),
        N(
          this,
          this.encima,
          pego2.x,
          pego2.y,
          o * 0.45 + o * 0.6 * i,
          o * 0.6 + o * 0.5 * i,
          0.7 + i,
          2.6 + i,
          2,
          i,
        ),
        !0
      );
    }
    return t > 0;
  }
  destroy() {
    for (const a of this.ecos ?? []) a.destroy();
    return ((this.ecos = []), super.destroy());
  }
}
const _ = [
  [0.035, 2, 0.6],
  [0.07, 3, 0.45],
  [0.105, 4, 0.3],
];
class EcoHelado extends A {
  constructor(a, s, t) {
    (super(a, s, t), (this.P = vfx.PALETAS_VFX.hielo), (this.dash.sinEstela = !0));
    const spr2 = a.spr;
    ((this.rastro = []),
      (this.ecos = _.map(([, i]) =>
        this.e.add
          .image(spr2.x, spr2.y, spr2.texture.key, spr2.frame.name)
          .setTintFill(this.P[i])
          .setVisible(!1),
      )),
      (this.fin = null));
  }
  soltar() {
    const spr2 = this.l.spr,
      centro2 = this.centro(),
      { c: t, s: h, R: i } = this;
    if (
      (this.rastro.push({
        t: this.t,
        x: spr2.x,
        y: spr2.y,
        key: spr2.texture.key,
        f: spr2.frame.name,
        sx: spr2.scaleX,
        sy: spr2.scaleY,
        flip: spr2.flipX,
        ox: spr2.originX,
        oy: spr2.originY,
      }),
      this.rastro.length > 30 && this.rastro.shift(),
      Math.random() < 0.5)
    ) {
      const o = u(-1, 1) * i;
      this.partes.push({
        x: centro2.x + t * i * 0.5 - h * o,
        y: centro2.y + h * i * 0.5 + t * o,
        vx: -t * 70,
        vy: -h * 70,
        t: 0,
        vida: 0.3,
        i: 0,
      });
    }
  }
  alPegar(a) {
    for (let s = 0; s < 8; s++) {
      const t = (s * v) / 8;
      this.partes.push({
        x: a.x,
        y: a.y,
        vx: Math.cos(t) * 120,
        vy: Math.sin(t) * 90,
        frena: 6,
        t: 0,
        vida: 0.32,
        cristal: !0,
      });
    }
  }
  pintar(a) {
    const { c: s, s: t, R: h } = this,
      centro2 = this.centro();
    !a && this.fin == null && (this.fin = this.t);
    const o = this.fin == null ? 1 : Math.max(0, 1 - (this.t - this.fin) / 0.2);
    (this.ecos.forEach((e, r) => {
      const [n] = _[r],
        c = [...this.rastro].reverse().find((l) => l.t <= (this.fin ?? this.t) - n);
      if (!c || o <= 0 || !this.l.spr.visible) {
        e.setVisible(!1);
        return;
      }
      e.setTexture(c.key, c.f)
        .setOrigin(c.ox, c.oy)
        .setScale(c.sx, c.sy)
        .setFlipX(c.flip)
        .setPosition(Math.round(c.x), Math.round(c.y))
        .setDepth(this.l.spr.depth - 1 - r)
        .setAlpha(_[r][2] * o)
        .setVisible(!0);
    }),
      a &&
        (G(this, this.delante, centro2.x + s * h * 0.5, centro2.y + t * h * 0.5, s, t, 5, h + 3, 1),
        G(
          this,
          this.delante,
          centro2.x + s * (h * 0.5 - 4),
          centro2.y + t * (h * 0.5 - 4),
          s,
          t,
          5,
          h,
          2,
        )));
    for (const part of this.partes) {
      if (part.frena) {
        const r = Math.exp(-part.frena * 0.016);
        ((part.vx *= r), (part.vy *= r));
      }
      if (part.cristal) {
        const r = part.t / part.vida,
          n = Math.round(part.x),
          c = Math.round(part.y);
        for (let l = -2; l <= 2; l++)
          for (let p = -2; p <= 2; p++)
            Math.abs(p) + Math.abs(l) <= 2 &&
              !(r > 0.6 && (p + l) & 1) &&
              this.pinta(
                this.encima,
                n + p,
                c + l,
                Math.abs(p) + Math.abs(l) < 1 ? 0 : Math.abs(p) + Math.abs(l) < 2 ? 2 : 4,
              );
      } else this.pinta(this.detras, part.x, part.y, part.i);
    }
    return this.pego && this.pego.t < F ? (T(this, this.encima, this.pego, h, 1.1), !0) : o > 0;
  }
  destroy() {
    for (const a of this.ecos ?? []) a.destroy();
    return ((this.ecos = []), super.destroy());
  }
}
class Cascos extends A {
  constructor(a, s, t) {
    (super(a, s, t),
      (this.P = vfx.PALETAS_VFX.tierra),
      (this.dash.sinEstela = !0),
      (this.crateres = []),
      (this.sig = 0),
      (this.terremoto = null));
  }
  soltar() {
    if (this.t < this.sig) return;
    this.sig = this.t + 0.07;
    const a = this.l,
      s = a.x,
      t = a.y,
      h = Math.max(4, a.alto * 0.2);
    this.crateres.push({
      x: s,
      y: t,
      t0: this.t,
      r: h,
    });
    for (let i = 0; i < 4; i++)
      this.partes.push({
        x: s + u(-3, 3),
        y: t - 1,
        vx: u(-50, 50),
        vy: u(-70, -35),
        g: 320,
        suelo: t,
        t: 0,
        vida: 0.38,
        i: i % 2 ? 1 : 3,
        roca: i < 2,
      });
  }
  alPegar(a) {
    const s = a.r ?? this.l,
      t = (a.x + s.x) / 2,
      h = s.y;
    ((this.terremoto = {
      x: t,
      y: h,
      t0: this.t,
      R: Math.max(40, this.l.alto * 1.6),
    }),
      this.e.sim || this.e.cameras.main.shake(200, 0.006));
    for (let i = 0; i < 12; i++)
      this.partes.push({
        x: t + u(-14, 14),
        y: h,
        vx: u(-70, 70),
        vy: u(-130, -60),
        g: 360,
        suelo: h + u(-3, 3),
        t: 0,
        vida: 0.6,
        i: 3,
        roca: !0,
      });
  }
  pintar() {
    const detras2 = this.detras;
    this.crateres = this.crateres.filter((t) => this.t - t.t0 < 1.1);
    for (const crater of this.crateres) {
      const h = (this.t - crater.t0) / 0.3;
      h < 1 &&
        I(
          this,
          detras2,
          crater.x,
          crater.y,
          crater.r * 0.6 + crater.r * 2.2 * h,
          (crater.r * 0.6 + crater.r * 2.2 * h) * 0.35,
          2,
          h < 0.5 ? 1 : 2,
          h > 0.6,
        );
      const i = this.t - crater.t0 < 0.5;
      I(this, detras2, crater.x, crater.y + 1, crater.r * 0.7, crater.r * 0.25, 1.6, i ? 4 : 5, !i);
    }
    const terremoto2 = this.terremoto;
    if (terremoto2) {
      const t = Math.min(1, (this.t - terremoto2.t0) / 0.45);
      if (t < 1) {
        (I(
          this,
          this.encima,
          terremoto2.x,
          terremoto2.y,
          6 + terremoto2.R * t,
          (6 + terremoto2.R * t) * 0.28,
          3,
          1,
          t > 0.6,
        ),
          I(
            this,
            this.encima,
            terremoto2.x,
            terremoto2.y,
            4 + terremoto2.R * 0.6 * t,
            (4 + terremoto2.R * 0.6 * t) * 0.28,
            2,
            3,
            t > 0.6,
          ));
        const h = 6 + terremoto2.R * 0.55 * Math.min(1, t * 2);
        for (let i = 0; i < 6; i++) {
          const o = (i * v) / 6 + 0.3;
          st(
            this,
            detras2,
            terremoto2.x + Math.cos(o) * 5,
            terremoto2.y + Math.sin(o) * 1.5,
            terremoto2.x + Math.cos(o + 0.25) * h * 0.6,
            terremoto2.y + Math.sin(o + 0.25) * h * 0.18,
            terremoto2.x + Math.cos(o) * h,
            terremoto2.y + Math.sin(o) * h * 0.3,
            5,
          );
        }
      }
    }
    for (const part of this.partes) {
      part.suelo != null &&
        part.y > part.suelo &&
        ((part.y = part.suelo), (part.vy *= -0.3), (part.vx *= 0.6));
      const h = Math.round(part.x),
        i = Math.round(part.y);
      part.roca
        ? (this.pinta(this.delante, h, i, 5),
          this.pinta(this.delante, h + 1, i, 3),
          this.pinta(this.delante, h, i - 1, 2),
          this.pinta(this.delante, h + 1, i - 1, 3))
        : this.pinta(this.delante, h, i, part.i);
    }
    return this.crateres.length > 0 || (terremoto2 && this.t - terremoto2.t0 < 0.45);
  }
}
export { BolaRayo, Cascos, CopiasGiro, EcoHelado, Ecos, FundaAgua, GiroEstela, Manto, Parpadeo };
