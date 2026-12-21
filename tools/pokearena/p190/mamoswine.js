/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import { limitarCampo } from "../../config.js";
import * as vfx from "../../vfx.js";
import * as pixeles from "../../pixeles.js";
import * as marcas from "../../marcas.js";
import { sonar } from "../../sonido.js";
import { rivalesDe, tocaCuerpo } from "../../habilidades.js";
const COLOR_HIELO_BORDE = 805486,
  COLOR_HIELO = 8246268,
  COLOR_ESCARCHA = 14086655,
  COLOR_BLANCO = 16777215,
  COLOR_NIEVE = 11127780,
  anguloAlObjetivo = (t) => Math.atan2(t.ay - t.y, t.ax - t.x),
  diferenciaAngulo = (t, a) => Math.atan2(Math.sin(t - a), Math.cos(t - a));
let ayuda = {};
const conAyudaMamoswine = (ayudas) => {
    ayuda = ayudas;
  },
  valorCapa = (luchador) => (luchador.forma.abrigo?.capa ?? 1) * (ayuda.vida?.() ?? 1),
  capasManto = (luchador) =>
    luchador.forma.abrigo && luchador.escudo > 0 && luchador.est.escudo
      ? Math.min(luchador.forma.abrigo.max, Math.ceil(luchador.escudo / valorCapa(luchador) - 0.02))
      : 0,
  mantoFirme = (luchador) =>
    !!luchador.forma.abrigo && capasManto(luchador) >= luchador.forma.abrigo.max;
function abrigo(luchador) {
  const abrigo2 = luchador.forma.abrigo;
  if (!abrigo2 || luchador.ko || luchador.t < (luchador.abrigoT ?? 0)) return;
  luchador.abrigoT = luchador.t + 0.3;
  const capas = capasManto(luchador),
    valor = valorCapa(luchador);
  ((luchador.escudo = Math.min(abrigo2.max * valor, (capas + 1) * valor)),
    luchador.ponerEstado("escudo", abrigo2.dur, {
      oculto: !0,
    }),
    sonar("escudo", luchador.x, {
      tono: 0.9 + capas * 0.15,
      vol: 0.55,
    }),
    !luchador.escena.sim &&
      (vfx.rafaga(
        luchador.escena,
        "chispa",
        luchador.x,
        luchador.y - luchador.alto * 0.5,
        COLOR_BLANCO,
        10,
      ),
      capas + 1 >= abrigo2.max &&
        capas < abrigo2.max &&
        vfx.textoFlotante(
          luchador.escena,
          luchador.x,
          luchador.y - luchador.alto - 20,
          "SNOW CLOAK!",
          {
            color: "#e0f2fe",
            dur: 900,
            sube: 10,
          },
        )));
}
const CACHE_SILUETAS = new Map();
function siluetaDeFrame(escena, frame) {
  const clave = frame.texture.key + "|" + frame.name;
  let cache = CACHE_SILUETAS.get(clave);
  if (cache) return cache;
  const cutWidth2 = frame.cutWidth,
    cutHeight2 = frame.cutHeight,
    top2 = new Array(cutWidth2).fill(-1),
    bot2 = new Array(cutWidth2).fill(-1);
  try {
    const lienzo = document.createElement("canvas");
    ((lienzo.width = cutWidth2), (lienzo.height = cutHeight2));
    const ctx2d = lienzo.getContext("2d", {
      willReadFrequently: !0,
    });
    ctx2d.drawImage(
      frame.source.image,
      frame.cutX,
      frame.cutY,
      cutWidth2,
      cutHeight2,
      0,
      0,
      cutWidth2,
      cutHeight2,
    );
    const data2 = ctx2d.getImageData(0, 0, cutWidth2, cutHeight2).data;
    for (let l = 0; l < cutWidth2; l++)
      for (let d = 0; d < cutHeight2; d++)
        data2[(d * cutWidth2 + l) * 4 + 3] > 40 && (top2[l] < 0 && (top2[l] = d), (bot2[l] = d));
  } catch {}
  return (
    (cache = {
      top: top2,
      bot: bot2,
      suelo: Math.max(...bot2),
    }),
    CACHE_SILUETAS.set(clave, cache),
    cache
  );
}
function vigilarManto(luchador) {
  const escena2 = luchador.escena,
    capasAhora = luchador.ko ? 0 : capasManto(luchador),
    capasAntes = luchador.mantoN ?? 0;
  if (((luchador.mantoN = capasAhora), escena2.sim)) return;
  if (capasAhora < capasAntes && luchador.seVe) {
    const alto2 = luchador.alto,
      x = luchador.y - alto2 * 0.5;
    (vfx.rafaga(escena2, "chispa", luchador.x, x, COLOR_BLANCO, 12 + capasAntes * 4),
      vfx.rafaga(escena2, "chispa", luchador.x, x, COLOR_HIELO, 8),
      pixeles.onda(
        escena2,
        luchador.x,
        luchador.y - 2,
        6,
        Math.max(20, alto2 * 0.9),
        COLOR_ESCARCHA,
        {
          dur: 260,
          grosor: 2,
          sy: 0.55,
          prof: luchador.spr.depth + 2,
        },
      ),
      sonar("estado", luchador.x, {
        tono: 1.9,
        vol: 0.5,
      }));
  }
  const spr2 = luchador.spr;
  if (!capasAhora || !luchador.seVe || spr2.alpha < 0.5 || !spr2.visible) {
    (luchador.mantoG?.clear(), luchador.mantoF?.clear(), luchador.mantoS?.setVisible(!1));
    return;
  }
  const graficos = (luchador.mantoF ??= escena2.add.graphics());
  (luchador.mantoG?.clear(), graficos.clear(), graficos.setDepth(spr2.depth + 1));
  const frame2 = spr2.frame,
    tiempo = luchador.t,
    escala = Math.abs(spr2.scaleX) || 1,
    px = Math.max(1, Math.round(escala));
  if (
    (capasAhora >= 2
      ? (luchador.mantoS ??= escena2.add.image(0, 0, frame2.texture.key, frame2.name))
          .setTexture(frame2.texture.key, frame2.name)
          .setOrigin(spr2.originX, spr2.originY)
          .setPosition(spr2.x, spr2.y)
          .setScale(spr2.scaleX, spr2.scaleY)
          .setFlipX(spr2.flipX)
          .setRotation(spr2.rotation)
          .setDepth(spr2.depth + 0.5)
          .setTintFill(capasAhora >= 3 ? 9425141 : 11854586)
          .setAlpha(capasAhora >= 3 ? 0.68 : 0.52)
          .setVisible(!0)
      : luchador.mantoS?.setVisible(!1),
    spr2.rotation)
  )
    return;
  const silueta = siluetaDeFrame(escena2, frame2),
    length2 = silueta.top.length,
    x0 = spr2.x - spr2.displayWidth * spr2.originX,
    y0 = spr2.y - spr2.displayHeight * spr2.originY,
    colX = (s) => Math.round(x0 + (spr2.flipX ? length2 - 1 - s : s) * escala),
    filaY = (s) => Math.round(y0 + s * escala),
    grosor2 = (capasAhora >= 3 ? 2 : 1) * px;
  for (let s = 0; s < length2; s++) {
    if (silueta.top[s] < 0) continue;
    const x = colX(s),
      g = filaY(silueta.top[s]);
    (graficos.fillStyle(COLOR_BLANCO, 1),
      graficos.fillRect(x, g, px, grosor2),
      s % 2 === 0 &&
        (graficos.fillStyle(COLOR_ESCARCHA, 0.9), graficos.fillRect(x, g + grosor2, px, px)));
  }
  if (capasAhora >= 2)
    for (let s = 1; s < length2 - 1; s += 3) {
      if (silueta.bot[s] < 0 || silueta.bot[s] > silueta.suelo - 4) continue;
      const x = colX(s),
        g = filaY(silueta.bot[s]) + 1,
        h = (2 + ((s * 7) % 3) + (capasAhora >= 3 ? 1 : 0)) * px;
      (pixeles.poligono(graficos, [x - 2, g, x + 2, g, x, g + h + 1], 3233658, 1),
        pixeles.poligono(graficos, [x - 1, g, x + 1, g, x, g + h], COLOR_ESCARCHA, 1));
    }
  if (capasAhora >= 3) {
    const s = [];
    for (let v = 0; v < length2; v++) silueta.top[v] >= 0 && s.push(v);
    if (!s.length) return;
    const x = s[0],
      g = s[s.length - 1],
      h = 2 * px,
      A = 4 * px;
    for (const v of [0.3, 0.5, 0.7]) {
      const S = Math.round(x + (g - x) * v);
      if (silueta.top[S] < 0) continue;
      const b = colX(S),
        k = filaY(silueta.top[S]) - 2 * px,
        M = (I) => [
          b,
          k - A - I,
          b + h + I,
          k - A * 0.3,
          b + h + I,
          k + A * 0.4,
          b,
          k + A + I,
          b - h - I,
          k + A * 0.4,
          b - h - I,
          k - A * 0.3,
        ];
      (pixeles.poligono(graficos, M(1), 3233658, 1),
        pixeles.poligono(graficos, M(0), COLOR_HIELO, 1),
        pixeles.poligono(
          graficos,
          [b, k - A + 1, b + h - 1, k - A * 0.3, b, k, b - h + 1, k - A * 0.3],
          COLOR_ESCARCHA,
          1,
        ));
    }
    for (let v = 0; v < 4; v++) {
      const S = s[Math.floor(((tiempo * 0.9 + v * 0.27) % 1) * s.length)],
        b = Math.max(2, silueta.bot[S] - silueta.top[S] - 2),
        k = colX(S),
        M = filaY(silueta.top[S] + 2 + ((v * 5) % b));
      (graficos.fillStyle(COLOR_BLANCO, 0.95),
        graficos.fillRect(k, M - 2, 1, 3),
        graficos.fillRect(k - 1, M - 1, 3, 1));
    }
  }
}
class NieblaHelada {
  constructor(luchador, def, extra2) {
    (Object.assign(this, {
      l: luchador,
      e: luchador.escena,
      h: def,
      extra: extra2,
      t: 0,
      cada: 0.2,
      vivo: !0,
    }),
      (this.g = this.e.sim ? null : this.e.add.graphics()));
  }
  update(dt) {
    const { l: luchador, h: def } = this;
    if (((this.t += dt), (this.cada -= dt), !this.vivo || luchador.ko || this.t >= def.dur))
      return this.destroy();
    if (this.cada <= 0) {
      this.cada = def.cada;
      for (const rival of rivalesDe(luchador)) {
        if (
          !rival ||
          rival.ko ||
          rival.est.vuelo ||
          Math.hypot(rival.x - luchador.x, (rival.y - luchador.y) / 0.7) > def.radio + 8
        )
          continue;
        const f = rival.x - luchador.x,
          n = rival.y - luchador.y,
          i = Math.hypot(f, n) || 1;
        rival.recibir(luchador, {
          desde: {
            x: luchador.x,
            y: luchador.y,
          },
          dano: def.dano,
          tipo: def.tipo,
          empuje: 0,
          dirX: f / i,
          dirY: n / i,
          ligero: !0,
          slot: this.extra.slot,
          surge: !1,
        });
      }
    }
    return (this.pintar(), !0);
  }
  pintar() {
    const graficos = this.g;
    if (!graficos) return;
    const { l: luchador, h: def, t: tiempo } = this,
      radio2 = def.radio,
      alfa = Math.min(1, tiempo * 4, (def.dur - tiempo) * 2.5);
    (graficos.clear(), graficos.setDepth(luchador.spr.depth + 1));
    for (let i = 0; i < 20; i++) {
      const u = i * 0.314 + tiempo * (i % 2 ? 0.9 : -0.7),
        p = radio2 * (0.55 + (0.4 * ((i * 53) % 10)) / 10),
        y = Math.round(luchador.x + Math.cos(u) * p),
        l = Math.round(luchador.y + Math.sin(u) * p * 0.62 - 2);
      (pixeles.elipse(graficos, y, l, 7 + (i % 3), 4 + (i % 2), COLOR_NIEVE, 0.5 * alfa, 1),
        pixeles.elipse(
          graficos,
          y - 1,
          l - 1,
          4 + (i % 3),
          2 + (i % 2),
          COLOR_BLANCO,
          0.6 * alfa,
          1,
        ));
    }
    pixeles.corona(
      graficos,
      luchador.x,
      luchador.y,
      radio2,
      radio2 * 0.62,
      2,
      COLOR_ESCARCHA,
      0.75 * alfa,
      1,
    );
    for (let i = 0; i < 16; i++) {
      const u = i * 2.4 + tiempo * 1.3,
        p = radio2 * Math.sqrt(((i * 37) % 100) / 100),
        y = (tiempo * 22 + i * 7) % 26;
      (graficos.fillStyle(i % 3 ? COLOR_BLANCO : COLOR_HIELO, alfa * (1 - y / 30)),
        graficos.fillRect(
          Math.round(luchador.x + Math.cos(u) * p),
          Math.round(luchador.y + Math.sin(u) * p * 0.62 - y),
          1,
          1,
        ));
    }
  }
  destroy() {
    return ((this.vivo = !1), this.g?.destroy(), (this.g = null), !1);
  }
}
function neblina(luchador, def, extra) {
  const escena2 = luchador.escena;
  (luchador.animar(def.anim, 0.35, 0.1),
    (luchador.accion = {
      hasta: luchador.t + 0.12,
      bloquea: !0,
      lento: 0.5,
      angulo: anguloAlObjetivo(luchador),
    }),
    luchador.ponerEstado("potencia", def.dur, {
      nivel: 0,
      mult: 1,
      vel: 1,
      reduce: def.reduce,
      cadencia: 1,
      calor: 1,
      color: COLOR_HIELO,
    }),
    vfx.textoFlotante(escena2, luchador.x, luchador.y - luchador.alto - 8, "MIST", {
      color: "#bae6fd",
      dur: 800,
    }),
    vfx.rafaga(escena2, "polvo", luchador.x, luchador.y - 4, COLOR_BLANCO, 12),
    escena2.sim || marcas.escarcha(escena2, luchador.x, luchador.y, def.radio * 0.7),
    sonar("estado", luchador.x, {
      tono: 1.3,
      vol: 0.6,
    }),
    escena2.programar(0, () => escena2.efectos.push(new NieblaHelada(luchador, def, extra))));
}
function dibujarBolaHielo(graficos, x, y2, radio, recorrido, ang) {
  const yCentro = y2 - radio * 0.85;
  (pixeles.elipse(graficos, x, y2 + 1, radio, radio * 0.4, 0, 0.3),
    pixeles.elipse(graficos, x, yCentro, radio + 1, radio + 1, COLOR_HIELO_BORDE, 1),
    pixeles.elipse(graficos, x, yCentro, radio, radio, COLOR_NIEVE, 1),
    pixeles.elipse(
      graficos,
      x - radio * 0.12,
      yCentro - radio * 0.12,
      radio * 0.84,
      radio * 0.84,
      15135999,
      1,
    ),
    pixeles.elipse(
      graficos,
      x - radio * 0.3,
      yCentro - radio * 0.32,
      radio * 0.42,
      radio * 0.38,
      COLOR_BLANCO,
      1,
    ));
  for (let u = 0; u < 5; u++) {
    const p = recorrido / radio + u * 1.26,
      y = Math.sin(p);
    Math.cos(p) < 0 ||
      pixeles.elipse(
        graficos,
        x + Math.cos(ang) * y * radio * 0.7 + (u % 2 ? 4 : -4),
        yCentro + Math.sin(ang) * y * radio * 0.5 + (u % 2 ? -3 : 3),
        3,
        2,
        COLOR_NIEVE,
        1,
      );
  }
  const i = (recorrido / radio) * 0.7;
  Math.cos(i) > 0.2 &&
    pixeles.elipse(
      graficos,
      x + Math.sin(i) * radio * 0.45,
      yCentro + radio * 0.25,
      radio * 0.28,
      radio * 0.18,
      10119738,
      0.9,
    );
}
const ruido = (a2, b) => {
  const v = Math.sin(a2 * 12.9898 + b * 78.233) * 43758.5453;
  return v - Math.floor(v);
};
function dibujarAlud(graficos, x2, y2, ancho, ang, tiempo) {
  const cos2 = Math.cos(ang),
    sin2 = Math.sin(ang),
    perpX = -sin2,
    perpY = cos2,
    avance = 12 + ancho * 0.2,
    paso = Math.floor(tiempo * 12),
    bloques = [];
  for (const [c, E, F, O] of [
    [0, 7, 0, 1],
    [1, 6, 9, 0.7],
  ])
    for (let w = 0; w < E; w++) {
      const s = ((w + (c ? 0.5 : 0)) / (E - 1)) * 2 - 1,
        x = ruido(w + c * 9, paso);
      if (Math.abs(s) > 1) continue;
      const g = s * ancho * (c ? 0.85 : 1),
        h = (1 - s * s) * 9 + F + (x - 0.5) * 3;
      bloques.push({
        x: x2 + cos2 * (avance + h) + perpX * g,
        y: y2 + sin2 * (avance + h) * 0.62 + perpY * g * 0.62,
        r: (3 + (1 - Math.abs(s)) * 5 + x * 2.5) * O + 1,
      });
    }
  bloques.sort((c, E) => c.y - E.y);
  for (const c of bloques)
    pixeles.elipse(graficos, c.x, c.y + 1, c.r + 2, c.r * 0.45 + 1, COLOR_HIELO_BORDE, 0.3);
  for (const c of bloques)
    pixeles.elipse(graficos, c.x, c.y - c.r * 0.6, c.r + 1, c.r * 0.72 + 1, COLOR_HIELO_BORDE, 1);
  for (const c of bloques)
    pixeles.elipse(graficos, c.x, c.y - c.r * 0.6, c.r, c.r * 0.72, COLOR_NIEVE, 1);
  for (const c of bloques)
    pixeles.elipse(graficos, c.x - 1, c.y - c.r * 0.82, c.r * 0.72, c.r * 0.5, 15135999, 1);
  for (const c of bloques)
    c.r > 5 && pixeles.elipse(graficos, c.x - 2, c.y - c.r, c.r * 0.3, c.r * 0.2, COLOR_BLANCO, 1);
  for (let c = 0; c < 24; c++) {
    const E = bloques[(c * 5) % bloques.length],
      F = (c * 0.37 + tiempo * 2.6) % 1,
      O = Math.sin(F * Math.PI) * (8 + (c % 4) * 3);
    (graficos.fillStyle(c % 3 ? COLOR_BLANCO : COLOR_HIELO, 1 - F * 0.7),
      graficos.fillRect(
        Math.round(E.x + cos2 * F * 12 + (c % 3) - 1),
        Math.round(E.y - E.r - O + sin2 * F * 7),
        c % 5 ? 1 : 2,
        c % 5 ? 1 : 2,
      ));
  }
}
class EstallidoHielo {
  constructor(escena, x2, y2, radio) {
    (Object.assign(this, {
      e: escena,
      x: x2,
      y: y2,
      R: radio,
      t: 0,
    }),
      (this.g = escena.add.graphics().setDepth(1500)),
      (this.trozos = Array.from(
        {
          length: 14,
        },
        (f, n) => {
          const i = n * 0.449 + ruido(n, 3),
            u = radio * (1.2 + ruido(n, 7) * 1.1);
          return {
            a: i,
            v: u,
            sube: 60 + ruido(n, 9) * 70,
            hielo: n % 2 === 0,
            tam: 2 + (n % 3),
          };
        },
      )));
  }
  update(dt) {
    this.t += dt;
    const { g: graficos, t: tiempo, x: x2, y: y2 } = this,
      progreso = tiempo / 0.55;
    if (progreso >= 1) return this.destroy();
    (graficos.clear(),
      pixeles.elipse(
        graficos,
        x2,
        y2 - 6,
        this.R * (0.5 + progreso * 0.6),
        this.R * (0.3 + progreso * 0.35),
        COLOR_BLANCO,
        0.5 * (1 - progreso),
        1,
      ));
    for (const trozo of this.trozos) {
      const u = x2 + Math.cos(trozo.a) * trozo.v * tiempo,
        p =
          y2 +
          Math.sin(trozo.a) * trozo.v * tiempo * 0.62 -
          (trozo.sube * tiempo - 260 * tiempo * tiempo) -
          6;
      trozo.hielo
        ? pixeles.poligono(
            graficos,
            [u, p - trozo.tam - 1, u + trozo.tam, p, u, p + trozo.tam + 1, u - trozo.tam, p],
            COLOR_HIELO,
            1 - progreso * 0.5,
          )
        : pixeles.elipse(graficos, u, p, trozo.tam, trozo.tam, COLOR_BLANCO, 1 - progreso * 0.5);
    }
    return !0;
  }
  destroy() {
    return (this.g?.destroy(), (this.g = null), !1);
  }
}
function embestidaHielo(luchador, def, extra) {
  const escena2 = luchador.escena,
    esAlud = def.modo === "alud";
  let ang = ayuda.asistir
    ? ayuda.asistir(luchador, anguloAlObjetivo(luchador), def.alcance, 0.6)
    : anguloAlObjetivo(luchador);
  const venganza2 = luchador.t - (luchador.danoRivalT ?? -99) < def.revancha ? def.venganza : 1;
  let tiempo = 0,
    recorrido = 0,
    terminado = !1,
    restoEscarcha = 0;
  const golpeados = new Set(),
    graficos = escena2.sim ? null : escena2.add.graphics(),
    fraccionRecorrido = () => Math.min(1, recorrido / def.alcance),
    radioActual = () => def.radio + def.crece * fraccionRecorrido(),
    centro = () => ({
      x: luchador.x + Math.cos(ang) * (esAlud ? 16 + radioActual() * 0.25 : 0),
      y: luchador.y + Math.sin(ang) * (esAlud ? 12 : 0),
    }),
    efectoCarga = {
      l: luchador,
      update: () => !terminado,
      destroy: () => {
        (graficos?.destroy(), luchador.spr && luchador.spr.setAlpha(1));
      },
    };
  (escena2.efectos.push(efectoCarga),
    def.blindaje &&
      luchador.ponerEstado("blindaje", def.carga + def.dur + 0.2, {
        reduce: def.blindaje,
      }),
    luchador.animar(def.anim, def.carga + 0.1, null),
    sonar("surge", luchador.x, {
      tono: 0.6,
    }),
    venganza2 > 1 &&
      vfx.textoFlotante(escena2, luchador.x, luchador.y - luchador.alto - 10, "REVENGE!", {
        color: "#bae6fd",
        dur: 900,
      }));
  const detonar = () => {
    if (terminado) return;
    ((terminado = !0),
      graficos?.destroy(),
      luchador.spr && luchador.spr.setAlpha(1),
      luchador.accion && (luchador.accion.hasta = luchador.t + 0.2),
      luchador.est.blindaje &&
        (luchador.est.blindaje.hasta = Math.min(luchador.est.blindaje.hasta, luchador.t + 0.2)));
    const s = centro(),
      x = def.estalla * (0.75 + 0.25 * fraccionRecorrido()),
      g = fraccionRecorrido();
    if (
      (vfx.rafaga(escena2, "polvo", s.x, s.y - 8, COLOR_BLANCO, 22),
      vfx.rafaga(escena2, "chispa", s.x, s.y - 8, COLOR_ESCARCHA, 18),
      pixeles.onda(escena2, s.x, s.y, 8, x, COLOR_ESCARCHA, {
        dur: 340,
        grosor: 5,
        prof: 1400,
      }),
      pixeles.onda(escena2, s.x, s.y, 4, x * 0.6, COLOR_BLANCO, {
        dur: 220,
        grosor: 3,
        prof: 1400,
      }),
      !escena2.sim)
    ) {
      (marcas.escarcha(escena2, s.x, s.y, x * 0.8),
        escena2.cameras.main.shake(220, 0.01),
        escena2.cameras.main.flash(70, 220, 240, 255));
      const h = new EstallidoHielo(escena2, s.x, s.y, x);
      escena2.programar(0, () => escena2.efectos.push(h));
    }
    sonar("golpeFuerte", s.x, {
      tono: 0.8,
    });
    for (const rival of rivalesDe(luchador)) {
      if (!rival || rival.ko || rival.est.vuelo || !tocaCuerpo(rival, s.x, s.y, x)) continue;
      const A = rival.x - s.x,
        v = rival.y - s.y,
        S = Math.hypot(A, v) || 1;
      rival.recibir(luchador, {
        desde: {
          x: s.x,
          y: s.y,
        },
        dano: def.dano * (0.75 + 0.25 * g) * venganza2,
        tipo: def.tipo,
        empuje: def.empuje ?? 60,
        dirX: A / S,
        dirY: v / S,
        hielaEntero: def.congela[0] + (def.congela[1] - def.congela[0]) * g,
        slot: extra.slot,
        surge: extra.surge,
        pesado: !0,
      });
    }
  };
  luchador.accion = {
    hasta: luchador.t + def.carga + def.dur + 0.3,
    bloquea: !0,
    imparable: !0,
    lento: 0,
    angulo: ang,
    update: (s) => {
      if (((tiempo += s), terminado)) return;
      if (tiempo < def.carga) {
        Math.floor(tiempo * 30) % 2 &&
          vfx.rafaga(escena2, "polvo", luchador.x, luchador.y, COLOR_BLANCO, 1);
        return;
      }
      const x = tiempo - def.carga,
        g = Math.min(1, x / def.acel),
        h = def.velIni + (def.velMax - def.velIni) * g * g;
      if (x >= def.dur || recorrido >= def.alcance) return detonar();
      if (Math.hypot(luchador.ax - luchador.x, luchador.ay - luchador.y) > 14) {
        const M = def.giro * (1 - 0.45 * (h / def.velMax)) * s;
        ang += Math.max(
          -M,
          Math.min(
            M,
            diferenciaAngulo(Math.atan2(luchador.ay - luchador.y, luchador.ax - luchador.x), ang),
          ),
        );
      }
      luchador.accion.angulo = ang;
      const A = luchador.x + Math.cos(ang) * h * s,
        v = luchador.y + Math.sin(ang) * h * s,
        S = limitarCampo(A, v);
      (luchador.remoto || ((luchador.x = S.x), (luchador.y = S.y)),
        (recorrido += h * s),
        luchador.t >= luchador.animAccionHasta - 0.01 &&
          luchador.animar(esAlud ? "Walk" : def.anim, esAlud ? 0.22 : 0.3, null),
        (restoEscarcha -= h * s) <= 0 &&
          !escena2.sim &&
          ((restoEscarcha = 14),
          marcas.escarcha(escena2, luchador.x, luchador.y, 4 + radioActual() * 0.35)),
        Math.floor(tiempo * 40) % 3 &&
          vfx.rafaga(escena2, "polvo", luchador.x - Math.cos(ang) * 8, luchador.y, 15267583, 1),
        escena2.sim || escena2.cameras.main.shake(40, 0.002 + 0.004 * g));
      const b = centro(),
        k = radioActual();
      for (const rival of rivalesDe(luchador))
        if (
          !(
            !rival ||
            rival.ko ||
            rival.est.vuelo ||
            rival.invulnerable ||
            !(esAlud
              ? Math.abs((rival.x - b.x) * -Math.sin(ang) + (rival.y - b.y) * Math.cos(ang)) <
                  k + 6 &&
                Math.abs((rival.x - b.x) * Math.cos(ang) + (rival.y - b.y) * Math.sin(ang)) < 16
              : tocaCuerpo(rival, b.x, b.y, k + 4, k))
          )
        ) {
          if (!esAlud) return detonar();
          (golpeados.has(rival) ||
            (golpeados.add(rival),
            vfx.textoFlotante(escena2, rival.x, rival.y - rival.alto - 12, "SWEPT!", {
              color: "#bae6fd",
              dur: 700,
            })),
            rival.recibir(luchador, {
              silencioso: !0,
              sopla: !0,
              empuje: h * def.arrastre,
              dirX: Math.cos(ang),
              dirY: Math.sin(ang),
              ralentiza: {
                f: 0.6,
                dur: 0.2,
              },
            }));
        }
      if (Math.hypot(S.x - A, S.y - v) > 0.5 && x > 0.1) return detonar();
      graficos &&
        (graficos.clear(),
        esAlud
          ? (graficos.setDepth(luchador.spr.depth + (Math.sin(ang) > -0.3 ? 1 : -1)),
            dibujarAlud(graficos, luchador.x, luchador.y, radioActual(), ang, tiempo))
          : (graficos.setDepth(luchador.spr.depth + 1),
            luchador.spr.setAlpha(0),
            dibujarBolaHielo(graficos, luchador.x, luchador.y, radioActual(), recorrido, ang)));
    },
    fin: () => {
      terminado || detonar();
    },
  };
}
function perfilMamoswine(perfil, def, dist) {
  if (def.forma === "neblina") {
    ((perfil.tipo = "buff"), (perfil.alcance = def.radio + 30));
    return;
  }
  ((perfil.tipo = "embestida"),
    (perfil.alcance = def.alcance * 0.85),
    (perfil.ancho = def.radio + def.crece * 0.5 + 8),
    (perfil.retardo = def.carga + dist / (0.5 * (def.velIni + def.velMax))),
    (perfil.sigue = 0.6),
    (perfil.danoTotal = def.dano));
}
function decideNeblina(t, a, r, o, e) {
  return t.est.potencia?.reduce ? null : a.d < o.radio + 40 || e ? r : null;
}
const FORMAS_MAMOSWINE = {
  neblina: neblina,
  avalancha: embestidaHielo,
};
export {
  FORMAS_MAMOSWINE,
  abrigo,
  capasManto,
  conAyudaMamoswine,
  decideNeblina,
  mantoFirme,
  perfilMamoswine,
  vigilarManto,
};
