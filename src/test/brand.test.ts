import { describe, expect, it } from "vitest";

/** The platform only wears the logo's colours: navy, gold, green, red and white, named in src/index.css. */
const files = import.meta.glob(["../**/*.{ts,tsx}", "!../**/*.test.{ts,tsx}", "!../lib/api/schema.d.ts"], {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const LOGO = ["#01245a", "#e1050c", "#fbc800", "#07893f"];
const TAILWIND =
  /\b(?:bg|text|border|ring|from|via|to|fill|stroke|divide|outline|decoration|shadow|accent|caret)-(?:red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone)-\d+/g;

describe("colours", () => {
  it("are named in the theme, never picked in a component", () => {
    const strays = Object.entries(files).flatMap(([file, text]) =>
      [...text.matchAll(TAILWIND)].map((match) => `${file}: ${match[0]}`),
    );
    expect(Object.keys(files).length).toBeGreaterThan(100);
    expect(strays).toEqual([]);
  });

  it("only use the logo's own values where one is written out", () => {
    const greys = /^#([0-9a-f])\1{2}$|^#([0-9a-f]{2})\2\2$/;
    const strays = Object.entries(files).flatMap(([file, text]) =>
      [...text.matchAll(/["'\s(](#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})\b/g)]
        .map((match) => match[1].toLowerCase())
        .filter((colour) => !LOGO.includes(colour) && !greys.test(colour))
        .map((colour) => `${file}: ${colour}`),
    );
    expect(strays).toEqual([]);
  });
});
