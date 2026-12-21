/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import * as vfx from "../../vfx.js";
import * as pixeles from "../../pixeles.js";
import * as marcas from "../../marcas.js";
import { sonar } from "../../sonido.js";
import { rivalesDe, tocaCuerpo } from "../../habilidades.js";
import { furiaDe, rabietaLista } from "./ira.js";
import { limitarCampo } from "../../config.js";
import { filaDesdeAngulo } from "../../sprites.js";
const COLOR_SOMBRA = 3018853,
  COLOR_LLAMA = 8141549,
  COLOR_IMPACTO = 12891645,
  COLOR_FURIA = 16478597,
  w = 10424889,
  anguloAlObjetivo = (t) => Math.atan2(t.ay - t.y, t.ax - t.x);
class PunoIra {
  constructor(luchador, def, extra2, ang2, furia) {
    (Object.assign(this, {
      l: luchador,
      e: luchador.escena,
      h: def,
      extra: extra2,
      ang: ang2,
      f: furia,
      x: luchador.x,
      y: luchador.y,
      rec: 0,
      t: 0,
      dados: new Set(),
      fin: 0,
      vivo: !0,
    }),
      (this.R = def.radio * (1 + def.crece * furia)),
      (this.L = def.alcance * (1 + def.estira * furia)));
    const hoja = this.e.sim
      ? null
      : vfx.hojaTipo(this.e, "punodinamico", {
          aspecto: def.aspecto,
          colorArco: furia > 0.95 ? "negro" : "sombra",
        });
    ((this.spr = hoja
      ? vfx
          .spriteHoja(this.e, hoja, luchador.x, luchador.y)
          .setRotation(ang2)
          .setScale(furia > 0.95 ? 2 : furia > 0.45 ? 1.5 : 1)
      : null),
      this.spr &&
        ((this.spr.origenBase = [0.62, 0.5]),
        vfx.voltear(this.spr, Math.cos(ang2) < 0),
        (this.spr.anims.timeScale = 0.33 / (def.vuelo + 0.2))));
  }
  update(dt) {
    const { l: luchador, h: def, e: escena, R: radio } = this;
    if (!this.vivo || (luchador.ko && !this.fin)) return this.destroy();
    this.t += dt;
    const cos2 = Math.cos(this.ang),
      sin2 = Math.sin(this.ang);
    if (this.fin) {
      if (this.t > this.fin + 0.2) return this.destroy();
    } else {
      const avance = Math.min(1, this.t / def.vuelo),
        suave = 1 - (1 - avance) ** 2;
      ((this.rec = this.L * suave),
        (this.x = luchador.x + cos2 * this.rec),
        (this.y = luchador.y + sin2 * this.rec));
      for (const rival of rivalesDe(luchador))
        !rival ||
          rival.ko ||
          rival.est.vuelo ||
          this.dados.has(rival) ||
          !tocaCuerpo(rival, this.x, this.y, radio) ||
          (this.dados.add(rival),
          rival.recibir(luchador, {
            desde: {
              x: luchador.x,
              y: luchador.y,
            },
            dano: def.dano * (1 + def.furia * this.f),
            tipo: def.tipo,
            empuje: def.empuje,
            dirX: cos2,
            dirY: sin2,
            aturde: this.f > 0.95 ? def.aturde : void 0,
            slot: this.extra.slot,
            surge: this.extra.surge,
            pesado: !0,
          }) !== "golpe") ||
          (vfx.impacto(
            escena,
            rival.x,
            rival.y - rival.alto * 0.5,
            this.f > 0.95 ? COLOR_FURIA : COLOR_IMPACTO,
            3,
          ),
          vfx.rafaga(
            escena,
            "llama",
            rival.x,
            rival.y - rival.alto * 0.5,
            COLOR_LLAMA,
            8 + Math.round(this.f * 10),
          ),
          escena.sim || escena.cameras.main.shake(90 + this.f * 100, 0.003 + this.f * 0.005),
          sonar("golpeFuerte", rival.x, {
            tono: 1.1 - this.f * 0.35,
          }));
      avance >= 1 && (this.fin = this.t);
    }
    return (this.pintar(), !0);
  }
  pintar() {
    if (!this.spr) return;
    const alfa = this.fin ? 1 - (this.t - this.fin) / 0.2 : 1,
      yCentro = this.y - this.l.alto * 0.45,
      tick = Math.floor(this.t * 40);
    (this.spr
      .setPosition(Math.round(this.x), Math.round(yCentro))
      .setAlpha(alfa)
      .setDepth(this.y > this.l.y ? 1500 : this.l.spr.depth + 1),
      tick !== this.n &&
        !this.fin &&
        ((this.n = tick),
        vfx.rafaga(
          this.e,
          "llama",
          this.x,
          yCentro,
          this.f > 0.95 ? COLOR_FURIA : COLOR_LLAMA,
          1 + Math.round(this.f * 2),
        )));
  }
  destroy() {
    return ((this.vivo = !1), this.spr?.destroy(), (this.spr = null), !1);
  }
}
function punoIra(luchador, def, extra) {
  const escena2 = luchador.escena,
    ang = anguloAlObjetivo(luchador),
    furia = furiaDe(luchador) / 100;
  (luchador.animar(def.anim, def.lanzar + 0.25, def.lanzar),
    (luchador.accion = {
      hasta: luchador.t + def.lanzar + def.vuelo * 0.6,
      bloquea: !0,
      lento: 0.15,
      angulo: ang,
    }),
    (luchador.empX += Math.cos(ang) * 14 * 6),
    (luchador.empY += Math.sin(ang) * 14 * 6),
    vfx.rafaga(
      escena2,
      "llama",
      luchador.x,
      luchador.y - luchador.alto * 0.5,
      COLOR_LLAMA,
      4 + Math.round(furia * 10),
    ),
    escena2.programar(def.lanzar, () => {
      !luchador.ko &&
        !luchador.est.aturdido &&
        (escena2.efectos.push(new PunoIra(luchador, def, extra, ang, furia)),
        sonar("fantasma", luchador.x, {
          tono: 0.9 - furia * 0.25,
        }));
    }),
    def.eco &&
      escena2.programar(def.lanzar + def.eco.tras, () => {
        !luchador.ko &&
          !luchador.est.aturdido &&
          escena2.efectos.push(
            new PunoIra(
              luchador,
              {
                ...def,
                dano: def.dano * def.eco.mult,
                aturde: void 0,
              },
              extra,
              ang,
              furia,
            ),
          );
      }));
}
function rabieta(luchador, def, extra) {
  const escena2 = luchador.escena,
    rumbo2 =
      luchador.rumbo ??
      (Math.hypot(luchador.vx, luchador.vy) > 5
        ? Math.atan2(luchador.vy, luchador.vx)
        : luchador.angulo),
    enRabia = rabietaLista(luchador),
    dist2 = def.dist * (luchador.est.atrapado ? 0.5 : 1),
    x0 = luchador.x,
    y0 = luchador.y,
    { x: destinoX, y: destinoY } = limitarCampo(
      x0 + Math.cos(rumbo2) * dist2,
      y0 + Math.sin(rumbo2) * dist2,
    );
  let tiempo = 0;
  (enRabia && (luchador.ultimaHab = null),
    luchador.animar(def.anim, def.vuelo, null),
    (luchador.accion = {
      hasta: luchador.t + def.vuelo + 0.12,
      bloquea: !0,
      angulo: rumbo2,
      lento: 0,
      update: (dt) => {
        tiempo += dt;
        const fraccion = Math.min(1, tiempo / def.vuelo);
        fraccion < 1
          ? ((luchador.x = x0 + (destinoX - x0) * fraccion),
            (luchador.y = y0 + (destinoY - y0) * fraccion),
            (luchador.salto = Math.round(Math.sin(fraccion * Math.PI) * def.alto)))
          : (luchador.salto = 0);
      },
      fin: () => {
        luchador.salto = 0;
      },
    }),
    sonar("salto", luchador.x, {
      tono: enRabia ? 0.8 : 1,
    }),
    enRabia &&
      vfx.rafaga(escena2, "llama", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_FURIA, 10),
    escena2.programar(def.vuelo, () => {
      luchador.ko ||
        ((luchador.salto = 0), aterrizarRabieta(luchador, def, extra, destinoX, destinoY, enRabia));
    }));
}
function aterrizarRabieta(luchador, def, extra, x2, y2, enRabia) {
  const escena2 = luchador.escena,
    radio2 = def.radio * (enRabia ? def.doble.radio : 1);
  (luchador.animar("Double", 0.25, null),
    vfx.rafaga(escena2, "polvo", x2, y2, 13350554, enRabia ? 16 : 9),
    marcas.aterrizaje(escena2, x2, y2 + 1, Math.max(11, radio2 * 0.45), def));
  const hoja = vfx.hojaTipo(escena2, "aterriza", def);
  (hoja &&
    vfx.efectoHoja(escena2, hoja, x2, y2, {
      prof: 10 + Math.round(y2) + 1,
    }),
    pixeles.onda(escena2, x2, y2, 6, radio2, enRabia ? COLOR_FURIA : 14072202, {
      dur: 260,
      grosor: enRabia ? 4 : 3,
      prof: 11,
    }),
    enRabia &&
      (marcas.grietas(escena2, x2, y2, radio2 * 0.7),
      vfx.rafaga(escena2, "llama", x2, y2 - 6, COLOR_FURIA, 14),
      vfx.rafaga(escena2, "llama", x2, y2 - 6, COLOR_LLAMA, 10),
      vfx.textoFlotante(escena2, luchador.x, luchador.y - luchador.alto - 20, "TANTRUM!", {
        color: "#fda4af",
        dur: 800,
        sube: 12,
      })),
    escena2.sim || escena2.cameras.main.shake(enRabia ? 200 : 110, enRabia ? 0.009 : 0.004),
    sonar("golpeFuerte", x2, {
      tono: enRabia ? 0.6 : 0.9,
    }));
  for (const rival of rivalesDe(luchador)) {
    if (!rival || rival.ko || rival.est.vuelo || !tocaCuerpo(rival, x2, y2, radio2)) continue;
    const h = rival.x - x2,
      c = rival.y - y2,
      m = Math.hypot(h, c) || 1;
    rival.recibir(luchador, {
      desde: {
        x: x2,
        y: y2,
      },
      dano: def.dano * (enRabia ? def.doble.mult : 1),
      tipo: def.tipo,
      empuje: def.empuje * (enRabia ? 1.5 : 1),
      dirX: h / m,
      dirY: c / m,
      ralentiza: def.ralentiza,
      aturde: enRabia ? def.doble.aturde : void 0,
      slot: extra.slot,
      surge: extra.surge,
      pesado: enRabia,
    });
  }
}
class EspirituFurioso {
  constructor(luchador, def2, extra2, furia) {
    (Object.assign(this, {
      l: luchador,
      e: luchador.escena,
      h: def2,
      extra: extra2,
      def: luchador.def,
      f: furia,
      t: 0,
      fase: "caza",
      vivo: !0,
      pega: 0.15,
      humo: 0,
      ang: anguloAlObjetivo(luchador),
      golpeT: -9,
    }),
      (this.dur = def2.dur + def2.durFuria * furia),
      (this.x = luchador.x),
      (this.y = luchador.y));
    const spr2 = luchador.spr,
      crearSprite = () =>
        this.e.add
          .sprite(spr2.x, spr2.y, spr2.texture.key, spr2.frame.name)
          .setOrigin(spr2.originX, spr2.originY)
          .setScale(spr2.scaleX, spr2.scaleY)
          .setAlpha(0);
    ((this.spr = this.e.sim ? null : crearSprite()),
      (this.borde = this.e.sim
        ? []
        : [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ].map((n) =>
            Object.assign(crearSprite().setTintFill(COLOR_LLAMA), {
              o: n,
            }),
          )));
  }
  rivalCerca(maxDist) {
    let mejor = null,
      mejorDist = maxDist;
    for (const rival of rivalesDe(this.l)) {
      if (!rival || rival.ko || rival.est.vuelo || rival.enHumo) continue;
      const dist = Math.hypot(rival.x - this.x, rival.y - this.y);
      dist < mejorDist && ((mejorDist = dist), (mejor = rival));
    }
    return mejor;
  }
  ir(destX, destY, vel, dt) {
    const dx = destX - this.x,
      dy = destY - this.y,
      dist = Math.hypot(dx, dy),
      paso = vel * dt;
    if (dist > 0.5) {
      this.ang = Math.atan2(dy, dx);
      const p = Math.min(1, paso / dist);
      ((this.x += dx * p), (this.y += dy * p));
    }
    return dist <= paso + 1;
  }
  update(dt) {
    const { l: luchador, h: def2, e: escena } = this;
    if (!this.vivo || luchador.ko || luchador.def !== this.def) return this.destroy();
    if (((this.t += dt), this.fase === "caza")) {
      const objetivo = this.rivalCerca(def2.iman);
      let objX = objetivo ? objetivo.x : luchador.ax,
        objY = objetivo ? objetivo.y : luchador.ay;
      const dx = objX - luchador.x,
        dy = objY - luchador.y,
        dist = Math.hypot(dx, dy);
      (dist > def2.correa &&
        ((objX = luchador.x + (dx / dist) * def2.correa),
        (objY = luchador.y + (dy / dist) * def2.correa)),
        ({ x: objX, y: objY } = limitarCampo(objX, objY)),
        this.ir(objX, objY, def2.vel * (this.t < 0.3 ? 1.8 : objetivo ? 0.8 : 1), dt),
        (this.pega -= dt),
        this.pega <= 0 && this.punetazo(def2.dano, null, 0) && (this.pega = def2.cada),
        this.t >= this.dur &&
          (this.punetazo(def2.final.dano, def2.final.aturde, 1),
          (this.fase = "vuelve"),
          (this.tv = 0),
          sonar("fantasma", this.x, {
            tono: 0.7,
          })));
    } else if (
      ((this.tv += dt), this.ir(luchador.x, luchador.y, def2.vel * 2.2, dt) || this.tv > 0.8)
    )
      return (this.fundir(), this.destroy());
    return (this.pintar(dt), !0);
  }
  punetazo(dano2, aturde2, final) {
    const { l: luchador, h: def, e: escena, x: x2, y: y2 } = this,
      radio2 = def.radio * (final ? 1.6 : 1);
    let acerto = !1;
    for (const rival of rivalesDe(luchador)) {
      if (!rival || rival.ko || rival.est.vuelo || !tocaCuerpo(rival, x2, y2, radio2)) continue;
      const dx = rival.x - x2,
        dy = rival.y - y2,
        dist = Math.hypot(dx, dy) || 1;
      rival.recibir(luchador, {
        desde: {
          x: x2,
          y: y2,
        },
        dano: dano2,
        tipo: def.tipo,
        empuje: final ? 120 : 18,
        dirX: dx / dist,
        dirY: dy / dist,
        aturde: aturde2 ?? void 0,
        slot: this.extra.slot,
        pesado: !!final,
      }) === "golpe" &&
        ((acerto = !0),
        vfx.impacto(
          escena,
          rival.x,
          rival.y - rival.alto * 0.5,
          final ? COLOR_FURIA : COLOR_IMPACTO,
          final ? 3 : 1,
        ),
        vfx.rafaga(
          escena,
          "llama",
          rival.x,
          rival.y - rival.alto * 0.5,
          final ? COLOR_FURIA : COLOR_LLAMA,
          final ? 18 : 5,
        ));
    }
    if (
      (acerto || final) &&
      ((this.golpeT = this.t),
      escena.sim || escena.cameras.main.shake(final ? 220 : 50, final ? 0.01 : 0.002),
      sonar(final ? "golpeFuerte" : "golpe", x2, {
        tono: final ? 0.6 : 1.1,
      }),
      final)
    ) {
      const hoja = escena.sim
        ? null
        : vfx.hojaTipo(escena, "punodinamico", {
            aspecto: def.aspecto,
            colorArco: "negro",
          });
      (hoja &&
        vfx.efectoHoja(escena, hoja, x2 + Math.cos(this.ang) * 10, y2 - luchador.alto * 0.45, {
          rot: this.ang,
          prof: 1500,
        }),
        pixeles.onda(escena, x2, y2, 6, radio2 + 8, COLOR_FURIA, {
          dur: 300,
          grosor: 5,
          prof: 12,
        }));
    }
    return acerto;
  }
  fundir() {
    const { l: luchador, e: escena } = this;
    (vfx.rafaga(escena, "llama", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_LLAMA, 16),
      vfx.rafaga(escena, "chispa", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_FURIA, 8),
      sonar("fantasma", luchador.x, {
        tono: 1.2,
      }),
      luchador.accion?.espiritu === this && (luchador.accion.hasta = luchador.t));
  }
  pintar(dt) {
    const { l: i, e: s } = this,
      spr2 = this.spr;
    if (!spr2) return;
    const fila = filaDesdeAngulo(this.ang),
      anim = this.t - this.golpeT < 0.22 ? "Attack" : "Walk",
      clave2 = s.anims.exists(`${i.dex}-${anim}-${fila}`)
        ? `${i.dex}-${anim}-${fila}`
        : `${i.dex}-Idle-${fila}`;
    clave2 !== this.clave && s.anims.exists(clave2) && (spr2.play(clave2), (this.clave = clave2));
    const alfa = this.fase === "caza" ? Math.min(1, this.t / 0.15) : 1,
      pulso = 0.5 + 0.5 * Math.sin(this.t * 10),
      px = Math.round(this.x + i.spr.x - i.x),
      py = Math.round(this.y + i.spr.y - i.y + i.salto) - 3 - Math.round(Math.sin(this.t * 6)),
      prof = 10 + Math.round(this.y) + 2,
      destello = this.t - this.golpeT < 0.08,
      visible = i.seVe !== !1;
    spr2
      .setPosition(px, py)
      .setDepth(prof)
      .setAlpha(alfa * (0.72 + 0.15 * pulso))
      .setTint(destello ? 16777215 : 15590655)
      .setVisible(visible);
    for (const borde2 of this.borde)
      borde2
        .setTexture(spr2.texture.key, spr2.frame.name)
        .setFlipX(spr2.flipX)
        .setPosition(px + borde2.o[0], py + borde2.o[1])
        .setDepth(prof - 1)
        .setVisible(visible)
        .setAlpha(alfa * (0.75 + 0.25 * pulso))
        .setTintFill(destello ? 16777215 : this.f > 0.95 ? COLOR_FURIA : COLOR_LLAMA);
    ((this.humo -= dt),
      this.humo <= 0 &&
        ((this.humo = 0.05),
        vfx.rafaga(
          s,
          "llama",
          this.x,
          this.y - i.alto * 0.45,
          this.f > 0.95 ? COLOR_FURIA : COLOR_LLAMA,
          2,
        )));
  }
  destroy() {
    return (
      (this.vivo = !1),
      this.spr?.destroy(),
      (this.spr = null),
      this.borde.forEach((a) => a.destroy()),
      (this.borde = []),
      !1
    );
  }
}
function espiritu(luchador, def, extra) {
  const escena2 = luchador.escena,
    furia = furiaDe(luchador) / 100;
  luchador.animar(def.anim, 0.4, null);
  const espiritu2 = new EspirituFurioso(luchador, def, extra, furia);
  ((luchador.accion = {
    hasta: luchador.t + 0.25,
    bloquea: !0,
    lento: 0,
  }),
    escena2.programar(0, () => escena2.efectos.push(espiritu2)),
    vfx.rafaga(escena2, "llama", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_LLAMA, 22),
    vfx.rafaga(escena2, "chispa", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_FURIA, 10),
    pixeles.onda(escena2, luchador.x, luchador.y, 6, 40, COLOR_LLAMA, {
      dur: 300,
      grosor: 4,
      prof: 11,
    }),
    vfx.textoFlotante(escena2, luchador.x, luchador.y - luchador.alto - 22, "UNBOUND!", {
      color: "#fda4af",
      dur: 900,
      sube: 12,
    }),
    escena2.sim || escena2.cameras.main.shake(180, 0.006),
    sonar("fantasma", luchador.x, {
      tono: 0.5,
    }));
}
function noCae(luchador) {
  luchador.avisar(
    "noCae",
    () => {
      (vfx.textoFlotante(luchador.escena, luchador.x, luchador.y - luchador.alto - 22, "NOT YET!", {
        color: "#fda4af",
        dur: 800,
        sube: 12,
      }),
        vfx.rafaga(
          luchador.escena,
          "chispa",
          luchador.x,
          luchador.y - luchador.alto * 0.5,
          COLOR_FURIA,
          12,
        ));
    },
    0.7,
  );
}
function perfilAnnihilape(perfil, def, dist2) {
  if (def.forma === "espiritu") {
    ((perfil.tipo = "buff"), (perfil.alcance = def.correa));
    return;
  }
  if (def.forma === "rabieta") {
    ((perfil.tipo = "embestida"),
      (perfil.alcance = def.dist + def.radio * 0.5),
      (perfil.ancho = def.radio),
      (perfil.retardo = def.vuelo),
      (perfil.danoTotal = def.dano));
    return;
  }
  ((perfil.alcance = def.alcance * 0.95),
    (perfil.ancho = def.radio + 6),
    (perfil.retardo = def.lanzar + def.vuelo * 0.6),
    (perfil.danoTotal = def.dano * 1.3));
}
const decideEspiritu = (luchador, ctx) =>
    ctx.d < (luchador.kit.e?.correa ?? 170) * 0.85 &&
    (furiaDe(luchador) >= 50 || ctx.vendido || luchador.hp < luchador.hpMax * 0.45),
  FORMAS_ANNIHILAPE = {
    punoIra: punoIra,
    rabieta: rabieta,
    espiritu: espiritu,
  };
export { FORMAS_ANNIHILAPE, decideEspiritu, noCae, perfilAnnihilape };
