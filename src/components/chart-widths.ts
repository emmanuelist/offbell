// The widths the SVG charts are drawn at. An SVG's text scales with its container, so each chart is drawn once per
// range of container widths, at the narrowest width of that range: text drawn at 12 never shows under 12 px, and
// never grows past about 1.4×. globals.css shows the drawing whose range the container is in (.v-0 … .v-5).
export const CHART_WIDTHS = [232, 320, 448, 576, 768, 960] as const;

export const chartClass = (i: number) => `v-${i}`;
