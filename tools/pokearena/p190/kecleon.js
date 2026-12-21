/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import { limitarCampo } from "../../config.js";
import { TIPOS } from "../../datos.js";
import { filaDesdeAngulo } from "../../sprites.js";
import * as vfx from "../../vfx.js";
import * as pixeles from "../../pixeles.js";
import * as marcas from "../../marcas.js";
import { sonar } from "../../sonido.js";
import { rivalesDe, lanzarForma } from "../../habilidades.js";
const COLOR_BRILLO = 6660877,
  COLOR_PSIQUICO = 12513892,
  COLOR_ORO = 16020150,
  COLOR_SOMBRA = 8591427,
  COLOR_CLARO = 16642808,
  anguloAlObjetivo = (t) => Math.atan2(t.ay - t.y, t.ax - t.x),
  NOMBRES_TIPOS = Object.keys(TIPOS);
function cambiarColor(luchador, tipo, texto = "COLOR CHANGE!") {
  const e = NOMBRES_TIPOS.indexOf(tipo);
  if (e < 0 || luchador.ko) return;
  const i = luchador.est.colorido?.i;
  ((luchador.est.colorido = {
    i: e,
    hasta: luchador.t + luchador.forma.cambiaColor,
  }),
    i !== e &&
      (vfx.textoFlotante(luchador.escena, luchador.x, luchador.y - luchador.alto - 20, texto, {
        color: vfx.hex(vfx.aclarar(TIPOS[tipo], 0.35)),
        dur: 800,
        sube: 10,
      }),
      vfx.rafaga(
        luchador.escena,
        "chispa",
        luchador.x,
        luchador.y - luchador.alto * 0.5,
        TIPOS[tipo],
        8,
      )));
}
const TIPOS_INDEXADOS = NOMBRES_TIPOS.map((t) => [t]),
  tiposColor = (t) => TIPOS_INDEXADOS[t.est.colorido?.i] ?? null,
  tinteColor = (t) => {
    const s = NOMBRES_TIPOS[t.est.colorido?.i];
    return s ? vfx.aclarar(TIPOS[s], 0.45) : null;
  };
class OrbeSincro {
  constructor(luchador, def, extra2, x2, y2) {
    (Object.assign(this, {
      l: luchador,
      e: luchador.escena,
      h: def,
      extra: extra2,
      x: x2,
      y: y2,
      t: 0,
      n: 0,
      vivo: !0,
      prox: def.aviso,
      ultimo: -9,
      dio: !0,
    }),
      (this.g = this.e.sim ? null : this.e.add.graphics().setDepth(11)));
    const hoja = this.g && vfx.hojaTipo(this.e, "extrasensory-l", def);
    this.orbe = hoja ? vfx.spriteHoja(this.e, hoja, x2, y2).setDepth(1400) : null;
  }
  radio(s = this.n) {
    return this.h.radio + s * this.h.crece;
  }
  diana() {
    return {
      x: this.x,
      y: this.y,
      radio: this.radio(),
      queda: Math.max(0, this.prox - this.t),
    };
  }
  update(dt) {
    const { l: o, h: e } = this;
    return (
      (this.t += dt),
      !this.vivo || (o.ko && this.n === 0)
        ? this.destroy()
        : (this.dio && this.n <= e.ecos && this.t >= this.prox && this.estallar(),
          (!this.dio || this.n > e.ecos) && this.t > this.ultimo + 0.3
            ? this.destroy()
            : (this.pintar(), !0))
    );
  }
  estallar() {
    const { l: s, h: o, e, x: i, y: a } = this,
      r = this.radio();
    ((this.dio = !1), (this.ultimo = this.t), (this.prox = this.t + o.cada));
    const h = vfx.hojaAspecto(e, "psihazboom", o.aspecto);
    (!e.sim &&
      vfx.hay(e, h) &&
      vfx.efectoHoja(e, h, i, a - 4, {
        prof: 1400,
      }),
      pixeles.onda(e, i, a, 4, r, COLOR_ORO, {
        dur: 300,
        grosor: 4,
        prof: 11,
      }),
      vfx.rafaga(e, "chispa", i, a - 6, COLOR_CLARO, 8),
      sonar("psiquico", i, {
        tono: 1 + this.n * 0.25,
        vol: 0.7,
      }));
    for (const rival of rivalesDe(s)) {
      if (
        !rival ||
        rival.ko ||
        rival.est.vuelo ||
        Math.hypot(rival.x - i, (rival.y - a) / 0.75) > r + 8
      )
        continue;
      const u = rival.x - i,
        d = rival.y - a,
        f = Math.hypot(u, d) || 1;
      rival.recibir(s, {
        desde: {
          x: i,
          y: a,
        },
        dano: this.n ? o.danoEco : o.dano,
        tipo: o.tipo,
        empuje: 0,
        dirX: u / f,
        dirY: d / f,
        slot: this.extra.slot,
        surge: this.extra.surge,
        pesado: !this.n,
      }) === "golpe" && (this.dio = !0);
    }
    this.n++;
  }
  pintar() {
    const s = this.g;
    if (!s) return;
    const { x: o, y: e, t: i, n: a, h: r } = this,
      h = this.dio && a <= r.ecos,
      n = this.radio(Math.min(a, r.ecos)),
      u = h ? Math.max(0, Math.min(1, 1 - (this.prox - i) / (a ? r.cada : r.aviso))) : 0;
    if ((s.clear(), this.orbe?.setVisible(h), !!h)) {
      pixeles.elipse(s, o, e, n, n * 0.75, COLOR_SOMBRA, 0.22 + 0.15 * u, 2);
      for (const d of [0, 0.5]) {
        const f = 1 - ((u * 2 + d) % 1),
          x = n * (0.2 + 0.8 * f);
        pixeles.corona(s, o, e, x, x * 0.75, 2, COLOR_ORO, 0.75 * (1 - f * 0.6));
      }
      this.orbe?.setPosition(Math.round(o), Math.round(e - 7 - u * 4));
    }
  }
  destroy() {
    return (
      (this.vivo = !1),
      this.orbe?.destroy(),
      (this.orbe = null),
      this.g?.destroy(),
      (this.g = null),
      !1
    );
  }
}
function ecoSincro(luchador, def, extra) {
  const escena2 = luchador.escena,
    ang = anguloAlObjetivo(luchador),
    dist = Math.min(def.alcance, Math.hypot(luchador.ax - luchador.x, luchador.ay - luchador.y)),
    destino = limitarCampo(luchador.x + Math.cos(ang) * dist, luchador.y + Math.sin(ang) * dist);
  (luchador.animar(def.anim, 0.35, 0.12),
    (luchador.accion = {
      hasta: luchador.t + 0.2,
      bloquea: !0,
      lento: 0.5,
      angulo: ang,
    }),
    escena2.programar(0, () =>
      escena2.efectos.push(new OrbeSincro(luchador, def, extra, destino.x, destino.y)),
    ),
    sonar("psiquico", luchador.x, {
      tono: 1.6,
      vol: 0.4,
    }));
}
const animGolpe = (t, s, o) =>
  t.anims.exists(`${s}-Strike-${filaDesdeAngulo(o)}`) ? "Strike" : "Attack";
function reproducirAnim(obj, spr, dex, accion, ang) {
  const clave2 = `${dex}-${accion}-${filaDesdeAngulo(ang)}`;
  clave2 !== obj.clave && obj.e.anims.exists(clave2) && (spr.play(clave2), (obj.clave = clave2));
}
class Senuelo {
  constructor(luchador, def, ang2) {
    (Object.assign(this, {
      l: luchador,
      e: luchador.escena,
      s: def,
      ang: ang2,
      x: luchador.x,
      y: luchador.y,
      t: 0,
      vivo: !0,
    }),
      (this.spr = this.e.add
        .sprite(luchador.x, luchador.y, luchador.spr.texture.key)
        .setOrigin(luchador.spr.originX, luchador.spr.originY)),
      (this.g = this.e.sim ? null : this.e.add.graphics()));
    for (const i of luchador.clones ?? []) i instanceof Senuelo && i.destroy();
    luchador.clones = [...(luchador.clones ?? []).filter((i) => i.vivo), this];
  }
  update(dt) {
    const { l: o, s: e } = this;
    if (((this.t += dt), !this.vivo)) return !1;
    if (o.ko || this.t >= e.dur) return this.deshacer();
    const i = limitarCampo(
      this.x + Math.cos(this.ang) * e.vel * dt,
      this.y + Math.sin(this.ang) * e.vel * dt,
    );
    (Math.hypot(i.x - this.x, i.y - this.y) < e.vel * dt * 0.5 && (this.ang += 1.7),
      (this.x = i.x),
      (this.y = i.y));
    for (const rival of rivalesDe(o))
      if (
        rival &&
        !rival.ko &&
        rival.accion?.slot &&
        rival.accion !== this.visto &&
        Math.hypot(rival.x - this.x, rival.y - this.y) < 44
      )
        return ((this.visto = rival.accion), this.deshacer());
    reproducirAnim(this, this.spr, o.dex, "Walk", this.ang);
    const a = tinteColor(o);
    return (
      this.spr
        .setScale(o.escala)
        .setPosition(Math.round(this.x), Math.round(this.y - o.pies))
        .setDepth(10 + Math.round(this.y)),
      o.humano
        ? this.spr.setTint(COLOR_PSIQUICO).setAlpha(0.75)
        : a
          ? this.spr.setTint(a)
          : this.spr.clearTint(),
      this.g &&
        (this.g.clear(), this.g.setDepth(5), pixeles.elipse(this.g, this.x, this.y, 9, 4, 0, 0.4)),
      !0
    );
  }
  golpear() {
    this.deshacer();
  }
  deshacer() {
    return (
      this.vivo &&
        (vfx.rafaga(this.e, "humo", this.x, this.y - 10, COLOR_PSIQUICO, 8),
        vfx.rafaga(this.e, "chispa", this.x, this.y - 10, COLOR_BRILLO, 6),
        sonar("miss", this.x, {
          tono: 1.2,
        })),
      this.destroy()
    );
  }
  destroy() {
    return (
      (this.vivo = !1),
      this.spr?.destroy(),
      (this.spr = null),
      this.g?.destroy(),
      (this.g = null),
      quitarSenuelo(this.l, this),
      !1
    );
  }
}
function quitarSenuelo(luchador, senuelo) {
  luchador.clones &&
    ((luchador.clones = luchador.clones.filter((o) => o !== senuelo)),
    luchador.clones.length || (luchador.clones = null));
}
function soltarSenuelo(luchador, def) {
  const angulo2 = luchador.angulo;
  luchador.escena.programar(0, () => {
    luchador.ko || luchador.escena.efectos.push(new Senuelo(luchador, def, angulo2));
  });
}
class Espejismo {
  constructor(luchador, origen, dur2) {
    (Object.assign(this, {
      l: luchador,
      e: luchador.escena,
      r: origen,
      dur: dur2,
      t: 0,
      vivo: !0,
    }),
      (this.dex = origen.dex),
      (this.esc = origen.escala),
      (this.pies = origen.pies),
      (this.spr = this.e.add
        .sprite(luchador.x, luchador.y, origen.spr.texture.key)
        .setOrigin(origen.spr.originX, origen.spr.originY)));
  }
  update(dt) {
    const { l: o, spr: e } = this;
    return (
      (this.t += dt),
      !this.vivo || o.ko || this.t >= this.dur
        ? this.destroy()
        : (o.spr.setVisible(!1),
          reproducirAnim(
            this,
            e,
            this.dex,
            Math.hypot(o.vx, o.vy) > 8 ? "Walk" : "Idle",
            o.moviendo ? Math.atan2(o.vy, o.vx) : o.angulo,
          ),
          e
            .setScale(this.esc)
            .setPosition(Math.round(o.x), Math.round(o.y - this.pies - o.salto))
            .setDepth(10 + Math.round(o.y)),
          this.dur - this.t < 0.45 && Math.floor(this.t * 16) % 2
            ? e.setTint(COLOR_PSIQUICO)
            : o.humano
              ? e.setTint(15202756)
              : e.clearTint(),
          !0)
    );
  }
  destroy() {
    return (
      this.vivo &&
        !this.l.ko &&
        (this.l.spr.setVisible(!0),
        vfx.rafaga(this.e, "humo", this.l.x, this.l.y - 12, COLOR_PSIQUICO, 10)),
      (this.vivo = !1),
      this.spr?.destroy(),
      (this.spr = null),
      !1
    );
  }
}
function pufosTipos(escena, x, y, radio, def) {
  if (escena.sim) return;
  const a = (r, h, n, u) => {
    const d = vfx.hojaTipo(escena, "puf", {
      aspecto: def.aspecto,
      colorArco: r,
    });
    d &&
      escena.programar(u, () =>
        vfx.efectoHoja(escena, d, h, n, {
          prof: 11 + Math.round(n),
        }),
      );
  };
  (a("planta", x, y - 8, 0),
    ["psiquico", "rayo", "agua", "planta", "fuego", "psiquico", "rayo", "agua"].forEach((r, h) => {
      const n = h * 0.785;
      a(
        r,
        x + Math.cos(n) * radio * 0.66,
        y + Math.sin(n) * radio * 0.5 - 4,
        0.04 + (h % 2) * 0.05,
      );
    }));
}
function imitar(luchador, def3, extra) {
  const escena2 = luchador.escena,
    def2 = luchador.def,
    a = rivalesDe(luchador)
      .filter((n) => n && !n.ko)
      .sort(
        (n, u) =>
          Math.hypot(n.x - luchador.x, n.y - luchador.y) -
          Math.hypot(u.x - luchador.x, u.y - luchador.y),
      )[0];
  (vfx.rafaga(escena2, "humo", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_BRILLO, 14),
    vfx.rafaga(escena2, "estrella", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_ORO, 6),
    sonar("disfraz", luchador.x),
    luchador.ponerEstado("blindaje", def3.carga + def3.vuelo + 0.1, {
      reduce: def3.blindaje,
    }),
    a &&
      escena2.programar(0, () => {
        luchador.ko || escena2.efectos.push(new Espejismo(luchador, a, def3.carga));
      }));
  let r = 0,
    h = !1;
  ((luchador.accion = {
    hasta: luchador.t + def3.carga + def3.vuelo,
    bloquea: !0,
    imparable: !0,
    lento: def3.anda,
    update: (n) => {
      luchador.ko ||
        luchador.def !== def2 ||
        ((r += n),
        !(r < def3.carga) &&
          (h ||
            ((h = !0),
            (luchador.accion.lento = 0),
            luchador.animar("LeapForth", def3.vuelo, null),
            sonar("salto", luchador.x, {
              tono: 0.7,
            }),
            pixeles.onda(escena2, luchador.x, luchador.y, 6, def3.radio, COLOR_PSIQUICO, {
              dur: def3.vuelo * 1e3,
              grosor: 2,
              prof: 11,
            })),
          (luchador.salto = Math.round(
            Math.sin(Math.min(1, (r - def3.carga) / def3.vuelo) * Math.PI) * 44,
          ))));
    },
    fin: () => {
      luchador.salto = 0;
    },
  }),
    escena2.programar(def3.carga + def3.vuelo, () => {
      if (luchador.ko || luchador.def !== def2) return;
      const { x: n, y: u } = luchador,
        radio2 = def3.radio;
      ((luchador.salto = 0),
        pixeles.onda(escena2, n, u, 8, radio2, COLOR_PSIQUICO, {
          dur: 340,
          grosor: 6,
          prof: 11,
        }),
        pufosTipos(escena2, n, u, radio2, def3),
        vfx.rafaga(escena2, "estrella", n, u - 8, COLOR_ORO, 12),
        vfx.rafaga(escena2, "chispa", n, u - 8, COLOR_PSIQUICO, 14),
        marcas.aterrizaje(escena2, n, u + 1, radio2 * 0.35, def3),
        escena2.sim || escena2.cameras.main.shake(200, 0.009),
        sonar("golpeFuerte", n, {
          tono: 0.8,
        }));
      for (const rival of rivalesDe(luchador)) {
        if (
          !rival ||
          rival.ko ||
          rival.est.vuelo ||
          Math.hypot(rival.x - n, (rival.y - u) / 0.8) > radio2 + 8
        )
          continue;
        const x = rival.x - n,
          T = rival.y - u,
          S = Math.hypot(x, T) || 1;
        rival.recibir(luchador, {
          desde: {
            x: n,
            y: u,
          },
          dano: def3.dano,
          tipo: def3.tipo,
          empuje: 20,
          dirX: x / S,
          dirY: T / S,
          aturde: def3.aturde,
          slot: extra.slot,
          surge: extra.surge,
          pesado: !0,
        });
      }
    }));
}
const COLOR_SNEAK = 14430031;
class AuraSneak {
  constructor(luchador, def) {
    Object.assign(this, {
      l: luchador,
      e: luchador.escena,
      h: def,
      t: 0,
      vida: luchador.hp,
      escondido: !1,
      visto: !1,
    });
  }
  update(dt) {
    const { l: o, h: e } = this,
      i = e.acecho ?? {};
    if (((this.t += dt), o.ko)) return this.destroy();
    const a = !!o.enHumo;
    return (
      a && (this.visto = !0),
      this.escondido && o.hp < this.vida - 0.01 && this.asustar(i.susto ?? 0.35),
      (this.vida = o.hp),
      (this.escondido = a),
      (this.visto && !a) || this.t > e.dur + (e.oculta?.dur ?? 1) + 0.3
        ? (o.fases?.esp?.acecho === this && delete o.fases.esp, this.destroy())
        : !0
    );
  }
  asustar(rival) {
    const { l: o, e } = this;
    (vfx.textoFlotante(e, o.x, o.y - o.alto - 16, "SPOTTED!", {
      color: "#fda4af",
      dur: 800,
      sube: 10,
    }),
      vfx.rafaga(e, "chispa", o.x, o.y - o.alto * 0.5, COLOR_SNEAK, 8),
      vfx.rafaga(e, "humo", o.x, o.y - o.alto * 0.5, COLOR_PSIQUICO, 6),
      sonar("miss", o.x, {
        tono: 0.8,
      }),
      o.remoto || o.ponerEstado("aturdido", rival));
  }
  destroy() {
    return !1;
  }
}
function abrirSneak(luchador, def) {
  const escena2 = luchador.escena,
    e = new AuraSneak(luchador, def);
  ((luchador.fases ??= {}),
    (luchador.fases.esp = {
      n: 1,
      hasta: luchador.t + def.dur + (def.oculta?.dur ?? 1),
      soltado: !1,
      acecho: e,
    }),
    escena2.programar(0, () => {
      luchador.ko || escena2.efectos.push(e);
    }));
}
function sneak(luchador, def, extra) {
  const sneak2 = def.sneak;
  return (
    luchador.fases?.esp && delete luchador.fases.esp,
    luchador.enHumo?.destroy?.(),
    (luchador.acechoHasta = luchador.t + sneak2.dur + (def.acecho?.ventana ?? 0.6)),
    vfx.globo(luchador.escena, luchador, `${sneak2.nombre}!`, TIPOS[sneak2.tipo]),
    lanzarForma(luchador, sneak2, {
      slot: extra.slot,
      surge: !1,
    })
  );
}
function emboscar(luchador, def, slot) {
  if (
    !luchador.forma?.cambiaColor ||
    (luchador.forma.protean &&
      slot !== "lmb" &&
      def.tipo &&
      cambiarColor(luchador, def.tipo, "PROTEAN!"),
    !def.emboscada || !(luchador.enHumo || luchador.t < (luchador.acechoHasta ?? -1)))
  )
    return def;
  luchador.acechoHasta = -1;
  const e = {
    ...def,
  };
  for (const [i, a] of Object.entries(def.emboscada)) typeof e[i] == "number" && (e[i] *= a);
  return (
    vfx.textoFlotante(luchador.escena, luchador.x, luchador.y - luchador.alto - 18, "AMBUSH!", {
      color: "#fda4af",
      dur: 700,
      sube: 10,
    }),
    e
  );
}
class Lengua {
  constructor(luchador, def, extra2, x2, y2, ang2, dist) {
    (Object.assign(this, {
      l: luchador,
      e: luchador.escena,
      h: def,
      extra: extra2,
      r: x2,
      x: y2,
      y: ang2,
      i: dist,
      t: 0,
      vivo: !0,
      golpe: null,
      ang: Math.atan2(x2.y - ang2, x2.x - y2),
    }),
      (this.spr = this.e.add
        .sprite(y2, ang2, luchador.spr.texture.key)
        .setOrigin(luchador.spr.originX, luchador.spr.originY)),
      (this.g = this.e.sim ? null : this.e.add.graphics()),
      vfx.rafaga(this.e, "humo", y2, ang2 - 10, COLOR_PSIQUICO, 6),
      this.e.sim ||
        vfx.textoFlotante(this.e, y2, ang2 - luchador.alto - 8, "!", {
          color: "#fde047",
          dur: 600,
          sube: 8,
        }));
  }
  diana() {
    return this.vivo && !this.golpe
      ? {
          x: this.x,
          y: this.y,
          radio: this.h.alcance + 4,
          queda: 0.35,
        }
      : null;
  }
  update(dt) {
    const { l: o, h: e, r: i } = this;
    if (!this.vivo) return !1;
    if (((this.t += dt), o.ko || this.t >= e.dur || !i || i.ko)) return this.deshacer();
    const a = i.x - this.x,
      r = i.y - this.y,
      h = Math.hypot(a, r) || 1;
    let n = !1;
    if (this.golpe) {
      if (
        ((this.golpe.t += dt),
        !this.golpe.dado &&
          this.golpe.t >= e.lanzar &&
          ((this.golpe.dado = !0), h < e.alcance + 10))
      )
        return (this.lamer(i, a / h, r / h), this.deshacer());
      this.golpe.t >= e.lanzar + 0.25 && (this.golpe = null);
    } else if (h < e.alcance)
      ((this.golpe = {
        t: 0,
        dado: !1,
      }),
        (this.ang = Math.atan2(r, a)));
    else {
      const u = e.vel * Math.min(1, 0.55 + this.t * 0.6),
        d = Math.atan2(r, a) + (this.i % 2 ? 1 : -1) * Math.min(0.55, h / 320),
        f = limitarCampo(this.x + Math.cos(d) * u * dt, this.y + Math.sin(d) * u * dt);
      ((this.x = f.x), (this.y = f.y), (this.ang = d), (n = !0));
    }
    return i.accion &&
      i.accion !== this.visto &&
      i.accion.slot &&
      h < 46 &&
      Math.cos(i.angulo - Math.atan2(-r, -a)) > 0.5
      ? ((this.visto = i.accion), this.deshacer())
      : (this.pintar(n), !0);
  }
  lamer(s, o, e) {
    const { l: i, h: a, e: r } = this,
      h = vfx.hojaTipo(r, "chop", {
        tipo: "GHOST",
        colorArco: "sombra",
        aspecto: a.aspecto,
      });
    (h &&
      vfx.efectoHoja(r, h, this.x + o * 10, this.y - i.alto * 0.5 + e * 6, {
        rot: this.ang,
        prof: 1500,
      }),
      sonar("tajo", this.x, {
        vol: 0.6,
        tono: 1.2,
      }),
      s.recibir(i, {
        desde: {
          x: this.x,
          y: this.y,
        },
        dano: a.dano,
        tipo: a.tipo,
        empuje: 10,
        dirX: o,
        dirY: e,
        ralentiza: a.frena,
        slot: this.extra.slot,
        surge: this.extra.surge,
      }));
  }
  pintar(s) {
    const { l: o, spr: e, e: i } = this;
    if (!e) return;
    const a = this.golpe ? animGolpe(i, o.dex, this.ang) : s ? "Walk" : "Idle",
      r = `${o.dex}-${a}-${filaDesdeAngulo(this.ang)}`;
    (r !== this.clave && i.anims.exists(r) && (e.play(r), (this.clave = r)),
      e
        .setScale(o.escala)
        .setPosition(Math.round(this.x), Math.round(this.y - o.pies))
        .setDepth(10 + Math.round(this.y)));
    const h = tinteColor(o);
    o.humano ? e.setTint(COLOR_PSIQUICO).setAlpha(0.8) : h ? e.setTint(h) : e.clearTint();
    const n = this.g;
    n && (n.clear(), n.setDepth(5), pixeles.elipse(n, this.x, this.y, 9, 4, 0, 0.4));
  }
  golpear() {
    this.deshacer();
  }
  deshacer() {
    return (
      this.vivo &&
        (vfx.rafaga(this.e, "humo", this.x, this.y - 10, COLOR_PSIQUICO, 8),
        vfx.rafaga(this.e, "chispa", this.x, this.y - 10, COLOR_BRILLO, 5),
        sonar("miss", this.x, {
          tono: 1.3,
          vol: 0.5,
        })),
      this.destroy()
    );
  }
  destroy() {
    return (
      (this.vivo = !1),
      this.spr?.destroy(),
      (this.spr = null),
      this.g?.destroy(),
      (this.g = null),
      quitarSenuelo(this.l, this),
      !1
    );
  }
}
class Tendero {
  constructor(luchador, def, extra) {
    (Object.assign(this, {
      l: luchador,
      e: luchador.escena,
      r: def,
      lista: extra,
      t: 0,
    }),
      (this.g = this.e.sim ? null : this.e.add.graphics()));
  }
  update(dt) {
    this.t += dt;
    const { r: o, g: e } = this;
    if (!e || o.ko || !this.lista.some((r) => r.vivo)) return this.destroy();
    (e.clear(), e.setDepth(5));
    const i = 0.5 + 0.5 * Math.sin(this.t * 10),
      a = 14 + i * 3;
    return (pixeles.corona(e, o.x, o.y, a, a * 0.45, 2, COLOR_SNEAK, 0.55 + 0.35 * i), !0);
  }
  destroy() {
    return (this.g?.destroy(), (this.g = null), !1);
  }
}
function tenderos(luchador, def, extra) {
  const escena2 = luchador.escena,
    i = rivalesDe(luchador).filter((r) => r && !r.ko);
  (luchador.animar(def.anim, 0.5, 0.1),
    (luchador.accion = {
      hasta: luchador.t + def.sale,
      bloquea: !0,
      lento: 0.4,
    }),
    vfx.textoFlotante(escena2, luchador.x, luchador.y - luchador.alto - 22, "STOP, THIEF!", {
      color: "#fca5a5",
      dur: 1200,
      sube: 12,
    }),
    vfx.rafaga(escena2, "humo", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_BRILLO, 12),
    sonar("disfraz", luchador.x));
  const a = i.length > 1 ? Math.max(2, Math.ceil(def.tenderos / 2)) : def.tenderos;
  escena2.programar(def.sale, () => {
    if (luchador.ko) return;
    const r = [];
    for (const h of i) {
      if (h.ko) continue;
      vfx.textoFlotante(escena2, h.x, h.y - h.alto - 14, "THIEF!", {
        color: "#f87171",
        dur: 1e3,
        sube: 8,
      });
      const angulo = Math.atan2(luchador.y - h.y, luchador.x - h.x),
        u = [];
      for (let d = 0; d < a; d++) {
        const f = angulo + ((d + 1) * (Math.PI * 2)) / (a + 1),
          x = limitarCampo(h.x + Math.cos(f) * def.lejos, h.y + Math.sin(f) * def.lejos * 0.8);
        u.push(new Lengua(luchador, def, extra, h, x.x, x.y, d));
      }
      (r.push(...u), escena2.efectos.push(new Tendero(luchador, h, u)));
    }
    (escena2.efectos.push(...r),
      (luchador.clones = [...(luchador.clones ?? []).filter((h) => h.vivo), ...r]));
  });
}
const dobleDe = (luchador) =>
  luchador && !luchador.ko && luchador.enHumo
    ? (luchador.clones?.find((s) => s instanceof Senuelo && s.vivo) ?? null)
    : null;
function perfilKecleon(perfil, def, dist) {
  if (def.forma === "ecoSincro") {
    ((perfil.alcance = def.alcance),
      (perfil.ancho = def.radio),
      (perfil.retardo = def.aviso),
      (perfil.danoTotal = def.dano + def.danoEco * 0.8));
    return;
  }
  if (def.forma === "tenderos") {
    ((perfil.alcance = 200),
      (perfil.ancho = 40),
      (perfil.retardo = def.sale + def.lejos / def.vel),
      (perfil.sigue = 1),
      (perfil.danoTotal = def.dano * def.tenderos * 0.6));
    return;
  }
  ((perfil.tipo = "area"),
    (perfil.alcance = def.radio + 25),
    (perfil.ancho = def.radio),
    (perfil.sigue = 1),
    (perfil.retardo = def.carga * 0.5),
    (perfil.danoTotal = def.dano + 8));
}
const FORMAS_KECLEON = {
  ecoSincro: ecoSincro,
  imitar: imitar,
  tenderos: tenderos,
};
export {
  FORMAS_KECLEON,
  abrirSneak,
  animGolpe,
  cambiarColor,
  dobleDe,
  emboscar,
  perfilKecleon,
  sneak,
  soltarSenuelo,
  tinteColor,
  tiposColor,
};
