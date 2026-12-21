/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import { limitarCampo } from "../../config.js";
import * as vfx from "../../vfx.js";
import * as pixeles from "../../pixeles.js";
import * as marcas from "../../marcas.js";
import { sonar } from "../../sonido.js";
import { rivalesDe, tocaCuerpo, oculto } from "../../habilidades.js";
import { curar, ganarIra, gastaFuria } from "./ira.js";
import { brillar, chupar } from "./curacion.js";
const COLOR_POLVO = 14066524,
  COLOR_ARENA = 16113576,
  COLOR_ARENA_OSCURA = 10119732,
  ft = 4137744,
  COLOR_RABIA = 15680580,
  anguloAlObjetivo = (t) => Math.atan2(t.ay - t.y, t.ax - t.x),
  diferenciaAngulo = (t, a) => Math.atan2(Math.sin(t - a), Math.cos(t - a)),
  avisoPotenciado = (luchador, texto = "EMPOWERED!") =>
    vfx.textoFlotante(luchador.escena, luchador.x, luchador.y - luchador.alto - 22, texto, {
      color: "#fca5a5",
      dur: 700,
      sube: 10,
    }),
  COLOR_MORDISCO = 10980346,
  PALETA_ARENA = [16774356, 15783060, 14197840, 11430444, 7878170, 2888714];
function ruido(a2, b, c = 0) {
  let h = Math.imul((a2 * 374761393 + b * 668265263 + c * 1274126177) | 0, 1274126177);
  return ((h ^= h >>> 13), (h = Math.imul(h, 1274126177)), ((h ^ (h >>> 16)) >>> 0) / 4294967296);
}
const fraccion = (valor) => valor - Math.floor(valor),
  acotar = (valor, min2, max2) => Math.max(min2, Math.min(max2, valor));
function dibujarArcoArena(graficos, arco2, lado, conBrasa) {
  const px2 = arco2.px ?? 1,
    pasos = Math.max(8, Math.round((arco2.R * arco2.arco * 0.8) / px2));
  for (let i2 = 0; i2 < pasos; i2++) {
    const u = i2 / pasos,
      i = arco2.cab - u * arco2.arco;
    if (Math.sin(i) < 0 != lado < 0) continue;
    const radio = arco2.R * (1 + arco2.abre * u),
      x2 = Math.round((arco2.x + Math.cos(i) * radio) / px2) * px2,
      y2 =
        Math.round(
          (arco2.y - arco2.alto + Math.sin(i) * radio * arco2.sy + u * u * arco2.cae) / px2,
        ) * px2,
      grosor =
        u < 0.06
          ? Math.max(1, arco2.gros - 2)
          : u < 0.45
            ? arco2.gros
            : u < 0.72
              ? arco2.gros - 1
              : 1;
    for (let r = 0; r < grosor; r++) {
      if (ruido(i2, r, arco2.sem) >= arco2.vida * (1.15 - u * 0.75)) continue;
      const color =
        lado < 0
          ? PALETA_ARENA[r === 0 ? 3 : 4]
          : r === 0
            ? PALETA_ARENA[0]
            : r === grosor - 1
              ? PALETA_ARENA[3]
              : PALETA_ARENA[Math.min(2, r)];
      pixeles.punto(
        graficos,
        x2,
        y2 + r * px2,
        conBrasa && r === 1 && i2 % 3 === 0 ? COLOR_RABIA : color,
        lado < 0 ? 0.9 : 1,
        px2,
      );
    }
  }
}
function dibujarRemolinoArena(t, a, o, e, n, f, s, u, i, x, c) {
  for (let d = 0; d < i; d++) {
    const p = 2.4 + ruido(d, 1, 3) * 2.4,
      r = ruido(d, 2, 3) * 6.283 + f * p * (x ? 2.2 : 1),
      h = fraccion(ruido(d, 3, 3) + f * (x ? 1.6 : 0.2 + ruido(d, 4, 3) * 0.14)),
      m = x ? e * 1.25 * (1 - h) : e * (0.35 + 0.7 * ruido(d, 5, 3)) * (0.85 + 0.25 * h),
      A = x ? h * 3 : h * n,
      R = s * acotar(Math.min(h / 0.12, (1 - h) / 0.25), 0, 1);
    if (m < 3 || R <= 0 || Math.sin(r) < 0 != u < 0) continue;
    const b = ruido(d, 6, 3),
      M = ruido(d, 7, 3) < 0.25 ? 2 : 1;
    for (let y = 0; y < 4; y++) {
      const v = r - y * (x ? 0.12 : 0.075),
        z = x ? m * (1 + y * 0.05) : m,
        w =
          c && d % 5 === 0
            ? COLOR_RABIA
            : u < 0
              ? PALETA_ARENA[b < 0.5 ? 3 : 4]
              : PALETA_ARENA[y > 1 ? 3 : b < 0.3 ? 0 : b < 0.7 ? 1 : 2];
      pixeles.punto(
        t,
        a + Math.cos(v) * z,
        o - 2 - A + Math.sin(v) * z * 0.42 + y * 0.2,
        w,
        R * (1 - y * 0.22),
        y ? 1 : M,
      );
    }
  }
}
function dibujarPolvareda(t, a, o, e, n, f, s, u, i, x = 0.8) {
  for (let c = 0; c < u; c++) {
    const d = n * x + ruido(c, 1, i),
      p = fraccion(d),
      r = Math.floor(d),
      h = ruido(c, r, i + 1) * 6.283;
    if (Math.sin(h) < 0 != s < 0) continue;
    const m = e * (0.92 + p * 0.3),
      A = a + Math.cos(h) * m,
      R = o + Math.sin(h) * m * 0.42 - p * 7,
      b = 2 + p * 4.5,
      M = Math.ceil(b);
    for (let y = -M; y <= M; y++)
      for (let v = -M; v <= M; v++)
        Math.hypot(v, y) < b &&
          ruido(v + 9, y + 9, c * 13 + r) > p * 0.95 &&
          pixeles.punto(t, A + v, R + y, PALETA_ARENA[v + y < 0 ? 1 : 2], (0.75 - p * 0.5) * f);
  }
}
class TumbaArena {
  constructor(luchador, def2, extra2, rabia2) {
    (Object.assign(this, {
      l: luchador,
      e: luchador.escena,
      h: def2,
      extra: extra2,
      rabia: rabia2,
      def: luchador.def,
      t: 0,
      dio: !1,
      cerro: !1,
      vivo: !0,
      R: def2.radio * (rabia2 ? def2.rabia.radio : 1),
      vis: def2.dur + 0.4,
    }),
      this.e.sim || ((this.g = pixeles.filas(this.e)), (this.g2 = pixeles.filas(this.e))));
  }
  update(dt) {
    const { l: luchador, h: def2, e: escena, R: radio, rabia: rabia2 } = this;
    if (!this.vivo || luchador.ko || luchador.def !== this.def) return this.destroy();
    if (((this.t += dt), !this.dio && this.t >= def2.sale)) {
      this.dio = !0;
      let u = 0;
      escena.sim ||
        (pixeles.onda(
          escena,
          luchador.x,
          luchador.y,
          radio * 1.25,
          radio * 0.25,
          rabia2 ? COLOR_RABIA : COLOR_ARENA,
          {
            dur: 320,
            grosor: 3,
            sy: 0.55,
            prof: luchador.spr.depth - 1,
          },
        ),
        pixeles.onda(
          escena,
          luchador.x,
          luchador.y,
          radio * 1.05,
          radio * 0.2,
          COLOR_ARENA_OSCURA,
          {
            dur: 380,
            grosor: 2,
            sy: 0.55,
            prof: luchador.spr.depth - 1,
          },
        ));
      for (const rival of rivalesDe(luchador)) {
        if (
          !rival ||
          rival.ko ||
          rival.est.vuelo ||
          !tocaCuerpo(rival, luchador.x, luchador.y, radio)
        )
          continue;
        const x = rival.x - luchador.x,
          c = rival.y - luchador.y,
          d = Math.hypot(x, c) || 1;
        rival.recibir(luchador, {
          desde: {
            x: luchador.x,
            y: luchador.y,
          },
          dano: def2.dano * (rabia2 ? def2.rabia.mult : 1),
          tipo: def2.tipo,
          empuje: Math.max(0, d - 24) * 1.5,
          dirX: -x / d,
          dirY: -c / d,
          ralentiza: rabia2 ? def2.rabia.ralentiza : def2.ralentiza,
          sinIra: rabia2,
          slot: this.extra.slot,
          surge: this.extra.surge,
          pesado: !0,
        }) === "golpe" &&
          (u++,
          (this.presos ??= []).push(rival),
          vfx.rafaga(escena, "polvo", rival.x, rival.y - rival.alto * 0.4, COLOR_ARENA, 10),
          escena.sim ||
            vfx.corriente(
              escena,
              rival.x,
              rival.y - rival.alto * 0.3,
              luchador.x,
              luchador.y - 3,
              rabia2
                ? [COLOR_ARENA, COLOR_RABIA, COLOR_POLVO]
                : [COLOR_ARENA, COLOR_POLVO, COLOR_ARENA_OSCURA],
              {
                n: 12,
                reparte: 140,
                viaje: 240,
                curva: 9,
                destino: () => ({
                  x: luchador.x,
                  y: luchador.y - 3,
                }),
              },
            ));
      }
      u && !escena.sim && escena.cameras.main.shake(rabia2 ? 160 : 90, rabia2 ? 0.007 : 0.004);
    }
    if (
      (!this.cerro &&
        this.t >= def2.dur * 0.82 &&
        ((this.cerro = !0),
        vfx.rafaga(escena, "polvo", luchador.x, luchador.y - 4, COLOR_POLVO, rabia2 ? 16 : 10),
        vfx.terrones(escena, luchador.x, luchador.y, rabia2 ? 9 : 6, {
          alto: 12,
          ancho: radio * 0.7,
        }),
        marcas.grietas(escena, luchador.x, luchador.y, radio * 0.45, {
          n: rabia2 ? 7 : 5,
        }),
        sonar("golpeFuerte", luchador.x, {
          tono: rabia2 ? 0.55 : 0.7,
          vol: 0.5,
        })),
      this.t > this.vis)
    )
      return this.destroy();
    if (this.g) {
      const u = this.t / this.vis,
        i = Math.min(1, u * 7, (1 - u) * 3.5),
        x = radio * acotar(u / 0.2, 0, 1),
        { x: c, y: d } = luchador;
      for (const [r, h] of [
        [this.g2, -1],
        [this.g, 1],
      ]) {
        if ((r.clear(), r.setDepth(luchador.spr.depth + h), h < 0)) {
          (pixeles.elipse(r, c, d, x, x * 0.45, PALETA_ARENA[2], 0.9 * i),
            pixeles.elipse(r, c, d, x * 0.92, x * 0.41, PALETA_ARENA[3], 0.5 * i, 1));
          for (let m = 0; m < 4; m++) {
            const A = fraccion(this.t * 1.4 + m / 4),
              R = x * (1 - A * 0.85);
            for (let b = 0; b < 60; b++) {
              const M = (b / 60) * 6.283 + A * 3,
                y = Math.sin(M),
                v = ruido(b, m, 7);
              v >= 0.25 &&
                pixeles.punto(
                  r,
                  c + Math.cos(M) * R,
                  d + y * R * 0.45,
                  rabia2 && b % 7 === 0
                    ? COLOR_RABIA
                    : y < 0
                      ? PALETA_ARENA[3]
                      : PALETA_ARENA[v > 0.7 ? 0 : 1],
                  i * (0.4 + A * 0.6),
                  2,
                );
            }
          }
          (pixeles.elipse(r, c, d + 1, 16 * i, 7 * i, PALETA_ARENA[5], 0.75),
            pixeles.elipse(r, c, d + 1, 11 * i, 4.5 * i, PALETA_ARENA[4], 0.9));
        }
        dibujarRemolinoArena(r, c, d, x, 0, this.t, i, h, rabia2 ? 50 : 40, !0, rabia2);
      }
      const p = (this.g3 ??= pixeles.filas(escena));
      p.clear();
      for (const r of this.presos ?? [])
        !r.ko &&
          r.spr &&
          (p.setDepth(r.spr.depth + 1),
          pixeles.elipse(p, r.x, r.y + 1, 9, 3.5, PALETA_ARENA[2], 0.95 * i),
          pixeles.corona(p, r.x, r.y + 1, 9, 3.5, 1, PALETA_ARENA[3], i));
    }
    return !0;
  }
  destroy() {
    return (
      (this.vivo = !1),
      this.g?.destroy(),
      this.g2?.destroy(),
      this.g3?.destroy(),
      (this.g = this.g2 = this.g3 = null),
      !1
    );
  }
}
function tumbaArena(luchador, def, extra) {
  const escena2 = luchador.escena,
    rabia = gastaFuria(luchador);
  (rabia && avisoPotenciado(luchador),
    luchador.animar(def.anim, def.dur, null),
    (luchador.accion = {
      hasta: luchador.t + def.sale + 0.1,
      bloquea: !0,
      lento: 0.6,
      angulo: luchador.angulo,
    }),
    escena2.programar(0, () => escena2.efectos.push(new TumbaArena(luchador, def, extra, rabia))),
    vfx.rafaga(escena2, "polvo", luchador.x, luchador.y, COLOR_POLVO, 10),
    sonar("viento", luchador.x, {
      tono: rabia ? 0.7 : 1,
    }));
}
function otroViaje(luchador, def) {
  const segunda2 = luchador.t < (luchador.viajeHasta ?? 0),
    rabia2 = gastaFuria(luchador);
  return (
    (luchador.viajeHasta = 0),
    rabia2 && avisoPotenciado(luchador),
    {
      ...def,
      segunda: segunda2,
      sinIra: rabia2,
      ...(rabia2 && {
        dano: def.dano * def.rabia.mult,
        defRota: def.rabia.defRota,
      }),
    }
  );
}
function cerrarViaje(luchador, def) {
  const dash2 = luchador.dash,
    escena2 = luchador.escena;
  if (!dash2) return;
  const fin2 = dash2.fin;
  (vfx.rafaga(escena2, "polvo", luchador.x, luchador.y, COLOR_POLVO, 10),
    (dash2.fin = () => {
      if ((fin2?.(), def.segunda || !dash2.golpeados?.size || luchador.ko)) return;
      const f = (luchador.viajeHasta = luchador.t + def.repite.ventana);
      if (!luchador.remoto) {
        const esp2 = luchador.cd.esp;
        ((luchador.cd.esp = Math.min(esp2, 0.12)),
          escena2.programar(def.repite.ventana, () => {
            luchador.viajeHasta === f &&
              !luchador.ko &&
              ((luchador.viajeHasta = 0),
              (luchador.cd.esp = Math.max(luchador.cd.esp, esp2 - def.repite.ventana)));
          }));
      }
      vfx.textoFlotante(escena2, luchador.x, luchador.y - luchador.alto - 14, "AGAIN!", {
        color: "#fdba74",
        dur: 700,
        sube: 10,
      });
    }));
}
function rivalObjetivo(luchador, def) {
  let mejor = null,
    mejorDist = def.alcance + def.embestida + 14;
  const ang = anguloAlObjetivo(luchador);
  for (const rival of rivalesDe(luchador)) {
    if (!rival || rival.ko || rival.est.vuelo || oculto(rival)) continue;
    const s = rival.x - luchador.x,
      u = rival.y - luchador.y,
      dist = Math.hypot(s, u);
    dist < mejorDist &&
      (dist < 34 || Math.abs(diferenciaAngulo(Math.atan2(u, s), ang)) < 0.9) &&
      ((mejorDist = dist), (mejor = rival));
  }
  return mejor;
}
function mordiscos(luchador, def3, extra) {
  const escena2 = luchador.escena,
    rabia2 = gastaFuria(luchador),
    objetivo = rivalObjetivo(luchador, def3),
    ang = objetivo
      ? Math.atan2(objetivo.y - luchador.y, objetivo.x - luchador.x)
      : anguloAlObjetivo(luchador),
    golpes2 = rabia2 ? def3.rabia.golpes : def3.golpes,
    avance = objetivo
      ? Math.max(
          0,
          Math.min(
            def3.embestida,
            Math.hypot(objetivo.x - luchador.x, objetivo.y - luchador.y) - 24,
          ),
        )
      : def3.embestida * 0.6,
    x0 = luchador.x,
    y0 = luchador.y,
    destino = limitarCampo(x0 + Math.cos(ang) * avance, y0 + Math.sin(ang) * avance),
    def2 = luchador.def;
  rabia2 && avisoPotenciado(luchador);
  let tiempo = 0;
  (luchador.animar(def3.anim, def3.lanzar + 0.12, def3.lanzar),
    luchador.ponerEstado("blindaje", def3.lanzar + def3.entre * golpes2, {
      reduce: def3.blindaje,
    }),
    (luchador.accion = {
      hasta: luchador.t + def3.lanzar + def3.entre * (golpes2 - 1) + 0.12,
      bloquea: !0,
      lento: 0,
      angulo: ang,
      update: (h) => {
        if (tiempo >= def3.lanzar) return;
        tiempo += h;
        const m = Math.min(1, tiempo / def3.lanzar);
        ((luchador.x = x0 + (destino.x - x0) * m), (luchador.y = y0 + (destino.y - y0) * m));
      },
    }));
  for (let h = 0; h < golpes2; h++)
    escena2.programar(def3.lanzar + h * def3.entre, () => {
      if (luchador.ko || luchador.est.aturdido || luchador.def !== def2) return;
      const m = h === golpes2 - 1,
        A = vfx.hojaTipo(escena2, m ? "mordisco-fuerte" : "mordisco", def3),
        R = Math.cos(ang) * 6,
        b = Math.sin(ang) * 6;
      (h && luchador.animar(def3.anim, def3.entre + 0.08, def3.entre * 0.4),
        A &&
          vfx.efectoHoja(escena2, A, luchador.x + R, luchador.y - luchador.alto * 0.5 + b, {
            rot: ang,
            prof: 1500,
            sigue: () => ({
              x: luchador.x + R,
              y: luchador.y - luchador.alto * 0.5 + b,
            }),
          }),
        sonar(m ? "tajoFuerte" : "tajo", luchador.x, {
          tono: 0.7 + h * 0.08,
        }));
      for (const rival of rivalesDe(luchador)) {
        if (!rival || rival.ko || rival.est.vuelo) continue;
        const y = rival.x - luchador.x,
          v = rival.y - luchador.y,
          z = Math.hypot(y, v) || 1;
        if (
          z > def3.alcance + 11 ||
          (z > 22 &&
            Math.abs(diferenciaAngulo(Math.atan2(v, y), ang)) > (def3.angulo * Math.PI) / 360)
        )
          continue;
        rival.recibir(luchador, {
          desde: {
            x: luchador.x,
            y: luchador.y,
          },
          dano: def3.dano,
          tipo: def3.tipo,
          empuje: m ? 25 : 0,
          dirX: y / z,
          dirY: v / z,
          aturde: m ? (rabia2 ? def3.rabia.aturde : def3.aturde) : def3.entre + 0.08,
          disipa: rabia2 && !h,
          sinIra: rabia2,
          slot: extra.slot,
          surge: extra.surge,
          tick: h > 0 && !m,
          pesado: m,
        }) === "golpe" &&
          (vfx.impacto(
            escena2,
            rival.x,
            rival.y - rival.alto * 0.5,
            rabia2 ? COLOR_RABIA : COLOR_MORDISCO,
            m ? 3 : 1,
          ),
          m && !escena2.sim && escena2.cameras.main.shake(120, 0.006),
          chupar(luchador, rival, {
            desde: rabia2 ? COLOR_RABIA : COLOR_MORDISCO,
            n: rabia2 ? 10 : 7,
          }));
      }
    });
}
class TormentaArena {
  constructor(luchador, def2, extra2) {
    (Object.assign(this, {
      l: luchador,
      e: luchador.escena,
      h: def2,
      extra: extra2,
      def: luchador.def,
      t: 0,
      tic: 0.2,
      vivo: !0,
    }),
      this.e.sim || ((this.g = pixeles.filas(this.e)), (this.g2 = pixeles.filas(this.e))));
  }
  update(dt) {
    const { l: luchador, h: def2, e: escena } = this;
    if (
      ((this.t += dt),
      (this.tic -= dt),
      !this.vivo || luchador.ko || luchador.def !== this.def || this.t >= def2.dur)
    )
      return this.destroy();
    if (this.tic <= 0) {
      ((this.tic += def2.cada), ganarIra(luchador, def2.furia));
      for (const rival of rivalesDe(luchador)) {
        if (
          !rival ||
          rival.ko ||
          rival.est.vuelo ||
          Math.hypot(rival.x - luchador.x, (rival.y - luchador.y) / 0.7) > def2.radio + 8
        )
          continue;
        const d = rival.x - luchador.x,
          p = rival.y - luchador.y,
          r = Math.hypot(d, p) || 1;
        (rival.recibir(luchador, {
          desde: {
            x: luchador.x,
            y: luchador.y,
          },
          dano: def2.dano,
          tipo: def2.tipo,
          empuje: 0,
          dirX: d / r,
          dirY: p / r,
          tick: !0,
          sinIra: !0,
          slot: this.extra.slot,
        }),
          vfx.rafaga(escena, "polvo", rival.x, rival.y - rival.alto * 0.4, COLOR_ARENA, 3));
      }
    }
    if (!this.g) return !0;
    const intensidad = Math.min(1, this.t * 4, (def2.dur - this.t) * 2),
      radio2 = def2.radio * Math.min(1, 0.4 + this.t * 2.5),
      { x: u, y: i } = luchador,
      x = 30 + radio2 * 0.5;
    for (const [c, d] of [
      [this.g2, -1],
      [this.g, 1],
    ]) {
      (c.clear(),
        c.setDepth(luchador.spr.depth + d),
        d < 0 &&
          (pixeles.elipse(c, u, i, radio2, radio2 * 0.43, PALETA_ARENA[2], 0.45 * intensidad, 2),
          pixeles.corona(c, u, i, radio2, radio2 * 0.43, 3, PALETA_ARENA[3], 0.5 * intensidad, 1)));
      for (let p = 0; p < x; p += 5) {
        const r = p / x,
          h = radio2 * (0.55 + r * 0.5);
        pixeles.corona(
          c,
          u,
          i - p,
          h,
          h * 0.4,
          Math.max(4, radio2 * 0.3 * (1 - r * 0.5)),
          PALETA_ARENA[r < 0.3 ? 3 : 2],
          (d < 0 ? 0.4 : 0.3) * intensidad * (1 - r * 0.6),
          (p / 5) % 2 ? 2 : 1,
        );
      }
      dibujarPolvareda(c, u, i, radio2, this.t, intensidad, d, 14, 17);
      for (let p = 0; p < 8; p++) {
        const r = fraccion(this.t * 0.42 + p / 8 + 0.05 * (p % 2)),
          h = intensidad * acotar(Math.min(r / 0.15, (1 - r) / 0.22), 0, 1);
        dibujarArcoArena(
          c,
          {
            x: u,
            y: i,
            R: radio2 * (0.5 + r * 0.55),
            cab: p * 0.785 + this.t * (2.6 + (p % 3) * 0.35),
            arco: 2.1,
            alto: r * x,
            gros: r < 0.5 ? 4 : 3,
            px: 2,
            vida: h,
            sem: p * 7 + Math.floor(this.t * 9),
            abre: 0,
            cae: 14,
            sy: 0.4,
          },
          d,
          !1,
        );
      }
      dibujarRemolinoArena(c, u, i, radio2, x, this.t, intensidad, d, 150, !1, !1);
    }
    return !0;
  }
  destroy() {
    return (
      (this.vivo = !1),
      this.g?.destroy(),
      this.g2?.destroy(),
      this.g3?.destroy(),
      (this.g = this.g2 = this.g3 = null),
      !1
    );
  }
}
function tormentaArena(luchador, def, extra) {
  const escena2 = luchador.escena;
  (luchador.animar(def.anim, 0.5, null),
    (luchador.accion = {
      hasta: luchador.t + 0.3,
      bloquea: !0,
      imparable: !0,
      lento: 0.2,
    }),
    luchador.ponerEstado("arenal", def.dur),
    curar(luchador, def.cura),
    ganarIra(luchador, def.arranca),
    escena2.sim ||
      escena2.programar(0.45, () => {
        !luchador.ko &&
          luchador.est.arenal &&
          brillar(luchador, {
            dur: 1.1,
            n: 20,
            R: 26,
            desde: COLOR_POLVO,
            cruces: 3,
          });
      }),
    escena2.programar(0, () => escena2.efectos.push(new TormentaArena(luchador, def, extra))),
    vfx.rafaga(escena2, "polvo", luchador.x, luchador.y, COLOR_POLVO, 24),
    vfx.terrones(escena2, luchador.x, luchador.y, 10),
    pixeles.onda(escena2, luchador.x, luchador.y, 8, def.radio, COLOR_ARENA, {
      dur: 340,
      grosor: 5,
      prof: 11,
    }),
    marcas.grietas(escena2, luchador.x, luchador.y, def.radio * 0.5),
    escena2.sim || escena2.cameras.main.shake(240, 0.008),
    sonar("viento", luchador.x, {
      tono: 0.5,
    }),
    sonar("golpeFuerte", luchador.x, {
      tono: 0.6,
    }));
}
function gigante(luchador, def) {
  const crece2 = luchador.est?.arenal && luchador.kit?.e?.crece;
  return !crece2 || def.forma === "tormentaArena"
    ? def
    : {
        ...def,
        ...(def.alcance && {
          alcance: def.alcance * crece2.alcance,
        }),
        ...(def.radio && {
          radio: def.radio * crece2.alcance,
        }),
        ...(def.dano && {
          dano: def.dano * crece2.dano,
        }),
      };
}
function perfilKrookodile(perfil, def) {
  if (def.forma === "mordiscos") {
    ((perfil.tipo = "mele"),
      (perfil.alcance = def.alcance + def.embestida * 0.85),
      (perfil.retardo = def.lanzar),
      (perfil.danoTotal = def.dano * def.golpes));
    return;
  }
  ((perfil.tipo = "area"),
    (perfil.alcance = def.radio * 0.85),
    (perfil.retardo = def.sale ?? 0.2),
    def.forma === "tormentaArena" && (perfil.danoTotal = def.dano * 6));
}
const FORMAS_KROOKODILE = {
  tumbaArena: tumbaArena,
  mordiscos: mordiscos,
  tormentaArena: tormentaArena,
};
export { FORMAS_KROOKODILE, cerrarViaje, gigante, otroViaje, perfilKrookodile };
