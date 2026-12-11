import { useEffect, useRef, useSyncExternalStore } from "react";
import { useLang } from "./i18n";
import "./styles/nieve.css";

/**
 * Nieve para las fiestas (ZoTaD, 2026-12-11): copos cayendo encima de todo el
 * sitio, sin tapar clics, y un poco de nieve que se junta arriba de las cajas
 * grandes y cada tanto se cae por los costados.
 *
 * **Para sacarla**: poner `NIEVE = false`. Para borrarla del todo: este archivo,
 * `styles/nieve.css`, la línea `<Nieve />` de `App.tsx` y `<NieveToggle />` de
 * `Nav.tsx`. No toca nada más.
 *
 * Además de la llave, sólo nieva entre `DESDE` y `HASTA` (se apaga sola después
 * de Reyes), nunca con "reducir movimiento" del sistema, y cada visitante la
 * apaga con el copo de la barra de arriba (queda guardado en `localStorage`).
 *
 * Los copos son un `<canvas>` fijo con `requestAnimationFrame`. La nieve
 * acumulada son canvas chicos (uno por caja a la vista) en una capa aparte
 * colgada de `body`, que scrollea con la página: no modifica las cajas ni suma
 * pedidos. Se frena cuando la pestaña no se ve; en el prerender no dibuja nada.
 */
export const NIEVE = true;
const DESDE = { mes: 11, dia: 1 }; // 1 de diciembre
const HASTA = { mes: 0, dia: 7 }; // 7 de enero, incluido
const GUARDADO = "vg_nieve";

function enTemporada(d = new Date()): boolean {
  const m = d.getMonth();
  const dia = d.getDate();
  return (m === DESDE.mes && dia >= DESDE.dia) || m > DESDE.mes || (m === HASTA.mes && dia <= HASTA.dia) || m < HASTA.mes;
}

// ---------------------------------------------------------------------------
// El estado, compartido entre el copo de la barra y el canvas.
// `null`: no corresponde (fuera de fecha, movimiento reducido, o el servidor).

let estado: boolean | null | undefined;
const avisar = new Set<() => void>();

function leer(): boolean | null {
  if (estado !== undefined) return estado;
  if (!NIEVE || !enTemporada() || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return (estado = null);
  try {
    return (estado = localStorage.getItem(GUARDADO) !== "off");
  } catch {
    return (estado = true);
  }
}

function poner(v: boolean) {
  estado = v;
  try {
    if (v) localStorage.removeItem(GUARDADO);
    else localStorage.setItem(GUARDADO, "off");
  } catch {
    /* sólo por esta visita */
  }
  avisar.forEach((f) => f());
}

function useNieve(): boolean | null {
  return useSyncExternalStore(
    (f) => {
      avisar.add(f);
      return () => avisar.delete(f);
    },
    leer,
    () => null
  );
}

const COPY = {
  en: { off: "Turn the snow off", on: "Let it snow" },
  es: { off: "Sacar la nieve", on: "Poner nieve" },
};

/** El copo de la barra de arriba: prende y apaga la nieve. Fuera de temporada no aparece. */
export function NieveToggle() {
  const { lang } = useLang();
  const on = useNieve();
  if (on === null) return null;
  const label = on ? COPY[lang].off : COPY[lang].on;
  return (
    <button type="button" className={`top-langbtn nieve-btn${on ? " is-on" : ""}`} onClick={() => poner(!on)} aria-pressed={on} aria-label={label} title={label}>
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7M9 4l3 2.5L15 4M9 20l3-2.5 3 2.5M3.5 10.5l3.7-.9-1.2-3.6M20.5 13.5l-3.7.9 1.2 3.6M3.5 13.5l3.7.9-1.2 3.6M20.5 10.5l-3.7-.9 1.2-3.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {!on && <path d="M4 20L20 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
      </svg>
    </button>
  );
}

/** La nieve en sí. Va una sola vez, en `App.tsx`. */
export default function Nieve() {
  const on = useNieve();
  return on ? <Copos /> : null;
}

// ---------------------------------------------------------------------------
// El dibujo

interface Copo {
  x: number;
  y: number;
  r: number;
  v: number;
  a: number;
  fase: number;
}

/** Una miga de nieve que se cae del borde de una caja. */
interface Miga {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
}

/** La nieve juntada arriba de una caja: una columna cada `COL` px. */
interface Capa {
  alto: Float32Array;
  ancho: number;
  /** Cuánto se mete la nieve desde cada punta, por las esquinas redondeadas. */
  izq: number;
  der: number;
}

const COL = 5;
const MAX = 12; // px de nieve como mucho
const RESCAN_MS = 3000;
const MAX_CAJAS = 160;

/** Lo que nunca junta nieve: la barra de arriba, sus menús, el recap y los fondos decorativos. */
const FUERA = ".top, .subnav-wrap, .top-menu, .dl-yr, [aria-hidden='true'], .grain, .dl-fondo, .dl-horizonte";

const alfa = (c: string) => {
  const m = c.match(/rgba?\(([^)]+)\)/);
  if (!m) return c === "transparent" ? 0 : 1;
  const p = m[1].split(/[ ,/]+/).filter(Boolean);
  return p.length >= 4 ? parseFloat(p[3]) : 1;
};

/** Una caja con nieve, y lo que le tapa una punta del borde de arriba (la letra S/A/B de la tier list, por ejemplo). */
interface Caja {
  el: HTMLElement;
  tapan: HTMLElement[];
  /** Si la caja está adentro de algo fijo o `sticky`, ese algo: la nieve va en una capa adentro suyo. */
  ancla: HTMLElement | null;
}

/**
 * Las cajas donde se junta nieve: las grandes, con fondo o borde visible, y
 * sólo las de afuera (la caja padre, no cada tarjeta adentro). De toda la
 * página, así al bajar ya están (no más de `MAX_CAJAS`).
 */
function buscarCajas(): Caja[] {
  const vw = window.innerWidth;
  const out: HTMLElement[] = [];
  const anclas = new Map<HTMLElement, HTMLElement | null>();
  // El contenido de la página: todo lo de `.app` menos la barra, el menú de juegos y el recap.
  const raiz = document.querySelector(".app") ?? document.body;
  const todos = raiz.querySelectorAll<HTMLElement>("div, section, article, aside, header, li, form, table");
  for (const el of todos) {
    if (out.length >= MAX_CAJAS) break;
    if (out.some((p) => p.contains(el))) continue;
    if (el.closest(FUERA)) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 180 || r.height < 56 || r.width > vw * 0.98) continue;
    const cs = getComputedStyle(el);
    if (cs.position === "fixed" || cs.position === "sticky" || cs.visibility === "hidden") continue;
    const fondo =
      cs.backgroundImage !== "none" ||
      alfa(cs.backgroundColor) > 0.3 ||
      (parseFloat(cs.borderTopWidth) > 0 && alfa(cs.borderTopColor) > 0.25) ||
      cs.boxShadow !== "none";
    if (!fondo) continue;
    const ancla = anclaDe(el, raiz);
    if (ancla === "no") continue;
    anclas.set(el, ancla);
    out.push(el);
  }
  return out.map((el) => ({ el, tapan: tapadores(el), ancla: anclas.get(el) ?? null }));
}

/**
 * ¿Con qué se mueve la caja? Casi siempre con la página (`null`). Si está
 * adentro de algo fijo o pegajoso (`sticky`, como la columna de la derecha de
 * la tier list), con eso: su nieve va en una capa adentro de ese elemento, así
 * se mueven juntos. Si está adentro de algo con scroll propio, `"no"`: ahí la
 * nieve se despegaría o quedaría recortada, y esas cajas no juntan nieve.
 */
function anclaDe(el: HTMLElement, raiz: Element): HTMLElement | null | "no" {
  for (let p = el.parentElement; p && p !== raiz && p !== document.body; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (/(auto|scroll)/.test(cs.overflowY + cs.overflowX) && (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1)) return "no";
    if (cs.position === "fixed" || cs.position === "sticky") return p;
  }
  return null;
}

/**
 * Lo que sobresale por encima del borde de arriba de la caja: un hijo suyo (la
 * letra S/A/B de la tier list es hija de la fila) o un hermano, con fondo, que
 * empieza más arriba y cruza el borde. Ahí la nieve se corta, sin caerse.
 */
function tapadores(el: HTMLElement): HTMLElement[] {
  const r = el.getBoundingClientRect();
  const out: HTMLElement[] = [];
  for (const padre of [el, el.parentElement, el.parentElement?.parentElement]) {
    if (!padre) continue;
    for (const h of padre.querySelectorAll<HTMLElement>(":scope > *, :scope > * > *")) {
      if (h === el || h.contains(el) || out.includes(h)) continue;
      const q = h.getBoundingClientRect();
      if (q.top >= r.top - 2 || q.bottom <= r.top || q.right <= r.left || q.left >= r.right) continue;
      const cs = getComputedStyle(h);
      if (cs.backgroundImage === "none" && alfa(cs.backgroundColor) <= 0.3) continue;
      out.push(h);
    }
  }
  return out;
}

function Copos() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let copos: Copo[] = [];
    const migas: Miga[] = [];
    const capas = new WeakMap<HTMLElement, Capa>();
    let cajas: Caja[] = [];
    let ultimoScan = -Infinity;

    // **La nieve juntada va pegada a la página** (2026-12-11). Antes se dibujaba en el canvas fijo, y al scrollear la
    // página se mueve al toque (la mueve el compositor) pero el canvas recién en el cuadro siguiente: en una PC lenta
    // la nieve quedaba donde estaban las cajas y cruzaba las tarjetas. Ahora cada montoncito es un canvas chico dentro
    // de una capa `position: absolute` colgada de `body`, así el navegador lo mueve junto con la página aunque el JS
    // llegue tarde. No se mete nada adentro de las cajas del sitio (varias recortan lo que sobresale, y React las
    // redibuja). Los copos y las migas siguen en el canvas fijo: caen sueltos, no tienen que coincidir con nada.
    // Las cajas dentro de algo `sticky` o fijo llevan su capa adentro de ese elemento (ver `anclaDe`): un nodo de más
    // al final, sin estilo propio en el flujo (`position: absolute`, tamaño cero), que React no conoce ni toca.
    const nuevaCapa = (donde: HTMLElement) => {
      const d = document.createElement("div");
      d.className = "nieve-pilas";
      d.setAttribute("aria-hidden", "true");
      donde.appendChild(d);
      return d;
    };
    const capa = nuevaCapa(document.body);
    const capasDe = new Map<HTMLElement, HTMLDivElement>();
    const capaPara = (ancla: HTMLElement | null) => {
      if (!ancla) return capa;
      let d = capasDe.get(ancla);
      if (!d || !d.isConnected) {
        d = nuevaCapa(ancla);
        capasDe.set(ancla, d);
      }
      return d;
    };
    const pilas = new Map<HTMLElement, { cv: HTMLCanvasElement; g: CanvasRenderingContext2D; ancho: number; x: number; y: number; en: HTMLDivElement }>();
    const ALTO = MAX + 3; // alto del canvas de cada montoncito

    const nuevo = (arriba: boolean): Copo => ({
      x: Math.random() * w,
      y: arriba ? -10 : Math.random() * h,
      r: 0.8 + Math.random() * 2.4,
      v: 18 + Math.random() * 42, // px por segundo
      a: 0.35 + Math.random() * 0.55,
      fase: Math.random() * Math.PI * 2,
    });
    const medir = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Pocos copos: es decoración, no tiene que distraer de los datos.
      const cuantos = Math.round(Math.min(110, (w * h) / 16000));
      copos = copos.slice(0, cuantos);
      while (copos.length < cuantos) copos.push(nuevo(false));
      for (const p of pilas.values()) p.ancho = -1; // se rehacen con el dpr nuevo
      ultimoScan = -Infinity;
    };
    medir();
    window.addEventListener("resize", medir);
    // Al bajar puede aparecer contenido nuevo (listas que se dibujan de a tandas): se busca de nuevo al frenar.
    let espera = 0;
    const alScroll = () => {
      clearTimeout(espera);
      espera = window.setTimeout(() => (ultimoScan = -Infinity), 200);
    };
    window.addEventListener("scroll", alScroll, { passive: true });
    // Y cuando la página cambia (llegan los datos, se cambia de pestaña), al ratito.
    const cambios = new MutationObserver(alScroll);
    cambios.observe(document.querySelector(".app") ?? document.body, { childList: true, subtree: true });

    const capaDe = (el: HTMLElement, ancho: number): Capa => {
      let c = capas.get(el);
      if (!c || Math.abs(c.ancho - ancho) > COL) {
        const cs = getComputedStyle(el);
        const n = Math.max(2, Math.round(ancho / COL));
        const alto = new Float32Array(n);
        // Arranca con una capa finita, despareja: ya nevó un rato.
        for (let i = 0; i < n; i++) alto[i] = 3 + Math.random() * 2.5;
        c = { alto, ancho, izq: parseFloat(cs.borderTopLeftRadius) * 0.6 || 0, der: parseFloat(cs.borderTopRightRadius) * 0.6 || 0 };
        capas.set(el, c);
      }
      return c;
    };

    /** El canvas del montoncito de una caja, creado la primera vez. */
    const pilaDe = (el: HTMLElement, en: HTMLDivElement) => {
      let p = pilas.get(el);
      if (p && p.en !== en) {
        p.cv.remove();
        p = undefined;
      }
      if (!p) {
        const cv: HTMLCanvasElement & { caja?: HTMLElement } = document.createElement("canvas");
        cv.caja = el; // para las pruebas: qué caja tapa cada montoncito
        en.appendChild(cv);
        p = { cv, g: cv.getContext("2d")!, ancho: -1, x: NaN, y: NaN, en };
        pilas.set(el, p);
      }
      return p;
    };

    let raf = 0;
    let antes = performance.now();
    const cuadro = (ahora: number) => {
      // Tope al paso: al volver a la pestaña no tienen que pegar un salto.
      const dt = Math.min(0.05, (ahora - antes) / 1000);
      antes = ahora;

      if (ahora - ultimoScan > RESCAN_MS) {
        cajas = buscarCajas();
        ultimoScan = ahora;
        // Las cajas que ya no están se llevan su montoncito.
        const siguen = new Set(cajas.map((c) => c.el));
        for (const [el, p] of pilas) {
          if (!siguen.has(el)) {
            p.cv.remove();
            pilas.delete(el);
          }
        }
        const anclas = new Set(cajas.map((c) => c.ancla));
        for (const [a, d] of capasDe) {
          if (!anclas.has(a) || !a.isConnected) {
            d.remove();
            capasDe.delete(a);
          }
        }
      }
      // Dónde está cada capa en la pantalla: las posiciones de los montoncitos van relativas a su capa, y esa resta no
      // cambia al scrollear (por eso quedan quietos sobre las cajas aunque este cuadro llegue tarde).
      const origenes = new Map<HTMLDivElement, DOMRect>();
      const origenDe = (d: HTMLDivElement) => {
        let o = origenes.get(d);
        if (!o) origenes.set(d, (o = d.getBoundingClientRect()));
        return o;
      };
      // Las cajas cerca de la vista (un poco más arriba y más abajo, así al scrollear rápido ya tienen nieve).
      const vistas: { el: HTMLElement; en: HTMLDivElement; x0: number; x1: number; top: number; c: Capa; cortaIzq: boolean; cortaDer: boolean }[] = [];
      // Con una ventana abierta encima (el recap, por ejemplo) las cajas de abajo no se ven: no se les junta nieve.
      const tapado = !!document.querySelector("[aria-modal='true']");
      capa.style.display = tapado ? "none" : "";
      for (const d of capasDe.values()) d.style.display = tapado ? "none" : "";
      for (const { el, tapan, ancla } of tapado ? [] : cajas) {
        if (!el.isConnected) continue;
        const r = el.getBoundingClientRect();
        if (r.bottom < -h * 0.5 || r.top > h * 1.5 || r.right < 0 || r.left > w || r.height === 0) continue;
        let x0 = r.left;
        let x1 = r.right;
        let cortaIzq = false;
        let cortaDer = false;
        for (const t of tapan) {
          const q = t.getBoundingClientRect();
          if (q.top >= r.top || q.bottom <= r.top) continue;
          if (q.left <= x0 + 2 && q.right > x0) {
            x0 = q.right;
            cortaIzq = true;
          } else if (q.right >= x1 - 2 && q.left < x1) {
            x1 = q.left;
            cortaDer = true;
          }
        }
        if (x1 - x0 < 40) continue;
        // La capa es de la parte libre del borde: si el corte cambia, se rehace sola (`capaDe` mira el ancho).
        const c = capaDe(el, x1 - x0);
        const en = capaPara(ancla);
        origenDe(en);
        vistas.push({ el, en, x0: x0 + (cortaIzq ? 0 : c.izq), x1: x1 - (cortaDer ? 0 : c.der), top: r.top, c, cortaIzq, cortaDer });
      }
      const altoEn = (v: (typeof vistas)[number], x: number) => {
        const i = Math.floor(((x - v.x0) / (v.x1 - v.x0)) * v.c.alto.length);
        return i >= 0 && i < v.c.alto.length ? i : -1;
      };

      const viento = Math.sin(ahora / 4000) * 12;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = "#fff";

      // Copos
      for (const c of copos) {
        const y0 = c.y;
        c.y += c.v * dt;
        c.x += (viento + Math.sin(ahora / 1200 + c.fase) * 10) * dt * (c.r / 2);
        // ¿Cae sobre una caja? Tres de cada cuatro se quedan; el resto sigue de largo, para que no deje de nevar abajo.
        for (const v of vistas) {
          if (c.x < v.x0 || c.x > v.x1) continue;
          const i = altoEn(v, c.x);
          if (i < 0) continue;
          const sup = v.top - v.c.alto[i];
          if (y0 <= sup && c.y > sup) {
            if (c.fase > Math.PI * 0.5) {
              v.c.alto[i] = Math.min(MAX, v.c.alto[i] + c.r * 0.8);
              Object.assign(c, nuevo(true));
            }
            break;
          }
        }
        if (c.y > h + 5) Object.assign(c, nuevo(true));
        if (c.x > w + 5) c.x = -5;
        else if (c.x < -5) c.x = w + 5;
        ctx.globalAlpha = c.a;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Nieve juntada: se acomoda (no hay torres), se corre hacia las puntas y de ahí se cae.
      const enUso = new Set<HTMLElement>();
      for (const v of vistas) {
        const a = v.c.alto;
        const n = a.length;
        for (let i = 0; i < n - 1; i++) {
          const d = a[i] - a[i + 1];
          if (Math.abs(d) > 2.2) {
            const m = d * 0.25;
            a[i] -= m;
            a[i + 1] += m;
          }
        }
        // Una columna al azar que está llena se corre un poco hacia la punta más cercana.
        const k = Math.floor(Math.random() * n);
        if (a[k] > MAX * 0.8) {
          const j = k < n / 2 ? k - 1 : k + 1;
          if (j >= 0 && j < n) {
            a[k] -= 0.6;
            a[j] += 0.6;
          }
        }
        // Las puntas, cuando juntan, cada tanto se desmoronan.
        for (const [p, dir, cortada] of [
          [0, -1, v.cortaIzq],
          [n - 1, 1, v.cortaDer],
        ] as const) {
          // Contra lo que la tapa, la nieve se corta en seco: no se cae.
          if (cortada) {
            a[p] = Math.min(a[p], MAX * 0.7);
            continue;
          }
          if (a[p] > 3.5 && Math.random() < dt * 0.35) {
            const sale = Math.min(a[p] - 1, 1.5 + Math.random() * 2);
            a[p] -= sale;
            const x = dir < 0 ? v.x0 : v.x1;
            for (let q = 0; q < 3 + Math.round(sale * 2); q++) {
              migas.push({
                x: x + dir * Math.random() * 3,
                y: v.top - Math.random() * sale,
                vx: dir * (10 + Math.random() * 30),
                vy: -Math.random() * 15,
                r: 0.8 + Math.random() * 1.4,
              });
            }
          }
        }

        // El dibujo, en su canvas chico: una loma suave sobre el borde, que se afina en las puntas.
        const pila = pilaDe(v.el, v.en);
        const origen = origenDe(v.en);
        enUso.add(v.el);
        const ancho = v.x1 - v.x0;
        if (Math.abs(pila.ancho - ancho) > 0.5) {
          pila.ancho = ancho;
          pila.cv.width = Math.ceil(ancho * dpr);
          pila.cv.height = Math.ceil(ALTO * dpr);
          pila.cv.style.width = `${ancho}px`;
          pila.cv.style.height = `${ALTO}px`;
          pila.g.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        const x = Math.round((v.x0 - origen.left) * dpr) / dpr;
        const y = Math.round((v.top - ALTO + 1 - origen.top) * dpr) / dpr;
        if (x !== pila.x || y !== pila.y) {
          pila.x = x;
          pila.y = y;
          pila.cv.style.transform = `translate(${x}px, ${y}px)`;
        }
        pila.cv.style.display = "";
        const g = pila.g;
        const base = ALTO - 1; // el borde de arriba de la caja, dentro del canvas chico
        g.clearRect(0, 0, ancho, ALTO);
        g.globalAlpha = 0.95;
        g.fillStyle = "#f3f7ff";
        g.beginPath();
        g.moveTo(0, base + 1);
        const paso = ancho / n;
        for (let i = 0; i < n; i++) {
          const afinar = Math.min(1, v.cortaIzq ? 1 : (i + 0.5) / 2.5, v.cortaDer ? 1 : (n - i - 0.5) / 2.5);
          g.lineTo((i + 0.5) * paso, base - a[i] * afinar);
        }
        g.lineTo(ancho, base + 1);
        g.closePath();
        g.fill();
      }
      // Los montoncitos de cajas lejos de la vista (o tapadas) se esconden.
      for (const [el, p] of pilas) {
        if (!enUso.has(el) && p.cv.style.display !== "none") p.cv.style.display = "none";
      }

      // Migas que se caen por los costados.
      ctx.fillStyle = "#fff";
      for (let i = migas.length - 1; i >= 0; i--) {
        const m = migas[i];
        m.vy += 420 * dt;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        if (m.y > h + 10 || migas.length > 400) {
          migas.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(cuadro);
    };
    raf = requestAnimationFrame(cuadro);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", medir);
      window.removeEventListener("scroll", alScroll);
      cambios.disconnect();
      clearTimeout(espera);
      capa.remove();
      for (const d of capasDe.values()) d.remove();
    };
  }, []);

  return <canvas ref={ref} className="nieve" aria-hidden="true" />;
}
