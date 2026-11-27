/** The parts of the theme the server needs too (the layout and the manifest). No React here. */
export type Theme = "light" | "dark";

export const THEME_KEY = "finn.theme.v1";
/** The page colour of each theme, for the browser's own address bar (a meta tag cannot read a CSS variable). */
export const BAR_COLOUR: Record<Theme, string> = { light: "#f5f7fb", dark: "#1c1f2e" };

/** Runs in <head> before the first paint, so a dark reader never sees a flash of light. Same rule as `resolveTheme` in lib/theme. */
export const THEME_SCRIPT = `(function(){var s=null;try{s=localStorage.getItem(${JSON.stringify(THEME_KEY)})}catch(e){}var d=false;try{d=matchMedia("(prefers-color-scheme: dark)").matches}catch(e){}document.documentElement.setAttribute("data-theme",s==="light"||s==="dark"?s:d?"dark":"light")})()`;
