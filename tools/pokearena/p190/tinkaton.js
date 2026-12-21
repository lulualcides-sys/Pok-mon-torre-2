/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import { RADIO, limitarCampo } from "../../config.js";
import * as vfx from "../../vfx.js";
import * as marcas from "../../marcas.js";
import { sonar } from "../../sonido.js";
import { filaDesdeAngulo } from "../../sprites.js";
import { rivalesDe, tocaCuerpo, oculto } from "../../habilidades.js";
const diferenciaAngulo = (t, o) => Math.atan2(Math.sin(t - o), Math.cos(t - o)),
  anguloAlObjetivo = (t) => Math.atan2(t.ay - t.y, t.ax - t.x),
  aleatorioEntre = (t, o) => t + Math.random() * (o - t);
let ayuda = null;
function conAyudaTinkaton(ayudas) {
  ayuda = ayudas;
}
const COLOR_HADA = 16361684,
  COLOR_BRILLO = 14870768;
function martillazo(luchador, def3, extra) {
  const escena2 = luchador.escena,
    def2 = luchador.def,
    esDash = extra.slot === "esp",
    saltos2 = Math.max(1, def3.saltos ?? 1),
    rumbo2 = esDash
      ? (luchador.rumbo ??
        (Math.hypot(luchador.vx, luchador.vy) > 5
          ? Math.atan2(luchador.vy, luchador.vx)
          : luchador.angulo))
      : anguloAlObjetivo(luchador),
    duracionSalto = (r) => (r === saltos2 - 1 && def3.final?.vuelo) || def3.vuelo || 0.36,
    pausa2 = def3.pausa ?? 0.14;
  let duracionTotal = 0.16;
  for (let r = 0; r < saltos2; r++)
    duracionTotal += duracionSalto(r) + (r < saltos2 - 1 ? pausa2 : 0);
  luchador.ponerEstado("blindaje", duracionTotal, {
    reduce: def3.blindaje ?? 0.5,
  });
  const hayVisual = !escena2.sim,
    salto2 = {
      k: -1,
      t0: 0,
      dur: 1,
      x0: luchador.x,
      y0: luchador.y,
      x1: luchador.x,
      y1: luchador.y,
      ang: rumbo2,
      alto: def3.alto ?? 24,
    };
  let tiempo = 0,
    z = 0,
    accion2 = null;
  const N = (r) => {
      const rival2 = luchador.rival,
        n = def3.delante ?? 12,
        l = rival2 && !rival2.ko && !oculto(rival2) && !rival2.est.vuelo,
        x = l ? Math.hypot(rival2.x - luchador.x, rival2.y - luchador.y) : 999,
        j = l ? Math.atan2(rival2.y - luchador.y, rival2.x - luchador.x) : 0,
        R = esDash ? def3.dist : def3.alcance;
      let I = r === 0 ? rumbo2 : salto2.ang,
        C;
      if (!esDash) {
        if (luchador.apunteAuto)
          luchador.moviendo && luchador.rumbo != null
            ? ((I = luchador.rumbo), (C = R))
            : l && x < R + n + 20
              ? ((I = j), (C = Math.max(0, x - n - 4)))
              : (C = R * 0.6);
        else {
          const at = luchador.ax - luchador.x,
            et = luchador.ay - luchador.y;
          ((I = Math.atan2(et, at)), (C = Math.min(R, Math.max(0, Math.hypot(at, et) - n))));
        }
        const Y = limitarCampo(luchador.x + Math.cos(I) * C, luchador.y + Math.sin(I) * C);
        return {
          ang: I,
          x: Y.x,
          y: Y.y,
        };
      }
      l && x < R + n + 20 && (r > 0 || Math.abs(diferenciaAngulo(j, I)) < (esDash ? 0.9 : 1.1))
        ? ((I = j), (C = Math.max(0, x - n - 4)))
        : r === 0 && !esDash
          ? (C = Math.max(
              R * 0.45,
              Math.min(R, Math.hypot(luchador.ax - luchador.x, luchador.ay - luchador.y)),
            ))
          : (C = r === 0 ? R : R * 0.6);
      const ot = limitarCampo(luchador.x + Math.cos(I) * C, luchador.y + Math.sin(I) * C);
      return {
        ang: I,
        x: ot.x,
        y: ot.y,
      };
    },
    V = (r, c, n) => ({
      x: r + Math.cos(n) * (def3.delante ?? 12),
      y: c + Math.sin(n) * (def3.delante ?? 12) * 0.6,
    }),
    B = (r) => {
      if (luchador.ko || luchador.def !== def2) return;
      const c = r === saltos2 - 1,
        n = N(r);
      if (
        (Object.assign(salto2, {
          k: r,
          t0: tiempo,
          dur: duracionSalto(r),
          x0: luchador.x,
          y0: luchador.y,
          x1: n.x,
          y1: n.y,
          ang: n.ang,
          alto: (c && def3.final?.alto) || def3.alto || 24,
        }),
        (luchador.angulo = n.ang),
        accion2 && (accion2.angulo = n.ang),
        animarAtaque(luchador, salto2.dur, def3.fotogramaGolpe ?? 5),
        sonar("salto", luchador.x, {
          tono: c && saltos2 > 1 ? 0.75 : 0.95,
        }),
        hayVisual &&
          (vfx.rafaga(escena2, "polvo", luchador.x, luchador.y, 13350554, 5), saltos2 > 1))
      ) {
        const l = V(n.x, n.y, n.ang),
          x = (c && def3.final?.radio) || def3.radio;
        vfx.anillo(
          escena2,
          l.x,
          l.y,
          x,
          4,
          vfx.tono(def3, c ? 16777215 : COLOR_HADA),
          salto2.dur * 1e3,
          c ? 2 : 1,
          6,
        );
      }
    },
    M = (r) => {
      if (luchador.ko || luchador.def !== def2 || (saltos2 === 1 && luchador.est.aturdido)) return;
      const c = r === saltos2 - 1,
        n =
          c && def3.final
            ? {
                ...def3,
                ...def3.final,
              }
            : def3;
      luchador.salto = 0;
      const l = V(luchador.x, luchador.y, salto2.ang),
        radio2 = n.radio;
      (hayVisual && impactoSuelo(escena2, luchador, def3, l.x, l.y, radio2, c && saltos2 > 1),
        ayuda?.sueloAgrietado(luchador, l.x, l.y, radio2 * 0.8, {
          n: c && saltos2 > 1 ? 9 : 6,
          prof: 6,
        }),
        ayuda?.cortarProyectiles(
          luchador,
          salto2.ang,
          (def3.delante ?? 12) + radio2,
          Math.PI * 0.6,
          extra.slot,
        ),
        ayuda?.golpearParedes(
          luchador,
          salto2.ang,
          (def3.delante ?? 12) + radio2,
          Math.PI * 0.6,
          n.dano,
        ));
      for (const rival of rivalesDe(luchador)) {
        if (!rival || rival.ko || rival.est.vuelo || !tocaCuerpo(rival, l.x, l.y, radio2)) continue;
        const R = rival.x - luchador.x,
          I = rival.y - luchador.y,
          C = Math.hypot(R, I) || 1;
        if (
          rival.recibir(luchador, {
            desde: {
              x: luchador.x,
              y: luchador.y,
            },
            dano: n.dano,
            tipo: n.tipo,
            surge: extra.surge,
            slot: extra.slot,
            empuje: n.empuje ?? 40,
            dirX: R / C,
            dirY: I / C,
            aturde: n.aturde,
            ralentiza: n.ralentiza
              ? {
                  f: n.ralentiza,
                  dur: n.ralentizaDur ?? 1,
                }
              : null,
            pesado: !0,
          }) === "golpe" &&
          hayVisual
        ) {
          const Y = vfx.hojaTipo(
            escena2,
            c && saltos2 > 1 ? "impactopuno-fuerte" : "impactopuno",
            def3,
          );
          (Y &&
            vfx.efectoHoja(
              escena2,
              Y,
              Math.round(rival.x),
              Math.round(rival.y - rival.alto * 0.5),
              {
                prof: 1500,
              },
            ),
            def3.estilo === "hada" &&
              vfx.rafaga(escena2, "estrella", rival.x, rival.y - rival.alto, 16769357, 3));
        }
      }
    };
  let A = 0;
  for (let r = 0; r < saltos2; r++) {
    const c = r;
    (r === 0 ? B(0) : escena2.programar(A, () => B(c)),
      (A += duracionSalto(r)),
      escena2.programar(A, () => M(c)),
      (A += r < saltos2 - 1 ? pausa2 : 0));
  }
  luchador.accion = accion2 = {
    hasta: luchador.t + duracionTotal,
    bloquea: !0,
    lento: 0,
    angulo: salto2.ang,
    imparable: saltos2 > 1,
    update: (r) => {
      if (luchador.def !== def2) return;
      tiempo += r;
      const c = Math.min(1, (tiempo - salto2.t0) / salto2.dur);
      if (salto2.k < 0 || c >= 1) {
        luchador.salto = 0;
        return;
      }
      const n = c < 0.5 ? c * 1.1 : 0.55 + (c - 0.5) * 0.9;
      if (
        ((luchador.x = salto2.x0 + (salto2.x1 - salto2.x0) * n),
        (luchador.y = salto2.y0 + (salto2.y1 - salto2.y0) * n),
        (luchador.salto = Math.round(salto2.alto * Math.sin(Math.PI * Math.pow(c, 0.8)))),
        hayVisual && (z -= r) <= 0 && c < 0.85)
      ) {
        z = 0.05;
        const l = luchador.x - Math.cos(salto2.ang) * 6,
          x = luchador.y - luchador.alto - luchador.salto + 2;
        vfx.rafaga(
          escena2,
          "chispa",
          l + aleatorioEntre(-3, 3),
          x + aleatorioEntre(-3, 3),
          vfx.tono(def3, c > 0.5 ? COLOR_BRILLO : COLOR_HADA),
          1,
        );
      }
    },
    fin: () => {
      luchador.salto = 0;
    },
  };
}
function impactoSuelo(escena, luchador, def, x, y, radio, esFinal) {
  (escena.cameras.main.shake(esFinal ? 260 : 150, esFinal ? 0.013 : 0.007),
    sonar("golpeFuerte", x, {
      tono: esFinal ? 0.5 : 0.75,
      vol: esFinal ? 1.4 : 1.1,
    }));
  const hoja = vfx.hojaTipo(escena, "crater", {
    tipo: "GROUND",
  });
  (hoja &&
    vfx.efectoHoja(escena, hoja, x, y, {
      prof: 6,
    }),
    marcas.aterrizaje(escena, x, y + 1, Math.max(11, radio * 0.5), def),
    esFinal && marcas.reventado(escena, x, y, radio * 0.45),
    vfx.rafaga(escena, "polvo", x, y, 10848874, esFinal ? 16 : 10),
    vfx.anillo(escena, x, y, 6, radio + 4, 12884588, 300, 3, 6),
    esFinal &&
      escena.programar(0.08, () =>
        vfx.anillo(escena, x, y, 10, radio * 1.3, vfx.tono(def, COLOR_HADA), 360, 2, 6),
      ));
  const anillos = esFinal ? 3 : 2;
  for (let m = 0; m < anillos; m++)
    escena.programar(m * 0.06, () => {
      const q = radio * (0.35 + 0.33 * m),
        F = 5 + m * 2;
      for (let P = 0; P < F; P++) {
        const p = (P / F) * Math.PI * 2 + aleatorioEntre(-0.2, 0.2),
          T = x + Math.cos(p) * q,
          z = y + Math.sin(p) * q * 0.55;
        vfx.terrones(escena, T, z, 1, {
          alto: (esFinal ? 22 : 14) - m * 3,
          ancho: 5,
          prof: 10 + Math.round(z) + 2,
        });
      }
      vfx.rafaga(
        escena,
        "polvo",
        x + aleatorioEntre(-radio * 0.4, radio * 0.4),
        y + aleatorioEntre(-3, 3),
        13350554,
        3,
      );
    });
  (def.estilo === "hada" || esFinal) &&
    (vfx.rafaga(escena, "estrella", x, y - 8, vfx.tono(def, COLOR_HADA), esFinal ? 8 : 4),
    vfx.rafaga(escena, "chispa", x, y - 6, vfx.tono(def, COLOR_BRILLO), esFinal ? 12 : 6));
}
function molinete(luchador, def3, extra) {
  const escena2 = luchador.escena,
    def2 = luchador.def,
    duracion = def3.dur ?? 0.55,
    golpes2 = Math.max(1, def3.golpes ?? 2),
    hayVisual = !escena2.sim;
  let rumbo = anguloAlObjetivo(luchador);
  const rival2 = luchador.rival;
  rival2 &&
    !rival2.ko &&
    !oculto(rival2) &&
    Math.hypot(rival2.x - luchador.x, rival2.y - luchador.y) <
      def3.radio + (def3.embestida ?? 0) + 40 &&
    (rumbo = Math.atan2(rival2.y - luchador.y, rival2.x - luchador.x));
  const distRival =
      rival2 && !rival2.ko ? Math.hypot(rival2.x - luchador.x, rival2.y - luchador.y) : 999,
    avance = Math.min(def3.embestida ?? 0, Math.max(0, distRival - 22)),
    x0 = luchador.x,
    y0 = luchador.y,
    destino = limitarCampo(x0 + Math.cos(rumbo) * avance, y0 + Math.sin(rumbo) * avance),
    anim2 = def3.anim ?? "Swing",
    duracionGolpe = duracion / golpes2;
  if (def3.animEntera) luchador.animar(anim2, duracion + 0.05, null);
  else {
    luchador.animar(anim2, duracionGolpe, null);
    for (let M = 1; M < golpes2; M++)
      escena2.programar(duracionGolpe * M, () => {
        !luchador.ko &&
          luchador.def === def2 &&
          !luchador.est.aturdido &&
          luchador.animar(anim2, duracionGolpe + (M === golpes2 - 1 ? 0.05 : 0), null);
      });
  }
  (hayVisual && dibujarMolinete(luchador, def3, rumbo, duracion),
    def3.para
      ? luchador.ponerEstado("bloqueo", duracion)
      : luchador.ponerEstado("blindaje", duracion, {
          reduce: def3.blindaje ?? 0.4,
        }),
    sonar("dash", luchador.x, {
      tono: 0.7,
    }));
  let tiempo = 0,
    polvoT = 0;
  luchador.accion = {
    hasta: luchador.t + duracion,
    bloquea: !0,
    lento: 0,
    angulo: rumbo,
    update: (M) => {
      if (luchador.def !== def2) return;
      tiempo += M;
      const A = Math.min(1, tiempo / (duracion * 0.7));
      ((luchador.x = x0 + (destino.x - x0) * A),
        (luchador.y = y0 + (destino.y - y0) * A),
        hayVisual &&
          (polvoT -= M) <= 0 &&
          ((polvoT = 0.06),
          vfx.rafaga(
            escena2,
            "polvo",
            luchador.x + aleatorioEntre(-6, 6),
            luchador.y,
            13350554,
            1,
          )),
        def3.para &&
          !luchador.est.aturdido &&
          ayuda?.cortarProyectiles(luchador, 0, def3.radio, Math.PI, extra.slot, !0));
    },
  };
  const remate2 = def3.remate ?? 0.6;
  for (let M = 0; M < golpes2; M++) {
    const A = M === golpes2 - 1;
    escena2.programar(duracion * ((M + 1) / golpes2) - 0.06, () => {
      if (!(luchador.ko || luchador.est.aturdido || luchador.def !== def2)) {
        (efectoGolpeMolinete(luchador, def3, A, M, hayVisual),
          ayuda?.cortarProyectiles(luchador, 0, def3.radio, Math.PI, extra.slot),
          ayuda?.golpearParedes(
            luchador,
            0,
            def3.radio,
            Math.PI,
            def3.dano * (A ? remate2 : (1 - remate2) / Math.max(1, golpes2 - 1)),
          ));
        for (const rival of rivalesDe(luchador)) {
          if (!rival || rival.ko || rival.est.vuelo || ayuda?.paredEntre(luchador, rival)) continue;
          const c = rival.x - luchador.x,
            n = rival.y - luchador.y,
            l = Math.hypot(c, n) || 1;
          if (l >= def3.radio + RADIO) continue;
          const x =
            golpes2 === 1 ? def3.dano : def3.dano * (A ? remate2 : (1 - remate2) / (golpes2 - 1));
          if (
            rival.recibir(luchador, {
              desde: {
                x: luchador.x,
                y: luchador.y,
              },
              dano: x,
              tipo: def3.tipo,
              surge: extra.surge,
              slot: extra.slot,
              dirX: c / l,
              dirY: n / l,
              empuje: A ? (def3.empuje ?? 180) : 16,
              aturde: A ? def3.aturde : 0,
              disipa: A && !!def3.rompe,
              ralentiza:
                !A && def3.ralentiza
                  ? {
                      f: def3.ralentiza,
                      dur: 0.5,
                    }
                  : null,
              pesado: A,
            }) !== "golpe" ||
            !hayVisual
          )
            continue;
          const R = vfx.hojaTipo(escena2, A ? "impactopuno-fuerte" : "impactopuno", def3);
          if (
            (R &&
              vfx.efectoHoja(
                escena2,
                R,
                Math.round(rival.x - (c / l) * 6),
                Math.round(rival.y - rival.alto * 0.5),
                {
                  prof: 1500,
                },
              ),
            A && (def3.empuje ?? 180) >= 150)
          )
            for (let I = 0; I < 6; I++)
              escena2.programar(I * 0.05, () => {
                rival.ko || vfx.estela(escena2, rival.spr, vfx.tono(def3, COLOR_HADA), 0.45, 200);
              });
        }
      }
    });
  }
}
function efectoGolpeMolinete(luchador, def, esFinal, indice, hayVisual) {
  const escena2 = luchador.escena;
  (sonar(esFinal ? "tajoFuerte" : "tajo", luchador.x, {
    tono: esFinal ? 0.7 : 0.95,
  }),
    hayVisual &&
      (esFinal && escena2.cameras.main.shake(150, 0.007),
      vfx.anillo(escena2, luchador.x, luchador.y, 6, def.radio, 13350554, 220, 2, 6),
      esFinal &&
        vfx.rafaga(
          escena2,
          "chispa",
          luchador.x,
          luchador.y - luchador.alto * 0.5,
          vfx.tono(def, COLOR_HADA),
          10,
        )));
}
const CENTROS_MOLINETE = {
  "0957": {
    k: 1.12,
    centros: [
      [-1, 11],
      [14, 10],
      [15, 0],
      [12, -13],
      [-1, -13],
      [-13, -13],
      [-16, 0],
      [-15, 10],
    ],
  },
  "0958": {
    k: 1.06,
    centros: [
      [-1, 14],
      [13, 11],
      [12, 2],
      [12, -9],
      [-1, -10],
      [-13, -9],
      [-13, 2],
      [-14, 11],
    ],
  },
  "0959": {
    k: 1,
    centros: [
      [-10, -9],
      [-9, -10],
      [-7, -9],
      [-4, -10],
      [1, -9],
      [0, -10],
      [-4, -11],
      [-7, -11],
    ],
  },
};
function dibujarMolinete(luchador, def3, rumbo, duracion, fraccion = 1) {
  const escena2 = luchador.escena,
    def2 = luchador.def,
    clave2 = String(luchador.dexBase ?? luchador.dex).slice(0, 4),
    datos = CENTROS_MOLINETE[clave2],
    hoja = datos && vfx.hojaCargada(escena2, `molinete-${clave2}`);
  if (!hoja || !luchador.spr) return;
  const fila = filaDesdeAngulo(rumbo),
    [F, P] = datos.centros[fila],
    cols2 = hoja.cols,
    sprite2 = escena2.add
      .sprite(0, 0, hoja.clave, fila * cols2)
      .setTint(vfx.tono(def3, COLOR_HADA))
      .setScale((luchador.spr.scaleX || datos.k) / datos.k),
    progreso = {
      t: 0,
    };
  escena2.tweens.add({
    targets: progreso,
    t: duracion,
    duration: duracion * 1e3,
    onUpdate: () => {
      if (luchador.ko || luchador.def !== def2 || !luchador.spr || luchador.est.aturdido) {
        sprite2.setVisible(!1);
        return;
      }
      const scaleX2 = sprite2.scaleX;
      (sprite2.setFrame(
        fila * cols2 + Math.min(cols2 - 1, Math.floor((progreso.t / duracion) * cols2 * fraccion)),
      ),
        sprite2
          .setPosition(
            Math.round(luchador.spr.x + F * scaleX2),
            Math.round(luchador.spr.y + P * scaleX2),
          )
          .setDepth(luchador.spr.depth - 0.5));
    },
    onComplete: () => sprite2.destroy(),
  });
}
const PUNTOS_MARTILLO = {
  "0957": [
    [10, 3, 0, 27, 29],
    [4, 1, 23, 23, 25],
    [0, -3, 26, 2, 3],
    [-5, -9, 23, -17, -15],
    [-10, -11, 1, -16, -14],
    [-3, -9, -23, -17, -15],
    [-1, -2, -28, 2, 3],
    [5, 0, -25, 23, 25],
  ],
  "0958": [
    [-4, -1, 9, 18, 21],
    [-4, -3, 30, 10, 13],
    [-9, -3, 19, -5, -3],
    [-5, 1, 8, -20, -17],
    [-4, 6, -11, -15, -12],
    [3, 5, -24, -13, -10],
    [7, 3, -16, 8, 9],
    [5, -1, -9, 22, 25],
  ],
  "0959": [
    [-7, -33, -1, 14, 26],
    [2, -34, 31, 31, 42],
    [10, -34, 40, -7, 8],
    [13, -36, 31, -27, -14],
    [8, -37, -1, -23, -15],
    [-3, -37, -29, -27, -14],
    [-10, -37, -42, -8, 8],
    [-14, -33, -31, 32, 40],
  ],
};
function martilloGolpe(luchador, def3, ang, duracion, opciones) {
  const escena2 = luchador.escena;
  if (escena2.sim || !opciones) return;
  const e = !!opciones.fuerte,
    def2 = luchador.def,
    h = Math.cos(ang),
    m = Math.sin(ang),
    lejos2 = opciones.lejos,
    alto2 = opciones.alto,
    P = opciones.cabeza ?? 6,
    p = (opciones.ancho ?? 4) + (e ? 1 : 0),
    T = PUNTOS_MARTILLO[String(luchador.dexBase ?? luchador.dex).slice(0, 4)],
    z = luchador.manif?.anims?.[luchador.resolverAnim("Attack")];
  let G = Math.min(duracion, opciones.bajada ?? 0.11),
    N = null;
  if (T && z?.durations) {
    const E = (k) => z.durations.slice(0, k).reduce((v, g) => v + g, 0),
      f = def3.fotogramaGolpe?.Attack ?? z.hitFrame;
    ((G = Math.min(duracion, Math.max(0.07, duracion * (1 - E(3) / Math.max(1, E(f)))))),
      (N = T[filaDesdeAngulo(ang)]));
  }
  const V = duracion - G,
    B = duracion + (e ? 0.6 : 0.5),
    M = {
      w: vfx.tono(def3, 16777215),
      lp: vfx.tono(def3, 16502760),
      p: vfx.tono(def3, 16020150),
      dp: vfx.tono(def3, 14362487),
      oro: vfx.tono(def3, 16638023),
    },
    A = 14074787,
    r = 5980208,
    c = 11045226,
    n = escena2.add.graphics().setDepth(1500),
    l = escena2.add.graphics().setDepth(5),
    x = (E, f, k, v, g = 1) => {
      g <= 0 || (E.fillStyle(v, Math.min(1, g)), E.fillRect(Math.round(f), Math.round(k), 1, 1));
    },
    j = (E, f, k, v, g, w) => {
      for (let O = -v; O <= v; O++)
        for (let L = -v; L <= v; L++) L * L + O * O <= v * v + v && x(E, f + L, k + O, g, w);
    },
    R = (E, f, k, v, g, w) => {
      x(E, f, k, M.w, w);
      for (let O = 1; O <= v; O++)
        (x(E, f + O, k, g, w), x(E, f - O, k, g, w), x(E, f, k + O, g, w), x(E, f, k - O, g, w));
    },
    I = Array.from(
      {
        length: e ? 9 : 5,
      },
      () => ({
        vx: (Math.random() - 0.5) * (e ? 130 : 90),
        vy: 60 + Math.random() * 50,
      }),
    ),
    C = Array.from(
      {
        length: e ? 6 : 4,
      },
      (E, f) => ({
        vx: (Math.random() - 0.5) * 100,
        vy: 70 + Math.random() * 60,
        c: f % 2 ? "p" : "oro",
      }),
    ),
    ot = Array.from(
      {
        length: 6,
      },
      (E, f) => ({
        lado: f % 2 ? 1 : -1,
        v: 0.6 + Math.random() * 0.5,
        sube: Math.random() * 4,
        r: f % 3 ? 2 : 1,
      }),
    );
  let Y = !1,
    at = !1;
  const et = {
    t: 0,
  };
  escena2.tweens.add({
    targets: et,
    t: B,
    duration: B * 1e3,
    onUpdate: () => {
      if ((n.clear(), l.clear(), at || luchador.ko || luchador.def !== def2)) return;
      const E = et.t,
        f = E - duracion;
      if (f < 0 && luchador.est.aturdido) {
        at = !0;
        return;
      }
      if (E < V) return;
      let k, v, g, w, O, L, it, ct;
      if (N) {
        const y = luchador.spr?.scaleX || 1,
          b = luchador.x,
          D = luchador.y - luchador.pies,
          [H, _, K, J, Z] = N;
        ((O = b + H * y),
          (L = D + _ * y),
          (g = b + K * y),
          (w = D + J * y),
          (k = g),
          (v = D + Z * y));
        const dist = Math.hypot(g - O, w - L);
        ((it = (O + g) / 2 + h * dist * 0.2),
          (ct = (L + w) / 2 + m * dist * 0.12 - dist * 0.35 - 4 * y));
      } else
        ((k = luchador.x + h * lejos2),
          (v = luchador.y + m * lejos2 * 0.7),
          (g = k),
          (w = v - P),
          (O = luchador.x + h * lejos2 * 0.3),
          (L = luchador.y - alto2),
          (it = k + h * lejos2 * 0.12),
          (ct = L + (w - L) * 0.12));
      const pt = (y) => {
        const b = 1 - y;
        return [b * b * O + 2 * b * y * it + y * y * g, b * b * L + 2 * b * y * ct + y * y * w];
      };
      if (f < 0.14) {
        const y = Math.min(1, (E - V) / G),
          b = f > 0 ? 1 - f / 0.14 : 1,
          D = Math.max(8, Math.ceil(Math.hypot(g - O, w - L) * 1.6 * y));
        for (let H = 0; H <= D; H++) {
          const _ = H / D,
            K = y * (1 - _),
            [J, Z] = pt(K),
            [U, nt] = pt(Math.min(1, K + 0.01));
          let X = -(nt - Z),
            Q = U - J;
          const xt = Math.hypot(X, Q) || 1;
          ((X /= xt), (Q /= xt), X * h + Q * m > 0 && ((X = -X), (Q = -Q)));
          const ft = Math.max(1, Math.round(p * (1 - _ * 0.85))),
            kt = _ < 0.12 ? M.w : _ < 0.45 ? M.lp : _ < 0.8 ? M.p : M.dp,
            Mt = b * (_ < 0.6 ? 1 : 0.7);
          for (let rt = 0; rt < ft; rt++) x(n, J + X * rt, Z + Q * rt, kt, Mt);
          x(n, J + X * ft, Z + Q * ft, M.dp, Mt * 0.6);
        }
      }
      if (f < 0) return;
      (Y ||
        ((Y = !0),
        escena2.cameras.main.shake(e ? 110 : 70, (opciones.temblor ?? 0.0025) * (e ? 1.8 : 1)),
        e && marcas.reventado(escena2, k, v, Math.max(5, (opciones.onda ?? 28) * 0.3))),
        f < 0.05 &&
          (R(n, g, w + P * 0.5, f < 0.025 ? 4 : 2, M.lp, 1),
          x(n, g - 2, w - 2, M.w),
          x(n, g + 2, w - 2, M.w),
          x(n, g - 2, w + 2, M.w),
          x(n, g + 2, w + 2, M.w)));
      const mt = (opciones.onda ?? 28) * (e ? 1.4 : 1);
      for (const [y, b, D] of [
        [0, 2, null],
        [0.06, 1, M.dp],
      ]) {
        const H = f - y;
        if (H < 0 || H > 0.4) continue;
        const _ = H / 0.4,
          K = 3 + mt * Math.pow(_, 0.6),
          J = K * 0.32,
          Z = Math.ceil(K * 4);
        for (let U = 0; U < Z; U++) {
          const nt = (U / Z) * Math.PI * 2;
          for (let X = 0; X < b; X++)
            x(
              l,
              k + Math.cos(nt) * (K - X),
              v + Math.sin(nt) * (J - X * 0.32),
              D ?? (_ < 0.3 ? M.w : M.lp),
              (1 - _) * (D ? 0.7 : 1),
            );
        }
      }
      if (f < 0.4)
        for (const y of ot) {
          const b = f / 0.4,
            D = 4 + mt * b * y.v;
          j(l, k + y.lado * D, v - 1 - y.sube - b * 3, y.r, A, 0.85 - b);
        }
      for (const y of I) {
        const b = k + y.vx * f,
          D = v - (y.vy * f - 260 * f * f);
        D <= v && (x(n, b, D, r), x(n, b + 1, D, c));
      }
      if (f < 0.5)
        for (const y of C) {
          const b = k + y.vx * f,
            D = v - 4 - (y.vy * f - 150 * f * f);
          R(n, b, D, Math.floor(f * 20) % 3 ? 1 : 2, M[y.c], 1 - f / 0.5);
        }
    },
    onComplete: () => {
      (n.destroy(), l.destroy());
    },
  });
}
function animarAtaque(luchador, duracion, fotogramaGolpe = 5) {
  const anim = luchador.manif.anims[luchador.resolverAnim("Attack")];
  if (!anim) return luchador.animar("Attack", duracion + 0.12, duracion);
  const sumaFrames = (q) => anim.durations.slice(0, q).reduce((F, P) => F + P, 0),
    tiempoGolpe =
      anim.hitFrame > 0 ? sumaFrames(anim.hitFrame) : sumaFrames(anim.durations.length) * 0.4,
    tiempoTotal = Math.max(1, sumaFrames(Math.min(fotogramaGolpe, anim.durations.length - 1))),
    escalaT = (duracion * tiempoGolpe) / tiempoTotal,
    velocidad = Math.max(0.5, tiempoGolpe / 60 / escalaT),
    duracionAnim = sumaFrames(anim.durations.length) / 60 / velocidad;
  luchador.animar("Attack", duracionAnim, escalaT, duracionAnim);
}
function medioGiro(luchador, def, duracion) {
  const molinete2 = luchador.kit.rmb?.forma === "molinete" ? luchador.kit.rmb : null,
    golpes2 = Math.max(1, molinete2?.golpes ?? 2);
  if (!molinete2) return luchador.animar(def.anim ?? "Rotate", duracion, null);
  const anim2 = molinete2.anim ?? "Swing";
  (molinete2.animEntera
    ? luchador.animar(anim2, duracion * golpes2, null, duracion)
    : luchador.animar(anim2, duracion, null),
    luchador.escena.sim ||
      dibujarMolinete(luchador, def, luchador.angulo ?? 0, duracion, 1 / golpes2));
}
const FORMAS_TINKATON = {
  martillazo: martillazo,
  molinete: molinete,
};
export { FORMAS_TINKATON, conAyudaTinkaton, martilloGolpe, medioGiro };
