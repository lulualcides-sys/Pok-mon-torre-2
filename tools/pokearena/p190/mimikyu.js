/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import { limitarCampo, PANTALLA } from "../../config.js";
import { filaDesdeAngulo, dexAspecto } from "../../sprites.js";
import * as vfx from "../../vfx.js";
import * as pixeles from "../../pixeles.js";
import { sonar } from "../../sonido.js";
import { rivalesDe, oculto, tocaCuerpo, mismoBando } from "../../habilidades.js";
const COLOR_SOMBRA_CLARA = 10980346,
  COLOR_LLAMA = 8141549,
  COLOR_HUMO = 3018853,
  anguloAlObjetivo = (t) => Math.atan2(t.ay - t.y, t.ax - t.x);
class Camuflaje {
  constructor(luchador, def) {
    ((this.l = luchador),
      (this.o = def),
      (this.t = 0),
      (this.usado = luchador.ultimoAtaque),
      (this.vida = luchador.hp),
      (this.h = {
        radio: 46,
      }),
      (this.camuflaje = !0),
      (luchador.enHumo = this));
  }
  update(dt) {
    const { l: luchador, o: def } = this;
    return (
      (this.t += dt),
      luchador.ko ||
      luchador.enHumo !== this ||
      this.t >= def.dur ||
      luchador.ultimoAtaque !== this.usado ||
      luchador.hp < this.vida
        ? this.destroy()
        : !0
    );
  }
  destroy() {
    const { l: a } = this;
    return (
      a.enHumo === this &&
        ((a.enHumo = null),
        a.spr.setAlpha(1),
        a.sombra.setAlpha(0.45),
        vfx.rafaga(a.escena, "humo", a.x, a.y - a.alto * 0.5, COLOR_HUMO, 5)),
      !1
    );
  }
}
function esconderse(luchador, def) {
  const escena2 = luchador.escena;
  (escena2.programar(0, () => {
    luchador.ko || escena2.efectos.push(new Camuflaje(luchador, def));
  }),
    def.critico && luchador.ponerEstado("criticoListo", def.critico));
}
const COLOR_TRAPO = 14272650;
function vigilarTrapo(luchador) {
  const trapo2 = luchador.def.trapo,
    e = !!trapo2 && !!luchador.est.roto,
    escena2 = luchador.escena;
  if (luchador.ko) return;
  if (e !== !!luchador.trapoRoto) {
    if (((luchador.trapoRoto = e), !trapo2)) return;
    const r = luchador.y - luchador.alto * 0.5;
    e
      ? ((luchador.trapoHasta = luchador.est.roto.hasta),
        vfx.textoFlotante(
          escena2,
          luchador.x,
          luchador.y - luchador.alto - 16,
          "DISGUISE BUSTED!",
          {
            color: "#fde68a",
            dur: 900,
            sube: 10,
          },
        ),
        vfx.rafaga(escena2, "humo", luchador.x, r, COLOR_TRAPO, 12),
        vfx.rafaga(escena2, "chispa", luchador.x, r, COLOR_LLAMA, 8),
        escena2.sim || trozosTrapo(escena2, luchador.x, r - 4),
        escena2.hitstop?.(70),
        sonar("clash", luchador.x, {
          tono: 0.8,
        }))
      : luchador.t >= luchador.trapoHasta - 0.1 &&
        (vfx.textoFlotante(escena2, luchador.x, luchador.y - luchador.alto - 16, "MENDED!", {
          color: "#fde68a",
          dur: 800,
          sube: 10,
        }),
        vfx.rafaga(escena2, "chispa", luchador.x, r, COLOR_TRAPO, 10),
        sonar("escudo", luchador.x, {
          tono: 1.4,
          vol: 0.5,
        }));
  }
  e && (luchador.trapoHasta = luchador.est.roto.hasta);
  const o = e ? trapo2.dex : luchador.dexActual;
  trapo2 && luchador.dexSin !== o && luchador.cambiarForma(o);
}
function trozosTrapo(escena, x2, y2) {
  const graficos = pixeles.filas(escena).setDepth(1495),
    suelo = y2 + 16,
    trozos = Array.from(
      {
        length: 9,
      },
      (h, i) => ({
        x: x2,
        y: y2,
        vx: Math.cos(i * 0.7 + 0.2) * (40 + (i % 3) * 22),
        vy: -70 - (i % 4) * 22,
        w: 3 + (i % 3),
        c: i % 4 === 3 ? 2760493 : i % 2 ? COLOR_TRAPO : 12033119,
        f: i,
      }),
    );
  let tiempo = 0;
  escena.programar(0, () =>
    escena.efectos.push({
      update(h) {
        if (((tiempo += h), graficos.clear(), tiempo > 0.9)) return this.destroy();
        for (const i of trozos) {
          i.y < suelo &&
            ((i.vy += 300 * h), (i.x += i.vx * h), (i.y = Math.min(suelo, i.y + i.vy * h)));
          const c = i.y >= suelo ? 1 : Math.abs(Math.sin(tiempo * 12 + i.f)),
            u = i.w,
            d = tiempo > 0.6 ? 1 - (tiempo - 0.6) / 0.3 : 1;
          (pixeles.elipse(
            graficos,
            i.x,
            i.y,
            u + 1,
            Math.max(1, (u - 1) * c) + 1,
            2760493,
            d * 0.8,
          ),
            pixeles.elipse(graficos, i.x, i.y, u, Math.max(1, (u - 1) * c), i.c, d));
        }
        return !0;
      },
      destroy() {
        return (graficos.destroy(), !1);
      },
    }),
  );
}
const ESCALA_ISO = 0.6,
  soloMaquina = (t) => {
    const a = (t.escena.luchadores ?? [t, t.rival]).filter((e) => e?.humano);
    return !a.length || a.some((e) => mismoBando(e, t));
  },
  COLOR_ARANAZO = 15324671,
  COLOR_ARANAZO_BRILLO = 16643327;
function efectoZarpazo(escena, luchador, ang, lado) {
  if (escena.sim) return;
  const graficos = pixeles.filas(escena).setDepth(1500),
    cos2 = Math.cos(ang),
    sin2 = Math.sin(ang);
  let tiempo = 0;
  escena.programar(0, () =>
    escena.efectos.push({
      update(i) {
        if (((tiempo += i), graficos.clear(), tiempo >= 0.24)) return this.destroy();
        for (let c = 0; c < 3; c++) {
          const u = (tiempo - c * 0.025) / 0.17;
          if (u <= 0 || u >= 1) continue;
          const d = (c - 1) * 5 - 9,
            p = (c === 1 ? 0.62 : 0.48) * Math.min(1, u * 2.5),
            v = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4,
            l = luchador.x + cos2 * d - sin2 * (c - 1) * 1.5 * lado,
            f = luchador.y - luchador.alto * 0.45 + sin2 * d + cos2 * (c - 1) * 1.5 * lado;
          (pixeles.luna(graficos, l, f, 10, ang, p, 2.6, COLOR_ARANAZO, v),
            pixeles.luna(graficos, l, f, 10, ang, p * 0.7, 1.2, COLOR_ARANAZO_BRILLO, v));
        }
        return !0;
      },
      destroy() {
        return (graficos.destroy(), !1);
      },
    }),
  );
}
class Muneco {
  constructor(a, e, s, o, r) {
    ((this.l = a),
      (this.e = a.escena),
      (this.h = e),
      (this.extra = s),
      (this.x = o),
      (this.y = r),
      (this.t = 0),
      (this.vivo = !0),
      (this.salta = null),
      (this.dados = 0),
      (this.g = this.e.sim ? null : this.e.add.graphics()),
      (this.dex = dexAspecto(a.dexActual, a.aspectoSprites, this.e.manifiesto)),
      (this.esc =
        PANTALLA.z < 2 ? ESCALA_ISO : Math.round(ESCALA_ISO * a.escala * PANTALLA.z) / PANTALLA.z),
      (this.spr = this.e.sim
        ? null
        : this.e.add.sprite(o, r, a.spr.texture.key).setOrigin(a.spr.originX, a.spr.originY)));
  }
  dentro(a, e = this.h.radio) {
    return Math.hypot(a.x - this.x, (a.y - this.y) / 0.65) < e;
  }
  amenaza(a) {
    return (
      a !== this.l &&
      this.salta != null &&
      Math.hypot(a.x - this.x, a.y - this.y) < this.h.radioGolpe
    );
  }
  update(a) {
    const { l: e, h: s, e: o } = this;
    if (((this.t += a), !this.vivo || e.ko)) return this.destroy();
    if (this.salta == null) {
      if (s.dur && this.t >= s.dur)
        return (
          soloMaquina(e) && vfx.rafaga(o, "humo", this.x, this.y - 6, COLOR_HUMO, 4),
          this.destroy()
        );
      this.t >= s.arma &&
        rivalesDe(e).some((r) => r && !r.ko && !r.est.vuelo && !(r.salto > 8) && this.dentro(r)) &&
        this.saltar();
    } else if (
      ((this.salta += a), this.dados < s.golpes && this.salta >= 0.25 + this.dados * s.cada)
    )
      this.clavar();
    else if (this.dados >= s.golpes && this.salta > 0.45 + s.golpes * s.cada)
      return (vfx.rafaga(o, "humo", this.x, this.y - 6, COLOR_HUMO, 6), this.destroy());
    return (this.pintar(), !0);
  }
  saltar() {
    const { l: a, h: e, e: s, x: o, y: r } = this;
    ((this.salta = 0),
      pixeles.onda(s, o, r, 6, e.radio, COLOR_SOMBRA_CLARA, {
        dur: 300,
        grosor: 2,
      }),
      vfx.rafaga(s, "humo", o, r - 6, COLOR_HUMO, 10),
      vfx.rafaga(s, "chispa", o, r - 10, COLOR_SOMBRA_CLARA, 8),
      sonar("fantasma", o, {
        tono: 0.6,
        vol: 1,
      }));
    for (const rival of rivalesDe(a))
      rival &&
        !rival.ko &&
        this.dentro(rival, e.radio + 10) &&
        rival.recibir(a, {
          silencioso: !0,
          asusta: e.asusta,
          desde: {
            x: o,
            y: r,
          },
        });
  }
  clavar() {
    const { l: a, h: e, e: s, x: o, y: r } = this;
    this.dados++;
    for (const rival of rivalesDe(a)) {
      if (!rival || rival.ko || !this.dentro(rival, e.radioGolpe)) continue;
      const h = rival.x - o,
        i = rival.y - r,
        c = Math.hypot(h, i) || 1;
      rival.recibir(a, {
        desde: {
          x: o,
          y: r,
        },
        dano: e.dano,
        tipo: e.tipo,
        empuje: 0,
        dirX: h / c,
        dirY: i / c,
        slot: this.extra.slot,
        surge: this.extra.surge,
        tick: this.dados > 1,
      });
      const u = this.dados % 2 ? 1 : -1;
      (efectoZarpazo(s, rival, Math.atan2(i, h) + 0.5 * u, u),
        vfx.rafaga(s, "chispa", rival.x, rival.y - rival.alto * 0.5, COLOR_ARANAZO, 2));
    }
    sonar("tajo", o, {
      tono: 1.4,
      vol: 0.4,
    });
  }
  pintar() {
    const { g: a, spr: e, h: s, x: o, y: r, l: n, e: h } = this;
    if (!a) return;
    const i = this.salta != null,
      c = Math.min(1, this.t / s.arma);
    let u = null,
      d = 1e9;
    for (const rival of rivalesDe(n)) {
      if (!rival || rival.ko || oculto(rival)) continue;
      const dist = Math.hypot(rival.x - o, rival.y - r);
      dist < d && ((d = dist), (u = rival));
    }
    const p = u ? Math.atan2(u.y - r, u.x - o) : Math.PI / 2,
      v = h.anims.exists(`${this.dex}-Strike-${filaDesdeAngulo(p)}`) ? "Strike" : "Attack",
      l = `${this.dex}-${i ? v : "Idle"}-${filaDesdeAngulo(p)}`;
    (l !== this.clave || (i && this.dados !== this.visto)) &&
      h.anims.exists(l) &&
      (e.play(l), (this.clave = l), (this.visto = this.dados));
    const f = i
      ? Math.abs(Math.sin(this.salta * 14)) * 5
      : this.t < 0.15
        ? (0.15 - this.t) * 90
        : 0;
    e.setScale(this.esc)
      .setPosition(Math.round(o), Math.round(r - n.pies * (this.esc / n.escala) - f))
      .setDepth(10 + Math.round(r));
    const M = soloMaquina(n),
      x = i ? 1 : M ? 1 - 0.45 * c : 1 - c;
    (e.setAlpha(x),
      a.clear(),
      a.setDepth(5),
      x > 0 && pixeles.elipse(a, o, r, 6, 2, 0, 0.4 * x),
      M &&
        !i &&
        c >= 1 &&
        pixeles.corona(a, o, r, s.radio, s.radio * 0.65, 1, COLOR_SOMBRA_CLARA, 0.22, 1));
  }
  destroy() {
    return (
      (this.vivo = !1),
      this.g?.destroy(),
      (this.g = null),
      this.spr?.destroy(),
      (this.spr = null),
      !1
    );
  }
}
function munecoTrampa(luchador, def, extra) {
  const escena2 = luchador.escena,
    o = anguloAlObjetivo(luchador),
    r = Math.min(def.alcance, Math.hypot(luchador.ax - luchador.x, luchador.ay - luchador.y)),
    n = limitarCampo(luchador.x + Math.cos(o) * r, luchador.y + Math.sin(o) * r);
  (luchador.animar(def.anim, 0.35, 0.1),
    (luchador.accion = {
      hasta: luchador.t + 0.2,
      bloquea: !0,
      lento: 0.5,
      angulo: o,
    }));
  const h = escena2.efectos.filter(
    (i) => i instanceof Muneco && i.l === luchador && i.vivo && i.salta == null,
  );
  if (def.max) for (; h.length >= def.max; ) h.shift().destroy();
  (escena2.programar(0.1, () => {
    luchador.ko || escena2.efectos.push(new Muneco(luchador, def, extra, n.x, n.y));
  }),
    vfx.rafaga(escena2, "humo", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_HUMO, 4),
    sonar("fantasma", luchador.x, {
      tono: 1.5,
      vol: 0.5,
    }));
}
const COLOR_HADA = 16361684,
  COLOR_HADA_CLARO = 16574451,
  COLOR_HADA_OSCURO = 10308476,
  COLOR_HADA_BRILLO = 16769357;
class RevolconAura {
  constructor(luchador, rival, def, x2, y2) {
    (Object.assign(this, {
      l: luchador,
      r: rival,
      e: luchador.escena,
      x: x2,
      y: y2,
      t: 0,
      vivo: !0,
      dur: def.entre * (def.golpes - 1) + 0.16,
    }),
      (this.atras = pixeles.filas(this.e)),
      (this.g = pixeles.filas(this.e)));
  }
  update(dt) {
    const { l: e, r: s, g: o, atras: r, dur: n } = this;
    ((this.t += dt), o.clear(), r.clear());
    const h = this.t;
    if (!this.vivo || h >= n + 0.2) return this.destroy();
    if (((e.ko || e.est.aturdido) && h < n && (this.t = n), h < n)) {
      const f = s && !s.ko && Math.hypot(s.x - e.x, s.y - e.y) < 45 ? s : null;
      ((this.x = f ? (e.x + f.x) / 2 : this.x), (this.y = f ? (e.y + f.y) / 2 : this.y));
    }
    const i = this.x,
      c = this.y - 7,
      u = Math.min(1, h / 0.07),
      d = Math.max(0, (h - n) / 0.2),
      p = Math.floor(h * 18);
    (r.setDepth(9 + Math.round(Math.min(e.y, s?.y ?? e.y))),
      o.setDepth(12 + Math.round(Math.max(e.y, s?.y ?? e.y))));
    const v = 11,
      l = [];
    for (let f = 0; f < v; f++) {
      const M = (f / v) * Math.PI * 2 + p * 0.31,
        x = (f * 7 + p * 3) % 5;
      l.push([
        i + Math.cos(M) * (21 + x - 2) * u * (1 + d * 0.35),
        c + Math.sin(M) * (12 + (x % 3)) * u - d * 6 * (f % 3),
        (4 + ((f * 5 + p) % 4)) * u * (1 - d),
        Math.sin(M) < 0.1 ? r : o,
        f % 3 === 1 ? COLOR_HADA : f % 3 ? COLOR_HADA_CLARO : 16777215,
      ]);
    }
    for (const [f, M, x, y] of l)
      x > 1 && pixeles.elipse(y, f, M, x + 1, x * 0.9 + 1, COLOR_HADA_OSCURO);
    for (const [f, M, x, y, A] of l)
      x > 1 &&
        (pixeles.elipse(y, f, M, x, x * 0.9, A),
        x > 4 && pixeles.elipse(y, f - 1, M - x * 0.4, x * 0.45, x * 0.3, 16777215));
    for (let f = 0; f < 6; f++) {
      const M = h * 3.2 + f * 0.37,
        x = M % 1,
        y = f * 1.047 + 0.4 + Math.floor(M) * 0.9;
      if (d || x < 0.25) continue;
      const A = i + Math.cos(y) * (16 + x * 20),
        I = c + Math.sin(y) * (9 + x * 14) - x * 6,
        O = f % 2 ? COLOR_HADA_BRILLO : COLOR_HADA_CLARO,
        z = 1 - Math.max(0, x - 0.6);
      for (const [L, N] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        ...(x < 0.7
          ? [
              [2, 0],
              [-2, 0],
              [0, -2],
              [0, 2],
            ]
          : []),
        [0, 0],
      ])
        pixeles.punto(o, A + L, I + N, L || N ? O : 16777215, z);
    }
    return !0;
  }
  destroy() {
    return (
      (this.vivo = !1),
      this.g?.destroy(),
      this.atras?.destroy(),
      (this.g = this.atras = null),
      !1
    );
  }
}
function revolcon(luchador, def3, extra) {
  const escena2 = luchador.escena;
  let o = null,
    r = 1e9;
  for (const rival of rivalesDe(luchador)) {
    if (
      !rival ||
      rival.ko ||
      oculto(rival) ||
      rival.est.vuelo ||
      Math.hypot(rival.x - luchador.x, rival.y - luchador.y) > def3.alcance + 15
    )
      continue;
    const dist = Math.hypot(rival.x - luchador.ax, rival.y - luchador.ay),
      M = Math.atan2(rival.y - luchador.y, rival.x - luchador.x) - anguloAlObjetivo(luchador);
    Math.cos(M) > 0.35 && dist < r && ((r = dist), (o = rival));
  }
  const n = luchador.x,
    h = luchador.y,
    def2 = luchador.def;
  let c = o ? Math.atan2(o.y - h, o.x - n) : anguloAlObjetivo(luchador),
    u = 0;
  const d = () => {
    const l = o
      ? Math.max(0, Math.min(def3.alcance + 15, Math.hypot(o.x - n, o.y - h)) - 14)
      : Math.min(def3.alcance, Math.hypot(luchador.ax - n, luchador.ay - h));
    return limitarCampo(n + Math.cos(c) * l, h + Math.sin(c) * l);
  };
  let p = d();
  luchador.animar(def3.anim, def3.vuelo, null);
  const v = (luchador.accion = {
    hasta: luchador.t + def3.vuelo + def3.entre * (def3.golpes - 1) + 0.16,
    bloquea: !0,
    lento: 0,
    angulo: c,
    update: (l) => {
      if (u >= def3.vuelo) return;
      ((u += l),
        o &&
          !o.ko &&
          u < def3.vuelo * 0.5 &&
          ((v.angulo = c = Math.atan2(o.y - h, o.x - n)), (p = d())));
      const f = Math.min(1, u / def3.vuelo);
      ((luchador.x = n + (p.x - n) * f),
        (luchador.y = h + (p.y - h) * f),
        (luchador.salto = f < 1 ? Math.sin(f * Math.PI) * 18 : 0));
    },
    fin: () => {
      luchador.salto = 0;
    },
  });
  (vfx.rafaga(escena2, "polvo", n, h, 13350554, 5),
    vfx.rafaga(escena2, "estrella", n, h - 8, COLOR_HADA, 2),
    sonar("salto", luchador.x, {
      tono: 1.2,
    }));
  for (let l = 0; l < def3.golpes; l++)
    escena2.programar(def3.vuelo + l * def3.entre, () => {
      if (luchador.ko || luchador.est.aturdido || luchador.def !== def2 || luchador.accion !== v)
        return;
      const f = l === def3.golpes - 1,
        M = luchador.x + Math.cos(c) * 8,
        x = luchador.y + Math.sin(c) * 6;
      (!l && !escena2.sim && escena2.efectos.push(new RevolconAura(luchador, o, def3, M, x)),
        l || vfx.rafaga(escena2, "polvo", M, x, 13350554, 8),
        luchador.animar(l % 2 ? "Strike" : "Attack", def3.entre + 0.08, def3.entre * 0.4),
        sonar(f ? "golpeFuerte" : "tajo", M, {
          tono: f ? 1.25 : 1.2 + l * 0.1,
          vol: f ? 0.9 : 0.6,
        }));
      for (const rival of rivalesDe(luchador)) {
        if (!rival || rival.ko || rival.est.vuelo || !tocaCuerpo(rival, M, x, def3.radio)) continue;
        const A = rival.x - luchador.x,
          I = rival.y - luchador.y,
          O = Math.hypot(A, I) || 1;
        rival.recibir(luchador, {
          desde: {
            x: luchador.x,
            y: luchador.y,
          },
          dano: def3.dano,
          tipo: def3.tipo,
          empuje: f ? 45 : 0,
          dirX: A / O,
          dirY: I / O,
          aturde: f ? def3.aturde : def3.entre + 0.06,
          debilita: f ? def3.debilita : null,
          slot: extra.slot,
          surge: extra.surge,
          tick: l > 0 && !f,
          pesado: f,
        }) === "golpe" &&
          (vfx.impacto(escena2, rival.x, rival.y - rival.alto * 0.5, COLOR_HADA, f ? 3 : 1),
          vfx.rafaga(
            escena2,
            "estrella",
            rival.x,
            rival.y - rival.alto,
            l % 2 ? COLOR_HADA : COLOR_HADA_BRILLO,
            f ? 5 : 2,
          ),
          f && !escena2.sim && escena2.cameras.main.shake(110, 0.005));
      }
    });
}
class Copia {
  constructor(a, e, s, o, r) {
    ((this.l = a),
      (this.e = a.escena),
      (this.h = e),
      (this.extra = s),
      (this.x = o),
      (this.y = r),
      (this.t = 0),
      (this.vivo = !0),
      (this.aguante = e.aguante),
      (this.pega = e.espera ?? 0.5),
      (this.golpe = null),
      (this.ang = a.angulo),
      (this.paso = 0),
      (this.mult = 0),
      (this.golpeada = -9),
      (this.spr = this.e.add
        .sprite(o, r, a.spr.texture.key)
        .setOrigin(a.spr.originX, a.spr.originY)),
      (this.g = this.e.sim ? null : this.e.add.graphics()),
      (a.clones = [this]));
  }
  blanco() {
    let a = null,
      e = 1e9;
    for (const rival of rivalesDe(this.l)) {
      if (!rival || rival.ko || oculto(rival)) continue;
      const dist = Math.hypot(rival.x - this.x, rival.y - this.y);
      dist < e && ((e = dist), (a = rival));
    }
    return a;
  }
  update(a) {
    const { l: e, h: s } = this;
    if (!this.vivo) return !1;
    if (((this.t += a), e.ko)) return this.destroy();
    if (this.t >= s.dur) return this.reventar();
    const o = this.blanco();
    let r = !1;
    if (o) {
      const n = o.x - this.x,
        h = o.y - this.y,
        i = Math.hypot(n, h) || 1;
      if ((this.golpe || (this.ang = Math.atan2(h, n)), (this.pega -= a), this.golpe))
        ((this.golpe.t += a),
          !this.golpe.dado &&
            this.golpe.t >= s.lanzar &&
            ((this.golpe.dado = !0), this.aranar(o, n / i, h / i, i)),
          this.golpe.t >= s.lanzar + 0.2 && (this.golpe = null));
      else if (i < s.alcance * 0.8 && this.pega <= 0)
        ((this.golpe = {
          t: 0,
          dado: !1,
        }),
          (this.pega = s.cada));
      else if (i > s.alcance * 0.55) {
        const c = limitarCampo(this.x + (n / i) * s.vel * a, this.y + (h / i) * s.vel * a);
        ((this.x = c.x), (this.y = c.y), (r = !0));
      }
      if (
        o.accion &&
        o.accion !== this.visto &&
        i < 46 &&
        o.accion.slot &&
        Math.cos(o.angulo - Math.atan2(-h, -n)) > 0.5 &&
        ((this.visto = o.accion), this.golpear(), !this.vivo)
      )
        return !1;
    }
    return (this.pintar(a, r), !0);
  }
  aranar(a, e, s, o) {
    const { l: r, h: n, e: h } = this,
      i = vfx.hojaTipo(h, "garra", {
        tipo: n.tipo,
        estilo: "sombra",
      });
    (i &&
      vfx.efectoHoja(h, i, this.x + e * 2, this.y - r.alto * 0.5 + s * 2, {
        rot: this.ang,
        prof: 1500,
      }),
      sonar("tajo", this.x, {
        vol: 0.6,
      }),
      o < n.alcance + 10 &&
        a.recibir(r, {
          desde: {
            x: this.x,
            y: this.y,
          },
          dano: n.dano,
          tipo: n.tipo,
          empuje: 14,
          dirX: e,
          dirY: s,
          slot: this.extra.slot,
          surge: this.extra.surge,
        }));
  }
  golpear() {
    this.t - this.golpeada < 0.15 ||
      ((this.golpeada = this.t),
      vfx.rafaga(this.e, "humo", this.x, this.y - 10, COLOR_HUMO, 5),
      --this.aguante <= 0 && this.reventar());
  }
  deshacer() {
    this.golpear();
  }
  reventar() {
    if (!this.vivo) return !1;
    const { l: a, h: e, e: s, x: o, y: r } = this,
      revienta2 = e.revienta;
    (efectoReventon(s, o, r, revienta2.radio),
      pixeles.onda(s, o, r, 6, revienta2.radio, COLOR_SOMBRA_CLARA, {
        dur: 320,
        grosor: 3,
      }),
      pixeles.onda(s, o, r, 2, revienta2.radio * 0.7, COLOR_LLAMA, {
        dur: 260,
        grosor: 2,
      }),
      vfx.rafaga(s, "humo", o, r - 8, COLOR_HUMO, 18),
      vfx.rafaga(s, "chispa", o, r - 8, COLOR_SOMBRA_CLARA, 14),
      s.sim || s.cameras.main.shake(160, 0.007),
      sonar("golpeFuerte", o, {
        tono: 0.7,
        vol: 1.1,
      }),
      this.destroy());
    for (const rival of rivalesDe(a)) {
      if (!rival || rival.ko) continue;
      const i = rival.x - o,
        c = rival.y - r,
        u = Math.hypot(i, c) || 1;
      Math.hypot(i, c / 0.75) < revienta2.radio + 8 &&
        rival.recibir(a, {
          desde: {
            x: o,
            y: r,
          },
          dano: revienta2.dano,
          tipo: e.tipo,
          empuje: 40,
          dirX: i / u,
          dirY: c / u,
          asusta: revienta2.asusta,
          slot: this.extra.slot,
          surge: this.extra.surge,
          pesado: !0,
        });
    }
    return !1;
  }
  pintar(a, e) {
    const { l: s, h: o, spr: r, e: n } = this,
      h = n.anims.exists(`${s.dex}-Strike-${filaDesdeAngulo(this.ang)}`) ? "Strike" : "Attack",
      i = this.golpe ? h : e ? "Walk" : "Idle",
      c = `${s.dex}-${i}-${filaDesdeAngulo(this.ang)}`;
    if (c !== this.clave && n.anims.exists(c)) {
      const p = this.clave?.startsWith(`${s.dex}-${h}-`) && i === h ? r.anims.getProgress() : 0;
      (r.play(c), p && r.anims.setProgress(p), (this.clave = c));
    }
    r.setScale(s.escala)
      .setPosition(Math.round(this.x), Math.round(this.y - s.pies))
      .setDepth(10 + Math.round(this.y));
    const u = o.dur - this.t < 1;
    this.t - this.golpeada < 0.1
      ? r.setTintFill(16777215)
      : u && Math.floor(this.t * 12) % 2
        ? r.setTintFill(COLOR_SOMBRA_CLARA)
        : s.humano
          ? r.setTint(12891645)
          : r.clearTint();
    const d = this.g;
    d && (d.clear(), d.setDepth(5), pixeles.elipse(d, this.x, this.y, 9, 4, 0, 0.4));
  }
  destroy() {
    return (
      (this.vivo = !1),
      this.spr?.destroy(),
      (this.spr = null),
      this.g?.destroy(),
      (this.g = null),
      this.l.clones?.[0] === this && (this.l.clones = null),
      !1
    );
  }
}
function efectoReventon(t, a, e, s) {
  if (t.sim) return;
  const o = pixeles.filas(t).setDepth(1490),
    r = 0.42;
  let n = 0;
  t.programar(0, () =>
    t.efectos.push({
      update(h) {
        if (((n += h), o.clear(), n >= r)) return this.destroy();
        const i = n / r,
          c = s * (1 - (1 - i) ** 3),
          u = i < 0.55 ? 0.9 : 0.9 * (1 - (i - 0.55) / 0.45),
          d = Math.max(2, c * (1 - i * 0.85));
        (pixeles.corona(o, a, e - 4, c, c * 0.72, d, COLOR_HUMO, u, i < 0.5 ? 0 : 1),
          pixeles.corona(
            o,
            a,
            e - 4,
            c * 0.86,
            c * 0.62,
            Math.max(2, d * 0.45),
            COLOR_LLAMA,
            u,
            i < 0.35 ? 0 : 1,
          ),
          i < 0.3 && pixeles.elipse(o, a, e - 6, c * 0.45, c * 0.36, 15324671, 0.9));
        for (let p = 0; p < 9; p++) {
          const v = p * 0.698 + 0.3,
            l = c * (0.92 + 0.14 * (p % 3)),
            f = Math.max(1, (1 - i) * (6 + (p % 3) * 2));
          pixeles.elipse(
            o,
            a + Math.cos(v) * l,
            e - 4 + Math.sin(v) * l * 0.72 - i * 10,
            f,
            f * 0.8,
            p % 2 ? COLOR_LLAMA : COLOR_HUMO,
            u,
          );
        }
        return !0;
      },
      destroy() {
        return (o.destroy(), !1);
      },
    }),
  );
}
function copia(luchador, def, extra) {
  const escena2 = luchador.escena,
    o = anguloAlObjetivo(luchador),
    r = -Math.sin(o) * def.sep,
    n = Math.cos(o) * def.sep * 0.7;
  for (const p of luchador.clones ?? []) p instanceof Copia ? p.destroy() : p.deshacer(!0);
  const h = (Math.round(luchador.ax) + Math.round(luchador.ay)) % 2 ? 1 : -1,
    i = luchador.x,
    c = luchador.y,
    u = limitarCampo(i + r * h, c + n * h),
    d = limitarCampo(i - r * h, c - n * h);
  (luchador.animar(def.anim, 0.3, null),
    (luchador.accion = {
      hasta: luchador.t + def.carga + 0.1,
      bloquea: !0,
      lento: 0,
      angulo: o,
    }),
    luchador.ponerEstado("invul", def.carga + 0.1),
    vfx.rafaga(escena2, "humo", i, c - luchador.alto * 0.5, COLOR_HUMO, 16),
    pixeles.onda(escena2, i, c, 4, 30, COLOR_LLAMA, {
      dur: 260,
      grosor: 2,
    }),
    sonar("fantasma", i, {
      tono: 0.8,
      vol: 0.9,
    }),
    escena2.programar(def.carga, () => {
      if (!luchador.ko) {
        ((luchador.x = u.x),
          (luchador.y = u.y),
          (luchador.vx = luchador.vy = 0),
          escena2.efectos.push(new Copia(luchador, def, extra, d.x, d.y)));
        for (const p of [u, d])
          vfx.rafaga(escena2, "humo", p.x, p.y - luchador.alto * 0.5, COLOR_HUMO, 9);
      }
    }));
}
function perfilMimikyu(perfil, def, dist) {
  if (def.forma === "munecoTrampa") {
    ((perfil.tipo = "buff"), (perfil.alcance = def.alcance + def.radio));
    return;
  }
  if (def.forma === "revolcon") {
    ((perfil.tipo = "mele"),
      (perfil.alcance = def.alcance * 0.9),
      (perfil.ancho = def.radio),
      (perfil.retardo = def.vuelo),
      (perfil.sigue = 0.5),
      (perfil.danoTotal = def.dano * def.golpes));
    return;
  }
  ((perfil.alcance = 170),
    (perfil.ancho = 30),
    (perfil.retardo = def.carga + dist / def.vel),
    (perfil.sigue = 1),
    (perfil.invul = !0),
    (perfil.danoTotal = def.dano * 3 + def.revienta.dano * 0.7));
}
function decideMuneco(luchador, ctx, cerebro) {
  const { r: s, d: o } = ctx,
    r = luchador.kit.q,
    n = luchador.escena.efectos.filter(
      (i) => i instanceof Muneco && i.l === luchador && i.vivo && i.salta == null,
    );
  if (n.some((i) => Math.hypot(i.x - s.x, i.y - s.y) < r.radio * 1.6)) return null;
  if (ctx.clavado > r.arma && o < r.alcance + 10)
    return {
      ...cerebro,
      ax: s.x,
      ay: s.y,
    };
  if (o > 190 || (r.max && n.length >= r.max)) return null;
  if (o < r.alcance + r.radio) {
    const i = oculto(s) ? 0 : r.arma + 0.1,
      c = s.x + s.vx * i - luchador.x,
      u = s.y + s.vy * i - luchador.y,
      d = Math.min(1, r.alcance / (Math.hypot(c, u) || 1));
    return {
      ...cerebro,
      ax: luchador.x + c * d,
      ay: luchador.y + u * d,
    };
  }
  const h = Math.min(r.alcance, o * 0.5);
  return {
    ...cerebro,
    ax: luchador.x + ctx.ux * h,
    ay: luchador.y + ctx.uy * h,
  };
}
const FORMAS_MIMIKYU = {
  revolcon: revolcon,
  munecoTrampa: munecoTrampa,
  copia: copia,
};
export { Copia, FORMAS_MIMIKYU, Muneco, decideMuneco, esconderse, perfilMimikyu, vigilarTrapo };
