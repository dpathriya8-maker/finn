/**
 * The product name, from NEXT_PUBLIC_BRAND_NAME: the same code is deployed once per brand. Read at build time, so a change
 * needs a new deployment.
 */
export const BRAND_NAME = process.env.NEXT_PUBLIC_BRAND_NAME?.trim() || "Stockwise";

export const BRAND_LETTER = BRAND_NAME.charAt(0).toUpperCase();

/** The app icons are PNG files with the letter drawn in: "F" has its own set, any other name gets the "S" set. */
export const BRAND_ICONS = BRAND_LETTER === "F" ? "/icons/f" : "/icons";

/** The page colour, for the places a CSS variable cannot reach (the manifest and the address bar). Same as --page. */
export const BAR_COLOUR = "#eef1f7";
