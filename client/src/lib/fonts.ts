/**
 * Google Fonts offered in Design & Settings. Each entry lists the axes the
 * family ships with — Google returns an error if you ask for one that doesn't exist.
 */
const SPECS: Record<string, string> = {
  // Display — headings
  "Funnel Display": "wght@300..800",
  "Bricolage Grotesque": "opsz,wght@12..96,400..800",
  "Space Grotesk": "wght@400;500;600;700",
  "Syne": "wght@500;600;700;800",
  "Unbounded": "wght@400;500;600;700;800",
  "Clash Grotesk": "",
  "Archivo": "wght@400;500;600;700;800;900",
  "Sora": "wght@300;400;500;600;700;800",
  "Outfit": "wght@300;400;500;600;700;800",
  // Text — body
  "Funnel Sans": "wght@300..800",
  "Instrument Sans": "wght@400;500;600;700",
  "Inter": "wght@300;400;500;600;700;800",
  "DM Sans": "wght@300;400;500;600;700",
  "Geist": "wght@300;400;500;600;700;800",
  "Manrope": "wght@300;400;500;600;700;800",
  "Plus Jakarta Sans": "wght@300;400;500;600;700;800",
  "IBM Plex Sans": "wght@300;400;500;600;700",
  // Mono — labels & code
  "JetBrains Mono": "wght@400;500;600",
  "IBM Plex Mono": "wght@400;500;600",
  "Space Mono": "wght@400;700",
  "Fira Code": "wght@400;500;600",
  "Geist Mono": "wght@400;500;600",
};
delete (SPECS as Record<string, string>)["Clash Grotesk"]; // not on Google Fonts

export const FONT_OPTIONS = Object.keys(SPECS);
export const HEADING_FONTS = ["Funnel Display", "Bricolage Grotesque", "Space Grotesk", "Syne", "Unbounded", "Archivo", "Sora", "Outfit"];
export const BODY_FONTS = ["Funnel Sans", "Instrument Sans", "Inter", "DM Sans", "Geist", "Manrope", "Plus Jakarta Sans", "IBM Plex Sans"];
export const MONO_FONTS = ["Geist Mono", "JetBrains Mono", "IBM Plex Mono", "Space Mono", "Fira Code"];

export function googleFontsHref(...families: string[]) {
  const fams = [...new Set(families.filter(Boolean))].map((f) => {
    const fam = encodeURIComponent(f).replace(/%20/g, "+");
    const spec = SPECS[f];
    return spec ? `family=${fam}:${spec}` : `family=${fam}`;
  });
  return `https://fonts.googleapis.com/css2?${fams.join("&")}&display=swap`;
}
