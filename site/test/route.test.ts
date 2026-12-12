import { describe, it, expect } from "vitest";
import { navigationPath, parseRoute, routePath, routeUrl, slugify, type Route } from "../src/route";

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("Basic Magazine")).toBe("basic-magazine");
    expect(slugify("Gargoyle Stoneplate")).toBe("gargoyle-stoneplate");
  });

  it("drops apostrophes instead of turning them into hyphens", () => {
    expect(slugify("Guinsoo's Rageblade")).toBe("guinsoos-rageblade");
    expect(slugify("Warmog's Armor")).toBe("warmogs-armor");
  });

  it("strips accents, so one name never becomes two pages", () => {
    expect(slugify("Gólem")).toBe("golem");
    expect(slugify("Bardo")).toBe(slugify("Bardo"));
    expect(slugify("Aurelion Sol")).toBe("aurelion-sol");
  });

  it("collapses the punctuation in names that carry it", () => {
    expect(slugify("Nunu & Willump")).toBe("nunu-willump");
    expect(slugify("N.O.V.A.")).toBe("nova");
  });
});

describe("parseRoute", () => {
  it("reads the language from the front of the path", () => {
    expect(parseRoute("/es/deadlock/items").lang).toBe("es");
    expect(parseRoute("/en/deadlock/items").lang).toBe("en");
  });

  it("defaults to English, the site's default language", () => {
    expect(parseRoute("/").lang).toBe("en");
    expect(parseRoute("").lang).toBe("en");
  });

  it("reads views and sections", () => {
    expect(parseRoute("/en")).toEqual({ lang: "en", view: "home", dlSection: "meta" });
    expect(parseRoute("/es/deadlock")).toMatchObject({ lang: "es", view: "deadlock" });
    expect(parseRoute("/en/privacy")).toMatchObject({ view: "privacy" });
  });

  /**
   * Las pestañas de Deadlock. El meta se queda con `/deadlock` a secas: es la
   * URL que ya está indexada, y agregarle `/meta` partiría el posicionamiento
   * entre dos direcciones de la misma página.
   */
  it("lee las pestañas de Deadlock", () => {
    expect(parseRoute("/es/deadlock")).toMatchObject({ view: "deadlock", dlSection: "meta" });
    expect(parseRoute("/es/deadlock/items")).toMatchObject({
      view: "deadlock",
      dlSection: "items",
    });
    expect(parseRoute("/es/deadlock/patches")).toMatchObject({
      view: "deadlock",
      dlSection: "patches",
    });
  });

  it("una pestaña de Deadlock que no existe cae en el meta, no en una página en blanco", () => {
    expect(parseRoute("/en/deadlock/nada")).toMatchObject({ view: "deadlock", dlSection: "meta" });
  });

  it("shows the site rather than nothing when the path is nonsense", () => {
    expect(parseRoute("/en/wat")).toMatchObject({ view: "home" });
    expect(parseRoute("/zz/deadlock")).toMatchObject({ lang: "en", view: "home" });
  });
});

/** Path of Exile 2, Diablo II y Warframe salieron el 2026-12-11: lo mismo que TFT (abajo). */
it("las direcciones de PoE2, Diablo II y Warframe caen en la portada de su idioma", () => {
  for (const p of ["poe2", "poe2/encyclopedia/gems/comet", "d2r/unicos/la-rechinante", "warframe/arsenal/excalibur"]) {
    expect(parseRoute(`/en/${p}`)).toMatchObject({ lang: "en", view: "home" });
    expect(parseRoute(`/es/${p}`)).toMatchObject({ lang: "es", view: "home" });
  }
});

/**
 * TFT salió del sitio el 2026-09-15 (ver `route.ts`). Sus direcciones estaban
 * indexadas y compartidas, así que siguen llegando; en producción las contesta
 * `netlify.toml` con 301, y en el navegador —un link viejo dentro de la app, o
 * un `vite preview`— tienen que caer en la portada del idioma que nombran, no
 * en la vista de TFT ni en una página vacía.
 */
describe("las direcciones de TFT ya no llevan a TFT", () => {
  it("caen en la portada, con el idioma de la URL", () => {
    expect(parseRoute("/en/tft/units/jinx")).toMatchObject({ lang: "en", view: "home" });
    expect(parseRoute("/es/tft/meta")).toMatchObject({ lang: "es", view: "home" });
    expect(parseRoute("/es/tft/meta/platinum-gold/sorcerer-zoe")).toMatchObject({
      lang: "es",
      view: "home",
    });
  });

  it("también las de antes de que el idioma fuera parte de la URL", () => {
    expect(parseRoute("/tft/items")).toMatchObject({ lang: "en", view: "home" });
    expect(parseRoute("/tft")).toMatchObject({ lang: "en", view: "home" });
  });

  it("no dejan un detalle ni una banda colgando en la ruta", () => {
    const r = parseRoute("/en/tft/meta/apex");
    expect(r.detail).toBeUndefined();
    expect(r.band).toBeUndefined();
    expect(routePath(r)).toBe("/en");
  });
});

describe("routePath", () => {
  const cases: [Route, string][] = [
    [{ lang: "en", view: "home", dlSection: "meta" }, "/en"],
    [{ lang: "es", view: "home", dlSection: "meta" }, "/es"],
    [{ lang: "en", view: "deadlock", dlSection: "meta" }, "/en/deadlock/tier-list"],
    [
      { lang: "en", view: "deadlock", dlSection: "items" },
      "/en/deadlock/items",
    ],
    [
      { lang: "es", view: "deadlock", dlSection: "items" },
      "/es/deadlock/items",
    ],
    [
      { lang: "en", view: "deadlock", dlSection: "patches" },
      "/en/deadlock/patches",
    ],
    [{ lang: "en", view: "terms", dlSection: "meta" }, "/en/terms"],
    [{ lang: "en", view: "privacy", dlSection: "meta" }, "/en/privacy"],
  ];

  it.each(cases)("builds %o", (route, expected) => {
    expect(routePath(route)).toBe(expected);
  });

  it("round-trips through parseRoute", () => {
    for (const [route] of cases) {
      expect(parseRoute(routePath(route))).toMatchObject({
        lang: route.lang,
        view: route.view,
      });
    }
  });
});

describe("routeUrl", () => {
  it("builds the absolute URL canonical and hreflang need", () => {
    expect(routeUrl({ lang: "es", view: "deadlock", dlSection: "items" })).toBe(
      "https://vestigo.gg/es/deadlock/items"
    );
  });
});

describe("las páginas de héroe e ítem de Deadlock", () => {
  it("una URL bajo /deadlock sin sección conocida es un héroe", () => {
    const r = parseRoute("/en/deadlock/infernus");
    expect(r).toMatchObject({ view: "deadlock", dlSection: "meta", detail: "infernus" });
    expect(routePath(r)).toBe("/en/deadlock/infernus");
  });

  it("sin héroe, la tier list es /deadlock/tier-list (y /deadlock a secas, la de antes del 30/9, sigue abriéndola)", () => {
    for (const path of ["/en/deadlock/tier-list", "/en/deadlock"]) {
      const r = parseRoute(path);
      expect(r, path).toMatchObject({ view: "deadlock", dlSection: "meta" });
      expect(r.detail).toBeUndefined();
      expect(routePath(r)).toBe("/en/deadlock/tier-list");
    }
    expect(routePath(parseRoute("/es/deadlock"))).toBe("/es/deadlock/tier-list");
    // La build de un héroe no se muda: sigue en /deadlock/<héroe>.
    expect(routePath(parseRoute("/en/deadlock/tier-list/infernus"))).toBe("/en/deadlock/infernus");
  });

  it("un ítem va bajo /deadlock/items/<slug>", () => {
    const r = parseRoute("/en/deadlock/items/basic-magazine");
    expect(r).toMatchObject({ view: "deadlock", dlSection: "items", detail: "basic-magazine" });
    expect(routePath(r)).toBe("/en/deadlock/items/basic-magazine");
  });

  it("sin ítem, /deadlock/items sigue sirviendo la lista sola", () => {
    expect(routePath(parseRoute("/en/deadlock/items"))).toBe("/en/deadlock/items");
  });

  it("ranks no tiene detalle, aunque la URL traiga un segmento de más", () => {
    expect(routePath(parseRoute("/en/deadlock/ranks/algo"))).toBe("/en/deadlock/ranks");
  });

  it("patches lleva la fecha de una edición de Vestigo News", () => {
    const r = parseRoute("/es/deadlock/patches/2026-09-16");
    expect(r).toMatchObject({ view: "deadlock", dlSection: "patches", detail: "2026-09-16" });
    expect(routePath(r)).toBe("/es/deadlock/patches/2026-09-16");
    expect(routePath(parseRoute("/en/deadlock/patches"))).toBe("/en/deadlock/patches");
  });

  it("existe en español también", () => {
    expect(routePath(parseRoute("/es/deadlock/infernus"))).toBe("/es/deadlock/infernus");
    expect(routePath(parseRoute("/es/deadlock/items/basic-magazine"))).toBe(
      "/es/deadlock/items/basic-magazine"
    );
  });
});

/**
 * La dirección que escribe la barra al navegar (2026-09-29): el selector de idioma lleva a la misma página en el otro
 * idioma y tiene que llevarse lo que la página guarda en la query (la semilla del mapa de Valheim, el personaje del
 * planificador de Zomboid). Cualquier otra navegación empieza limpia.
 */
describe("navigationPath: la dirección al navegar", () => {
  const at = { search: "?b=abc&d=2", hash: "#rasgos" };

  it("la misma página en el otro idioma se lleva la query y el hash", () => {
    const planner = parseRoute("/es/project-zomboid/personaje");
    expect(navigationPath(planner, { ...planner, lang: "en" }, at)).toBe("/en/project-zomboid/planner?b=abc&d=2#rasgos");
    expect(navigationPath({ ...planner, lang: "en" }, planner, at)).toBe("/es/project-zomboid/personaje?b=abc&d=2#rasgos");
  });

  it("vale para cualquier juego y con detalle: la ficha de un objeto, el planificador, el mapa de Valheim", () => {
    for (const path of ["/es/project-zomboid/objetos/crowbar", "/es/project-zomboid/personaje", "/es/valheim/map", "/es/deadlock/items/basic-magazine", "/es"]) {
      const from = parseRoute(path);
      expect(navigationPath(from, { ...from, lang: "en" }, at), path).toBe(routePath({ ...from, lang: "en" }) + at.search + at.hash);
    }
  });

  it("sin query ni hash es la ruta a secas", () => {
    const from = parseRoute("/es/project-zomboid/personaje");
    expect(navigationPath(from, { ...from, lang: "en" }, { search: "", hash: "" })).toBe("/en/project-zomboid/planner");
  });

  it("otra página empieza limpia, aunque cambie también el idioma", () => {
    const from = parseRoute("/es/project-zomboid/personaje");
    expect(navigationPath(from, parseRoute("/es/project-zomboid/fabricacion"), at)).toBe("/es/project-zomboid/fabricacion");
    expect(navigationPath(from, parseRoute("/en/project-zomboid/crafting"), at)).toBe("/en/project-zomboid/crafting");
    expect(navigationPath(from, parseRoute("/es/project-zomboid/objetos/base-axe"), at)).toBe("/es/project-zomboid/objetos/base-axe");
    expect(navigationPath(parseRoute("/es/project-zomboid/objetos/base-axe"), parseRoute("/es/project-zomboid/objetos/base-saw"), at)).toBe("/es/project-zomboid/objetos/base-saw");
    expect(navigationPath(from, parseRoute("/es/deadlock"), at)).toBe("/es/deadlock/tier-list");
  });

  it("quedarse en el mismo idioma no es un cambio de idioma: no arrastra nada", () => {
    const from = parseRoute("/es/project-zomboid/personaje");
    expect(navigationPath(from, from, at)).toBe("/es/project-zomboid/personaje");
  });
});

describe("Deadlock: récords en Héroes (2026-11-18)", () => {
  it("lee el mundo y el de un héroe como sub-pestaña de Héroes", () => {
    expect(parseRoute("/es/deadlock/heroes/records")).toMatchObject({ view: "deadlock", dlSection: "heroes", detail: "records" });
    expect(parseRoute("/en/deadlock/heroes/records/abrams")).toMatchObject({ dlSection: "heroes", detail: "records/abrams" });
  });

  it("la ficha de un héroe sigue siendo un solo segmento", () => {
    expect(parseRoute("/en/deadlock/heroes/abrams")).toMatchObject({ dlSection: "heroes", detail: "abrams" });
    expect(parseRoute("/en/deadlock/heroes/abrams/extra").detail).toBe("abrams");
  });

  it("escribe y vuelve a leer la misma dirección", () => {
    const r = parseRoute("/en/deadlock/heroes/records/abrams");
    expect(routePath(r)).toBe("/en/deadlock/heroes/records/abrams");
  });
});

describe("Deadlock: dúos de línea en Héroes (2026-11-25)", () => {
  it("lee todos y los de un héroe como sub-pestaña de Héroes", () => {
    expect(parseRoute("/es/deadlock/heroes/duos")).toMatchObject({ view: "deadlock", dlSection: "heroes", detail: "duos" });
    expect(parseRoute("/en/deadlock/heroes/duos/graves")).toMatchObject({ dlSection: "heroes", detail: "duos/graves" });
  });

  it("escribe y vuelve a leer la misma dirección", () => {
    expect(routePath(parseRoute("/en/deadlock/heroes/duos/graves"))).toBe("/en/deadlock/heroes/duos/graves");
  });
});
