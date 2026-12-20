import { describe, expect, it } from "vitest";

import { readDeviceHints } from "./device";

const nav = (value: object) => value as unknown as Navigator;

describe("readDeviceHints", () => {
  it("gives the model of an Android phone", async () => {
    const userAgentData = {
      getHighEntropyValues: async () => ({ platform: "Android", platformVersion: "14.0.0", model: "SM-A145F" }),
    };
    expect(await readDeviceHints(nav({ userAgent: "", userAgentData }))).toBe("platform=Android&version=14.0.0&model=SM-A145F");
  });

  it("recognises an iPad that calls itself a Mac", async () => {
    const userAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)";
    expect(await readDeviceHints(nav({ userAgent, maxTouchPoints: 5 }))).toBe("model=iPad");
    expect(await readDeviceHints(nav({ userAgent, maxTouchPoints: 0 }))).toBe("");
  });

  it("stays silent when the browser refuses", async () => {
    const userAgentData = { getHighEntropyValues: () => Promise.reject(new Error("NotAllowedError")) };
    expect(await readDeviceHints(nav({ userAgent: "", userAgentData }))).toBe("");
  });
});
