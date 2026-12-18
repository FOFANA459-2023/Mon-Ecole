/** The logo's four colours, as a soft tint behind an icon. One per section, so people find their way by
 * colour as well as by name. */
export type Tone = "navy" | "green" | "gold" | "red";

export const TONE_TEXT: Record<Tone, string> = {
  navy: "text-navy-ink",
  green: "text-green-ink",
  gold: "text-gold-ink",
  red: "text-red-ink",
};
