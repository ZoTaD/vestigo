/**
 * La tarjeta de la nota para compartir (2026-12-13): 1200×630, como la de
 * Impacto (`deadlockImpactCard.ts`), pero con la letra y de qué está hecha.
 * Se dibuja en un `<canvas>` del navegador; no pasa por ningún servidor.
 */

export interface GradeCardData {
  hero: string;
  heroImg: string | null;
  player: string;
  letter: string;
  /** 0 a 8, para el color de la placa. */
  index: number;
  kda: string;
  result: string;
  won: boolean;
  /** Las dos o tres frases del porqué. */
  why: string[];
  /** "Mejor que el 97 % de la semana en Fantasma+", o null si la partida no entra. */
  standing: string | null;
  title: string;
  footer: string;
}

const W = 1200;
const H = 630;
const INK = "#14110d";
const PAPER = "#f7e9d5";
const ACCENT = "#f59a6c";

const PLATES: [string, string][] = [
  ["#d3a077", "#9c6b40"], // bronce
  ["#dfe3e6", "#a9b0b6"], // plata
  ["#f8c08f", "#dd6638"], // oro (el naranja del sitio)
];

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = () => resolve(im);
    im.onerror = () => resolve(null);
    im.src = src;
  });
}

export function fit(g: CanvasRenderingContext2D, s: string, max: number): string {
  if (g.measureText(s).width <= max) return s;
  let t = s;
  while (t.length > 1 && g.measureText(t + "…").width > max) t = t.slice(0, -1);
  return t + "…";
}

/** Parte un texto en renglones de hasta `max` píxeles; el último se corta con "…". */
export function wrap(g: CanvasRenderingContext2D, s: string, max: number, lines: number): string[] {
  const out: string[] = [];
  let cur = "";
  const words = s.split(" ");
  for (let i = 0; i < words.length; i++) {
    const next = cur ? `${cur} ${words[i]}` : words[i];
    if (g.measureText(next).width <= max || !cur) {
      cur = next;
      continue;
    }
    out.push(cur);
    cur = words[i];
    if (out.length === lines - 1) {
      cur = words.slice(i).join(" ");
      break;
    }
  }
  if (cur) out.push(fit(g, cur, max));
  return out;
}

export async function drawGradeCard(d: GradeCardData): Promise<HTMLCanvasElement> {
  if (document.fonts?.ready) await document.fonts.ready;
  const css = getComputedStyle(document.documentElement);
  const display = css.getPropertyValue("--font-display").trim() || "Impact, sans-serif";
  const body = css.getPropertyValue("--font-body").trim() || "sans-serif";
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;

  g.fillStyle = INK;
  g.fillRect(0, 0, W, H);
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "rgba(221,102,56,0.14)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  const img = d.heroImg ? await loadImage(d.heroImg) : null;
  let x0 = 72;
  if (img) {
    const h = 518;
    const w = (img.naturalWidth / img.naturalHeight) * h;
    g.save();
    g.beginPath();
    if (g.roundRect) g.roundRect(56, 56, w, h, 14);
    else g.rect(56, 56, w, h);
    g.clip();
    g.drawImage(img, 56, 56, w, h);
    g.restore();
    x0 = 56 + w + 48;
  }
  const wText = W - x0 - 56;

  // Tira de papel con el título.
  g.save();
  g.translate(x0, 70);
  g.rotate(-0.02);
  g.font = `800 26px ${display}`;
  const tw = g.measureText(d.title.toUpperCase()).width;
  g.fillStyle = PAPER;
  g.fillRect(0, 0, tw + 28, 42);
  g.fillStyle = INK;
  g.textBaseline = "middle";
  g.fillText(d.title.toUpperCase(), 14, 22);
  g.restore();
  g.textBaseline = "alphabetic";

  // La placa con la letra, a la derecha del nombre del héroe.
  const plate = 150;
  const px = W - 56 - plate;
  const py = 132;
  const [hi, lo] = PLATES[d.index >= 6 ? 2 : d.index >= 3 ? 1 : 0];
  const pg = g.createLinearGradient(0, py, 0, py + plate);
  pg.addColorStop(0, hi);
  pg.addColorStop(1, lo);
  g.fillStyle = pg;
  g.beginPath();
  if (g.roundRect) g.roundRect(px, py, plate, plate, 14);
  else g.rect(px, py, plate, plate);
  g.fill();
  g.fillStyle = "#17120a";
  g.font = `800 92px ${display}`;
  g.textAlign = "center";
  g.fillText(d.letter, px + plate / 2, py + plate / 2 + 33);
  g.textAlign = "left";

  const wName = px - x0 - 24;
  g.fillStyle = PAPER;
  g.font = `800 64px ${display}`;
  g.fillText(fit(g, d.hero.toUpperCase(), wName), x0, 186);
  g.font = `700 30px ${body}`;
  g.fillText(fit(g, d.player, wName), x0, 230);
  g.font = `600 26px ${body}`;
  g.fillStyle = "rgba(247,233,213,0.72)";
  g.fillText(fit(g, `${d.kda} · ${d.result}`, wName), x0, 270);

  // El porqué: cada frase en hasta dos renglones.
  let y = 340;
  g.font = `600 27px ${body}`;
  for (const line of d.why.slice(0, 3)) {
    g.fillStyle = ACCENT;
    g.fillRect(x0, y - 18, 10, 10);
    g.fillStyle = PAPER;
    for (const r of wrap(g, line, wText - 28, 2)) {
      g.fillText(r, x0 + 26, y);
      y += 36;
    }
    y += 12;
  }

  if (d.standing) {
    g.font = `700 26px ${body}`;
    g.fillStyle = "#97da79";
    const rs = wrap(g, d.standing, wText, 2);
    rs.forEach((r, i) => g.fillText(r, x0, H - 70 - (rs.length - 1 - i) * 34));
  }

  g.font = `700 22px ${display}`;
  g.fillStyle = ACCENT;
  const fw = g.measureText(d.footer).width;
  g.fillText(d.footer, W - 56 - fw, H - 28);
  return cv;
}
