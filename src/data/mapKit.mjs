/** 지도를 짓는 도구. 글자 지도(옛 방식)와 붓질(새 지도)이 같은 결과를 낸다. */

export const LEGEND = {
  '.': { ground: 'grass', decor: null, overhead: null, solid: false },
  ',': { ground: 'grass_flower', decor: null, overhead: null, solid: false },
  'p': { ground: 'dirt_path', decor: null, overhead: null, solid: false },
  'c': { ground: 'cobble', decor: null, overhead: null, solid: false },
  'w': { ground: 'wood_floor', decor: null, overhead: null, solid: false },
  'b': { ground: 'wood_bridge', decor: null, overhead: null, solid: false },
  's': { ground: 'stone_floor', decor: null, overhead: null, solid: false },
  'r': { ground: 'ruins_floor', decor: null, overhead: null, solid: false },
  'a': { ground: 'sanctum_floor', decor: null, overhead: null, solid: false },
  'R': { ground: 'carpet_red', decor: null, overhead: null, solid: false },
  'B': { ground: 'carpet_blue', decor: null, overhead: null, solid: false },
  '~': { ground: 'water', decor: null, overhead: null, solid: true },
  '#': { ground: 'wall_stone', decor: null, overhead: null, solid: true },
  'W': { ground: 'wall_wood', decor: null, overhead: null, solid: true },
  'U': { ground: 'wall_ruins', decor: null, overhead: null, solid: true },
  'X': { ground: 'wall_sanctum', decor: null, overhead: null, solid: true },
  '^': { ground: 'cliff', decor: null, overhead: null, solid: true },
  'T': { ground: 'tree_base', decor: null, overhead: 'tree_canopy', solid: true },
  'h': { ground: 'hedge', decor: null, overhead: null, solid: true },
  'F': { ground: 'cobble', decor: 'fountain', overhead: null, solid: true },
  'L': { ground: 'cobble', decor: 'lamp', overhead: null, solid: true },
  'S': { ground: 'stone_floor', decor: 'statue', overhead: null, solid: true },
  'P': { ground: 'ruins_floor', decor: 'pillar', overhead: 'pillar_top', solid: true },
  'Z': { ground: 'sanctum_floor', decor: 'brazier', overhead: null, solid: true },
  'A': { ground: 'carpet_red', decor: 'altar', overhead: null, solid: true },
  'V': { ground: 'water', decor: 'vine_barrier', overhead: null, solid: true },
  'G': { ground: 'ruins_floor', decor: 'gate_closed', overhead: null, solid: true },
  '1': { ground: 'wood_floor', decor: null, overhead: 'roof_red', solid: true },
  '2': { ground: 'wood_floor', decor: null, overhead: 'roof_blue', solid: true },
  '3': { ground: 'stone_floor', decor: null, overhead: 'roof_gold', solid: true },
  '+': { ground: 'cobble', decor: 'sign', overhead: null, solid: true },
  'O': { ground: 'grass', decor: 'bush', overhead: null, solid: true },
  'D': { ground: 'wall_wood', decor: 'house_door', overhead: null, solid: true },
  'H': { ground: 'wall_wood', decor: 'house_window', overhead: null, solid: true },
  'o': { ground: 'wood_floor', decor: 'barrel', overhead: null, solid: true },
  'k': { ground: 'wood_floor', decor: 'shop_counter', overhead: null, solid: true },
  'f': { ground: 'cobble', decor: 'wooden_fence', overhead: null, solid: true },
  'q': { ground: 'cobble', decor: 'flower_planter', overhead: null, solid: true },
  'g': { ground: 'cobble', decor: 'house_door', overhead: null, solid: true },
  'C': { ground: 'stone_floor', decor: 'cathedral_wall', overhead: null, solid: true },
  'J': { ground: 'stone_floor', decor: 'cathedral_glass', overhead: null, solid: true },
  ':': { ground: 'dirt', decor: null, overhead: null, solid: false },
  '=': { ground: 'wood_bridge', decor: null, overhead: null, solid: false },
  'd': { ground: 'wall_wood', decor: 'house_door', overhead: null, solid: false },
  '%': { ground: 'cathedral_floor', decor: null, overhead: null, solid: false },
};

export function compileAsciiMap(rows, extraLegend = {}) {
  const height = rows.length;
  const width = rows[0]?.length || 0;
  const ground = [];
  const decor = [];
  const overhead = [];
  const collision = [];

  for (let y = 0; y < height; y++) {
    const row = rows[y];
    if (row.length !== width) {
      throw new Error(`Map row ${y} width mismatch: expected ${width}, got ${row.length}`);
    }
    const gRow = [];
    const dRow = [];
    const oRow = [];
    const cRow = [];
    for (let x = 0; x < width; x++) {
      const ch = row[x];
      const spec = extraLegend[ch] || LEGEND[ch];
      if (!spec) {
        throw new Error(`Unknown map legend char '${ch}' at (${x}, ${y})`);
      }
      gRow.push(spec.ground);
      dRow.push(spec.decor ?? null);
      oRow.push(spec.overhead ?? null);
      cRow.push(Boolean(spec.solid));
    }
    ground.push(gRow);
    decor.push(dRow);
    overhead.push(oRow);
    collision.push(cRow);
  }

  return { width, height, ground, decor, overhead, collision };
}

/** 좌표만 넣으면 늘 같은 값이 나오는 0~1 난수. */
export function mapNoise(x, y, seed = 0) {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * 붓으로 지도를 그린다.
 *   const m = paintMap(40, 30, 'T');
 *   m.blob(20, 14, 12, 7, '~').path([[3, 5], [10, 5]], 'p', 2).put(8, 8, 'campfire');
 */
export function paintMap(width, height, fill = 'T') {
  const grid = Array.from({ length: height }, () => Array(width).fill(fill));
  const props = new Map();
  const inside = (x, y) => x >= 0 && y >= 0 && x < width && y < height;
  const set = (x, y, ch) => {
    if (inside(x, y)) grid[y][x] = ch;
  };
  const m = {
    width,
    height,
    at: (x, y) => (inside(x, y) ? grid[y][x] : null),
    set(x, y, ch) {
      set(x, y, ch);
      return m;
    },
    rect(x, y, w, h, ch) {
      for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) set(i, j, ch);
      return m;
    },
    /** 가장자리가 울퉁불퉁한 타원. rough가 클수록 거칠다. */
    blob(cx, cy, rx, ry, ch, rough = 0.22, seed = 1, only = null) {
      for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y += 1) {
        for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x += 1) {
          if (!inside(x, y) || (only && !only.includes(grid[y][x]))) continue;
          const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
          if (d < 1 + (mapNoise(x, y, seed) - 0.5) * rough * 2) grid[y][x] = ch;
        }
      }
      return m;
    },
    /** 꺾은선을 따라 길을 낸다. keep에 적은 글자는 덮지 않는다(다리 등). */
    path(points, ch, thick = 1, keep = '') {
      const dab = (x, y) => {
        for (let j = 0; j < thick; j += 1) for (let i = 0; i < thick; i += 1) if (inside(x + i, y + j) && !keep.includes(grid[y + j][x + i])) grid[y + j][x + i] = ch;
      };
      for (let k = 0; k < points.length - 1; k += 1) {
        let [x, y] = points[k];
        const [x1, y1] = points[k + 1];
        dab(x, y);
        while (x !== x1 || y !== y1) {
          if (x !== x1) x += Math.sign(x1 - x);
          else y += Math.sign(y1 - y);
          dab(x, y);
        }
      }
      return m;
    },
    /** 글자 지도를 그대로 붙인다. 빈칸은 건너뛴다. */
    rows(x, y, rows) {
      rows.forEach((row, j) => [...row].forEach((ch, i) => ch !== ' ' && set(x + i, y + j, ch)));
      return m;
    },
    /** on 위에 ch를 흩뿌린다. */
    scatter(ch, on, density, seed = 3, area = null) {
      const [ax, ay, aw, ah] = area || [0, 0, width, height];
      for (let y = ay; y < ay + ah; y += 1) for (let x = ax; x < ax + aw; x += 1) if (inside(x, y) && on.includes(grid[y][x]) && mapNoise(x, y, seed) < density) grid[y][x] = ch;
      return m;
    },
    /** 소품 하나. 기본은 지나갈 수 없다. */
    put(x, y, decor, { solid = true, ground = null } = {}) {
      props.set(`${x},${y}`, { decor, solid, ground });
      return m;
    },
    strew(decor, on, density, seed = 5, area = null) {
      const [ax, ay, aw, ah] = area || [0, 0, width, height];
      for (let y = ay; y < ay + ah; y += 1) for (let x = ax; x < ax + aw; x += 1) if (inside(x, y) && on.includes(grid[y][x]) && !props.has(`${x},${y}`) && mapNoise(x, y, seed) < density) m.put(x, y, decor);
      return m;
    },
    clear(x, y, w = 1, h = 1) {
      for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) props.delete(`${i},${j}`);
      return m;
    },
    /** 집 한 채: 지붕 몇 줄과 앞벽. 문은 벽 줄의 door번째 칸이며 들어갈 수 있다. */
    house(x, y, w, roof, { depth = 2, door = Math.floor(w / 2), open = true } = {}) {
      m.rect(x, y, w, depth, roof);
      for (let i = 0; i < w; i += 1) set(x + i, y + depth, i === door ? (open ? 'd' : 'D') : i % 2 ? 'H' : 'W');
      return m;
    },
    done() {
      const compiled = compileAsciiMap(grid.map((r) => r.join('')));
      for (const [key, p] of props) {
        const [x, y] = key.split(',').map(Number);
        if (!inside(x, y)) continue;
        compiled.decor[y][x] = p.decor;
        compiled.collision[y][x] = p.solid;
        if (p.ground) compiled.ground[y][x] = p.ground;
      }
      return compiled;
    },
  };
  return m;
}

/** 실내 한 칸: 위 두 줄은 벽, 나머지는 마루. 아래쪽 가운데가 출구다. */
export function paintRoom(width, height, { floor = 'w', wall = 'W', rug = null, exit = Math.floor(width / 2) } = {}) {
  const m = paintMap(width, height, wall);
  m.rect(1, 2, width - 2, height - 3, floor);
  for (let x = 2; x < width - 2; x += 3) if (wall === 'W') m.set(x, 1, 'H');
  if (rug) m.rect(Math.floor(width / 2) - 1, 4, 3, Math.max(1, height - 6), rug);
  m.set(exit, height - 1, floor);
  return m;
}
