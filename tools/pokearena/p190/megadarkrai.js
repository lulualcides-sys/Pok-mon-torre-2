/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import { RADIO, limitarCampo, vistaCamara } from "../../config.js";
import * as vfx from "../../vfx.js";
import { sonar } from "../../sonido.js";
import { rivalesDe, mismoBando, Proyectil, lanzarForma } from "../../habilidades.js";
import { elipse, corona, punto, onda } from "../../pixeles.js";
const D = 11032055,
  P = 8266446,
  I = 4988309,
  j = 14202110,
  U = 328460,
  N = 1710,
  F = 1920,
  $ = 64,
  Q = 262664,
  T = 15980939,
  W = 16099538,
  k = 16777215,
  H = 16774872,
  ft = 12891645,
  ut = [
    "....w....",
    "...wpw...",
    "..wpgpw..",
    "..pgggp..",
    ".wpgygpw.",
    ".pgyyygp.",
    ".pgyyygp.",
    ".lpgygpl.",
    "..lpgpl..",
    "..llpll..",
    "...lpl...",
    "....p....",
    "....l....",
    "....l....",
    "....l....",
  ],
  xt = {
    w: k,
    p: W,
    g: T,
    y: H,
    l: ft,
  },
  z = (o) => o * o * (3 - 2 * o),
  B = (o) => ({
    x: o.x,
    y: o.y - o.alto * 0.55,
  });
function eclipseNegro(luchador, def, extra) {
  const s = def.carga ?? 0.3;
  (luchador.animar(def.anim, s + 0.4, null),
    (luchador.accion = {
      hasta: luchador.t + s + 0.1,
      bloquea: !0,
      lento: 0.2,
      angulo: luchador.angulo,
    }),
    luchador.escena.sim ||
      sonar("aura", luchador.x, {
        tono: 0.4,
        vol: 1.1,
      }),
    luchador.escena.efectos.push(new EclipseNegro(luchador, def, extra)));
}
class EclipseNegro {
  constructor(t, a, s) {
    ((this.l = t),
      (this.e = t.escena),
      (this.h = a),
      (this.extra = s),
      (this.t = 0),
      (this.fase = "carga"),
      (this.v = rivalesDe(t)
        .filter((r) => r && !r.ko)
        .map((r) => ({
          r,
          oscuro: 0,
          libre: !1,
          pluma: null,
          luna: null,
          col: null,
        }))),
      (t.ultiCongelada = this),
      this.e.sim ||
        ((this.bruma = this.e.add.graphics().setDepth(4.6)),
        (this.encima = this.e.add.graphics().setDepth(N)),
        (this.oscuro = null)));
  }
  get noche() {
    return this.fase === "cae" || this.fase === "noche";
  }
  oscuroPara(t) {
    return this.noche && this.v.some((a) => a.r === t && !a.libre);
  }
  update(t) {
    const { l: a, h: s, e: r } = this;
    if (((this.t += t), a.ko && this.fase !== "fin")) return this.fin();
    if (this.fase === "carga") {
      if (this.t < (s.carga ?? 0.3)) return !0;
      ((this.fase = "cae"),
        (this.t = 0),
        r.sim ||
          (onda(r, a.x, a.y, 6, 60, vfx.tono(s, D), {
            dur: 400,
            grosor: 2,
            prof: N,
          }),
          vfx.rafaga(r, "humo", a.x, a.y - a.alto * 0.5, 1968700, 12),
          sonar("hipnosis", a.x, {
            tono: 0.35,
            vol: 1.1,
          })));
    }
    if (
      (this.fase === "cae" && this.t >= s.cae && ((this.fase = "noche"), (this.t = 0)), this.noche)
    ) {
      for (const i of this.v) !i.libre && !i.r.ko && (i.oscuro += t);
      (this.absorber(),
        this.fase === "noche" && this.plumas(t),
        this.fase === "noche" && this.t >= s.dur && this.empezarColapso());
    }
    this.fase === "colapso" && ((this.t2 = (this.t2 ?? 0) + t), this.colapsar(t));
    for (const i of this.v) i.luna && (i.luna.t += t);
    return (
      r.sim || this.pintar(t),
      this.fase === "colapso" && this.t2 >= s.colapso.aviso + s.colapso.agujero + 0.45
        ? this.fin()
        : this.fase === "noche" &&
            this.v.every((i) => i.libre || i.r.ko) &&
            this.v.every((i) => !i.luna || i.luna.t > 0.8)
          ? this.fin()
          : !0
    );
  }
  absorber() {
    const { l: t, h: a, e: s } = this,
      absorbe2 = a.absorbe,
      i = B(t);
    if (absorbe2) {
      for (const efecto of s.efectos)
        if (
          !(
            !(efecto instanceof Proyectil) ||
            !efecto.vivo ||
            efecto.fantasma ||
            !efecto.dueno ||
            mismoBando(efecto.dueno, t)
          ) &&
          !(!this.oscuroPara(efecto.dueno) && !this.v.some((h) => h.r === efecto.dueno)) &&
          !(Math.hypot(efecto.x - i.x, efecto.y - efecto.alt - i.y) > absorbe2.radio)
        ) {
          if (!s.sim) {
            const h = efecto.x,
              e = efecto.y - efecto.alt;
            (vfx.rafaga(s, "chispa", h, e, vfx.tono(a, j), 4),
              (this.tragos = this.tragos ?? []),
              this.tragos.push({
                x0: h,
                y0: e,
                t: 0,
              }));
          }
          ((efecto.quitada = !0), efecto.terminar(!1, !0), at(t));
        }
    }
  }
  plumas() {
    const { l: t, h: a, e: s } = this,
      pluma2 = a.pluma;
    if (pluma2)
      for (const i of this.v)
        i.libre ||
          i.r.ko ||
          (!i.pluma &&
            this.t >= pluma2.tras &&
            (i.pluma = {
              ...pt(t, i.r, pluma2),
              t: 0,
            }),
          i.pluma &&
            ((i.pluma.t = this.t - pluma2.tras),
            !(i.pluma.t < 0.4) &&
              (Math.hypot(i.r.x - i.pluma.x, (i.r.y - i.pluma.y) / 0.65) >
                (pluma2.coge ?? 18) + RADIO * 0.5 ||
                ((i.libre = !0),
                (i.luna = {
                  x: i.pluma.x,
                  y: i.pluma.y - 7,
                  t: 0,
                }),
                s.sim ||
                  (vfx.textoFlotante(s, i.r.x, i.r.y - i.r.alto - 14, "MOONLIGHT!", {
                    color: "#fde68a",
                    dur: 900,
                    sube: 12,
                  }),
                  vfx.rafaga(s, "chispa", i.pluma.x, i.pluma.y - 7, T, 10),
                  sonar("cura", i.r.x, {
                    tono: 1.4,
                  }))))));
  }
  empezarColapso() {
    ((this.fase = "colapso"), (this.t2 = 0));
    for (const t of this.v)
      !t.libre &&
        !t.r.ko &&
        (t.col = {
          x: t.r.x,
          y: t.r.y,
          hecho: !1,
          sig: 0,
        });
    this.e.sim ||
      sonar("aura", this.l.x, {
        tono: 0.3,
        vol: 1.2,
      });
  }
  colapsar(t) {
    const { l: a, h: s, e: r } = this,
      colapso2 = s.colapso,
      radio2 = colapso2.radio;
    for (const h of this.v) {
      const col2 = h.col,
        y = h.r;
      if (!col2 || col2.hecho) continue;
      if (
        this.t2 >= colapso2.aviso &&
        this.t2 < colapso2.aviso + colapso2.agujero &&
        !y.ko &&
        ((col2.sig -= t), col2.sig <= 0)
      ) {
        col2.sig += 0.1;
        const x = col2.x - y.x,
          u = col2.y - y.y,
          dist = Math.hypot(x, u);
        dist > 4 &&
          Math.hypot(x, u / 0.6) < radio2 + 40 &&
          y.recibir(a, {
            silencioso: !0,
            sopla: !0,
            slot: this.extra.slot,
            empuje: (colapso2.atrae * 9 * 0.1) / 5,
            dirX: x / dist,
            dirY: u / dist,
          });
      }
      if (
        this.t2 < colapso2.aviso + colapso2.agujero ||
        ((col2.hecho = !0),
        r.sim ||
          (onda(r, col2.x, col2.y, 10, radio2 + 10, vfx.tono(s, D), {
            dur: 340,
            grosor: 3,
            prof: N,
          }),
          vfx.rafaga(r, "humo", col2.x, col2.y - 12, 1968700, 16),
          vfx.rafaga(r, "chispa", col2.x, col2.y - 12, vfx.tono(s, j), 10),
          r.cameras.main.shake(220, 0.01),
          sonar("explosion", col2.x, {
            tono: 0.6,
          })),
        y.ko || Math.hypot(y.x - col2.x, (y.y - col2.y) / 0.6) > radio2 + RADIO * 0.5)
      )
        continue;
      const d = y.x - col2.x,
        f = y.y - col2.y,
        n = Math.hypot(d, f) || 1,
        c = Math.min(s.danoMax ?? 1 / 0, s.dano + (s.porSegundo ?? 0) * h.oscuro);
      y.recibir(a, {
        desde: {
          x: col2.x,
          y: col2.y,
        },
        dano: c,
        tipo: s.tipo,
        slot: this.extra.slot,
        surge: this.extra.surge,
        aturde: colapso2.aturde ?? 0,
        empuje: 50,
        dirX: d / n,
        dirY: f / n,
        pesado: !0,
      });
    }
  }
  mirador() {
    const t = (this.e.luchadores ?? []).filter((a) => a && a.humano && !a.remoto);
    return t.some((a) => a === this.l || mismoBando(a, this.l))
      ? null
      : (this.v.find((a) => t.includes(a.r)) ?? null);
  }
  pintar(t) {
    const { l: a, h: s, e: r, encima: i } = this;
    (this.bruma.clear(), i.clear());
    const l = vistaCamara(r.cameras.main),
      h = this.mirador();
    let e = null;
    const y = B(a),
      d = Math.hypot(l.w, l.h) + 40;
    if (this.fase === "cae")
      e = {
        x: y.x,
        y: y.y,
        r: z(Math.min(1, this.t / this.h.cae)) * d,
      };
    else if (this.fase === "noche")
      e = {
        lleno: !0,
      };
    else if (this.fase === "colapso" && this.t2 < s.colapso.aviso) {
      const n = (h ?? this.v.find((c) => c.col))?.col;
      if (n) {
        const c = z(this.t2 / s.colapso.aviso);
        e = {
          x: y.x + (n.x - y.x) * c,
          y: y.y + (n.y - 12 - y.y) * c,
          r: d + (26 - d) * c,
        };
      }
    }
    const f = h?.libre;
    if (e && !(f && h.luna.t > 0.75)) {
      if (h) {
        if (
          (this.pintarOscuro(l, e, h, d),
          e.lleno ||
            (E(i, e.x, e.y, e.r, vfx.tono(s, P), 1), E(i, e.x, e.y, e.r - 2, vfx.tono(s, I), 0.7)),
          h.luna)
        ) {
          const n = Math.min(1, h.luna.t / 0.7),
            c = z(n) * d;
          (E(i, h.luna.x, h.luna.y, c, T, 1 - n),
            E(i, h.luna.x, h.luna.y, c - 2, W, 0.8 * (1 - n)));
        }
      } else
        (this.quitarOscuro(),
          this.bruma.fillStyle(656150, 0.42),
          Mt(this.bruma, l, e, []),
          e.lleno || E(i, e.x, e.y, e.r, vfx.tono(s, P), 1));
    } else this.quitarOscuro();
    for (const n of this.v)
      if (n.luna && n !== h && n.luna.t < 0.8) {
        const c = n.luna.t / 0.8;
        E(i, n.luna.x, n.luna.y, 8 + c * 90, T, 1 - c);
      }
    for (const n of this.v) {
      const pluma2 = n.pluma;
      if (!pluma2 || n.libre || !this.noche) continue;
      const x = Math.min(1, pluma2.t / 0.4),
        u = pluma2.x + (x < 1 ? Math.sin(x * 9) * 6 : 0),
        M = dt(pluma2);
      (x >= 1 && E(i, u, M - 7, 14 + Math.sin((r.t ?? this.t) * 6) * 2, T, 0.55), mt(i, u, M));
    }
    if (this.tragos && ((this.tragos = this.tragos.filter((n) => (n.t += t) < 0.4)), !this.oscuro))
      for (const trago of this.tragos) {
        const c = trago.t / 0.4,
          x = z(Math.min(1, c / 0.85)),
          u = trago.x0 + (y.x - trago.x0) * x,
          M = trago.y0 + (y.y - trago.y0) * x,
          p = Math.sin(c * Math.PI) * 12;
        (punto(i, u - ((y.y - trago.y0) / 60) * p, M + ((y.x - trago.x0) / 60) * p, H, 1 - c, 2),
          c > 0.8 &&
            corona(i, y.x, y.y, 6 + (c - 0.8) * 60, 6 + (c - 0.8) * 60, 1, vfx.tono(s, j), 1 - c));
      }
    if (this.fase === "colapso") {
      const colapso2 = s.colapso,
        radio2 = colapso2.radio;
      for (const x of this.v) {
        const col2 = x.col;
        if (col2) {
          if (this.t2 < colapso2.aviso)
            (elipse(i, col2.x, col2.y, radio2, radio2 * 0.6, vfx.tono(s, I), 0.16),
              corona(
                i,
                col2.x,
                col2.y,
                radio2,
                radio2 * 0.6,
                1,
                vfx.tono(s, D),
                Math.floor(this.t2 * 12) % 2 ? 1 : 0.55,
              ));
          else if (this.t2 < colapso2.aviso + colapso2.agujero) {
            const M = (this.t2 - colapso2.aviso) / colapso2.agujero,
              p = 6 + 16 * z(M),
              O = col2.y - 12;
            elipse(i, col2.x, col2.y, radio2, radio2 * 0.6, vfx.tono(s, I), 0.18);
            for (let m = 0; m < 40; m++) {
              const g = (M * 1.6 + m / 40) % 1,
                b = p + (radio2 - p) * (1 - g),
                S = m * 0.157 + g * 5 + this.t2 * 3;
              punto(
                i,
                col2.x + Math.cos(S) * b,
                O + Math.sin(S) * b * 0.6,
                [15984895, j, D, P][m % 4],
                1,
                2,
              );
            }
            (elipse(i, col2.x, O, p + 3, p + 3, 1705520, 1),
              elipse(i, col2.x, O, p, p, 0, 1),
              corona(i, col2.x, O, p + 1, p + 1, 1, vfx.tono(s, P), 1),
              corona(i, col2.x, O, p + 3, p + 3, 1, vfx.tono(s, D), 0.7));
          }
        }
      }
    }
  }
  pintarOscuro(t, a, s, r) {
    const i = this.e,
      l = this.h;
    if (!i.textures.exists("mdkLuz")) {
      const x = $,
        u = i.textures.createCanvas("mdkLuz", x * 2, x * 2),
        M = u.getContext(),
        p = M.createRadialGradient(x, x, 0, x, x, x);
      (p.addColorStop(0, "rgba(255,255,255,1)"),
        p.addColorStop(0.5, "rgba(255,255,255,0.95)"),
        p.addColorStop(1, "rgba(255,255,255,0)"),
        (M.fillStyle = p),
        M.fillRect(0, 0, x * 2, x * 2),
        u.refresh());
    }
    const h = Math.ceil(t.w) + 8,
      e = Math.ceil(t.h) + 8,
      y = Math.floor(t.x) - 4,
      d = Math.floor(t.y) - 4;
    let oscuro2 = this.oscuro;
    ((!oscuro2 || oscuro2.w !== h || oscuro2.h !== e) &&
      (oscuro2 && (oscuro2.rt.destroy(), oscuro2.luz.destroy(), oscuro2.forma.destroy()),
      (oscuro2 = this.oscuro =
        {
          w: h,
          h: e,
          rt: i.add.renderTexture(0, 0, h, e).setOrigin(0).setDepth(F),
          luz: i.make.image({
            key: "mdkLuz",
            add: !1,
          }),
          forma: i.make.graphics({
            add: !1,
          }),
        })),
      oscuro2.rt.setPosition(y, d).clear(),
      a.lleno
        ? oscuro2.rt.fill(Q, 1)
        : (oscuro2.forma
            .clear()
            .fillStyle(Q, 1)
            .fillCircle(a.x - y, a.y - d, a.r),
          oscuro2.rt.draw(oscuro2.forma, 0, 0)));
    const n = s.r,
      c = (l.luz / $) * (1 + Math.sin((i.t ?? this.t) * 3) * 0.03);
    if (
      (oscuro2.luz.setScale(c).setPosition(n.x - y, n.y - n.alto * 0.4 - d),
      oscuro2.rt.erase(oscuro2.luz),
      s.luna)
    ) {
      const x = z(Math.min(1, s.luna.t / 0.7)) * r;
      (oscuro2.forma
        .clear()
        .fillStyle(16777215, 1)
        .fillCircle(s.luna.x - y, s.luna.y - d, x),
        oscuro2.rt.erase(oscuro2.forma, 0, 0));
    }
    for (const list2 of i.children.list)
      list2._profOsc == null &&
        ((list2.depth >= 2e3 && list2.depth < 2100) || list2.depth === 2200) &&
        ((list2._profOsc = list2.depth), list2.setDepth(F - 5));
    this.encima.setDepth(F + 2);
  }
  quitarOscuro() {
    const oscuro2 = this.oscuro;
    if (oscuro2) {
      ((this.oscuro = null), oscuro2.rt.destroy(), oscuro2.luz.destroy(), oscuro2.forma.destroy());
      for (const list2 of this.e.children.list)
        list2._profOsc != null && (list2.setDepth(list2._profOsc), (list2._profOsc = null));
      this.encima?.setDepth(N);
    }
  }
  fin() {
    return ((this.fase = "fin"), this.destroy(), !1);
  }
  destroy() {
    (this.l.ultiCongelada === this && (this.l.ultiCongelada = null),
      this.quitarOscuro(),
      this.bruma?.destroy(),
      this.encima?.destroy(),
      (this.bruma = this.encima = null));
  }
}
function pt(o, t, a) {
  const angulo = Math.atan2(t.y - o.y, t.x - o.x);
  let i = [angulo + 1.1, angulo - 1.1, angulo]
    .map((h) => limitarCampo(t.x + Math.cos(h) * 110, t.y + Math.sin(h) * 110 * 0.65))
    .reduce((h, e) =>
      Math.hypot(e.x - o.x, e.y - o.y) > Math.hypot(h.x - o.x, h.y - o.y) ? e : h,
    );
  const dist = Math.hypot(i.x - o.x, i.y - o.y);
  if (dist < a.lejos) {
    const h = a.lejos / (dist || 1);
    i = limitarCampo(o.x + (i.x - o.x) * h, o.y + (i.y - o.y) * h);
  }
  return {
    x: Math.round(i.x),
    y: Math.round(i.y),
  };
}
const dt = (o) => {
  const t = Math.min(1, o.t / 0.4);
  return o.y - 90 * (1 - z(t)) + (t >= 1 ? Math.round(Math.sin(o.t * 5) * 2) : 0);
};
function mt(o, t, a) {
  ut.forEach((s, r) =>
    [...s].forEach((i, l) => {
      i !== "." && punto(o, Math.round(t) - 4 + l, Math.round(a) - 15 + r, xt[i]);
    }),
  );
}
function E(o, t, a, s, r, i) {
  if (s <= 1 || i <= 0) return;
  o.fillStyle(r, i);
  const l = Math.max(12, Math.ceil(6.283 * s));
  for (let h = 0; h < l; h++) {
    const e = (h / l) * 6.283;
    o.fillRect(Math.round(t + Math.cos(e) * s), Math.round(a + Math.sin(e) * s), 1, 1);
  }
}
function Mt(o, t, a, s) {
  const r = Math.floor(t.y),
    i = Math.ceil(t.y + t.h),
    l = Math.floor(t.x),
    h = Math.ceil(t.x + t.w);
  let e = [],
    y = null,
    d = null;
  const f = () => {
    for (const n of e) o.fillRect(n[0], n[1], n[2], n[3]);
    e = [];
  };
  for (let n = r; n <= i; n++) {
    let c = l,
      x = h;
    const u = [];
    if (!a.lleno) {
      const p = n - a.y;
      if (Math.abs(p) > a.r) c = x + 1;
      else {
        const O = Math.floor(Math.sqrt(a.r * a.r - p * p));
        ((c = Math.max(c, Math.round(a.x) - O)), (x = Math.min(x, Math.round(a.x) + O)));
      }
    }
    if (x >= c) {
      const p = [];
      for (const m of s) {
        const g = n - Math.round(m.y);
        if (m.r <= 0 || Math.abs(g) > m.r) continue;
        const b = Math.floor(Math.sqrt(m.r * m.r - g * g));
        p.push([Math.round(m.x) - b, Math.round(m.x) + b]);
      }
      p.sort((m, g) => m[0] - g[0]);
      let O = c;
      for (const [m, g] of p)
        if (
          !(g < O) &&
          (m > O && u.push(O, Math.min(m, x + 1) - O), (O = Math.max(O, g + 1)), O > x)
        )
          break;
      O <= x && u.push(O, x - O + 1);
    }
    const M = u.join(",");
    if (M === y && d === n - 1) for (const p of e) p[3]++;
    else {
      f();
      for (let p = 0; p < u.length; p += 2) e.push([u[p], n, u[p + 1], 1]);
      y = M;
    }
    d = n;
  }
  f();
}
const ot = 30,
  st = (o) => Math.max(0, ...["rmb", "q"].map((t) => o.kit?.[t]?.luz?.max ?? 0)),
  luzDe = (o) => (o?.mega ? (o.est?.luzTragada?.n ?? 0) : 0);
function at(o) {
  const t = st(o);
  t &&
    (it(o),
    !o.remoto &&
      (o.ponerEstado("luzTragada", ot, {
        n: Math.min(t, luzDe(o) + 1),
      }),
      (o.est.luzTragada.hasta = o.t + ot)));
}
const gt = (o, t, a) =>
  o instanceof Proyectil &&
  o.vivo &&
  !o.fantasma &&
  o.dueno &&
  !mismoBando(o.dueno, t) &&
  !(a !== "e" && (o.extra?.slot === "e" || o.extra?.comoUlti));
function it(o) {
  o.escena.sim ||
    o.ojoLuz?.vivo ||
    o.escena.programar(0, () => {
      o.ojoLuz?.vivo || o.escena.efectos.push((o.ojoLuz = new Ot(o)));
    });
}
class Ot {
  constructor(t) {
    ((this.l = t),
      (this.e = t.escena),
      (this.vivo = !0),
      (this.t = 0),
      (this.g = this.e.add.graphics()));
  }
  update(t) {
    const a = this.l;
    if (a.ko || !a.mega || a.escena !== this.e) return !1;
    this.t += t;
    const s = this.g,
      r = luzDe(a);
    if ((s.clear(), !r)) return !0;
    s.setDepth(a.spr.depth + 1);
    const i = a.x,
      l = a.y - a.alto - 6,
      h = 12 + r * 1.5;
    for (let e = 0; e < r; e++) {
      const y = this.t * 2.2 + (e / r) * 6.283,
        d = Math.round(i + Math.cos(y) * h),
        f = Math.round(l + Math.sin(y) * h * 0.35),
        n = Math.sin(y) < 0;
      (s.fillStyle(I, n ? 0.5 : 0.8),
        s.fillRect(d - 2, f - 1, 5, 3),
        s.fillRect(d - 1, f - 2, 3, 5),
        s.fillStyle(j, n ? 0.6 : 1),
        s.fillRect(d - 1, f - 1, 3, 3),
        s.fillStyle(k, n ? 0.7 : 1),
        s.fillRect(d, f, 1, 1));
    }
    return (
      r >= st(a) && corona(s, i, l, h + 4 + Math.sin(this.t * 8), (h + 4) * 0.35, 1, j, 0.45),
      !0
    );
  }
  destroy() {
    ((this.vivo = !1), this.g?.destroy(), this.l.ojoLuz === this && (this.l.ojoLuz = null));
  }
}
function maquinar(luchador, def, extra) {
  const escena2 = luchador.escena;
  (luchador.ponerEstado("potencia", def.dur, {
    nivel: 0,
    mult: def.mult ?? 1,
    vel: 1,
    reduce: 0,
    cadencia: 1,
    calor: 1,
    color: vfx.tono(def, D),
  }),
    luchador.accion?.permite?.includes(extra?.slot) ||
      (luchador.animar(def.anim, 0.7, null),
      (luchador.accion = {
        hasta: luchador.t + (def.quieto ?? 0.4),
        bloquea: !0,
        lento: 0.3,
      })),
    escena2.sim ||
      (vfx.textoFlotante(
        escena2,
        luchador.x,
        luchador.y - luchador.alto - 8,
        def.texto ?? "NASTY PLOT!",
        {
          color: "#f0abfc",
          dur: 900,
        },
      ),
      sonar("hipnosis", luchador.x, {
        tono: 0.5,
        vol: 0.9,
      })),
    it(luchador),
    escena2.efectos.push(new RayoOjo(luchador, def, extra)));
}
const K = 14362487,
  _ = 16020150,
  bt = 10295117,
  J = 16502760,
  At = [-26, -14, 0, 14, 26],
  et = 0.4;
class RayoOjo {
  constructor(t, a, s) {
    ((this.l = t),
      (this.h = a),
      (this.extra = s),
      (this.e = t.escena),
      (this.t = 0),
      (this.agarres = []),
      this.e.sim || ((this.atras = this.e.add.graphics()), (this.delante = this.e.add.graphics())));
  }
  update(t) {
    const { l: a, h: s, e: r } = this,
      radio2 = s.traga.radio,
      l = B(a);
    if (((this.t += t), a.ko || this.t >= s.dur)) return !1;
    for (const efecto of r.efectos)
      if (
        !(
          !gt(efecto, a, this.extra?.slot) ||
          Math.hypot(efecto.x - l.x, efecto.y - efecto.alt - l.y) > radio2
        )
      ) {
        if (!r.sim) {
          const e = Math.max(0, Math.min(4, Math.round((efecto.x - a.x) / 14) + 2));
          ((this.agarres = this.agarres.filter((y) => y.i !== e)),
            this.agarres.push({
              i: e,
              x0: efecto.x,
              y0: efecto.y - efecto.alt,
              t: 0,
            }),
            sonar("golpe", a.x, {
              tono: 0.5,
              vol: 0.5,
            }));
        }
        ((efecto.quitada = !0), efecto.terminar(!1, !0), at(a));
      }
    return (r.sim || this.pintar(t), !0);
  }
  pintar(t) {
    const { atras: a, delante: s, h: r, l: i } = this,
      l = this.t,
      dur2 = r.dur;
    (a.clear(), s.clear(), a.setDepth(i.spr.depth - 0.5), s.setDepth(i.spr.depth + 0.5));
    const e = l < 0.18 ? z(l / 0.18) : l > dur2 - 0.2 ? 1 - z((l - (dur2 - 0.2)) / 0.2) : 1;
    if (e <= 0.02) return;
    (elipse(a, i.x, i.y + 1, 32 * e, 9 * e, U, 0.85),
      elipse(a, i.x, i.y + 1, 30 * e, 8 * e, 1705520, 0.6),
      (this.agarres = this.agarres.filter((f) => (f.t += t) < et)));
    const y = vfx.tono(r, P),
      d = 0.3;
    At.forEach((f, n) => {
      const c = {
          x: i.x + f * e,
          y: i.y + 2 - Math.abs(f) * 0.08,
        },
        x = (26 + (n % 2) * 8) * e;
      let u = {
          x: c.x + Math.sin(l * 2.2 + n) * 8 + f * 0.3,
          y: c.y - x,
        },
        M = null;
      const p = this.agarres.find((m) => m.i === n);
      if (p) {
        const m = p.t / et;
        if (m < d) {
          const g = z(m / d);
          u = {
            x: u.x + (p.x0 - u.x) * g,
            y: u.y + (p.y0 - u.y) * g,
          };
        } else {
          const g = z((m - d) / (1 - d));
          u = {
            x: p.x0 + (c.x - p.x0) * g,
            y: p.y0 + (c.y - 4 - p.y0) * g,
          };
        }
        m >= d * 0.8 && (M = u);
      }
      const O = [];
      for (let m = 0; m <= 40; m++) {
        const g = m / 40,
          b = Math.sin(g * Math.PI) * (p ? 6 : 4) * Math.sin(l * 3 + n);
        O.push([
          c.x + (u.x - c.x) * g + b,
          c.y + (u.y - c.y) * g - Math.sin(g * Math.PI) * 6,
          2.6 * (1 - g) + 0.6,
        ]);
      }
      s.fillStyle(y, 1);
      for (const [m, g, b] of O)
        s.fillRect(
          Math.round(m - b + 1),
          Math.round(g - b),
          Math.round(2 * b + 1),
          Math.round(2 * b + 1),
        );
      s.fillStyle(U, 1);
      for (const [m, g, b] of O)
        s.fillRect(
          Math.round(m - b),
          Math.round(g - b),
          Math.round(2 * b + 1),
          Math.round(2 * b + 1),
        );
      for (const m of [-1, 0, 1]) {
        const g = 5 - Math.abs(m) * 2;
        for (let b = 0; b <= 4; b++) {
          const S = b / 4;
          (punto(s, u.x + m * 4 * S, u.y - g * S, U),
            punto(s, u.x + m * 4 * S + 1, u.y - g * S, j));
        }
        punto(s, u.x + m * 4 + 1, u.y - g, k);
      }
      M && (punto(s, M.x - 1, M.y - 1, H, 1, 3), punto(s, M.x, M.y, k));
    });
    for (let f = 0; f < 6; f++) {
      const n = (l * 0.9 + f / 6) % 1;
      punto(
        s,
        i.x - 16 + f * 6 + Math.sin(l * 4 + f) * 2,
        i.y - 6 - n * 40,
        f % 2 ? K : _,
        (1 - n) * e,
      );
    }
  }
  destroy() {
    (this.atras?.destroy(), this.delante?.destroy());
  }
}
function rayoOjo(luchador, def, extra) {
  const s = luzDe(luchador),
    r = def.luz ?? {},
    i = {
      ...def,
      forma: "chorro",
      luzN: s,
      ...(s && {
        dano: def.dano + s * (r.dano ?? 0),
        ancho: def.ancho + s * (r.ancho ?? 0),
      }),
    };
  return (
    s &&
      (luchador.escena.sim ||
        vfx.textoFlotante(
          luchador.escena,
          luchador.x,
          luchador.y - luchador.alto - 10,
          s >= (r.max ?? 99) ? "ALL THE LIGHT!" : `LIGHT x${s}`,
          {
            color: "#f0abfc",
            dur: 800,
          },
        ),
      luchador.remoto ||
        luchador.programar(def.carga ?? 0.3, () => {
          luchador.est.luzTragada && delete luchador.est.luzTragada;
        })),
    lanzarForma(luchador, i, extra)
  );
}
const zt = 620,
  St = 0.14,
  rt = (o, t, a) => Math.sin(o * 0.14 - t * 28) * a * Math.min(1, o / 15),
  pintarOjoDarkrai = {
    carga(o, t, a, s) {
      const r = o.g,
        i = a.x,
        l = a.y - a.alt,
        h = o.h.luzN ?? 0,
        e = 1 + s * 3 + h * 0.3;
      (elipse(r, i, l, e, e, _, 0.6),
        elipse(r, i, l, 1 + s * 2, 1 + s * 2, J, 1),
        punto(r, i, l, k));
      for (let y = 0; y < 3; y++) {
        const d = (1 - ((s * 3 + y / 3) % 1)) * 12;
        corona(r, i, l, d, d, 1, _, 0.7 * s);
      }
    },
    haz(o, t) {
      const a = o.g,
        s = o.h,
        r = s.luzN ?? 0,
        { S: i, cola: l, frente: h, dispara: e, tc: y } = t,
        d = (2.5 + r * 0.8) * (e ? Math.min(1, y / 0.08) : Math.max(0, 1 - (y - o.dur) / 0.25));
      for (const f of i) {
        for (let c = Math.max(0, l); c <= h; c += 1) {
          const x = rt(c, y, d),
            u = t.punto(f, c, x),
            M = t.punto(f, c, x - 1),
            p = t.punto(f, c, x + 1);
          if ((punto(a, M.x, M.y, _), punto(a, p.x, p.y, K), punto(a, u.x, u.y, k), c % 4 === 0)) {
            const O = t.punto(f, c, 0);
            punto(a, O.x, O.y, bt, 0.6);
          }
        }
        const n = s.pulsos ?? 5;
        for (let c = 0; c < n; c++) {
          const x = (y - c * St) * zt;
          if (x < 0 || x < l || x > h) continue;
          const u = t.punto(f, x, rt(x, y, d)),
            M = 2.5 + r * 0.5;
          (elipse(a, u.x, u.y, M + 1, M + 1, _, 0.8),
            elipse(a, u.x, u.y, M, M, J, 1),
            punto(a, u.x, u.y, k));
        }
        if (e) {
          const c = t.punto(f, Math.max(0, l)),
            x = 2 + r * 0.3;
          (elipse(a, c.x, c.y, x, x, J, 1), punto(a, c.x, c.y, k));
        }
      }
    },
    impacto(o, t, a) {
      const s = o.e,
        r = o.fijo?.ang ?? o.ang,
        i = t.x - Math.cos(r) * 6,
        l = t.y - t.alto * 0.5 - Math.sin(r) * 4;
      (vfx.rafaga(s, "chispa", i, l, _, a ? 10 : 3),
        a &&
          (onda(s, i, l, 4, 22, K, {
            dur: 260,
            grosor: 1,
            sy: 1,
            prof: 1500,
          }),
          vfx.impacto(s, i, l, k, 2),
          s.cameras.main.shake(200, 0.006)));
    },
  },
  L = [328458, 1705520, 3018853, 4988309, 8266446, 11032055, 14202110, 15984895],
  anillosOscuros = {
    vuelo(o) {
      if (o.e.sim || !o.g) return;
      const t = o.g.clear(),
        a = o.x,
        s = o.y - o.alt,
        r = Math.cos(o.ang),
        i = Math.sin(o.ang),
        l = o.recorrido / (o.h.vel || 240),
        h = (d, f) => [a + r * d - i * f, s + i * d + r * f];
      for (let d = 0; d < 4; d++) {
        const f = (l * 3.2 + d / 4) % 1,
          n = -4 - f * 18,
          c = 5 + f * 9,
          x = 1 - f;
        for (let u = 0; u < 48; u++) {
          const M = (u / 48) * 6.283,
            p = Math.cos(M),
            O = Math.sin(M) * c,
            [m, g] = h(n + p * 2.4, O);
          punto(t, m, g, p > 0 ? L[6] : L[2], x);
          const [b, S] = h(n + p * 2.4 - 1, O);
          punto(t, b, S, L[1], x * 0.9);
        }
      }
      (elipse(t, a, s, 8, 8, L[4]), elipse(t, a, s, 7, 7, L[1]), elipse(t, a, s, 5, 5, L[0]));
      const [e, y] = h(3, -2);
      punto(t, e, y, L[6]);
      for (let d = 0; d < 48; d++) {
        const f = (d / 48) * 6.283,
          [n, c] = h(3 + Math.cos(f) * 2.5, Math.sin(f) * 11);
        punto(t, n, c, Math.cos(f) > 0 ? L[7] : L[5]);
      }
    },
    fin(o) {
      const t = o.e;
      if (t.sim) return;
      const a = o.x,
        s = o.y - o.alt;
      t.programar(0, () => t.efectos.push(new OjoDarkrai(t, a, s)));
    },
  };
class OjoDarkrai {
  constructor(t, a, s) {
    ((this.e = t),
      (this.x = a),
      (this.y = s),
      (this.t = 0),
      (this.g = t.add.graphics().setDepth(1500)));
  }
  update(t) {
    this.t += t;
    const a = this.t / 0.3;
    if (a >= 1) return !1;
    const s = this.g.clear();
    for (let r = 0; r < 3; r++) {
      const i = 4 + (a + r * 0.25) * 18;
      corona(
        s,
        this.x,
        this.y,
        i,
        i,
        1,
        r ? L[3] : L[5],
        Math.max(0, Math.min(1, 1 - a - r * 0.15)),
      );
    }
    return (elipse(s, this.x, this.y, 5 * (1 - a), 5 * (1 - a), L[0]), !0);
  }
  destroy() {
    this.g?.destroy();
  }
}
const nt = (o) => (o?.efectos ?? []).filter((t) => t instanceof EclipseNegro && t.fase !== "fin");
function aOscuras(escena2, luchador) {
  return !escena2 || !luchador
    ? !1
    : nt(escena2.escena).some(
        (a) =>
          a.l === luchador &&
          a.oscuroPara(escena2) &&
          Math.hypot(luchador.x - escena2.x, luchador.y - escena2.y) > a.h.luz,
      );
}
function plumaPara(luchador) {
  for (const t of nt(luchador?.escena)) {
    const a = t.v.find((s) => s.r === luchador && !s.libre && s.pluma && s.pluma.t >= 0.4);
    if (a && t.fase === "noche") return a.pluma;
  }
  return null;
}
function perfilEclipse(perfil, def) {
  ((perfil.tipo = "area"), (perfil.alcance = 2e3), (perfil.retardo = (def.carga ?? 0.3) + def.cae));
}
const FORMAS_MEGADARKRAI = {
    eclipseNegro: eclipseNegro,
    maquinar: maquinar,
    rayoOjo: rayoOjo,
  },
  PINTORES_MEGADARKRAI = {
    ojoDarkrai: pintarOjoDarkrai,
  },
  BALAS_MEGADARKRAI = {
    anillosOscuros: anillosOscuros,
  };
export {
  BALAS_MEGADARKRAI,
  FORMAS_MEGADARKRAI,
  PINTORES_MEGADARKRAI,
  aOscuras,
  luzDe,
  perfilEclipse,
  plumaPara,
};
