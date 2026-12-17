// 32-bit JRPG Pixel Art Color Ramps inspired by The Legend of Heroes IV & Astonishia Story R
// Each ramp progresses from [0: specular highlight, 1: light, 2: midtone, 3: shadow, 4: dark colored outline]

export const PALETTE = Object.freeze({
  // Skin tones
  skin: Object.freeze(['#fff2e2', '#fcd6b8', '#eab08a', '#be7c5e', '#592e28']),
  skinTan: Object.freeze(['#f8dcc4', '#e3b38c', '#c68963', '#965c3e', '#472318']),
  skinPale: Object.freeze(['#fff5f8', '#f0dee4', '#d4bac4', '#a08492', '#462c3b']),
  blush: '#f59894',
  hairHighlight: '#fffef6',

  // Hero, NPC & Boss Hair Ramps
  hairAuburn: Object.freeze(['#ff9c6e', '#e05838', '#ad3324', '#721d1c', '#380c12']),
  hairBlonde: Object.freeze(['#fff8ca', '#f8de7a', '#dfb248', '#ae7a26', '#583712']),
  hairSilver: Object.freeze(['#f6faff', '#d2def4', '#9aaed0', '#637398', '#2c3450']),
  hairChestnut: Object.freeze(['#d28e5c', '#a25e36', '#763e24', '#4e2416', '#28100c']),
  hairValen: Object.freeze(['#ffffff', '#e8eaf8', '#bcc2dc', '#7d83a4', '#383652']),
  hairBrown: Object.freeze(['#c09262', '#92643e', '#684226', '#452616', '#24120a']),
  hairDark: Object.freeze(['#707896', '#4a506c', '#30344c', '#1e2034', '#10101d']),

  // Cloth, Armor & Trim
  crimson: Object.freeze(['#ff8690', '#e63c52', '#b81e36', '#7a1026', '#3d0716']),
  navy: Object.freeze(['#7eaaff', '#4270d6', '#274494', '#192a62', '#0d1438']),
  steel: Object.freeze(['#f2f8ff', '#c4d4ea', '#8a9ebb', '#586886', '#262f42']),
  emerald: Object.freeze(['#92f2ac', '#48c274', '#268e52', '#165c36', '#0a2e1d']),
  gold: Object.freeze(['#fff8b4', '#f6d458', '#d09e2a', '#966816', '#4a2e08']),
  ivory: Object.freeze(['#ffffff', '#f6f1e4', '#d8cfba', '#a89e8c', '#524942']),
  purple: Object.freeze(['#e2a2ff', '#a860ea', '#7236b0', '#481c78', '#210a3b']),
  leather: Object.freeze(['#dca472', '#ae7044', '#7e4a28', '#542d16', '#2a1409']),
  goblin: Object.freeze(['#b8de70', '#7eb244', '#548028', '#345418', '#182b0b']),
  bone: Object.freeze(['#fffdf2', '#e4dec6', '#bab195', '#877d64', '#423a2e']),
  slime: Object.freeze(['#bcf8ff', '#5ed4ff', '#2a98e6', '#165eb2', '#0a2b62']),
  abyss: Object.freeze(['#ffc6e8', '#ff3d80', '#aa1450', '#580834', '#24031c']),

  // Environment Tiles & Architecture (LoH4 / Astonishia Story R)
  grass: Object.freeze(['#a4e264', '#6ec046', '#469434', '#2a6624', '#163a18']),
  leaf: Object.freeze(['#c6f47e', '#88d650', '#4ea43c', '#2e722c', '#18441e']),
  pine: Object.freeze(['#76d08e', '#409a64', '#266644', '#16402c', '#0b2218']),
  dirt: Object.freeze(['#f0d4a4', '#d4b078', '#b08952', '#826036', '#4a341a']),
  cobble: Object.freeze(['#e6cba4', '#c5a276', '#9e7c54', '#725536', '#3d2c1c']),
  water: Object.freeze(['#dcf8ff', '#62d4ff', '#2b94e0', '#1c5ea8', '#10346c']),
  wood: Object.freeze(['#e8b67c', '#be844c', '#8e5a2e', '#60381a', '#321b0c']),
  stone: Object.freeze(['#d4dce8', '#a0acc0', '#6d7890', '#485068', '#222638']),
  slate: Object.freeze(['#78748e', '#4e4a64', '#302c44', '#1c182c', '#0c0a14']),
  roofRed: Object.freeze(['#ff947c', '#dc5246', '#a82f2f', '#701b22', '#380b10']),
  roofBlue: Object.freeze(['#92beff', '#4a78ce', '#2e4e98', '#1c326a', '#0e183a']),
  roofGold: Object.freeze(['#fff29e', '#eab838', '#bd821c', '#824e10', '#442406']),
  ruinMoss: Object.freeze(['#96c872', '#64964c', '#426b36', '#284522', '#142412']),
  carpetRed: Object.freeze(['#ff8890', '#da384c', '#a61c32', '#6e1022', '#3a0612']),
  carpetBlue: Object.freeze(['#8cb4ff', '#4074d6', '#244a9a', '#162d66', '#0b1638']),
  curbStone: Object.freeze(['#ffffff', '#ebe7dc', '#c9c2b2', '#948d7e', '#4d463e']),
  ruinsStone: Object.freeze(['#a8aebf', '#7d8398', '#545a70', '#383d50', '#1d202e']),
  sanctumStone: Object.freeze(['#72688d', '#4c4465', '#302945', '#1d172e', '#0e0a19']),
  mortarIvory: '#eef2ec',

  // Elements & FX
  fire: Object.freeze(['#fff6c8', '#ffc43d', '#ff6b26', '#cc2418', '#5c080a']),
  ice: Object.freeze(['#ffffff', '#b8f4ff', '#58ccff', '#2882d6', '#143b78']),
  lightning: Object.freeze(['#ffffff', '#fff27a', '#66e6ff', '#2e90e8', '#1c3c82']),
  holy: Object.freeze(['#ffffff', '#fff4b8', '#ffdb58', '#d49a26', '#6b420c']),
  dark: Object.freeze(['#f0b8ff', '#b24aff', '#6e16b8', '#3a0866', '#16022e']),
  heal: Object.freeze(['#e8fff0', '#8affb8', '#34d878', '#16964c', '#0a4826']),

  // Shadows, Outlines, and Tactical Grid Overlays
  shadow: 'rgba(12, 10, 26, 0.42)',
  shadowDeep: 'rgba(10, 8, 22, 0.68)',
  castShadow: 'rgba(10, 12, 24, 0.28)',
  outlineDark: '#161424',
  uiMove: 'rgba(48, 206, 255, 0.34)',
  uiMoveBorder: '#74e8ff',
  uiAttack: 'rgba(255, 168, 42, 0.36)',
  uiAttackBorder: '#ffd068',
  uiAoe: 'rgba(255, 86, 60, 0.42)',
  uiAoeBorder: '#ffe26a',
  uiDanger: 'rgba(230, 32, 64, 0.46)',
  uiDangerBorder: '#ff4868',
  uiActive: '#ffe468',
  hpGreen: '#44dc6e',
  hpEnemy: '#ef4456',
  mpBlue: '#4aa6ff',
  cpGold: '#ffbe3b',
});

/**
 * Converts a 6-digit #RRGGBB hex string into an rgba() CSS string.
 */
export function hexToRgba(hex, alpha = 1) {
  const clean = typeof hex === 'string' && hex.startsWith('#') ? hex.slice(1) : 'ffffff';
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  const a = typeof alpha === 'number' && Number.isFinite(alpha) ? Math.max(0, Math.min(1, alpha)) : 1;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
