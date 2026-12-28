// The scene uses a 320 x 160 pixel grid. Paint city layers and sprites once.
const ink = '#111628', white = '#fffaf1', gold = '#ffce4d';
const colors = {
  k: ink, w: white, r: '#ed3245', d: '#9e1739', y: gold, o: '#f57a32',
  b: '#29426d', c: '#79e7ff', l: '#a7bedf', n: '#314888', u: '#1e263e',
  p: '#8353c1', m: '#ce80ed', v: '#533497', f: '#ff9884',
};

function layer(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'));
  return canvas;
}

function sprite(rows, palette = colors) {
  return layer(Math.max(...rows.map(r => r.length)), rows.length, ctx => {
    rows.forEach((row, y) => [...row].forEach((key, x) => {
      if (palette[key]) {
        ctx.fillStyle = palette[key];
        ctx.fillRect(x, y, 1, 1);
      }
    }));
  });
}

// Each suit uses the same silhouettes. Swap the mask, lens rims and emblem.
const suits = [
  {k: ink, h: '#ff8972', r: '#ff3043', d: '#be1437', i: ink,
   w: '#fffef6', c: '#b4e6ff', b: '#2460df', n: '#1b3282',
   g: '#ff3043', e: '#9e1e38', s: ink, a: '#bc1337'},
  {k: '#08091a', h: '#536088', r: '#22253d', d: '#111328', i: '#ff2545',
   w: '#fffef6', c: '#b4e6ff', b: '#353853', n: '#18192e',
   g: '#ff2545', e: '#962343', s: '#ff2545', a: '#ba1238'},
];

const hanging = [
  '.........kkkkk.........',
  '........khggkgk........',
  '.......kbkggaabk.......',
  '......kbbbkkgagbk......',
  '......knbbggkkbnk......',
  '.......knnnkkbnk.......',
  '........kbbnbbk........',
  '....kkk.kbrgrbk.kkk....',
  '...khggkkrsrsrkkhggk...',
  '...kggakbrrsrrbkaggk...',
  '...kagakbrsssrnkagak...',
  '....kgggksrsrskgggk....',
  '.....kaagrrrrrgaak.....',
  '......kkrrrrrrrkk......',
  '........kkkkkkk........',
  '......kkhrrerrdkk......',
  '....kkhrrerererrdkk....',
  '...khhrreerereerrddk...',
  '..khreeiiiieiiiieerdk..',
  '.khrericcwieiwccirerdk.',
  '.khriicwwwwiwwwwciirdk.',
  '.krriwwwwwwiwwwwwwirrk.',
  'khrriwwwwwiiiwwwwwirrdk',
  'kheeiwwwwiieiiwwwwieedk',
  'krrriwwwiireriiwwwirrrk',
  'krrriwwiirrerriiwwirrrk',
  'krrriwiirreeerriiwirrrk',
  'kddriiierrererreiiirddk',
  '.krrirrerrererrerrirrk.',
  '.kdrrereerrerreererrdk.',
  '..kdeerrereeererreedk..',
  '...kddderrrerrredddk...',
  '....kkeddddeddddekk....',
  '......kkdddedddkk......',
  '........kkkkkkk........',
];

const flightMask = [
  '.....kkkkkk....',
  '...kkhhhhrrkk..',
  '..khrrrrrrrrdk.',
  '.khriirrrrriik.',
  '.kriwiiirriwik.',
  'kdriwwwiiiwwidk',
  'kdriwwwwiiwwidk',
  'kdricwwiriwcidk',
  '.kddiiiiriiidk.',
  '..kddrrrrrrdk..',
  '...kkdddddkk...',
  '.....kkkkk.....',
];

// The arms follow the fire button. The boots kick independently.
const resting = [
  '...kkk...................',
  '..kgggkkkkkkkkkkk........',
  '..kgggbbbrrrrrrnbk.......',
  '...kkkknbrsrsrgnbgk......',
  '......kbbrssrrnkggk......',
  '.....kbbgggggnk.kk.......',
];
const shooting = [
  '...kkk..............kk...',
  '..kgggkkkkkkkkkkkkkkgk...',
  '..kgggbbbrrrrrrbbbbggggk.',
  '...kkkknbrsrsrgnnngggkk..',
  '......kbbrssrrnkkkkkk....',
  '.....kbbgggggnk..........',
];
const kick = [
  '.kk.kbbbnkkbbbbbk........',
  'kggkbbnnk..knnnbk........',
  'kggbbnkk....kgak.........',
  '.kagnk......kgggk........',
  '..kkk........kkk.........',
];
const tuck = [
  '....kbbnnkkbbbbbk........',
  '..kkbbnnk.knnnbbk........',
  '.kggbnkk...kagkk.........',
  'kgggnk....kggk...........',
  '.kkkk......kk............',
];

const heroes = suits.map(palette => {
  const cover = sprite(hanging, palette);
  const head = sprite(flightMask, palette);
  function pose(arms, legs) {
    return layer(25, 21, ctx => {
      ctx.drawImage(sprite([...arms, ...legs], palette), 0, 10);
      ctx.drawImage(head, 5, 0);
    });
  }
  return {
    cover,
    ready: [pose(resting, kick), pose(resting, tuck)],
    firing: [pose(shooting, kick), pose(shooting, tuck)],
  };
});

export const rocket = sprite([
  '.........kkk.....',
  '...kkkkkkrrk..o..',
  '..krwwwwwlrk.oyo.',
  '.krfwwwwllbkoywyo',
  'krrllllllllkywwyo',
  '.kddbbbbbbbkoywo.',
  '..kdkkkkkdrk.oy..',
  '.........kkk.....',
]);
export const armored = sprite([
  '.........kkkkk....',
  '...kkkkkkbybbk.o..',
  '..kwwyybbyybbkoyo.',
  '.klbyybbyybbbkoywo',
  'klbyybbyybbbykywwo',
  '.kbybbyybbbyykoyo.',
  '..kkkkkkkbybbk.o..',
  '.........kkkkk....',
]);
export const heart = sprite([
  '.kkk.kkk.',
  'kwwwkrrrk',
  'kwfrrrrrk',
  'kfrrrrrdk',
  '.krrrrdk.',
  '..krrdk..',
  '...kdk...',
  '....k....',
]);
export const web = sprite([
  '...kkk..',
  '..kwcwk.',
  'kkwcwcwk',
  '..kwcwk.',
  '...kkk..',
]);
export const moth = sprite([
  '...kk.....k..k..k.....kk...',
  '..kyk....kykkykkyk....kyk..',
  '..kkpk...koyyyyyok...kpkk..',
  '.kmpvpk..kkkkkkkkk..kpvpmk.',
  '.kmvpmpkkkkbbbbbbkkkpmpvmk.',
  'kmvmyvkkbnmpppppppnbkkvymvk',
  'kmvymkvnpkkkkkkkkkpppvkmymk',
  'kmpvkkppkkuuuuuuukkpppkkpmk',
  '.kppkvpkkykkuuuukkykkpvkpk.',
  '.kkpkppkkooykuukyookkppkkk.',
  '..kkkvpkkuuuurruuuukkpvkk..',
  '.kmpkkvpkkuuuuuuuukkpvkkpk.',
  '.kpyvkkvvpkwwkkwwkpvvkkypk.',
  'kpvyyvkkkkvkkkkkkvkkkkmyvpk',
  'kpvvvvkk..kkvyyvkk..kkvvvpk',
  '.kkkkkk..kbkkyykkbk..kkkkk.',
  '........kkk..kk..kkk.......',
]);

// Mirror the wings around the last pixel of each row.
function wings(rows) {
  return sprite(rows.map(row => row + [...row.slice(0, -1)].reverse().join('')));
}
const voltwing = wings([
  '........kk....',
  'kk......kyk...',
  'kwkk.....kok.k',
  'kcwwkk..kkykyy',
  '.kcccwkkoyywyy',
  '..kbcckyywwyyk',
  '...kblkoyykkky',
  '.kkwckkookkuuk',
  'kwwcbkkykkwcku',
  'kcckkbkkykkcck',
  'kkk..kkkooukkk',
  '....kckkkkyyyy',
  '...kck..kkukkk',
  '...kk..kkkoyyy',
  '.......kykkook',
  '......kkk..kky',
  '............kk',
]);
const nightfang = wings([
  '...kk..kk.....',
  '..krk..kwk....',
  '.krdk..klwk.kk',
  '.kdfkk.kkwkkdr',
  'krdrfrkkbrdrfr',
  'krkrrkkbbkrdrk',
  'kdkdrkbbukkrkk',
  'kdkdrkuuykukuu',
  'kdkdkkuuyyykuu',
  'kkkdkdkuooyyku',
  'k..kkrrkuukkuk',
  '....kkdrkkkrrr',
  '....k.kdkwlkkk',
  '.......kkkwkrd',
  '........kkkkud',
  '...........kku',
  '.............k',
]);
const bosses = [moth, voltwing, nightfang];
const token = sprite([
  '......k......',
  '.....kwk.....',
  '.....kwk.....',
  '....kwyyk....',
  '.kkkkwyykkkk.',
  'kwwwwyyyyyyyk',
  '.koyyyyyyyok.',
  '..koyyyyyok..',
  '...kyyyyok...',
  '..kyyoooyok..',
  '..kyokkkook..',
  '..kkk...kkk..',
]);
const icons = {star: token, heart, armor: armored, rocket};

// Block lettering, slanted one pixel per row with an ink edge and dropped shadow.
const letters = {
  W: ['10001','10001','10001','10101','10101','11111','01010'],
  E: ['11111','10000','10000','11110','10000','10000','11111'],
  B: ['11110','10001','10001','11110','10001','10001','11110'],
  R: ['11110','10001','10001','11110','10110','10011','10001'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
};
const title = layer(196, 43, ctx => {
  function type(edge, dropped) {
    [...'WEBRUSH'].forEach((char, i) => letters[char].forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '0') continue;
        const left = 12 + (i >= 3 ? 8 : 0) + 25 * i + x * 4 - y;
        const top = 4 + y * 4 + dropped;
        ctx.fillStyle = edge ? ink : i < 3 ? (y < 4 ? white : '#c3eaff') : (y < 4 ? '#ff5654' : '#eb273e');
        ctx.fillRect(left-edge, top-edge, 5+2*edge, 4+2*edge);
        if (!edge && letters[char][y-1]?.[x] !== '1') {
          ctx.fillStyle = i < 3 ? white : '#ffa380';
          ctx.fillRect(left, top, 5, 1);
        }
      }
    }));
  }
  type(4, 3);
  type(3, 0);
  type(0, 0);
});

function rect(ctx, color, x, y, width, height) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), width, height);
}
function disc(ctx, color, x, y, radius) {
  for (let dy = -radius; dy <= radius; dy++) {
    const w = Math.round(Math.sqrt(radius * radius - dy * dy));
    rect(ctx, color, x-w, y+dy, w*2+1, 1);
  }
}
function star(ctx, x, y, size) {
  rect(ctx, white, x-size, y, 2*size+1, 1);
  rect(ctx, white, x, y-size, 1, 2*size+1);
}

export function city(night, level = 0) {
  const tones = [
    night ? ['#17203e','#283369','#3d4192','#71449b','#bf5999','#fa8b86']
          : ['#4e61af','#a779be','#e885a3','#ff9579','#ffb36b','#ffe598'],
    ['#132055','#163887','#1767a4','#2099b5','#63d9cf','#ffefad'],
    ['#110f2e','#291447','#571856','#9e2b5a','#e94e54','#ffae63'],
  ][level];
  const buildings = [
    night ? ['#94589a','#554581','#302d63'] : ['#d67883','#945b90','#51427b'],
    ['#3e94a8','#2e547f','#252d5f'],
    ['#b8355e','#68224f','#351b42'],
  ][level];
  // Seeded placement keeps the rooftops in the same place between themes.
  let seed = 57;
  function rand(max) {
    seed = seed * 16807 % 2147483647;
    return Math.floor(seed / 2147483647 * max);
  }
  const sky = layer(320, 160, ctx => {
    const dusk = ctx.createLinearGradient(0, 0, 0, 115);
    tones.forEach((c, i) => dusk.addColorStop(i / 5, c));
    for (let y = 0; y < 160; y+=4) rect(ctx, dusk, 0, y, 320, 4);
    for (let i = 0; i < 70; i++) {
      const x = rand(320), y = rand(62);
      if (i % 13 === 0) star(ctx, x, y, 1);
      else rect(ctx, '#fff9', x, y, 1, 1);
    }
    if (level === 1) {
      for (const [x,y] of [[65,26],[173,43],[263,18],[247,66]]) {
        for (let i = 0; i < 12; i++) rect(ctx, '#bcfbff77', x+2*i, y-i, 2, 1);
        star(ctx, x, y, 2);
      }
      disc(ctx, '#c5f8ff', 211, 32, 14);
      disc(ctx, '#1a488e', 216, 28, 13);
    } else if (level === 2) {
      disc(ctx, '#fe466066', 181, 54, 30);
      disc(ctx, '#ff7c5d', 181, 54, 26);
      disc(ctx, '#ffdac0', 181, 54, 24);
      disc(ctx, '#1c1034', 181, 53, 23);
      star(ctx, 164, 71, 3);
    } else if (night) {
      disc(ctx, '#ffecd4', 259, 35, 19);
      disc(ctx, '#f9dbca', 251, 29, 4);
      disc(ctx, '#f9dbca', 263, 44, 6);
    } else {
      disc(ctx, '#ffe091', 254, 87, 27);
      disc(ctx, '#fff4ba', 254, 87, 24);
      for (let y = 88; y < 110; y+=5) rect(ctx, '#ffb265', 224, y, 58, 1);
    }
    // Wind-sheared clouds, warm along the bottom.
    for (const [x, y] of [[-8,17],[36,28],[180,9],[233,42],[273,50],[-7,96],[202,83],[65,88]]) {
      for (let i = 0; i < 3; i++) {
        const cx = x+rand(32), width = 15 + rand(26);
        rect(ctx, level ? '#1619443d' : night ? '#91529f' : '#ffc3ae', cx, y+i*3, width, 3);
        rect(ctx, level ? '#fff5e849' : night ? '#b369a6' : '#ffddac', cx-4, y+i*3+3, width+9, 1);
      }
    }
  });
  const layers = [...buildings, ink].map((color, depth) => layer(480, 160, ctx => {
      let x = 0;
      while (x < 480) {
        const w = 9+depth*5+rand(11), y = 112+depth*12-rand(27);
        const light = depth < 2 ? '#ffbd9a' : '#ffda7d';
        rect(ctx, color, x, y, w, 160-y);
        rect(ctx, color, x+3, y-3, w-7, 3);
        rect(ctx, '#181e4240', x+w-6, y, 6, 160-y);
        if (rand(3) === 1) {
          rect(ctx, color, x+5, y-12, 1, 10);
          rect(ctx, '#ff6679', x+5, y-13, 1, 1);
        }
        for (let j = y+3; j < 160; j+=5) {
          for (let k = x+2; k < x+w-2; k+=4) {
            if (rand(10) > 6) rect(ctx, rand(3) ? light : '#ccedff', k, j, 2, 2);
          }
        }
        x += w + rand(3);
      }
      if (depth === 1) {
        // Art deco crown, aerial and spire.
        for (let i = 0; i < 4; i++) {
          rect(ctx, color, 297+i*3, 85-i*6, 23-i*6, 60);
          rect(ctx, '#ffcd99', 298+i*3, 85-i*6, 1, 24);
        }
        rect(ctx, color, 308, 49, 1, 20);
        rect(ctx, '#ef334f', 308, 47, 1, 2);
        for (let i = 0; i < 3; i++) rect(ctx, '#e696a1', 305+i*3, 80, 1, 27);
      }
      if (depth === 3) {
        for (const x of [15,220,401]) {
          for (let i = 0; i < 6; i++) rect(ctx, color, x+7-i, 122+i, 2*i+2, 1);
          rect(ctx, color, x+2, 128, 12, 12);
          rect(ctx, '#423763', x+4, 130, 2, 9);
          for (let i = 3; i <= 12; i+=9) rect(ctx, color, x+i, 140, 1, 20);
        }
      }
    }));
  return (ctx, t) => {
    ctx.drawImage(sky, 0, 0);
    layers.forEach((strip, i) => {
      const x = Math.floor(t * [3,6,12,25][i]) % strip.width;
      ctx.drawImage(strip, -x, 0);
      if (x > 160) ctx.drawImage(strip, strip.width-x, 0);
    });
  };
}

export function poster(ctx, night) {
  // The hero dangles from the same web as the homepage shortcut.
  rect(ctx, ink, 43, 0, 4, 26);
  rect(ctx, white, 44, 0, 2, 26);
  ctx.drawImage(heroes[Number(night)].cover, 10, 21, 69, 105);
  star(ctx, 90, 86, 3);
  star(ctx, 98, 80, 1);
  ctx.drawImage(rocket, 255, 84, 34, 16);
  ctx.drawImage(rocket, 232, 103);
  ctx.drawImage(title, 77, 22);
  star(ctx, 68, 35, 2);
  star(ctx, 237, 17, 3);
  star(ctx, 245, 13, 1);
  star(ctx, 19, 130, 2);
}

export function playfield(ctx, state, night, reduced) {
  const { t, lives, y, boss, shots, threats, sparks, hurt } = state;
  if (boss?.beam) {
    const row = Math.round(boss.beamY);
    if (boss.beam === 'warning') {
      rect(ctx, '#ef163b69', 0, row-5, 320, 11);
      for (let x = 0; x < 320; x += 10) {
        rect(ctx, ink, x, row-1, 7, 3);
        rect(ctx, gold, x, row, 7, 1);
      }
    } else {
      rect(ctx, '#fb2047', 0, row-5, 320, 11);
      rect(ctx, gold, 0, row-3, 320, 7);
      rect(ctx, white, 0, row-1, 320, 3);
    }
  }
  for (const item of threats) {
    const icon = icons[item.kind];
    const x = Math.round(item.x), y = Math.round(item.y);
    if (icon === heart || icon === token) {
      disc(ctx, white, x, y, 8);
      star(ctx, x+6, y-7, 2);
    }
    ctx.drawImage(icon, x-Math.floor(icon.width/2), y-icon.height/2);
  }
  for (const shot of shots) {
    ctx.drawImage(web, Math.round(shot.x)-4, Math.round(shot.y)-2);
  }
  if (boss) {
    const x = Math.round(boss.x), y = Math.round(boss.y);
    ctx.drawImage(bosses[state.level], x-27, y-17, 54, 34);
    if (boss.flash > 0) star(ctx, x-18, y, 6);
    rect(ctx, ink, 93, 18, 134, 6);
    rect(ctx, '#ff475e', 94, 19, Math.ceil(132 * boss.hp / boss.max), 4);
  }
  if (hurt > 0) {
    disc(ctx, '#7ce7ff88', 43, y, 13);
    star(ctx, 52, y-9, 2);
  }
  const hero = heroes[Number(night)];
  const pose = state.reload > 0 ? hero.firing : hero.ready;
  ctx.drawImage(pose[reduced ? 0 : Math.floor(t * 4) % 2], 31, Math.round(y)-10);
  for (const p of sparks) rect(ctx, p.color, p.x, p.y, 2, 2);
  rect(ctx, ink, 0, 0, 320, 15);
  for (let i = 0; i < 4; i++) {
    ctx.globalAlpha = i < lives ? 1 : .24;
    ctx.drawImage(heart, 8+i*13, 3);
  }
  ctx.globalAlpha = 1;
  if (!boss) rect(ctx, gold, 0, 15, Math.floor(t / state.duration * 320), 1);
}

export function victory(ctx, time) {
  for (let i = 0; i < 130; i++) {
    const speed = 40 + (i*37 % 140);
    const x = 160 + Math.cos(i*7)*speed*time;
    const y = 100 - (speed+60)*time + 84*time*time;
    if (x > 97 && x < 223 && y > 37 && y < 77) continue;
    rect(ctx, [gold, '#ff475e', '#74dcff', white, '#80ff95'][i%5], x, y, 2+(i%3), 2);
  }
}
