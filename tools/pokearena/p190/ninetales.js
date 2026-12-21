/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import * as vfx from "../../vfx.js";
import * as pixeles from "../../pixeles.js";
import { sonar } from "../../sonido.js";
import { Proyectil, rivalesDe } from "../../habilidades.js";
const COLOR_FUEGO_FATUO = 16020150,
  anguloAlObjetivo = (a) => Math.atan2(a.ay - a.y, a.ax - a.x),
  ESCALA_ISO = 0.75;
class AuraEncanto {
  constructor(luchador, def2, extra2) {
    ((this.l = luchador),
      (this.e = luchador.escena),
      (this.h = def2),
      (this.extra = extra2),
      (this.def = luchador.def),
      (this.t = 0),
      (this.vivo = !0),
      (this.presa = null),
      (this.g = this.e.sim ? null : pixeles.filas(this.e)),
      (this.fuegos = this.e.sim
        ? []
        : Array.from(
            {
              length: def2.n,
            },
            (e, n) => {
              const f = def2.hoja.replace("?", def2.variantes[n % def2.variantes.length]);
              return vfx.hay(this.e, f)
                ? vfx.spriteHoja(this.e, f, luchador.x, luchador.y).setAlpha(0)
                : null;
            },
          ).filter(Boolean)),
      (luchador.auraEncanto = this));
  }
  amenaza(otro) {
    return (
      otro !== this.l &&
      !this.presa &&
      Math.hypot(otro.x - this.l.x, otro.y - this.l.y) < this.h.radio + 22
    );
  }
  toca(otro) {
    return Math.hypot(otro.x - this.l.x, (otro.y - this.l.y) / ESCALA_ISO) < this.h.radio + 9;
  }
  update(dt) {
    const { l: luchador, h: def2 } = this;
    if (((this.t += dt), !this.vivo || luchador.ko || luchador.def !== this.def))
      return this.destroy();
    if (this.presa) {
      if ((this.tp += dt) > 0.34) return this.destroy();
    } else {
      if (this.t > def2.dur) return this.destroy();
      if (this.t >= def2.arma && !luchador.est.vuelo) {
        for (const rival of rivalesDe(luchador))
          if (!(!rival || rival.ko || rival.est.vuelo || rival.invulnerable || !this.toca(rival))) {
            this.atrapar(rival);
            break;
          }
      }
    }
    return (this.pintar(), !0);
  }
  atrapar(presa2) {
    const { l: luchador, h: def, e: escena } = this,
      dx = presa2.x - luchador.x,
      dy = presa2.y - luchador.y,
      dist = Math.hypot(dx, dy) || 1;
    ((this.presa = presa2),
      (this.tp = 0),
      presa2.recibir(luchador, {
        dano: def.dano,
        tipo: def.tipo,
        empuje: 0,
        dirX: dx / dist,
        dirY: dy / dist,
        encanta: def.encanta,
        slot: this.extra.slot,
        surge: this.extra.surge,
        desde: {
          x: luchador.x,
          y: luchador.y,
        },
      }),
      vfx.rafaga(
        escena,
        "estrella",
        presa2.x,
        presa2.y - presa2.alto * 0.5,
        vfx.tono(def, COLOR_FUEGO_FATUO),
        8,
      ),
      sonar("disfraz", presa2.x, {
        tono: 1.4,
        vol: 0.7,
      }));
  }
  pintar() {
    const { l: luchador, h: def, g: graficos, e: escena } = this;
    if (!graficos) return;
    const aparicion = Math.min(1, this.t / 0.3),
      restante = def.dur - this.t,
      visible = this.presa || restante > 0.45 || Math.floor(this.t * 14) % 2 === 0,
      radio2 = def.radio * (1 - (1 - aparicion) ** 3);
    if ((graficos.clear(), graficos.setDepth(luchador.spr.depth - 0.8), !this.presa && visible)) {
      pixeles.elipse(
        graficos,
        luchador.x,
        luchador.y,
        radio2,
        radio2 * ESCALA_ISO,
        vfx.tono(def, 14362487),
        0.3,
        2,
      );
      for (let i = 0; i < 30; i++) {
        const c = (i * Math.PI) / 15 + this.t * 1.2;
        pixeles.punto(
          graficos,
          luchador.x + Math.cos(c) * radio2,
          luchador.y + Math.sin(c) * radio2 * ESCALA_ISO,
          vfx.tono(def, i % 3 ? COLOR_FUEGO_FATUO : 16502760),
          0.9,
          i % 3 ? 1 : 2,
        );
      }
    }
    if (
      (this.fuegos.forEach((i, c) => {
        const ang = (c * Math.PI * 2) / def.n + this.t * 3.4,
          radioFuego = radio2 * 0.82;
        let x = luchador.x + Math.cos(ang) * radioFuego,
          y2 = luchador.y - luchador.alto * 0.4 + Math.sin(ang) * radioFuego * ESCALA_ISO,
          angulo = Math.atan2(Math.cos(ang) * ESCALA_ISO, -Math.sin(ang)),
          profundidad = luchador.spr.depth + (Math.sin(ang) < 0 ? -0.5 : 0.5),
          alfa = visible ? aparicion : 0;
        if (this.presa) {
          const avance = Math.max(0, Math.min(1, (this.tp - c * 0.02) / 0.2)),
            presaX = this.presa.x,
            presaY = this.presa.y - this.presa.alto * 0.45;
          ((angulo = Math.atan2(presaY - y2, presaX - x)),
            (x += (presaX - x) * avance),
            (y2 += (presaY - y2) * avance),
            (profundidad = this.presa.spr.depth + 0.6),
            (alfa = avance >= 1 ? 0 : 1));
        }
        (i
          .setPosition(Math.round(x), Math.round(y2))
          .setRotation(angulo)
          .setDepth(profundidad)
          .setAlpha(alfa),
          vfx.voltear(i, Math.cos(angulo) < 0));
      }),
      Math.floor(this.t * 12) !== this.mota)
    ) {
      this.mota = Math.floor(this.t * 12);
      const i = this.fuegos[this.mota % Math.max(1, this.fuegos.length)];
      i &&
        i.alpha > 0 &&
        vfx.rafaga(escena, "chispa", i.x, i.y, vfx.tono(def, COLOR_FUEGO_FATUO), 1);
    }
  }
  destroy() {
    (this.vivo && this.l.auraEncanto === this && (this.l.auraEncanto = null),
      (this.vivo = !1),
      this.g?.destroy(),
      (this.g = null));
    for (const fuego of this.fuegos) fuego.destroy();
    return ((this.fuegos = []), !1);
  }
}
function auraEncanto(luchador, def, extra) {
  const escena2 = luchador.escena;
  (luchador.animar(def.anim, 0.4, null),
    vfx.rafaga(
      escena2,
      "estrella",
      luchador.x,
      luchador.y - luchador.alto * 0.5,
      vfx.tono(def, COLOR_FUEGO_FATUO),
      6,
    ),
    sonar("fantasma", luchador.x, {
      tono: 1.5,
      vol: 0.7,
    }),
    escena2.efectos.push(new AuraEncanto(luchador, def, extra)));
}
function saltosFuego(luchador, def, extra) {
  const escena2 = luchador.escena,
    fase2 = extra.fase ?? 0,
    angulo = anguloAlObjetivo(luchador),
    dist2 = Math.max(
      40,
      Math.min(def.dist, Math.hypot(luchador.ax - luchador.x, luchador.ay - luchador.y)),
    );
  ((luchador.accion = null),
    luchador.empezarDash(
      {
        nombre: def.nombre,
        forma: "dash",
        tipo: def.tipo,
        dano: 0,
        dist: dist2,
        dur: def.dur,
        anim: "Walk",
        estilo: "fuego",
      },
      angulo,
    ),
    (luchador.dash.slot = extra.slot),
    vfx.rafaga(
      escena2,
      "llama",
      luchador.x,
      luchador.y - luchador.alto * 0.4,
      COLOR_FUEGO_FATUO,
      8,
    ),
    vfx.rafaga(escena2, "polvo", luchador.x, luchador.y, 13350554, 4),
    sonar("dash", luchador.x, {
      tono: 1.1 + fase2 * 0.12,
    }),
    escena2.programar(def.dur, () => {
      if (!luchador.ko) {
        for (let h = 0; h < def.n; h++) {
          const ang = angulo + Math.PI + (h - (def.n - 1) / 2) * 1.1,
            origen = {
              x: luchador.x + Math.cos(ang) * 14,
              y: luchador.y + Math.sin(ang) * 10,
              alt: luchador.alto * 0.6,
            };
          escena2.efectos.push(
            new Proyectil(
              escena2,
              luchador,
              {
                ...def.bola,
                dano: def.danoBola,
                forma: "proyectil",
              },
              ang,
              {
                slot: extra.slot,
                surge: extra.surge,
                desde: origen,
              },
            ),
          );
        }
        sonar("disparoFuego", luchador.x, {
          tono: 1.3,
          vol: 0.6,
        });
      }
    }),
    fase2 === 0 && (luchador.saltosHasta = luchador.t + def.ventana),
    fase2 + 1 < def.fases
      ? (luchador.fases[extra.slot] = {
          n: fase2 + 1,
          hasta: luchador.saltosHasta,
          soltado: !1,
          desde: luchador.t,
        })
      : delete luchador.fases[extra.slot]);
}
function perfilNinetales(perfil, def, dist2) {
  if (def.forma === "auraEncanto") {
    ((perfil.tipo = "buff"), (perfil.alcance = def.radio));
    return;
  }
  ((perfil.alcance = def.dist + def.bola.alcance * 0.6),
    (perfil.ancho = 30),
    (perfil.sigue = 1),
    (perfil.retardo = def.dur + 0.3),
    (perfil.danoTotal = def.danoBola * def.n * def.fases * 0.7));
}
function decideAura(luchador, ctx) {
  return ctx.r.est.encanto || ctx.r.est.vuelo
    ? !1
    : ctx.d <
        luchador.kit.q.radio +
          (ctx.rivalMele || ctx.vendido || ctx.r.est.lento || ctx.r.cd?.esp > 0 ? 50 : 25);
}
function decideSaltos(cerebro, luchador, ctx) {
  const fase = luchador.fases?.e,
    ult = luchador.kit.e;
  if (
    ult?.forma !== "saltosFuego" ||
    !fase ||
    luchador.t > fase.hasta ||
    luchador.dash ||
    luchador.est.aturdido ||
    luchador.t - fase.desde < (ctx.peligro ? 0.3 : 0.7)
  )
    return null;
  const lado = fase.n % 2 ? 1 : -1,
    conAura = luchador.auraEncanto?.vivo && !luchador.auraEncanto.presa,
    avance = conAura ? 1.5 : ctx.d > 130 ? 0.7 : ctx.d < 80 ? -0.8 : 0;
  return {
    ax: luchador.x + (ctx.ux * avance - ctx.uy * lado) * ult.dist,
    ay: luchador.y + (ctx.uy * avance + ctx.ux * lado) * ult.dist,
  };
}
const FORMAS_NINETALES = {
  auraEncanto: auraEncanto,
  saltosFuego: saltosFuego,
};
export { FORMAS_NINETALES, decideAura, decideSaltos, perfilNinetales };
