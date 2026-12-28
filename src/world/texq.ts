import type { Quality } from '../types';
/** How fine the pictures on surfaces are; apart from the level of the graphics. Anything with writing on it (screens, signs, buttons) is always at its finest. */
export const pics = { q: 'high' as Quality };
/** One of three values by that level. */
export const fine = <T,>(high: T, medium: T, low: T) => (pics.q === 'high' ? high : pics.q === 'medium' ? medium : low);
