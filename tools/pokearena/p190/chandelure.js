/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import { limitarCampo } from "../../config.js";
import * as vfx from "../../vfx.js";
import * as pixeles from "../../pixeles.js";
import * as marcas from "../../marcas.js";
import { sonar } from "../../sonido.js";
import { rivalesDe, tocaCuerpo, boca, oculto } from "../../habilidades.js";
import { llamaDePie } from "./pilas.js";
const COLOR_HUMO = 3868516,
  COLOR_LLAMA = 8141549,
  COLOR_BRASA = 12616956,
  COLOR_BRILLO = 15772668,
  anguloAlObjetivo = (i) => Math.atan2(i.ay - i.y, i.ax - i.x),
  diferenciaAngulo = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
let ayuda = {};
const conAyudaChandelure = (ayudas) => {
  ayuda = ayudas;
};
class ColumnaFuego {
  constructor(luchador, def, extra2, x2, y2) {
    (Object.assign(this, {
      l: luchador,
      e: luchador.escena,
      h: def,
      extra: extra2,
      x: x2,
      y: y2,
      t: 0,
      vivo: !0,
      salio: !1,
      prendidas: 0,
      brasas: [],
    }),
      (this.g = this.e.sim ? null : this.e.add.graphics()));
  }
  diana() {
    return {
      x: this.x,
      y: this.y,
      radio: this.h.radio,
      queda: Math.max(0, this.h.aviso - this.t),
    };
  }
  update(dt) {
    const { l: luchador, h: def, e: escena, x: x2, y: y2 } = this;
    if (((this.t += dt), !this.vivo || (luchador.ko && !this.salio))) return this.destroy();
    if (!this.salio && this.t >= def.aviso) {
      ((this.salio = !0),
        this.columna(),
        vfx.rafaga(escena, "llama", x2, y2 - 10, COLOR_LLAMA, 14),
        vfx.rafaga(escena, "llama", x2, y2 - 24, COLOR_BRILLO, 8),
        pixeles.onda(escena, x2, y2, 6, def.radio, COLOR_BRASA, {
          dur: 260,
          grosor: 4,
          prof: 11,
        }),
        marcas.quemado(escena, x2, y2, def.radio * 0.7),
        escena.sim || escena.cameras.main.shake(90, 0.004),
        sonar("disparoFuego", x2, {
          tono: 0.6,
          vol: 1,
        }));
      for (const rival of rivalesDe(luchador)) {
        if (
          !rival ||
          rival.ko ||
          rival.est.vuelo ||
          Math.hypot(rival.x - x2, (rival.y - y2) / 0.7) > def.radio + 8
        )
          continue;
        const c = rival.x - x2,
          h = rival.y - y2,
          l = Math.hypot(c, h) || 1;
        rival.recibir(luchador, {
          desde: {
            x: x2,
            y: y2,
          },
          dano: def.dano,
          tipo: def.tipo,
          empuje: 12,
          dirX: c / l,
          dirY: h / l,
          masSi: def.masSi,
          slot: this.extra.slot,
          surge: this.extra.surge,
          pesado: !0,
        });
      }
    }
    return this.t > def.aviso + 0.5 ? this.destroy() : (this.pintar(), !0);
  }
  pintar() {
    const graficos = this.g;
    if (!graficos) return;
    const { x: x2, y: y2, t: tiempo, h: def, e: escena } = this,
      radio2 = def.radio;
    if ((graficos.clear(), this.salio)) return;
    const progreso = tiempo / def.aviso;
    for (
      graficos.setDepth(11),
        pixeles.elipse(graficos, x2, y2, radio2, radio2 * 0.7, COLOR_HUMO, 0.28, 2),
        pixeles.elipse(
          graficos,
          x2,
          y2,
          radio2 * progreso,
          radio2 * 0.7 * progreso,
          COLOR_LLAMA,
          0.4,
          2,
        );
      this.prendidas < 6 && progreso * 7 > this.prendidas;
    ) {
      const ang = this.prendidas++ * 2.513;
      this.brasas.push(
        llamaDePie(
          escena,
          "s",
          def,
          x2 + Math.cos(ang) * radio2 * 0.85,
          y2 + Math.sin(ang) * radio2 * 0.6 + 3,
          null,
        ),
      );
    }
  }
  columna() {
    const { x: x2, y: y2, h: def, e: escena } = this,
      hoja = vfx.hojaTipo(escena, "pilar", def),
      radio2 = def.radio;
    if ((this.brasas.forEach((r) => r?.apagar()), !(escena.sim || !hoja))) {
      vfx.efectoHoja(escena, hoja, x2, y2 + 6, {
        prof: 11 + Math.round(y2),
      });
      for (const r of [-1, 1])
        escena.programar(0.06, () => {
          (vfx.efectoHoja(escena, hoja, x2 + r * radio2 * 0.55, y2 - 2, {
            prof: 9 + Math.round(y2),
          }),
            llamaDePie(escena, "m", def, x2 + r * radio2 * 0.5, y2 + radio2 * 0.4, 0.3));
        });
    }
  }
  destroy() {
    return (
      (this.vivo = !1),
      this.brasas.forEach((t) => t?.apagar()),
      this.g?.destroy(),
      (this.g = null),
      !1
    );
  }
}
function columnaFuego(luchador, def, extra) {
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
      escena2.efectos.push(new ColumnaFuego(luchador, def, extra, destino.x, destino.y)),
    ),
    sonar("disparoFuego", luchador.x, {
      tono: 1.4,
      vol: 0.4,
    }));
}
class FuegoFatuo {
  constructor(luchador, def, extra2, ang2) {
    const bocaPos = boca(luchador, ang2, 10, def.anim);
    (Object.assign(this, {
      l: luchador,
      e: luchador.escena,
      h: def,
      extra: extra2,
      ang: ang2,
      x: bocaPos.x,
      y: bocaPos.y,
      alt: 12,
      t: 0,
      vivo: !0,
      dados: 0,
      espera: 0,
      cola: [],
      tramo: 0,
    }),
      (this.meta =
        rivalesDe(luchador)
          .filter((r) => r && !r.ko && !oculto(r))
          .map((r) => ({
            r,
            d: Math.hypot(r.x - luchador.x, r.y - luchador.y),
          }))
          .filter(
            (r) =>
              r.d < def.alcance + 30 &&
              Math.abs(diferenciaAngulo(Math.atan2(r.r.y - luchador.y, r.r.x - luchador.x), ang2)) <
                0.6,
          )
          .sort((r, c) => r.d - c.d)[0]?.r ?? null),
      (this.g = this.e.sim ? null : this.e.add.graphics().setDepth(1499)));
    const hojas = ["b", "a", "c", "a", "b"].map((r, c) =>
      vfx.hojaAspecto(this.e, `fatuo-${r}-${c < 2 ? "m" : "s"}`, def.aspecto),
    );
    this.cuerpos =
      this.g && hojas.every((r) => vfx.hay(this.e, r))
        ? hojas.map((r, c) =>
            vfx
              .spriteHoja(this.e, r, bocaPos.x, bocaPos.y)
              .setDepth(1505 - c)
              .setVisible(!c),
          )
        : [];
  }
  diana() {
    return {
      x: this.x + Math.cos(this.ang) * 20,
      y: this.y + Math.sin(this.ang) * 20,
      radio: this.h.radio + 8,
      queda: 0.12,
    };
  }
  siguiente(actual) {
    const { l: luchador, h: def } = this;
    if (this.dados >= def.golpes) return null;
    const candidatos = rivalesDe(luchador)
      .filter((a) => a && a !== actual && !a.ko && !oculto(a))
      .map((a) => ({
        r: a,
        d: Math.hypot(a.x - this.x, a.y - this.y),
      }))
      .filter((a) => a.d < def.salto)
      .sort((a, n) => a.d - n.d);
    return candidatos.length
      ? candidatos[0].r
      : actual !== luchador && Math.hypot(luchador.x - this.x, luchador.y - this.y) < def.salto
        ? luchador
        : null;
  }
  update(dt) {
    const { l: luchador, h: def, e: escena } = this;
    if (((this.t += dt), (this.tramo += dt), !this.vivo || luchador.ko || this.t > 9))
      return this.acabar();
    const meta2 = this.meta;
    if (meta2 && (meta2.ko || this.tramo > 1.6 || (meta2 !== luchador && oculto(meta2))))
      return this.acabar();
    if (meta2) {
      const angulo = Math.atan2(meta2.y - this.y, meta2.x - this.x),
        l = def.giro * dt * (1 + this.tramo * 2);
      this.ang += Math.max(-l, Math.min(l, diferenciaAngulo(angulo, this.ang)));
    } else if (this.tramo * def.vel > def.alcance) return this.acabar();
    const paso = def.vel * (0.75 + Math.min(0.6, this.tramo)) * dt,
      xAntes = this.x,
      yAntes = this.y;
    ((this.x += Math.cos(this.ang) * paso), (this.y += Math.sin(this.ang) * paso));
    for (const h of ayuda.paredes(escena))
      if (h.vivo && h.l !== luchador && h.cruza(xAntes, yAntes, this.x, this.y, def.radio))
        return (h.parar(this.x, this.y, def.dano), this.acabar());
    if (meta2 === luchador) {
      if (Math.hypot(luchador.x - this.x, luchador.y - this.y) < 16) {
        const h = this.siguiente(luchador);
        if (!h) return this.acabar();
        (vfx.rafaga(escena, "llama", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_BRASA, 8),
          sonar("fantasma", luchador.x, {
            tono: 1.4,
            vol: 0.5,
          }),
          (this.meta = h),
          (this.tramo = 0),
          (this.ang = Math.atan2(h.y - this.y, h.x - this.x)));
      }
    } else
      for (const rival of rivalesDe(luchador)) {
        if (
          !rival ||
          rival.ko ||
          rival.est.vuelo ||
          (meta2 && rival !== meta2) ||
          !tocaCuerpo(rival, this.x, this.y, def.radio)
        )
          continue;
        const l = rival.recibir(luchador, {
          dano: def.dano * (1 + this.dados * def.sube),
          tipo: def.tipo,
          empuje: 8,
          dirX: Math.cos(this.ang),
          dirY: Math.sin(this.ang),
          ralentiza: def.ralentiza,
          slot: this.extra.slot,
          surge: this.extra.surge,
          desde: {
            x: xAntes,
            y: yAntes,
          },
          pesado: !0,
        });
        (this.dados++,
          l === "golpe" &&
            (vfx.rafaga(escena, "llama", this.x, this.y - 12, COLOR_LLAMA, 12),
            vfx.rafaga(escena, "chispa", this.x, this.y - 12, COLOR_BRILLO, 6)),
          sonar("fantasma", this.x, {
            tono: 0.8 + this.dados * 0.1,
            vol: 0.8,
          }));
        const d = this.siguiente(rival);
        if (!d) return this.acabar();
        ((this.meta = d),
          (this.tramo = 0),
          (this.ang = Math.atan2(d.y - this.y, d.x - this.x) + (this.dados % 2 ? 0.9 : -0.9)));
        break;
      }
    return (this.pintar(), !0);
  }
  acabar() {
    return (
      this.vivo &&
        (vfx.rafaga(this.e, "llama", this.x, this.y - 12, COLOR_LLAMA, 8),
        vfx.rafaga(this.e, "humo", this.x, this.y - 12, COLOR_HUMO, 4)),
      this.destroy()
    );
  }
  pintar() {
    const graficos = this.g;
    if (!graficos) return;
    const { x: x2, y: y2, t: tiempo } = this,
      radio2 = this.h.radio,
      yFlota = y2 - 13 + Math.sin(tiempo * 8) * 2;
    (this.cola.unshift([x2, yFlota]),
      (this.cola.length = Math.min(this.cola.length, 28)),
      graficos.clear(),
      pixeles.elipse(graficos, x2, y2, radio2, radio2 * 0.45, 0, 0.28),
      this.cuerpos.forEach((r, c) => {
        const h = Math.min(this.cola.length - 1, c * 6),
          l = this.cola[h],
          d = this.cola[Math.min(this.cola.length - 1, h + 2)],
          g = c ? Math.atan2(l[1] - d[1], l[0] - d[0]) : this.ang;
        (r
          .setVisible(!c || h >= c * 6)
          .setPosition(Math.round(l[0]), Math.round(l[1]))
          .setRotation(g),
          vfx.voltear(r, Math.cos(g) < 0));
      }));
  }
  destroy() {
    return (
      (this.vivo = !1),
      this.cuerpos.forEach((t) => t.destroy()),
      (this.cuerpos = []),
      this.g?.destroy(),
      (this.g = null),
      !1
    );
  }
}
function rebota(luchador, def, extra) {
  const escena2 = luchador.escena,
    ang = anguloAlObjetivo(luchador);
  (luchador.animar(def.anim, def.lanzar + 0.25, def.lanzar),
    (luchador.accion = {
      hasta: luchador.t + def.lanzar + 0.1,
      bloquea: !0,
      lento: 0.3,
      angulo: ang,
    }),
    vfx.rafaga(escena2, "llama", luchador.x, luchador.y - luchador.alto * 0.5, COLOR_LLAMA, 12),
    escena2.programar(def.lanzar, () => {
      luchador.ko ||
        (escena2.efectos.push(new FuegoFatuo(luchador, def, extra, ang)),
        sonar("fantasma", luchador.x, {
          tono: 0.6,
          vol: 1,
        }));
    }));
}
function perfilChandelure(perfil, def, dist) {
  if (def.forma === "columnaFuego") {
    ((perfil.alcance = def.alcance),
      (perfil.ancho = def.radio),
      (perfil.retardo = 0.1 + def.aviso),
      (perfil.danoTotal = def.dano));
    return;
  }
  ((perfil.alcance = def.alcance),
    (perfil.ancho = 34),
    (perfil.sigue = 1),
    (perfil.retardo = def.lanzar + dist / def.vel),
    (perfil.danoTotal = def.dano * def.golpes * 0.75));
}
const FORMAS_CHANDELURE = {
  columnaFuego: columnaFuego,
  rebota: rebota,
};
export { FORMAS_CHANDELURE, conAyudaChandelure, perfilChandelure };
