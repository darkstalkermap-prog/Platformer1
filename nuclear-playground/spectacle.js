// Instantaneous effects only. The simulation owns positions, time and damage.
window.Spectacle = (() => {
  'use strict';
  const { sin, cos, sqrt, floor, round, min, max, abs, PI } = Math;
  const clamp = x => max(0, min(1, x));
  const ease = x => 1 - (1 - clamp(x)) ** 3;
  const frac = x => x - floor(x);
  const random = i => frac(sin(i * 37.731 + 4.79) * 36752.314);

  function rect(c, color, x, y, w, h) {
    c.fillStyle = color;
    c.fillRect(round(x), round(y), round(w), round(h));
  }

  function line(c, color, ax, ay, bx, by, size = 1) {
    const n = max(1, Math.ceil(max(abs(bx - ax), abs(by - ay)) / size));
    const off = size >> 1;
    c.fillStyle = color;
    for (let i = 0; i <= n; i++) {
      c.fillRect(round(ax + (bx-ax) * i/n) - off, round(ay + (by-ay) * i/n) - off, size, size);
    }
  }

  function oval(c, color, x, y, rx, ry) {
    c.fillStyle = color;
    x = round(x); y = round(y); ry = round(ry);
    for (let j = -ry; j <= ry; j++) {
      const r = round(rx * sqrt(1 - (j / (ry + .25)) ** 2));
      c.fillRect(x-r, y+j, r*2+1, 1);
    }
  }

  // Scan-convert the front or back of a ring so that its outline is always connected.
  function arc(c, color, x, y, rx, ry, side, width = 1) {
    rx = round(rx); ry = round(ry);
    x = round(x); y = round(y);
    if (ry < 1 || rx < 1) return;
    c.fillStyle = color;
    for (let i = 0; i <= ry; i++) {
      const r = round(rx * sqrt(1 - (i / ry) ** 2));
      const inner = round(max(0, (rx - width) * sqrt(max(0, 1 - ((i + width) / ry) ** 2))));
      c.fillRect(x - r, y + side*i, r - inner + 1, 1);
      c.fillRect(x + inner, y + side*i, r - inner + 1, 1);
    }
  }

  function halo(c, x, y, w, h, color, strength) {
    if (strength <= 0 || w < 1 || h < 1) return;
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    c.globalAlpha *= strength;
    const grad = c.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0, color);
    grad.addColorStop(.52, color + '77');
    grad.addColorStop(1, color + '00');
    c.fillStyle = grad;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }

  // Bake tiny lobed, faceted cloud sprites once. Lighting from below reveals
  // the curl at each puff's edge. Rows run from cold soot to incandescent gas.
  const CELL = 64, SOOT = 0, FIRE = 30, STORM = 31, WIND = 32, DUST = 33;
  const palettes = [
    '281d39 422b46 633447 833d45 ad4240 d24931 f95b24 ff8325 ffa927 ffd341 ffe96a fff6a4 fffbc8 fffff0',
    '332a45 463651 56405b 6e5366 896571 9d7b82 bd9492 e9b89d',
    '1e2147 2f305c 41406f 565389 7068a1 8981b8 aaa2dc cac3ec',
    '363267 504d84 666798 8184b6 9b9cd3 b7c2e3 d6ebf4 edffff',
    '663749 84454b a35545 b96c4d d88c51 eba864 f7c282 ffe2a8'
  ].map(s => s.split(' ').map(v => parseInt(v,16)));
  let sheet;
  function makeSheet() {
    const canvas = document.createElement('canvas');
    const w = canvas.width = CELL * 6, h = canvas.height = CELL * (DUST+1);
    const g = canvas.getContext('2d'), frame = g.createImageData(w,h);
    const pixels = frame.data;
    const table = new Float32Array(4096);
    for (let i = 0; i < table.length; i++) table[i] = random(i) - .5;
    function grain(x, y) {
      const i = (floor(x) + floor(y) * 67) & 4095;
      const u = frac(x), v = frac(y);
      return (table[i]*(1-u) + table[(i+1)&4095]*u) * (1-v)
        + (table[(i+67)&4095]*(1-u) + table[(i+68)&4095]*u) * v;
    }
    for (let k = 0; k < 6; k++) {
      // A large central lobe surrounded by partially overlapping smaller rolls.
      const lobes = [[0,0,23]];
      for (let j = 0; j < 10; j++) {
        const a = (j + k*.43 + random(j+k*10)*.4) * PI/5;
        const r = 8 + random(j+k*31)*7;
        const d = 28 - r + random(j+k*17)*3;
        lobes.push([cos(a)*d, sin(a)*d, r]);
      }
      for (let py = 0; py < CELL; py++) for (let px = 0; px < CELL; px++) {
        const u = px + k*77, v = py + k*15;
        const fine = grain(u*.43, v*.43);
        const coarse = grain(u*.125, v*.125);
        const x = px-32 + 5*coarse + 2*fine;
        const y = py-32 + 6*grain(u*.096+16,v*.15) - 2*fine;
        let depth = 0, light = 0;
        for (let j = 0; j < lobes.length; j++) {
          const l = lobes[j], r=l[2], dx=x-l[0], dy=y-l[1];
          const z = r*r - dx*dx - dy*dy;
          if (z > depth) {
            depth = z;
            light = (dy + dx*(k%2 ? -.32 : .32)) / r;
          }
        }
        if (!depth) continue;
        const turbulence = coarse*.34 + fine*.17 + grain(u*.055,v*.068)*.43;
        const bright = light*.36 + y*.009 + turbulence;
        const cool = clamp(.53 - bright*.85 - (depth < 20 ? .08 : 0));
        for (let row = 0; row <= DUST; row++) {
          let color;
          if (row > FIRE || row < 3) {
            color = palettes[row > FIRE ? row-FIRE+1 : 1][round(cool*7)];
          } else {
            const temperature = (row - 6) / 21 + bright*.54;
            color = temperature < .09
              ? palettes[1][round(cool*5)]
              : palettes[0][round(clamp(temperature)*13)];
          }
          const p = 4 * ((row*CELL+py)*w + k*CELL+px);
          pixels[p] = color >> 16; pixels[p+1] = color >> 8 & 255;
          pixels[p+2] = color & 255; pixels[p+3] = 255;
        }
      }
    }
    g.putImageData(frame,0,0);
    return canvas;
  }
  function puff(c, k, row, x, y, w, h, opacity=1) {
    if (opacity <= 0 || w < 1 || h < 1) return;
    const alpha = c.globalAlpha;
    c.globalAlpha = alpha * min(1,opacity);
    const sy = round(max(SOOT,min(DUST,row))) * CELL;
    c.drawImage(sheet, (k % 6)*CELL, sy, CELL,CELL, round(x-w/2),round(y-h/2),round(w),round(h));
    c.globalAlpha = alpha;
  }

  function shock(c, t, radius, ground = 0) {
    if (t < 0 || t >= 1) return;
    const r = radius * (1 - (1-t)**1.4);
    c.save();
    c.globalAlpha *= (1 - t*t) * .84;
    c.save();
    c.globalAlpha *= .53;
    arc(c,'#fffabc',0,1,r,r*.88,-1,1);
    arc(c,'#ffbe52',0,1,r-5,r*.88-5,-1,2);
    c.restore();
    const s = sqrt(max(0, r*r-ground*ground));
    for (const side of [-1,1]) {
      arc(c,'#ff984b',0,ground,s,s*.23,side,3);
      arc(c,'#fff9c2',0,ground,s+1,s*.23+1,side,1);
      arc(c,'#ffd053',0,ground,s*.9,s*.19,side);
    }
    c.restore();
  }

  // A burst of descending incandescent streamers beyond the central fireball.
  function streamers(c,t,seed,reach,count) {
    if (t <= 0 || t >= 1) return;
    const alpha = c.globalAlpha;
    for (let i=0; i<count; i++) {
      const a = (i + random(seed+i)) * PI/count;
      const dist = reach * (.55+.45*random(seed+i*3));
      const vx = cos(a)*dist, vy = -sin(a)*dist;
      const end = clamp(t*1.65);
      for (let j=0; j<11; j++) {
        const p = t + (end-t)*j*.1;
        const x = vx * p, y = vy * p + 23*p*p-6;
        if (y>0) continue;
        const size = j===10 ? 3 : 2;
        c.globalAlpha = alpha * (1-t) * (.4 + .06*j);
        rect(c,j>8?'#fffed6':'#ffbd33',x,y,size,size);
      }
    }
    c.globalAlpha = alpha;
  }

  const crown = [
    [-75,-6,82,73,19], [73,-9,88,74,19], [43,-28,83,66,21],
    [-39,-31,92,69,20], [0,-37,102,69,23],
    [-98,7,61,56,15], [98,7,59,55,14], [-63,8,91,74,20],
    [60,5,91,80,21], [0,0,124,96,27],
    [-92,22,63,48,14], [88,23,63,49,13],
    [43,18,78,69,18], [-43,16,75,69,18], [0,18,81,63,26]
  ];

  function nuke(c,t,seed,ground) {
    if (t>=6.5) return;
    const rise = ease(t/1.85);
    const lift = 13+132*rise + 8*max(0,t-1.45);
    const size = .22 + .76*ease(t/1.4) + .025*t;
    const cool = max(0,t-1.28) * 6.7;
    const fade = clamp((6.5-t)/2.4);
    const drift = max(0,t-2)**2;
    const bright = clamp((3.6-t)/1.7);
    const airburst = ground>155;
    const base = airburst ? 0 : ground*ease(t/(.08+ground/280));
    c.globalAlpha *= fade;
    halo(c,0,-lift*.8,195*size,176*size,'#ff711a',bright*.88);
    halo(c,0,-12,152,92,'#ffb436',bright*.8);
    shock(c,t/.78,180,ground);
    streamers(c,t/.79,seed,161,24);

    // Column and collar. The steam rolls up from the base, narrows and
    // spills outward again where it meets the broad crown.
    const neck = lift*.86 + base;
    c.save();
    c.beginPath();
    c.rect(-140,-260,280,265+ground);
    c.clip();
    for (let i=0;i<12;i++) {
      const u = i/11, y = base-u*neck;
      const w = (45+110*(u-.45)**2)*size;
      puff(c,i,20-cool,sin(i+t*2)*4,y,w,45*size);
    }
    for (const side of [-1,1]) {
      for (let i=0;i<10;i++) {
        const u = frac((i+.26*side)*.1 + t*.39);
        const x = side * (15 + 55*(u-.44)**2 + sin(u*16 + side*t*3)*5 + drift*.54) * size;
        const y = base-u*neck;
        const w = (25 + random(seed+i*side)*14 + drift*.8) * size;
        puff(c,i,13+4*sin(i*4)-cool,x,y,w,w*1.24);
      }
    }
    for (let i=0; i<9; i++) {
      const u = i/8, w = (24+95*(u-.34)**2)*size;
      puff(c,i,29-cool*1.25,3*sin(8*u+t*3),base-neck*u,w,max(44*size,neck/5));
    }
    c.restore();
    if (t>.32 && t<2.55) {
      const s=clamp((t-.32)/1.6);
      const y=(base-lift)*.47, r=35+59*s;
      c.save();
      c.globalAlpha *= sin(PI*(t-.32)/2.23)*.72;
      arc(c,'#fff2bd',0,y,r,r*.145,1,2);
      arc(c,'#ffe4b4',-7,y+4,r*.76,r*.13,1);
      c.restore();
    }

    // Broad backlit canopy with a thinner heated lower lip and tumbling curls.
    const wobble = .8+rise*.2;
    for (let i=0; i<crown.length; i++) {
      const [x,y,w,h,heat] = crown[i];
      const phase = t*(1.9 + .5*random(seed+i)) + i*2.3;
      puff(c,i,heat+sin(phase)*1.8-cool,
        (x + sin(phase)*4)*size + drift*(.6+random(seed+i)*.7),
        -lift + (y+5*cos(phase))*size,
        w*size, (h+5*sin(phase))*size*wobble);
    }
    for (let i=0; i<25; i++) {
      const p = (i-12)/12, a = t*2.25 + i*2.72;
      const x = (113*p + sin(a)*6)*size + drift;
      const y = -lift + (37 - 15*p*p + 7*cos(a))*size;
      const d = (19 + 18*random(seed+i*9))*size;
      puff(c,i,10+(1-abs(p))*12+sin(a)*3-cool,x,y,d,d*.96);
    }
    for (let i=0; i<24; i++) {
      const p = (i-11.5)/11.5, a=i*4.3 + t*2;
      const x = (96*p + sin(a)*9)*size + drift;
      const y = -lift + (-13 + random(seed+i)*36 - 11*abs(p) + cos(a)*8)*size;
      const w = (19 + 23*random(seed+i*7))*size;
      puff(c,i,27-abs(p)*11+cos(a)*3-cool*1.2,x,y,w,w*.89);
    }
    halo(c,0,-lift+size*19,76*size,56*size,'#ffef5a',bright*.32);

    // Rolling dust skirt sweeps sideways, crossing in front of the stem.
    const contact = t-ground/280;
    const spread = ease(contact/.98);
    if (!airburst && contact>0) for (let i=0;i<34;i++) {
      const p = (i-16.5)/16.5;
      const u = random(i*17+seed);
      const x=p*(18+89*spread+6*t);
      const y=ground-3-(8+u*15)*(1-abs(p)) - t*(1+u*3);
      const d=(25+u*35)*(1-.45*abs(p))*(.3+.7*spread);
      puff(c,i,19-abs(p)*10+2*cos(i+t*3)-cool*1.4,x,y,d*1.23,d,clamp((5.2-t)/1.85)*clamp(contact*8));
    }
    if (t<.9) {
      const a = clamp((.9-t)*1.4), r=27+58*ease(t/.5);
      halo(c,0,-16,142,85,'#ffdb33',a*.91);
      puff(c,1,30,0,-18,r*1.55,r,a);
      halo(c,0,-19,r*.82,r*.56,'#fffbd4',a);
    }
    // Loose wisps detached from the dark, cooling rim.
    for (let i=0;i<18;i++) {
      const f = frac(i*.53+t*.43);
      const dir = i%2 ? 1 : -1;
      const d = 8+f*19;
      puff(c,i,SOOT,dir*(84+f*44)*size+drift, -lift+(11-f*61+random(seed+i)*24)*size,
        d,d*.88,sin(f*PI)*clamp(t-.26)*.6);
    }
  }

  function meteor(c,t,seed) {
    if (t>=4.5) return;
    if (t < .8) {
      const x=(t-.8)*329, y=(t-.8)*518;
      halo(c,x-12,y-20,90,105,'#ff6a16',.88);
      // Blazing trail. Taper into a streak above the city.
      for (let i=48;i>=0;i--) {
        const u=i/48, a=t*9+i*.47;
        const dx=x-u*108 + sin(a)*6;
        const dy=y-u*170 + cos(a*1.8)*6;
        const d=16+45*(1-u);
        puff(c,i,22-17*u,dx,dy,d,d,1-u*.92);
      }
      for (let i=0;i<21;i++) {
        const u=frac(t*1.73+random(seed+i));
        const dx=x-140*u + (random(i*7)-.5)*76;
        const dy=y-220*u;
        const len=8+random(i*12)*42;
        line(c,i%3?'#ff9a25':'#fff496',dx,dy,dx-len*.63,dy-len,1+i%2);
      }
      for (let i=28;i>=0;i--) {
        const u=i/28;
        const dx=x-u*76+3*sin(i*.65-t*17), dy=y-u*118;
        puff(c,i,30-15*u,dx,dy,57-47*u,60-47*u);
      }
      oval(c,'#fff890',x,y,25,25);
      oval(c,'#ff7214',x,y-1,22,23);
      puff(c,1,12,x-2,y-3,46,46);
      puff(c,3,3,x-3,y-5,33,34);
      for (let i=0;i<6;i++) {
        const a=t*5+i*1.05;
        const dx=x+13*cos(a)-3, dy=y+13*sin(a)-3;
        const r=2+i%4;
        oval(c,'#ce4531',dx,dy,r+1,r+1);
        oval(c,'#41253b',dx-1,dy-1,r,r);
      }
      arc(c,'#ffffea',x,y,25,25,1,2);
      return;
    }
    const age=t-.8, size=ease(age/.57);
    const cool=max(0,age-.31)*12;
    c.globalAlpha*=clamp((3.7-age)/1.65);
    shock(c,age/.6,95);
    halo(c,0,-13,135,122,'#ff8d23',clamp(1.4-age));
    streamers(c,age/.89,seed,127,24);
    for (let i=0;i<29;i++) {
      const a=PI*(i+.1)/29;
      const r=(42+random(seed+i)*39)*size;
      const d=(20+random(seed+i*15)*29)*(.7+size*.37);
      const lift=age*(9+random(seed+i*5)*22);
      puff(c,i,13+sin(t*5+i)*3-cool,cos(a)*r+age*5,-sin(a)*r-lift,d,d);
    }
    for(let i=0;i<21;i++) {
      const a=PI*(i+.1)/21;
      const r=(16+random(seed+i*5)*40)*size;
      puff(c,i,26-(r/7)-cool,cos(a)*r+age*3,-sin(a)*r-age*21-6,52,54);
    }
    halo(c,0,-12,77,52,'#fff79d',clamp(1.33-age*2));
    for (let i=0;i<5;i++) {
      const x=(i-2)*13;
      puff(c,i,29-cool-abs(x)/3,x,-6-age*24,44,38,clamp(2.5-age));
    }
  }

  function storm(c,t,seed) {
    if (t>=2) return;
    const cloudY=-166+3*cos(t*4);
    const pulse=t<.67?0:t<1.1?1:2;
    const elapsed=t-[.24,.67,1.1][pulse];
    const alpha=clamp(1-elapsed/.31);
    const group=clamp((2-t)*1.8)*ease(t/.17);
    const intensity=elapsed<0?clamp(1+elapsed*6):alpha;
    c.globalAlpha*=group;
    halo(c,0,cloudY,160,85,'#393469',.59);
    // Wind-driven rain and a bruised purple thunderhead.
    for (let i=0;i<50;i++) {
      const f=frac(t*1.78+random(i+seed));
      const x=(random(seed+17*i)-.5)*150-17*f, y=cloudY+f*155;
      line(c,i%3?'#a0eaffb0':'#6550d08c',x,y,x-2,y+10);
    }
    for (let row=0;row<2;row++) {
      for (let i=0;i<11;i++) {
        const p=(i-5)/5;
        const x=p*85 + 4*sin(i*3+t*3);
        const y=cloudY-24+20*row + abs(p)*18 + 4*cos(t*5+i);
        const d=(77-39*abs(p))*(1-.29*row);
        puff(c,i+row,STORM,x,y,d*1.12,d);
      }
    }
    const startX=[-34,30,2][pulse], startY=cloudY+8;
    halo(c,startX,startY,85,36,'#7feaff',intensity*.89);
    if (elapsed<0 || elapsed>=.31) return;
    c.globalAlpha*=alpha;
    const points=[[startX,startY]];
    let bx=startX, by=startY;
    for (let i=1;i<=16;i++) {
      const f=i/16;
      bx=(1-f)*startX + (random(i+seed+pulse*79)-.5)*min(49,260*f,200*(1-f));
      by=(1-f)*startY + (random(i+seed*5)-.5)*6;
      points.push([bx,by]);
    }
    // Each return stroke takes a new route, held steady for its afterglow.
    halo(c,0,-76,58,125,'#745cff',.66);
    for (let i=2;i<14;i+=2) {
      const [x,y]=points[i];
      const sign=i%4?-1:1;
      let ox=x, oy=y;
      for(let j=1;j<=5;j++) {
        const fx=x+sign*j*9+random(j*16+i)*15, fy=y+j*10;
        line(c,j<=2?'#f5ffff':'#a4f6ff',ox,oy,fx,fy,j===1?2:1);
        ox=fx; oy=fy;
      }
    }
    c.beginPath();
    c.moveTo(...points[0]);
    for (let i=1;i<points.length;i++) c.lineTo(...points[i]);
    c.lineJoin='round';
    c.lineCap='round';
    c.strokeStyle='#8064ff52'; c.lineWidth=16; c.stroke();
    c.strokeStyle='#4ccaff78'; c.lineWidth=9; c.stroke();
    for (const [color,w] of [['#96f5ff',4],['#fffffc',2]]) {
      for(let i=1;i<points.length;i++) line(c,color,...points[i-1],...points[i],w);
    }
    halo(c,0,0,57,40,'#b6ffff',.93);
    for(let i=0;i<12;i++) {
      const a=PI*i/12, d=18+27*random(seed+i);
      line(c,'#cbffff',0,0,d*cos(a),-d*sin(a)*.64,2);
    }
    oval(c,'#fbffff',0,0,13,4);
    arc(c,'#e4ffff',0,0,12+elapsed*125,3+elapsed*25,1,2);
  }

  const windColors = ['#352d63','#48417b','#535686','#626da0','#7685b3','#9eb2d5','#cbdcf0','#f1f9ff'];
  function twister(c,t,seed) {
    if(t>=4.48)return;
    const scale=ease(t/.52)*clamp((4.48-t)*2.29);
    c.globalAlpha*=clamp(scale*1.7);
    const height=192+6*sin(t*4);
    const center=u=>u*(10*sin(u*8+t*3.4)+7*sin(2.2*t+seed));
    const radius=u=>scale*(9+u*12+u**3*60+4*sin(u*18+t*8));
    // Spin cloud fragments behind the funnel's rotating horizontal ribbons.
    for (let i=0;i<26;i++) {
      const a=i*.75+t*2.95, u=.82+.18*random(seed+i);
      const d=(34+28*random(i*7))*scale;
      puff(c,i,STORM,center(u)+cos(a)*radius(u)*1.39,-height*u+10*sin(a),d*1.21,d);
    }
    for (let j=0;j<height;j+=2) {
      const u=j/height, cy=-j, x=center(u), w=radius(u);
      const r=(j+t*42+sin(j*.14+t*3)*2)%21;
      const bright=r>19?2:r>11?0:1;
      const offset=sin(j*.13+6*t)*w*.32;
      rect(c,windColors[bright],x-w,cy,w*2,2);
      rect(c,windColors[bright+1],x-w*.92,cy,w*1.53+offset,2);
      rect(c,windColors[bright+2],x-w*.83,cy,w+offset,2);
      rect(c,windColors[bright+3],x-w*.75,cy,w*.45+offset,2);
    }
    for (let i=0;i<24;i++) {
      const u=frac(i/24 + t*.24);
      const x=center(u), y=-u*height, r=radius(u);
      const a=i*6.74+t*8;
      const d=(1-abs(sin(a)))*.24;
      arc(c,windColors[3+i%4],x,y-4,r*(1.05+d),4+u*8,1,i%3?1:2);
    }
    for (let i=0;i<12;i++) {
      const a=i*PI/12, f=frac(i/12+t*.74);
      const d=(26+7*cos(2*PI*f))*scale;
      puff(c,i,STORM,center(1)+cos(a)*radius(1),-height-3+sin(a)*7,d*1.5,d*.7);
    }
    for (let i=0;i<42;i++) {
      const u=frac(t*.47+random(seed+i));
      const a=i*.83-t*8, d=(18+28*random(seed+i*16))*scale;
      const r=radius(u)+d;
      const x=center(u)+cos(a)*r, y=-u*height+sin(a)*10;
      if(i%3===1) {
        const w=(5+9*u)*scale;
        puff(c,i,WIND,x,y,w*1.6,w,.82);
      } else {
        line(c,i%2?'#ecf6ff':'#838dd2',x,y,x+sin(a)*r*.35,y+4,i%4?1:2);
      }
    }
    for(let i=0;i<14;i++) {
      const a=i*2.4+t*7, w=(15+random(seed+i)*15)*scale;
      puff(c,i,DUST,cos(a)*scale*28,-6+5*sin(a),w,w*.85);
    }
  }

  function quake(c,t,seed) {
    if(t>=2.27)return;
    c.globalAlpha*=clamp((2.27-t)*3);
    const radius=138*ease(t/.83);
    // Concentric pressure waves on the pavement.
    for(let i=0;i<4;i++) {
      const u=(t-i*.405)/.73;
      if(u<0||u>=1)continue;
      c.save();
      c.globalAlpha*=.88*(1-u);
      for(const side of [-1,1]) {
        arc(c,'#ffbb43',0,1,162*u,31*u,side,3);
        arc(c,'#fff1a5',0,0,163*u,31*u,side);
      }
      c.restore();
    }
    halo(c,0,0,radius,26,'#ff8219',.68);
    // Split along the road with short branching faults.
    for (const dir of [-1,1]) {
      const nodes=[[0,0]];
      for (let i=1;i<14;i++) {
        const x=dir*min(radius,i*11);
        const y=round((random(seed+i*dir)-.3)*17);
        if(i%3===0) {
          const d=(i%2?1:-1)*(10+random(i)*9);
          line(c,'#342034',x,y,x+9,y+d,3);
          line(c,'#342034',x+9,y+d,x+24,y+d-4,2);
          line(c,'#ff8539',x,y,x+9,y+d,1);
        }
        nodes.push([x,y]);
        if(abs(x)>=radius)break;
      }
      for(const [color,d] of [['#2b2036',7],['#a63f36',5],['#ff7d20',3],['#ffe96b',1]]) {
        for(let i=1;i<nodes.length;i++)line(c,color,...nodes[i-1],...nodes[i],d);
      }
    }
    for (let i=0;i<26;i++) {
      const x=(random(i*7+seed)-.5)*250;
      if (abs(x)>radius)continue;
      const cycle=frac(1.28*t+random(seed+i));
      const r=(14+22*random(i))*sin(PI*cycle);
      const y=-(14+35*random(seed+i*4))*cycle;
      puff(c,i,DUST,x+sin(t*3+i)*5,y,r,r*1.28,1.12-cycle);
    }
  }

  function ufo(c,t,seed) {
    if (t>=5) return;
    const enter=1-ease(t/.71), leave=clamp((t-3.74)/1.1)**2;
    const cx=20*enter+42*leave+3*sin(t*3+seed);
    const cy=-129+3*sin(4*t)-335*enter-598*leave;
    const beam=ease((t-.66)/.23)*clamp((3.77-t)*7);
    if(beam>0) {
      const h=11+(12-cy)*ease((t-.67)/.46);
      const r=39*beam;
      halo(c,0,cy*.42,r*2,121,'#3cffc5',.41*beam);
      c.save();
      c.globalAlpha*=beam;
      // Soft inner bands let structures, vehicles and fragments show through.
      for (let j=0;j<h;j+=2) {
        const f=j/h,w=r*(.4+f*.6);
        const x=cx*(1-f),y=cy+9+j;
        rect(c,'#6affbc49',x-w,y,2*w,2);
        rect(c,'#aeffcf4b',x-w*.56,y,w*1.12,2);
        rect(c,'#dbffce',x-w,y,1,2);
        rect(c,'#dbffce',x+w,y,1,2);
      }
      for(let i=0;i<6;i++) {
        const f=1-frac(t*1.25+i/6);
        const w=r*(.4+.6*f), y=cy+9+h*f;
        arc(c,'#49ffac',cx*(1-f),y,w,w*.21,1,2);
        arc(c,'#ffffffa8',cx*(1-f),y,w,w*.21,-1);
      }
      for(let i=0;i<25;i++) {
        const f=1-frac(t*.95 + random(seed+i));
        const x=cx*(1-f)+sin(t*3+i*7)*r*(.4+f*.6);
        const y=cy+9+h*f;
        rect(c,i%3?'#cefff8':'#74ff96',x,y,2,2+i%5);
      }
      halo(c,cx,cy+18,33,29,'#eaff95',.91);
      halo(c,0,cy+h+7,74,22,'#83ffa5',.93);
      c.restore();
    }
    c.translate(round(cx),round(cy));
    const edge='#211942';
    halo(c,0,-8,84,55,'#6d50fb',.52);
    // Underside, antigravity aperture, silver hull and canopy.
    oval(c,edge,0,3,44,13);
    oval(c,'#443775',0,4,40,10);
    oval(c,'#8f6ec4',0,7,29,7);
    oval(c,edge,0,11,21,6);
    oval(c,beam?'#54ffbd':'#54d9f2',0,11,18,4);
    oval(c,'#eaffde',0,12,14,2);
    oval(c,edge,0,-1,58,12);
    oval(c,'#593780',0,-1,56,10);
    oval(c,'#dcb9ff',0,-4,54,8);
    oval(c,'#fcf8ff',0,-5,49,7);
    oval(c,'#8f81df',2,-6,42,8);
    oval(c,edge,0,-9,31,7);
    oval(c,'#d063c4',0,-10,28,6);
    oval(c,edge,0,-17,24,18);
    oval(c,'#2cedd9',0,-17,22,16);
    oval(c,'#317ab7',1,-16,21,14);
    oval(c,'#29488e',2,-15,18,12);
    // Little green pilot peeking over the dashboard.
    const face=round(sin(t*3)*2);
    oval(c,edge,face,-18,12,10);
    oval(c,'#56ca66',face,-18,11,9);
    oval(c,'#c7ff78',face,-20,10,7);
    for(const side of [-1,1]) {
      oval(c,edge,face+5*side,-19,3,4);
      rect(c,'#fffce4',face+5*side-1,-21,2,2);
    }
    rect(c,edge,face-2,-14,4,1);
    rect(c,'#cffffa',-17,-25,4,6);
    rect(c,'#f4ffff',-14,-27,4,3);
    rect(c,'#a7f9ff',12,-24,2,3);
    oval(c,edge,0,-8,22,3);
    oval(c,'#9285db',0,-8,19,2);
    arc(c,edge,0,-5,54,10,1,3);
    for(let i=0;i<9;i++) {
      const a=PI*frac(i/9+t*.38);
      const x=cos(a)*51, y=sin(a)*10-4;
      oval(c,edge,x,y,5,3);
      oval(c,i%3?'#ffbf2f':'#ff5496',x,y,4,2);
      rect(c,'#fffedc',x-2,y-1,4,1);
    }
    if(beam)halo(c,0,14,27,14,'#80ffcb',.75*beam);
  }

  function draw(c,kind,x,y,age,seed=0) {
    if (age < 0 || age > 8) return;
    if (!sheet) sheet = makeSheet();
    c.save();
    c.imageSmoothingEnabled=false;
    c.translate(round(x),round(y));
    switch (kind) {
      case 'nuke': nuke(c,age,seed,max(0,318-y)); break;
      case 'meteor': meteor(c,age,seed); break;
      case 'storm': storm(c,age,seed); break;
      case 'twister': twister(c,age,seed); break;
      case 'quake': quake(c,age,seed); break;
      case 'ufo': ufo(c,age,seed); break;
    }
    c.restore();
  }
  // Prepare the reusable atlas during an idle moment when possible. draw()
  // also handles immediate interaction and browsers without idle callbacks.
  window.requestIdleCallback?.(()=>{ if (!sheet) sheet=makeSheet(); });
  return { draw };
})();
