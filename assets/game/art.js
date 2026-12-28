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

// Two scales of the same pose. The close-up has room for the mask's web
// and lens rims. The moving figure needs a clean outline at just 23 × 21.
const suits = [
  {k:ink, a:'#ffae81', h:'#ff6154', r:'#f63240', d:'#d32239', j:'#99142f',
   e:'#8d1c38', i:ink, w:'#fffef6', t:'#b1def9', f:'#fd4351', z:'#9f1436',
   m:'#509dff', b:'#275acc', n:'#203383', s:ink},
  {k:'#090c1c', a:'#8693b5', h:'#43506e', r:'#272942', d:'#191b32', j:'#111426',
   e:'#ab253e', i:'#ff2949', w:'#fffef6', t:'#b6e5ff', f:'#ff3047', z:'#a1193d',
   m:'#535d89', b:'#303353', n:'#1c1d34', s:'#ff3047'},
];

const mask = [
  '.........kkkkkkkkk.........',
  '.......kkaaaaahhhhkkk......',
  '.....kkaaahhhhehhhhhdkk....',
  '....kaaehhhhheeehhhhhedk...',
  '...kahhheeeeerreeeeeerdk...',
  '..kahhrreerrrrrerrrrerrdk..',
  '..khhheeeeerrrrerrreeeridk.',
  '.khiieerrrreeeeeeeerriiidk.',
  '.khiiiirrrrrerrrereriiiiidk',
  'khriiiiiireeeerreeriiiiwidk',
  'krriiwwiiiiireeeeeiiiwwiidk',
  'keeiiwwwwwiiiireeiiiwwwiiek',
  'krriiwwwwwwwiiireiiwwwwiidk',
  'krdiiwwwwwwwwiiieiiwwwwiidk',
  'kddditwwwwwwwwiieiiwwwwiirk',
  '.keeiitwwwwwwwiieiitwwtiirk',
  '.kdddiitwwwwwtiidriitttiiek',
  '..kddiiitttttiieeriiiiiidk.',
  '..kjddiiiiiiiideerdeiiiddk.',
  '...kjjddiiiidrredrrdeejk...',
  '....kkeeererrreerrreeekk...',
  '.....kkjedreeeedeeerdkk....',
  '.......kkjddddeddddjkk.....',
  '.........kkjjjjjjjkk.......',
  '...........kkkkkkk.........',
];

// The left fist wraps around the anchor. The other hand shoots to the right.
const grip = [
  '..kkkkk..........',
  '.khhhhfk.........',
  'khffkffk.........',
  'kfkkkzfk.........',
  'kffzkffk.........',
  'kffzkzzk.........',
  '.kzzzzfkk........',
  '..kkkzffkk.......',
  '...kkhffzkk......',
  '....kkzzbbkk.....',
  '.....kkmmbbkk....',
  '......kkmbbbkk...',
  '.......kknnbbkk..',
  '........kkknbbkk.',
  '..........kkkkkkk',
];
const reach = [
  '.................kkk..',
  '...............kkffk..',
  '..............kffkk...',
  '..kkkkkkkkkkkkffzkkkk.',
  'kkbbbbmbbkffhffkzfffkk',
  'knnnbbbbbkffzzffzkkk..',
  '.kkknnnnnkzzkkkffk....',
  '...kkkkkkkkk...kkk....',
];
const swingPose = [
  '.............kkkkkkkkkkk..........',
  '............krrrrrrrrrrrk.........',
  '...........kmbrdrrrrrrrrk.........',
  '..........kmbrrsrrrsrrrsk.........',
  '..........kbbrrrsrrsrrsrdk........',
  '.........knnbrrsrsssssrsdk........',
  '.........knnddrrssrsrssrdk........',
  '..kkk....knnddrrsrsssrsrdk..kkkk..',
  '.kfffk...knnddrsrsrsrsrsdk.kmmmbk.',
  '.khffk...kkbbdrrrsrrrsrdkkkmbbbbk.',
  '.kffzzkkkbbnnrrrrrrrdddkmbbbbbnk..',
  '..kfzzznnbbbnnnkkkkkkmbbbbnbbnk...',
  '...kzkkbnbbbnnnbbbbbbbbbnnnkkk....',
  '...kk.knbbbnnkkknnnbnnnkkkffk.....',
  '......knnnnkk...kkkkkkkkkffzk.....',
  '.......kkkk............khffzk.....',
  '......................khffzzk.....',
  '......................kfffzkk.....',
  '.......................kffzzk.....',
  '.......................kzzffzk....',
  '........................kkkkkk....',
];

const runner = [
  '..........kkkkkk.......',
  '........kkhaahrdkk.....',
  '.......khrrrerrrrdk....',
  '......khrrrrerrriik....',
  '......kriirrerriwiik...',
  '......kriwiireiwwiik...',
  '......kriwwwiiiwwiik...',
  '......kriwwwwiiwwiik...',
  '......kditwwtiiwtidk...',
  '.......kdiiiidiiidk....',
  '........kkddrerdkk.....',
  '....kkkkkkkjjjkkk...kk.',
  '...khffbbrssrssrbkkkfk.',
  '...kzzknbrrsssnnbffzffk',
  '....kk.knrdssrdkkkzzkk.',
  '.kkk...knbrrrdk...kk...',
  'kffkkkbbbnnkkbmbbk.....',
  'kzzbnbbnnkk.kkbbnk.....',
  '.kzkkkkkk....kzzk......',
  '..k..........kzffk.....',
  '..............kkkk.....',
];
const heroes = suits.map(palette => {
  const [head, fist, hand, body] = [mask, grip, reach, swingPose].map(rows => sprite(rows, palette));
  const cover = layer(44, 43, ctx => {
    ctx.drawImage(fist, 0, 10);
    ctx.drawImage(hand, 21, 21);
    ctx.drawImage(body, 2, 22);
    ctx.drawImage(head, 8, 0);
  });
  const tucked = runner.slice();
  tucked.splice(11, 5,
    '....kkkkkkkjjjkkk......',
    '...khffbbrssrssrbkk....',
    '...kzzknbrrsssnnbbk....',
    '....kk.knrdssrdkffzk...',
    '.kkk...knbrrrdkkzzzk...',
  );
  return {cover, ready: sprite(tucked, palette), firing: sprite(runner, palette)};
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

export function city(night) {
  // Seeded placement keeps the rooftops in the same place between themes.
  let seed = 57;
  function rand(max) {
    seed = seed * 16807 % 2147483647;
    return Math.floor(seed / 2147483647 * max);
  }
  const sky = layer(320, 160, ctx => {
    const tones = night
      ? ['#17203e','#283369','#3d4192','#71449b','#bf5999','#fa8b86']
      : ['#4e61af','#a779be','#e885a3','#ff9579','#ffb36b','#ffe598'];
    const dusk = ctx.createLinearGradient(0, 0, 0, 115);
    tones.forEach((c, i) => dusk.addColorStop(i / 5, c));
    for (let y = 0; y < 160; y+=4) rect(ctx, dusk, 0, y, 320, 4);
    for (let i = 0; i < 70; i++) {
      const x = rand(320), y = rand(62);
      if (i % 13 === 0) star(ctx, x, y, 1);
      else rect(ctx, '#fff9', x, y, 1, 1);
    }
    if (night) {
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
        rect(ctx, night ? '#91529f' : '#ffc3ae', cx, y+i*3, width, 3);
        rect(ctx, night ? '#b369a6' : '#ffddac', cx-4, y+i*3+3, width+9, 1);
      }
    }
  });
  const layers = [night ? '#94589a' : '#d67883', night ? '#554581' : '#945b90',
    night ? '#302d63' : '#51427b', ink].map((color, depth) => layer(480, 160, ctx => {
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
  // A line to a high anchor, silk trailing in the wind.
  for (let y = 0; y < 68; y++) {
    const x = Math.round(2 + .16*y);
    rect(ctx, ink, x, y, 3, 1);
    rect(ctx, white, x, y, 2, 1);
  }
  for (let x = 85; x < 99; x++) rect(ctx, white, x, 91 + Math.sin(x*.4)*1.4, 1, 2);
  ctx.drawImage(web, 96, 87, 12, 8);
  ctx.drawImage(heroes[Number(night)].cover, 4, 40, 88, 86);
  ctx.drawImage(rocket, 255, 84, 34, 16);
  ctx.drawImage(rocket, 232, 103);
  ctx.drawImage(title, 77, 22);
  star(ctx, 63, 35, 2);
  star(ctx, 237, 17, 3);
  star(ctx, 245, 13, 1);
  star(ctx, 45, 123, 2);
}

export function playfield(ctx, state, night) {
  const { t, lives, y, boss, shots, threats, sparks, hurt } = state;
  for (const item of threats) {
    const icon = item.kind === 'heart' ? heart : item.kind === 'armor' ? armored : rocket;
    const x = Math.round(item.x), y = Math.round(item.y);
    if (icon === heart) {
      disc(ctx, white, x, y, 8);
      star(ctx, x+6, y-7, 2);
    }
    ctx.drawImage(icon, x-Math.floor(icon.width/2), y-4);
  }
  for (const shot of shots) {
    ctx.drawImage(web, Math.round(shot.x)-4, Math.round(shot.y)-1);
  }
  if (boss) {
    const x = Math.round(boss.x), y = Math.round(boss.y);
    ctx.drawImage(moth, x-27, y-17, 54, 34);
    if (boss.flash > 0) star(ctx, x-18, y, 6);
    rect(ctx, ink, 93, 18, 134, 6);
    rect(ctx, '#ff475e', 94, 19, Math.ceil(132 * boss.hp / boss.max), 4);
  }
  if (hurt > 0) {
    disc(ctx, '#7ce7ff88', 43, y, 13);
    star(ctx, 52, y-9, 2);
  }
  const hero = heroes[Number(night)];
  ctx.drawImage(state.reload > 0 ? hero.firing : hero.ready, 31, Math.round(y)-10);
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
