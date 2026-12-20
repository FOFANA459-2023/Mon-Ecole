type UAData = {
  platform?: string;
  getHighEntropyValues?: (hints: string[]) => Promise<{ platform?: string; platformVersion?: string; model?: string }>;
};

/**
 * What the browser says about the device beyond its User-Agent, for the school's audit log: Chrome, Edge and
 * Samsung Internet give the model of a phone only when asked. Safari gives nothing, except that an iPad which
 * calls itself a Mac has a touch screen. Sent with each request in the X-Device header.
 */
export async function readDeviceHints(nav: Navigator = navigator): Promise<string> {
  const data = (nav as Navigator & { userAgentData?: UAData }).userAgentData;
  const hints = new URLSearchParams();
  try {
    if (data?.getHighEntropyValues) {
      const found = await data.getHighEntropyValues(["model", "platformVersion"]);
      const platform = found.platform ?? data.platform;
      if (platform) hints.set("platform", platform);
      if (found.platformVersion) hints.set("version", found.platformVersion);
      if (found.model) hints.set("model", found.model);
    } else if (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1) {
      hints.set("model", "iPad");
    }
  } catch {
    // A browser that refuses to say: the User-Agent is enough.
  }
  return hints.toString().slice(0, 300);
}

let reading: Promise<string> | null = null;

export function deviceHints(): Promise<string> {
  reading ??= readDeviceHints();
  return reading;
}
