/* Poké Arena 2D 1.9.0 native module (deobfuscated copy; same behavior as upstream). */
import * as vfx from "../../vfx.js";
import * as pixeles from "../../pixeles.js";
import * as marcas from "../../marcas.js";
import { sonar } from "../../sonido.js";
import { curar } from "./ira.js";
const k = {
    cristales: {
      luz: 14743551,
      cuerpo: 8246268,
      borde: 805486,
      lleno: "CHILLED!",
      color: "#bae6fd",
    },
    estatica: {
      luz: 16776150,
      cuerpo: 16436245,
      borde: 7421714,
      lleno: "SHORT CIRCUIT!",
      color: "#fde047",
    },
    heridas: {
      luz: 16704226,
      cuerpo: 14427686,
      borde: 4524554,
      lleno: "",
      color: "#fca5a5",
    },
    ascuas: {
      luz: 15984895,
      cuerpo: 11032055,
      borde: 3868516,
      lleno: "VOLATILE!",
      color: "#d8b4fe",
    },
  },
  ESTADOS_PILA = ["cristales", "estatica", "heridas", "ascuas", "volatil"],
  R = (a, i, o) =>
    vfx.textoFlotante(a.escena, a.x, a.y - a.alto - 20, i, {
      color: o,
      dur: 1e3,
      sube: 10,
      retraso: 60,
    });
function congelar(a, i, o) {
  return a.t < (a.inmuneEstado?.ICE ?? 0)
    ? !1
    : (((a.inmuneEstado ??= {}).ICE = a.t + i + 2),
      a.ponerEstado("congelado", i, {
        fuente: o,
      }),
      a.ponerEstado("aturdido", i),
      (a.cargaTipo = null),
      (a.mediaCarga = null),
      !0);
}
function apilar(luchador, i, o) {
  const pilas2 = i.forma.pilas,
    n = k[pilas2.de],
    t = luchador.t,
    c = luchador.est[pilas2.de],
    r = c?.n ?? 0;
  if (luchador.ko) return;
  if (o.rompePila && r >= pilas2.max) {
    (delete luchador.est[pilas2.de],
      congelar(luchador, o.rompePila.congela, i) &&
        vfx.rafaga(
          luchador.escena,
          "chispa",
          luchador.x,
          luchador.y - luchador.alto * 0.5,
          n.luz,
          14,
        ));
    return;
  }
  if (
    o.sinPila ||
    luchador.est.volatil ||
    t < (luchador.pilaRespiro ?? 0) ||
    t < (luchador.pilaCada ?? 0) ||
    (o.tick && t < (luchador.pilaTick ?? 0))
  )
    return;
  ((luchador.pilaTick = t + (pilas2.cadaTick ?? 0)),
    (luchador.pilaCada = t + (pilas2.cada ?? 0.2)));
  const l = pilas2.hasta?.[o.slot] ?? (o.slot === "lmb" ? pilas2.basicoHasta : void 0),
    s = l !== void 0 ? Math.max(r, l) : pilas2.max,
    p = Math.min(s, r + 1 + (o.masCortes ?? 0));
  if (p) {
    if (pilas2.de === "heridas") {
      luchador.est.heridas = {
        n: p,
        hasta: t + pilas2.dur,
        acum: c?.acum ?? 0,
        fuente: i,
      };
      return;
    }
    if (p >= pilas2.max && pilas2.de !== "cristales") {
      (delete luchador.est[pilas2.de],
        R(luchador, n.lleno, n.color),
        pilas2.de === "estatica"
          ? (luchador.recibir(i, {
              dano: pilas2.revienta,
              tipo: "ELECTRIC",
              puro: !0,
              empuje: 0,
              slot: o.slot,
              surge: !1,
              sinPila: !0,
            }),
            vfx.rafaga(
              luchador.escena,
              "chispa",
              luchador.x,
              luchador.y - luchador.alto * 0.5,
              n.cuerpo,
              16,
            ),
            vfx.rafaga(
              luchador.escena,
              "chispa",
              luchador.x,
              luchador.y - luchador.alto * 0.5,
              16777215,
              8,
            ),
            pixeles.onda(
              luchador.escena,
              luchador.x,
              luchador.y - luchador.alto * 0.4,
              4,
              26,
              n.cuerpo,
              {
                dur: 240,
                grosor: 3,
                sy: 0.8,
                prof: 1500,
              },
            ),
            sonar(pilas2.de === "estatica" ? "rayo" : "estallido", luchador.x, {
              tono: 1.5,
              vol: 0.7,
              normal: "rayo",
            }))
          : (luchador.ponerEstado("volatil", pilas2.mecha, {
              fuente: i,
            }),
            (luchador.pilaRespiro = t + pilas2.mecha + pilas2.respiro),
            sonar("disparoFuego", luchador.x, {
              tono: 0.7,
              vol: 0.7,
            })));
      return;
    }
    if (
      pilas2.de === "cristales" &&
      pilas2.congela &&
      p >= pilas2.max &&
      congelar(luchador, pilas2.congela, i)
    ) {
      (delete luchador.est.cristales,
        (luchador.pilaRespiro = t + pilas2.congela + (pilas2.respiro ?? 1)),
        R(luchador, "FROZEN!", n.color),
        vfx.rafaga(
          luchador.escena,
          "chispa",
          luchador.x,
          luchador.y - luchador.alto * 0.5,
          n.luz,
          14,
        ),
        sonar("estado", luchador.x, {
          tono: 1.6,
          vol: 0.7,
        }));
      return;
    }
    (p >= pilas2.max &&
      r < pilas2.max &&
      (R(luchador, n.lleno, n.color),
      sonar("estado", luchador.x, {
        tono: 1.4,
        vol: 0.6,
      })),
      (luchador.est[pilas2.de] = {
        n: p,
        hasta: t + pilas2.dur,
      }),
      pilas2.quema &&
        luchador.ponerEstado("quema", pilas2.dur, {
          dps: pilas2.quema,
          pilas: p,
          fuente: i,
        }));
  }
}
function sangrar(luchador, i) {
  const heridas2 = luchador.est.heridas,
    e = heridas2?.fuente?.forma?.pilas;
  !e?.sangra ||
    luchador.remoto ||
    ((heridas2.acum = (heridas2.acum ?? 0) + i),
    !(heridas2.acum < 1) &&
      ((heridas2.acum -= 1),
      vfx.rafaga(
        luchador.escena,
        "chispa",
        luchador.x,
        luchador.y - luchador.alto * 0.5,
        14427686,
        2 + heridas2.n,
      ),
      luchador.recibir(heridas2.fuente, {
        dano: e.sangra * heridas2.n,
        tipo: "DARK",
        puro: !0,
        tick: !0,
      })));
}
function vigilarPilas(luchador) {
  const escena2 = luchador.escena,
    volatil2 = luchador.est.volatil;
  if (volatil2 && !luchador.ko)
    luchador.mecha = {
      fuente: volatil2.fuente?.recibir ? volatil2.fuente : luchador.mecha?.fuente,
      x: luchador.x,
      y: luchador.y,
    };
  else if (luchador.mecha) {
    const mecha2 = luchador.mecha;
    ((luchador.mecha = null), S(luchador, mecha2));
  }
  const e =
    luchador.ko || !luchador.seVe
      ? null
      : volatil2
        ? "ascuas"
        : ESTADOS_PILA.find((f) => f !== "volatil" && luchador.est[f]);
  if (!e) {
    luchador.pilasG && (luchador.pilasG.destroy(), (luchador.pilasG = null));
    return;
  }
  if (escena2.sim) return;
  const n = (luchador.pilasG ??= escena2.add.graphics()),
    t = k[e],
    c = escena2.luchadores?.find((f) => f !== luchador && f.forma?.pilas?.de === e)?.forma.pilas,
    r = c?.max ?? 3,
    l = volatil2 ? r : luchador.est[e].n,
    s = l >= r,
    p = luchador.t,
    cabeza2 = luchador.cabeza(),
    y = Math.round(cabeza2.y) - 9,
    g = Math.round(luchador.x - (r - 1) * 4.5);
  (n.clear(), n.setDepth(1600));
  for (let f = 0; f < r; f++) {
    const h = g + f * 9,
      M = f < l,
      b = y - (s ? Math.round(Math.abs(Math.sin(p * 9 + f)) * 2) : 0);
    for (let d = -3; d <= 3; d++) {
      const x = 3 - Math.abs(d);
      (n.fillStyle(t.borde, M ? 1 : 0.55), n.fillRect(h - x - 1, b + d, x * 2 + 3, 1));
    }
    if (M) {
      for (let d = -2; d <= 2; d++) {
        const x = 2 - Math.abs(d);
        (n.fillStyle(t.cuerpo, 1), n.fillRect(h - x, b + d, x * 2 + 1, 1));
      }
      (n.fillStyle(t.luz, 1), n.fillRect(h - 1, b - 1, 1, 2));
    }
  }
  if (volatil2) {
    const f = c?.radio ?? 50,
      h = Math.max(0, Math.min(1, 1 - (volatil2.hasta - p) / (c?.mecha ?? 1.4)));
    (pixeles.elipse(n, luchador.x, luchador.y, f * h, f * h * 0.62, t.cuerpo, 0.3, 2),
      Math.floor(p * (8 + h * 14)) % 2 &&
        vfx.rafaga(escena2, "llama", luchador.x, luchador.y - luchador.alto * 0.5, t.cuerpo, 1));
  }
}
function llamaDePie(a, i, o, e, n, t, c = 10 + Math.round(n)) {
  const r = ["nace", "", "muere"].map((s) => vfx.hojaTipo(a, `vllama-${i}${s && `-${s}`}`, o));
  if (a.sim || r.includes(null)) return null;
  const l = vfx.spriteHoja(a, r[0], e, n).setDepth(c);
  return (
    l.chain(`vfx-${r[1]}`),
    (l.apagar = () => {
      l.active &&
        !l.apagada &&
        ((l.apagada = !0),
        l.stop(),
        l.play(`vfx-${r[2]}`),
        l.once("animationcomplete", () => l.destroy()));
    }),
    t != null && a.programar(t, l.apagar),
    l
  );
}
const FATUA = {
  colorArco: "fatua",
};
function llamarada(a, i, o, e, n = FATUA) {
  if (a.sim) return;
  const t = vfx.hojaTipo(a, "boom", n);
  t &&
    vfx.efectoHoja(a, t, i, o + 6, {
      prof: 1490,
    });
  for (let c = 0; c < 7; c++) {
    const r = c * 0.898 + 0.3,
      l = e * (c % 2 ? 0.82 : 0.62);
    a.programar(0.05 + (c % 3) * 0.05, () =>
      llamaDePie(
        a,
        c % 2 ? "s" : "m",
        n,
        i + Math.cos(r) * l,
        o + Math.sin(r) * l * 0.7 + 4,
        0.3 + (c % 3) * 0.08,
      ),
    );
  }
}
function z(a, i, o, e) {
  const t = ["a", "b", "c"].map((l) => vfx.hojaAspecto(a, `fatuo-${l}-m`, e.fx ?? e.aspecto));
  if (t.some((l) => !vfx.hay(a, l))) return;
  const c = t.map((l) => vfx.spriteHoja(a, l, i, o).setDepth(1510).setVisible(!1));
  let r = 0;
  a.programar(0, () =>
    a.efectos.push({
      update(l) {
        return (
          (r += l),
          r >= 0.55 + 0.2 || e.ko
            ? this.destroy()
            : (c.forEach((s, p) => {
                const m = (r - p * 0.09) / 0.55;
                if ((s.setVisible(m > 0 && m < 1), !s.visible)) return;
                const y = m * m,
                  g = e.x - i,
                  f = e.y - e.alto * 0.5 - o,
                  h = Math.hypot(g, f) || 1,
                  M = Math.sin(m * Math.PI) * 26 * (p - 1),
                  b = i + g * y - (f / h) * M,
                  d = o + f * y + (g / h) * M - Math.sin(m * Math.PI) * 10,
                  angulo = Math.atan2(d - (s.py ?? o), b - (s.px ?? i));
                ((s.px = b),
                  (s.py = d),
                  s.setPosition(Math.round(b), Math.round(d)).setRotation(angulo),
                  vfx.voltear(s, Math.cos(angulo) < 0));
              }),
              !0)
        );
      },
      destroy() {
        return (c.forEach((l) => l.destroy()), !1);
      },
    }),
  );
}
function S(a, i) {
  const escena2 = a.escena,
    e =
      i.fuente ??
      escena2.luchadores?.find((s) => s !== a && !s.ko && s.forma?.pilas?.de === "ascuas"),
    n = e?.forma?.pilas;
  if (!n || e.ko) return;
  const { x: t, y: c } = i,
    radio2 = n.radio,
    ascuas2 = k.ascuas;
  (llamarada(escena2, t, c, radio2, {
    ...FATUA,
    aspecto: e.fx ?? e.aspecto,
  }),
    vfx.rafaga(escena2, "llama", t, c - a.alto * 0.4, ascuas2.cuerpo, 18),
    vfx.rafaga(escena2, "llama", t, c - a.alto * 0.4, 15772668, 10),
    vfx.rafaga(escena2, "humo", t, c - 8, 3018853, 6),
    pixeles.onda(escena2, t, c, 8, radio2, ascuas2.cuerpo, {
      dur: 320,
      grosor: 6,
      prof: 1400,
    }),
    marcas.quemado(escena2, t, c, radio2 * 0.5),
    escena2.sim || escena2.cameras.main.shake(140, 0.006),
    sonar("golpeFuerte", t, {
      tono: 0.7,
    }),
    n.alimenta && (curar(e, n.alimenta), escena2.sim || z(escena2, t, c - 8, e)));
  for (const s of (escena2.luchadores ?? []).slice()) {
    if (
      !s ||
      s === e ||
      s.ko ||
      s.est.vuelo ||
      (s !== a &&
        ((s.equipo != null && s.equipo === e.equipo) ||
          Math.hypot(s.x - t, (s.y - c) / 0.75) > radio2 + 8))
    )
      continue;
    const p = s.x - t,
      m = s.y - c,
      y = Math.hypot(p, m) || 1;
    s.recibir(e, {
      desde: {
        x: t,
        y: c,
      },
      dano: n.estalla,
      tipo: "FIRE",
      empuje: s === a ? 0 : 40,
      dirX: p / y,
      dirY: m / y,
      slot: "q",
      surge: !1,
      sinPila: s === a,
      pesado: !0,
    });
  }
}
export { ESTADOS_PILA, FATUA, apilar, congelar, llamaDePie, llamarada, sangrar, vigilarPilas };
