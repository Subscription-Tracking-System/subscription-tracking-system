import { describe, expect, it } from "vitest";
import en from "./en.json";
import tr from "./tr.json";

describe("translation files", () => {
  it("TR and EN define exactly the same keys", () => {
    expect(Object.keys(tr).sort()).toEqual(Object.keys(en).sort());
  });
  it("no empty strings and identical {placeholders}", () => {
    const ph = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const k of Object.keys(en) as (keyof typeof en)[]) {
      expect(en[k].trim(), k).not.toBe("");
      expect(tr[k].trim(), k).not.toBe("");
      expect(ph(tr[k]), k).toBe(ph(en[k]));
    }
  });
});
