import * as vfx from "../../vfx.js";
const A = 0.2,
  R = 0.04,
  D = 0.24;
class Proa {
  constructor(o, n, l) {
    const escena2 = o.escena;
    (Object.assign(this, {
      l: o,
      h: n,
      e: escena2,
      t: 0,
      sig: 0,
      arcos: [],
      motas: [],
      aro: null,
      vivo: !0,
      dash: o.dash,
    }),
      (this.c = Math.cos(l)),
      (this.s = Math.sin(l)),
      (this.P = vfx.PALETAS_VFX[vfx.paletaDe(n)] ?? vfx.PALETAS_VFX.acero),
      (this.R = Math.round(Math.max(10, o.alto * 0.55))),
      (this.detras = escena2.add.graphics()),
      (this.delante = escena2.add.graphics()));
  }
  centro() {
    const o = this.l;
    return {
      x: o.x,
      y: o.y - o.alto * 0.5 - o.salto,
    };
  }
  update(o) {
    const { l: n, h: l } = this;
    if (!this.vivo) return !1;
    this.t += o;
    const r = n.dash && n.dash === this.dash && !n.ko,
      f = !!this.dash.golpeado;
    if (f && !this.aro) {
      const t = this.dash.golpeados && [...this.dash.golpeados][0],
        c = t
          ? {
              x: (t.x + n.x) / 2,
              y: t.y - t.alto * 0.5,
            }
          : this.centro();
      this.aro = {
        x: c.x,
        y: c.y,
        t: 0,
      };
      for (let h = 0; h < 9; h++) {
        const s = (h / 9) * Math.PI * 2 + (h % 3) * 0.1,
          a = 100 + (h % 4) * 18;
        this.motas.push({
          x: c.x,
          y: c.y,
          vx: Math.cos(s) * a,
          vy: Math.sin(s) * a,
          t: 0,
          vida: 0.22 + (h % 3) * 0.04,
        });
      }
    }
    if (r && !f && this.t >= this.sig) {
      const centro2 = this.centro();
      (this.arcos.push({
        t0: this.t,
        x: centro2.x,
        y: centro2.y,
      }),
        (this.sig = this.t + R));
    }
    this.arcos = this.arcos.filter((t) => this.t - t.t0 < A);
    for (const mota of this.motas)
      ((mota.t += o), (mota.x += mota.vx * o), (mota.y += mota.vy * o));
    ((this.motas = this.motas.filter((t) => t.t < t.vida)), this.aro && (this.aro.t += o));
    const u = this.aro && this.aro.t < D;
    return !r && !this.arcos.length && !this.motas.length && !u
      ? this.destroy()
      : (this.pintar(r && !f, u), !0);
  }
  arco(o, n, l, r, f, u, t) {
    const { c, s: h, P: s } = this,
      a = Math.ceil(r + u + 3);
    for (let i = Math.floor(l - a); i <= l + a; i++)
      for (let e = Math.floor(n - a); e <= n + a; e++) {
        const d = e - n,
          M = i - l,
          y = d * c + M * h,
          p = -d * h + M * c,
          angulo = Math.atan2(p, y);
        if (Math.abs(angulo) > f) continue;
        const x = u * (1 - (Math.abs(angulo) / f) ** 2),
          v = Math.hypot(y, p) - r;
        if (
          x < 0.6 ||
          Math.abs(v) > x / 2 ||
          (t > 0.5 && (e + i) & 1) ||
          (t > 0.78 && ((e >> 1) + i) % 2)
        )
          continue;
        const P = v > x / 2 - 1 ? (t < 0.3 ? 5 : 4) : v < -x / 2 + 1 ? 2 : t < 0.25 ? 0 : 1;
        (o.fillStyle(s[P], 1), o.fillRect(e, i, 1, 1));
      }
  }
  pintar(o, n) {
    const { l, R: r, c: f, s: u, P: t } = this,
      detras2 = this.detras,
      delante2 = this.delante;
    (detras2.clear(),
      delante2.clear(),
      detras2.setDepth(l.spr.depth - 1),
      delante2.setDepth(l.spr.depth + 1));
    for (const arco2 of this.arcos) {
      const a = this.t - arco2.t0,
        i = Math.max(0.12, a / A),
        e = r + 5 + i * 10,
        d = r + 4 - e - a * 30;
      this.arco(
        detras2,
        Math.round(arco2.x + f * d),
        Math.round(arco2.y + u * d),
        e,
        Math.min(1.75, 1 + i * 0.9),
        4.6 * (1 - i) + 1.2,
        i,
      );
    }
    if (o) {
      const centro2 = this.centro(),
        a = this.dash.dur ?? 0.2,
        i = Math.max(0.5, Math.min(1, this.t / (a * 0.3)));
      this.arco(
        delante2,
        Math.round(centro2.x),
        Math.round(centro2.y),
        (r + 5) * i,
        1.05,
        6.4 * i,
        0,
      );
    }
    if (n) {
      const aro2 = this.aro,
        a = 1 - (1 - aro2.t / D) ** 2,
        i = 3 + a * 18,
        e = 5.4 * (1 - a) + 1,
        d = Math.ceil(i + e);
      for (let M = Math.floor(aro2.y - d); M <= aro2.y + d; M++)
        for (let y = Math.floor(aro2.x - d); y <= aro2.x + d; y++) {
          const p = Math.hypot(y - aro2.x, M - aro2.y) - i;
          Math.abs(p) > e / 2 ||
            (a > 0.5 && (y + M) & 1) ||
            (delante2.fillStyle(t[p > e / 2 - 1 ? (a < 0.4 ? 4 : 5) : p < -e / 2 + 1 ? 1 : 0], 1),
            delante2.fillRect(y, M, 1, 1));
        }
    }
    for (const mota of this.motas) {
      const a = [0, 1, 2, 3, 4][Math.min(4, Math.floor((mota.t / mota.vida) * 5))];
      (delante2.fillStyle(t[a], 1),
        delante2.fillRect(Math.round(mota.x), Math.round(mota.y), 1, 1));
    }
  }
  destroy() {
    return (
      (this.vivo = !1),
      this.detras?.destroy(),
      this.delante?.destroy(),
      (this.detras = this.delante = null),
      !1
    );
  }
}
export { Proa };
