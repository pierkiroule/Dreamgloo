// A reversible, common grade. Inline filters survive SVG serialization; alpha is unchanged.
export type PhotoStyle='retro'|'original';
export const RETRO_FILTER='sepia(0.35) saturate(0.78) contrast(1.10) brightness(1.03)';
export function photoFilter(style?:PhotoStyle):string{return style==='original'?'none':RETRO_FILTER}
