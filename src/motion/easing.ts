// Quartic and sinusoidal curves preserve the previous timing language.
export const quartOut = (t: number) => 1 - (1 - t) ** 4;
export const quartIn = (t: number) => t ** 4;
export const quartInOut = (t: number) => t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
export const sineInOut = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;
