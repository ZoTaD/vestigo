import { afterEach, describe, it, expect, vi } from "vitest";
import { isEtagChange, retryingOnRewrite } from "../src/snapshot";

/** El mensaje real de DuckDB del 2026-12-25, cuando la compactación borró la base que se estaba leyendo. */
const BORRADO = new Error(
  "IO Error: Object at location v2/tables/match_player/g3/base/part-20/20261214T015100Z-59b93ffdef8f-1.vortex not found: " +
    "Error performing HEAD https://data.deadlock-api.com/v2/tables/match_player/g3/base/part-20/x.vortex - Server returned non-2xx status code: 404 Not Found"
);

describe("el lake cambia debajo de una consulta", () => {
  afterEach(() => vi.useRealTimers());

  it("reintenta cuando la compactación borró un archivo del manifiesto que se leía", async () => {
    vi.useFakeTimers();
    let n = 0;
    const p = retryingOnRewrite(async () => {
      if (++n === 1) throw BORRADO;
      return "listo";
    });
    await vi.runAllTimersAsync();
    expect(await p).toBe("listo");
    expect(n).toBe(2);
  });

  it("no confunde otros errores con una reescritura", () => {
    expect(isEtagChange(BORRADO)).toBe(true);
    expect(isEtagChange(new Error("Binder Error: Referenced column not found"))).toBe(false);
    expect(isEtagChange(new Error("Generic HTTP error: after 10 retries"))).toBe(false);
  });
});
