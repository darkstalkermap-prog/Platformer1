// The city is painted once per district. Each layer stays at native pixel resolution.
const Scenery = (() => {
  const W = 480, H = 270, pi = Math.PI;
  // Zenith, horizon, cloud light, reflected light, shadow, deep shadow, city tint.
  const skies = [
    ['#39afed','#fff5ce','#fffde6','#ffebc5','#d8daf7','#adc8f0','#ffffff'],
    ['#56b5ea','#ffd897','#fff6d4','#ffddac','#efc3c2','#c6bcdc','#ffd7ae'],
    ['#34b3c9','#fdfac3','#ffffda','#e8f7d3','#acdfdf','#89c9d6','#abf2d2'],
    ['#3998de','#ffefcd','#fffade','#ffebd0','#d6dcfe','#afc3ef','#a7d6ff'],
    ['#6597df','#ffdeb2','#fff8cb','#fbd6a3','#f5bdac','#c0adcd','#ffd084'],
    ['#966dcd','#ffbf71','#ffecaf','#ffbd83','#f5928f','#bc76a0','#fa9064'],
    ['#614697','#ff997f','#ffc68e','#fc9285','#c55e8c','#824e93','#b8537c'],
    ['#303279','#cf80bf','#ebafc0','#aa76b7','#69539d','#50468b','#5450a5'],
    ['#18204c','#507fb8','#8796cf','#556aa7','#3a4e92','#313f7a','#243673'],
    ['#7c88db','#ffe59e','#fff8c4','#ffcf9e','#ffaf9f','#cf94bb','#f7ab9b']
  ];
  let brush, seed, d, menu, sky, p, current;
  function roll(n) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor(seed * n / 4294967296);
  }
  function mix(a,b,t) {
    const first = parseInt(a.slice(1),16), second = parseInt(b.slice(1),16);
    const v = [16,8,0].map(k => Math.round(((first >> k)&255)*(1-t)+((second >> k)&255)*t));
    return '#' + v.map(n=>n.toString(16).padStart(2,'0')).join('');
  }
  function palette() {
    const strength = [0,.17,.21,.18,.28,.4,.53,.61,.68,.26][d];
    const colors = {
      edge:'#545584', ink:'#424978', stone:'#ffc58b', wall:'#ffe0a7', light:'#fff3ba',
      side:'#c58587', ledge:'#ef9d6c', wine:'#8f536d', terra:'#df6560', tile:'#ff945f',
      teal:'#359ca2', copper:'#64d3b5', green:'#28798b', slate:'#526b9e', blue:'#699bc1',
      leaf:'#319b8f', bud:'#91ca74', pine:'#386988', flag:'#f95058', pane:'#87cbde'
    };
    const city = {};
    for (const key in colors) city[key] = mix(colors[key],sky[6],strength);
    city.glow = d>=5 && d<9 ? '#ffda82' : city.pane;
    return city;
  }
  function layer(width=W) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = H;
    brush = canvas.getContext('2d');
    return canvas;
  }
  function box(x,y,w,h,c) {
    brush.fillStyle = c;
    brush.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function line(x,y,X,Y,c,thick=1) {
    const n = Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))));
    for(let i=0;i<=n;i++) box(x+(X-x)*i/n, y+(Y-y)*i/n,thick,thick,c);
  }
  // Horizontal spans make hard-edged sloping roofs, domes and awnings.
  function slope(x,w,X,W2,y,h,c) {
    for(let j=0;j<h;j++) {
      const t = j/Math.max(1,h-1);
      box(x+(X-x)*t,y+j,w+(W2-w)*t,1,c);
    }
  }
  function oval(x,y,rx,ry,c,topOnly=false) {
    for(let j=-ry;j<=(topOnly?0:ry);j++) {
      const span = Math.round(rx*Math.sqrt(1-j*j/(ry*ry)));
      box(x-span,y+j,2*span+1,1,c);
    }
  }
  function skyLayer() {
    const canvas = layer();
    const mid = ['#87daf5','#a2ddf2','#8ee5db','#85c9ed','#ffccaa','#ffa089','#ef7e9c','#8268bb','#394f98','#ffada5'][d];
    for(let y=0;y<H;y+=3) {
      box(0,y,W,3,y<98?mix(sky[0],mid,y/98):mix(mid,sky[1],Math.min(1,(y-98)/96)));
    }
    if(d===7 || d===8 || d===6) {
      for(let i=0;i<100;i++) {
        const x=roll(W), y=roll(120);
        box(x,y,1,1,roll(3)?sky[2]:sky[3]);
        if(i%10===0) {
          box(x-1,y,3,1,sky[2]); box(x,y-1,1,3,sky[2]); box(x,y,1,1,'#fffdeb');
        }
      }
    }
    if(d!==0 && d!==2 && d!==3) {
      const x = [0,378,0,0,110,160,320,114,348,270][d];
      const y = [0,72,0,0,83,107,126,59,52,137][d];
      const r = [0,18,0,0,23,32,27,13,22,39][d];
      for(let i=4;i>0;i--) oval(x,y,r+i*7,r+i*7,'rgba(255,240,187,.075)');
      oval(x,y,r,r,d===8?'#dbf6ff':'#fff4be');
      if(d===8) {
        for (const [dx,dy,size] of [[-7,8,5],[7,-12,4],[13,-5,2],[-13,-4,3],[5,14,3]])
          oval(x+dx,y+dy,size,size,'#bddff6');
      }
    }
    return canvas;
  }
  // Scalloped edges and long flat bases keep the clouds distinct from the roofline.
  function cloud(x,y,s,flip=1) {
    const px = n => Math.round(n*s);
    function puff(u,h,a,b,c) {
      const cx=x+px(flip*u), cy=y-px(h), rx=px(a), ry=Math.max(1,px(b));
      for(let j=-ry;j<=Math.min(ry,y-cy);j+=2) {
        const w=Math.round(rx*Math.sqrt(1-j*j/(ry*ry)));
        box(cx-w,cy+j,2*w+1,Math.min(2,y-cy-j+1),c);
      }
    }
    for(const [u,h,a,b] of [
      [-73,4,21,4],[-61,5,12,11],[-43,13,15,17],[-27,11,13,12],[-14,23,10,14],
      [5,29,20,24],[29,21,13,17],[41,12,11,13],[59,9,12,11],[76,3,22,4]
    ]) puff(u,h,a,b,sky[2]);
    for(const [u,h,a,b] of [
      [-71,1,20,4],[-58,4,12,7],[-40,9,13,16],[-28,8,13,9],[-8,18,12,12],[10,29,15,19],
      [30,17,11,17],[42,9,10,13],[59,6,9,10],[67,1,18,4]
    ]) puff(u,h,a,b,sky[3]);
    for(const [u,h,a,b] of [[-10,16,13,14],[6,13,11,10],[18,8,13,12],[-23,8,14,6],[-50,7,13,6]]) puff(u,h,a,b,sky[2]);
    for(const [u,h,a,b] of [
      [-68,1,10,3],[-54,3,11,4],[-38,6,12,14],[-22,4,10,6],[-6,7,11,14],
      [9,8,8,9],[28,6,17,9],[39,7,9,6],[49,4,9,4],[61,2,14,2]
    ]) puff(u,h,a,b,sky[4]);
    puff(7,2,23,5,sky[5]);
    puff(30,1,17,4,sky[5]);
    puff(-33,2,13,5,sky[5]);
    box(x-px(85),y-1,px(161),3,sky[4]);
    box(x-px(54),y+2,px(72),2,sky[5]);
    box(x-px(28),y+4,px(65),1,sky[5]);
    box(x+px(32),y+3,px(21),1,sky[5]);
    box(x-px(92),y+4,px(32),1,sky[4]);
    box(x-px(78),y-px(8),px(39),1,sky[3]);
    box(x+px(27),y-px(6),px(50),1,sky[3]);
    box(x-px(12),y-px(19),px(35),1,sky[3]);
    box(x+px(76),y+2,px(26),1,sky[2]);
  }
  function cloudLayer() {
    // Overscan lets the clouds drift without a wrap seam.
    const canvas = layer(W+56);
    const lift = [0,-10,6,11,-19,5,4,0,8,-12][d];
    const size = [1,.75,1.1,.68,.53,.8,.58,.75,.5,.8][d];
    cloud(54+d%3*13,100+lift,1.1*size,1);
    cloud(476-d%4*11,87-lift,1.17*size,-1);
    cloud(109,143+lift,.66);
    if(d!==6 && d!==9) cloud(384,132-lift,.61,-1);
    cloud(50,160,.89);
    cloud(490,161,.75);
    for(const [x,y,w] of [[50,33,16],[132,93,25],[321,115,18],[365,23,11],[127,124,29],[354,85,30],[61,123,28],[183,156,34],[301,147,60]]) {
      box(x,y,w,1,sky[3]); box(x+w-6,y-2,11,1,sky[2]);
    }
    return canvas;
  }
  function distance() {
    for(let i=0;i<9;i++) cloud(i*68-5,179+roll(14),.35+roll(37)/100);
    for(let j=0;j<2;j++){
      const fill=mix(sky[4],p.pane,.32+j*.17);
      for(let x=0;x<W;x+=2) {
        const y=168+j*13+Math.round(Math.sin(x/28+d)*4+Math.sin(x/58+j)*8+Math.sin(x/15)*3);
        box(x,y,2,H-y,fill);
      }
    }
    for(let i=0;i<2;i++){
      let x=-10;
      const face=mix(sky[4],p.slate,.2+i*.15), side=mix(sky[4],p.slate,.31+i*.16);
      while(x<W) {
        const w=7+roll(18), h=3+roll(6), y=183+i*12-roll(17);
        box(x,y,w,H-y,face);
        box(x+w-4,y,4,H-y,side);
        slope(x+3,w-6,x-1,w+2,y-h,h,side);
        box(x+3,y-h-4,2,5,side);
        if(roll(4)===0){
          box(x+1,y-16,6,15,side);
          slope(x+3,1,x,8,y-28,13,side);
          box(x+3,y-29,1,4,side);
        }
        for(let j=2;j<w-5;j+=4) box(x+j,y+2,2,4,side);
        x+=w;
      }
    }
  }
  function flag(x,y,h) {
    box(x,y,1,h,p.ink);
    box(x+1,y+1,6,4,p.flag);
    box(x+7,y+2,4,3,p.flag);
    box(x+7,y+2,2,2,p.wine);
    box(x+10,y+1,2,2,p.flag);
    box(x,y-1,1,2,p.light);
  }
  function arch(x,y,w,h,c) {
    const r=Math.floor(w/2);
    oval(x+r,y+r,r,r,c,true);
    box(x,y+r,w,h-r,c);
  }
  function clock(x,y,r) {
    oval(x,y,r+2,r+2,p.wine);
    oval(x,y,r+1,r+1,p.ledge);
    oval(x,y,r,r,p.light);
    for (let i=0;i<12;i++) box(x+(r-1)*Math.cos(pi*i/6),y+(r-1)*Math.sin(pi*i/6),1,1,p.wine);
    line(x,y,x-3,y-2,p.ink); line(x,y,x+1,y-4,p.ink);
    box(x,y,2,2,p.wine);
  }
  function tower(x,y) {
    const l=x-14;
    box(l,y,30,110,p.stone);
    box(l+18,y,12,110,p.side);
    for(let k=0;k<3;k++) {
      const a=y+28*k;
      for(let j=0;j<4;j++) {
        const X=l+2+j*7;
        arch(X,a+5,5,16,j<2?p.wine:p.ink);
        box(X+1,a+9,2,11,p.slate);
        box(X-1,a+7,1,16,j<2?p.light:p.ledge);
      }
      box(l-2,a+22,34,4,p.wine); box(l-2,a+22,34,2,p.ledge); box(l-2,a+22,21,1,p.light);
    }
    box(l+1,y+27,17,21,p.wall);
    clock(x-5,y+37,8);
    for(const offset of [0,-3]) {
      box(l-3,y+offset,36,3,p.wine);
      box(l-3,y+offset,36,1,p.stone);
      box(l-3,y+offset,21,1,p.light);
    }
    slope(x-5,6,l-3,36,y-27,24,p.green);
    slope(x-5,3,l-3,20,y-27,24,p.teal);
    slope(x-5,2,l-2,4,y-27,24,p.copper);
    line(x-2,y-26,x+4,y-4,p.copper);
    box(x-5,y-32,6,6,p.wall); box(x-2,y-32,3,6,p.side);
    box(x-6,y-33,8,2,p.green); box(x-6,y-27,8,2,p.edge);
    slope(x-3,2,x-6,8,y-41,8,p.green);
    flag(x-2,y-51,12);
  }
  function dome(x,y,r) {
    oval(x,y,r,r,p.green,true);
    oval(x-3,y,r-3,r,p.teal,true);
    oval(x-5,y,r-6,r-1,p.copper,true);
    for (const a of [-.8,-.42,.12,.66]) {
      for(let j=0;j<r;j++) {
        const u = Math.round(Math.sqrt(r*r-j*j)*a);
        box(x+u,y-j,1,1,a>.5?p.edge:p.teal);
      }
    }
    box(x-4,y-r-5,9,6,p.stone); box(x+1,y-r-5,4,6,p.side);
    box(x-2,y-r-4,2,4,p.ink);
    oval(x,y-r-6,5,4,p.green,true);
    box(x,y-r-15,1,7,p.wine); box(x-1,y-r-14,3,2,p.light);
    box(x-r,y,r*2+1,58,p.wall); box(x+4,y,r-3,58,p.side);
    for(let i=-r+3;i<r-3;i+=6){
      arch(x+i,y+6,3,12,p.slate); box(x+i-1,y+8,1,10,i<4?p.light:p.ledge);
    }
    for(let i=-r+4;i<r-5;i+=9){
      arch(x+i,y+27,7,21,i<4?p.ledge:p.wine);
      arch(x+i+1,y+28,5,20,p.slate);
      box(x+i+3,y+30,1,18,p.stone);
      box(x+i,y+35,7,1,p.stone);
    }
    for (const v of [0,19]) {
      box(x-r-2,y+v,r*2+5,4,p.wine); box(x-r-2,y+v,r*2+5,2,p.ledge); box(x-r-2,y+v,r+6,1,p.light);
    }
  }
  function trees(x,y,r) {
    for(let i=0;i<7;i++) {
      const cx=x+roll(r*2)-r,cy=y-roll(r);
      oval(cx,cy+4,r,r,p.pine);
      oval(cx-1,cy+1,r,r,p.leaf);
      oval(cx-3,cy-2,r-3,r-3,p.bud);
      for(let k=0;k<3;k++) {
        const a=cx+i*k%r-5, b=cy-3+k*3;
        box(a,b,3,1,p.leaf);
        box(a+2,b-1,2,1,p.leaf);
      }
    }
  }
  function chimney(x,y,h) {
    box(x,y,6,h,p.side); box(x,y,3,h,p.wall);
    box(x-1,y,8,2,p.wine); box(x-1,y,4,1,p.terra);
    box(x+2,y+4,1,1,p.ledge);
  }
  function house(x,y,w,big) {
    const v=roll(5), h=big ? 12+roll(11) : 7+roll(8);
    const roof=[p.terra,p.terra,p.slate,p.blue,p.teal][v];
    const ridge=[p.tile,p.tile,p.blue,p.pane,p.copper][v];
    const shade=[p.wine,p.wine,p.edge,p.slate,p.green][v];
    const face=[p.stone,p.wall,p.ledge][roll(3)];
    box(x,y,w,H-y,face); box(x+w-9,y,9,H-y,p.side);
    for(let level=y+5;level<H;level+=big?18:13) {
      for(let j=x+4;j<x+w-5;j+=big?9:7) {
        box(j-1,level-1,5,9,p.side);
        box(j,level,3,7,p.ink);
        box(j,level+1,2,2,d>=5 && d<9 && !roll(2)?p.glow:p.blue);
        box(j,level+4,2,3,d>=5 && d<9 && !roll(2)?p.glow:p.slate);
        box(j-1,level+7,5,1,p.light);
        if(big && (j+level)%5===0) {
          box(j-2,level+8,7,2,p.wine);
          box(j-2,level+6,7,2,p.leaf);
          box(j-1,level+5,2,2,p.flag);
          box(j+2,level+6,2,1,p.light);
          box(j+4,level+7,1,4,p.leaf);
        }
      }
      if(big) box(x,level+11,w-9,1,p.light);
    }
    box(x-1,y,w+2,3,p.wine); box(x-1,y,w+2,1,p.stone);
    if(roll(5)) chimney(x+w-10,y-h-5-roll(7),15);
    if(big && !roll(2)) chimney(x+6,y-h-5,10);
    slope(x+5,w-11,x-2,w+4,y-h,h,shade);
    slope(x+5,w-16,x-2,w-4,y-h,h,roof);
    line(x+5,y-h,x-2,y-1,ridge);
    box(x+4,y-h-1,w-10,2,ridge);
    for(let i=3;i<h;i+=3){
      for(let j=5+roll(6);j<w-8;j+=5+roll(4)) box(x+j,y-h+i,2+roll(3),1,roll(2)?shade:ridge);
    }
    for(let i=8;i<w-9;i+=12) {
      const b=y-8;
      box(x+i-3,b+1,7,6,shade);
      box(x+i-3,b,6,6,p.stone);
      box(x+i-2,b+1,3,4,p.ink);
      box(x+i-2,b+2,2,2,p.glow);
      slope(x+i,1,x+i-4,9,b-3,4,shade);
      line(x+i-4,b,x+i,b-3,p.light);
    }
  }
  function pennants(x,y,w) {
    for(let i=0;i<w;i++){
      const b = y + Math.round(12*Math.sin(pi*i/w));
      box(x+i,b,1,1,p.edge);
      if(i%12===0) slope(x+i-3,7,x+i,1,b+1,8,[p.flag,p.light,p.teal][i/12%3]);
    }
  }
  function pavilion(x,y,r) {
    box(x-r,y,r*2,56,p.wall);
    box(x,y,r,56,p.side);
    for(let i=x-r+3;i<x+r-5;i+=8){
      arch(i,y+4,5,12,p.wine);
      box(i+1,y+7,2,8,p.glow);
    }
    for(let i=0;i<10;i++) {
      const w=r*2+10;
      slope(x-5+i,1,x-w/2+Math.round(i*w/10),Math.ceil(w/10),y-r,r,
        i%2 ? (i<5?p.flag:p.terra) : (i<5?p.light:p.stone));
    }
    box(x-r-5,y-1,r*2+10,2,p.wine);
    flag(x,y-r-15,16);
  }
  function garden(x,y,r) {
    oval(x,y,r,r,p.green,true);
    oval(x-1,y,r-2,r-2,p.pane,true);
    for(let i=-3;i<=3;i++) {
      for(let j=0;j<r;j++) {
        const k = Math.round(i*Math.sqrt(r*r-j*j)/4);
        box(x+k-2,y-j,2,1,p.copper);
        box(x+k,y-j,1,1,p.green);
      }
    }
    box(x-r,y,r*2,30,p.teal);
    for(let i=0;i<r*2-8;i+=8){
      arch(x-r+i+2,y+4,5,19,p.copper); box(x-r+i+3,y+6,3,14,p.green);
    }
    box(x-r,y,r*2,2,p.green);
    box(x-r,y,r*2,1,p.light);
    box(x-r+2,y-Math.floor(r*.33),r*2-4,1,p.green);
    box(x-r+8,y-Math.floor(r*.62),r*2-16,1,p.green);
    box(x-4,y-r-3,9,6,p.teal); box(x,y-r-11,1,10,p.green);
    oval(x,y-r-11,2,2,p.light);
  }
  function lighthouse(x,y) {
    for(let i=0;i<7;i++){
      const r=8+i;
      slope(x-r,r*2,x-r-1,r*2+2,y+12*i,12,i%2?p.terra:p.light);
      slope(x+2,r-2,x+2,r-1,y+12*i,12,i%2?p.wine:p.side);
      if(!(i%2)) arch(x-4,y+3+12*i,3,5,p.slate);
    }
    box(x-6,y-14,12,14,p.wall);
    box(x-4,y-11,8,7,p.light);
    box(x-1,y-12,2,9,p.stone);
    slope(x-1,2,x-9,18,y-24,10,p.terra);
    box(x-9,y-14,18,2,p.wine);
    box(x,y-31,1,8,p.edge);
    for(let i=-12;i<=12;i+=4) box(x+i,y-7,1,7,p.edge);
    box(x-12,y-7,25,1,p.edge);
    box(x-13,y-1,27,3,p.wine);
    box(x-13,y-1,18,1,p.stone);
  }
  function water(y) {
    box(0,y,W,H-y,p.blue);
    for(let i=0;i<100;i++){
      const x=roll(W), h=roll(H-y);
      box(x,y+h,3+roll(25),1,roll(3)?p.slate:p.glow);
    }
  }
  function sail(x,y,r) {
    box(x,y-r*2,1,r*2,p.ink);
    slope(x-2,1,x-r,r-2,y-r*2+3,r*2-7,p.light);
    slope(x+2,1,x+2,r-5,y-r*2+9,r*2-13,p.stone);
    slope(x-r-4,r*2+8,x-r+1,r*2-2,y-3,5,p.wine);
    box(x-r-3,y-2,r*2+6,1,p.terra);
    box(x-r-1,y+3,r*2+2,1,p.pane);
  }
  function mill(x,y,r) {
    slope(x-11,22,x-18,36,y,70,p.wall);
    slope(x+4,7,x+4,14,y,70,p.side);
    for(let i=0;i<3;i++) arch(x-4,y+13+i*16,5,9,p.slate);
    oval(x,y-2,13,14,p.terra,true);
    box(x-15,y-3,30,3,p.wine);
    for(let a=.5; a<pi*2;a+=pi/2) {
      const u=Math.cos(a),v=Math.sin(a);
      for(let z=8;z<=r;z++) line(x+z*u,y+z*v,x+z*u-7*v,y+z*v+7*u,z%5===0?p.ledge:p.light,2);
      line(x,y,x+r*u,y+r*v,p.wine,2);
    }
    oval(x,y,4,4,p.wine); oval(x-1,y-1,2,2,p.tile);
  }
  function wheel(x,y) {
    const pt=(r,a)=>[x+Math.round(r*Math.cos(a)),y+Math.round(r*Math.sin(a))];
    for(let i=0;i<16;i++) {
      const a=pi*i/8;
      line(x,y,...pt(45,a),p.wine);
      for(const r of [27,43,46]) line(...pt(r,a),...pt(r,a+pi/8),r===43?p.light:p.edge);
    }
    for(let i=0;i<16;i++){
      const [u,v]=pt(46,i*pi/8);
      box(u-4,v,9,8,p.wine);
      box(u-3,v+1,7,4,p.glow); box(u,v+1,1,4,p.wine);
      box(u-5,v,11,2,i%2?p.teal:p.terra);
      box(u-3,v+6,7,3,i%2?p.teal:p.terra);
    }
    line(x,y,x-20,y+70,p.edge,4); line(x,y,x+20,y+70,p.edge,4);
    oval(x,y,8,8,p.edge); oval(x,y,6,6,p.terra); oval(x,y,3,3,p.light);
  }
  function viaduct(y) {
    box(0,y,W,7,p.edge); box(0,y,W,1,p.stone);
    for(let x=-20;x<=W+20;x+=52){
      for(let j=0;j<20;j++){
        const w=Math.floor(25-Math.sqrt(400-(20-j)**2));
        box(x-w,y+6+j,w*2+2,1,p.edge);
      }
      box(x-6,y+26,12,45,p.edge);
      box(x-8,y+25,16,3,p.wine);
    }
  }
  function locomotive(x,y) {
    for(let i=0;i<4;i++){
      const a=x-i*40;
      box(a,y-14,38,13,p.edge);
      box(a-1,y-15,40,3,p.ink);
      for(let u=2;u<35;u+=6) box(a+u,y-11,4,5,p.glow);
      box(a,y-3,38,1,p.terra);
    }
    box(x+39,y-21,19,21,p.edge); box(x+37,y-22,23,3,p.ink);
    box(x+42,y-17,6,6,p.glow); box(x+50,y-17,5,6,p.glow);
    box(x+58,y-13,24,12,p.ink); box(x+82,y-10,2,4,p.glow);
    box(x+73,y-21,5,10,p.ink); box(x+72,y-22,7,3,p.edge);
    for(let i=0;i<7;i++) oval(x+73-9*i,y-30-i*4,4+i*2,4+i,sky[3]);
  }
  function observatory(x,y) {
    box(x-35,y,70,64,p.slate);
    oval(x,y,36,36,p.ink,true);
    oval(x-5,y,31,35,p.blue,true);
    oval(x-9,y,27,33,p.slate,true);
    box(x-5,y-35,16,36,p.ink);
    line(x-4,y-22,x-40,y-52,p.ink,10);
    line(x-4,y-21,x-41,y-52,p.blue,3);
    line(x-34,y-56,x-44,y-43,p.ink,7);
    line(x-35,y-56,x-45,y-43,p.glow,2);
    box(x-38,y,76,5,p.edge); box(x-38,y,76,1,p.glow);
    for(let i=-30;i<=30;i+=9) arch(x+i,y+11,5,11,p.glow);
  }
  function balloon(x,y,r) {
    oval(x,y,r,r,p.wine);
    oval(x-2,y,r-2,r,p.terra);
    oval(x-3,y,Math.ceil(r*.48),r,p.wall);
    oval(x-3,y,Math.ceil(r*.18),r,p.flag);
    line(x-4,y+r-1,x-2,y+r+5,p.wine);
    line(x+4,y+r-1,x+2,y+r+5,p.wine);
    box(x-3,y+r+5,7,4,p.wine);
    box(x-3,y+r+5,5,2,p.ledge);
  }
  function landmarks(){
    switch(d) {
      case 0:
        dome(menu?46:54,menu?136:147,menu?22:25); tower(menu?449:408,menu?98:112);
        break;
      case 1:
        pennants(23,128,137); pennants(160,128,135);
        pavilion(23,166,26); pavilion(160,166,32); pavilion(294,166,26);
        tower(371,122); pavilion(454,175,29);
        break;
      case 2:
        garden(58,158,29); garden(152,145,48); garden(376,154,35);
        for(let x=0;x<W;x+=38) trees(x,186+roll(12),12+roll(6));
        break;
      case 3:
        water(161); sail(109,178,23); sail(206,170,15); sail(301,180,18); lighthouse(394,103);
        break;
      case 4:
        mill(105,127,34); mill(339,147,27); mill(427,108,43);
        for(let x=0;x<W;x+=26) trees(x,195+roll(11),10+roll(5));
        break;
      case 5:
        wheel(347,126); pavilion(112,163,40); pavilion(52,180,25); pavilion(205,173,36);
        break;
      case 6:
        viaduct(157); locomotive(223,157);
        tower(60,119); dome(419,155,29);
        break;
      case 7:
        water(166); tower(444,117); dome(57,139,29);
        viaduct(147); sail(277,186,17); sail(136,173,12);
        break;
      case 8:
        observatory(132,139); dome(381,157,23);
        break;
      case 9:
        tower(55,134); dome(103,135,34); tower(148,121);
        balloon(212,79,10); balloon(362,100,16); balloon(428,67,8);
        break;
    }
  }
  function neighborhood() {
    const canvas=layer();
    distance();
    brush.globalAlpha=.94;
    landmarks();
    brush.globalAlpha=1;

    for(let x=-15; x<W;){
      const w=19+roll(24);
      house(x,(d===3 || d===7?224:201)+roll(15)-Math.round(Math.abs(x-240)*.07),w,false);
      x+=w-1;
    }
    if(!menu) box(0,0,W,H,sky[4]+'10');
    for(let i=0;i<9;i++) trees(roll(W),228+roll(11),7+roll(5));
    if(menu) {
      trees(150,223,11); trees(281,224,16); trees(465,224,15);
    }
    for(let x=-18;x<W;){
      const w=35+roll(32);
      house(x,235+roll(22)-Math.round(Math.abs(x-240)*.12),w,true);
      x+=w-1;
    }
    if(menu) {
      trees(361,265,14); trees(110,277,13);
    }
    // Haze softens the busy windows behind the courier, especially low in the frame.
    const haze = menu ? '#d4e5fd' : sky[4];
    for(let y=0;y<H;y++){
      const opacity=menu ? Math.max(0,Math.min(44,(y-85)*.35)) :
        44+Math.min(46,y*.22)+Math.min(24,Math.max(0,(y-140)*.5));
      box(0,y,W,1,haze+Math.round(opacity).toString(16).padStart(2,'0'));
    }
    return canvas;
  }
  function birds(t) {
    const moves=[-2,-1,0,2,1,-1];
    const shift=Math.floor(12*Math.sin(t/5));
    const gulls = menu ? [[101,111,4],[115,105,3],[127,112,3],[317,119,4],[332,114,3]] :
      [[79,59,3],[93,53,4],[100,65,3],[324,40,3],[338,33,3]];
    gulls.forEach(([bx,y,r],i)=>{
      const x=bx+(i<3?shift:-shift), dy=moves[(Math.floor(t*4)+i)%moves.length];
      y+=Math.round(2*Math.sin(t*1.7+i*.4));
      line(x-r,y+dy,x,y,p.slate); line(x,y,x+r,y+dy,p.slate);
      box(x-1,y,3,1,p.slate); box(x-1,y-1,2,1,sky[2]);
    });
  }
  // One cached view is enough for all ten levels of a district. Time is in seconds.
  function draw(ctx, district, time=0, title=false) {
    if(!current || d!==district || menu!==title) {
      d=district;
      menu=title;
      seed=125+337*d;
      sky=skies[d];
      p=palette();
      current={back:skyLayer(),clouds:cloudLayer(),city:neighborhood()};
    }
    brush=ctx;
    ctx.drawImage(current.back,0,0);
    ctx.drawImage(current.clouds,-28+Math.round(23*Math.sin(time*.06)),0);
    if(d!==7 && d!==8) {
      birds(time);
    } else {
      for(let i=0;i<6;i++) {
        const x=22+81*i, y=27+(37*i)%58;
        if(Math.sin(time*1.8+i*5)>.86) {
          box(x-1,y,3,1,sky[2]); box(x,y-1,1,3,sky[2]); box(x,y,1,1,'#fffdeb');
        } else box(x,y,1,1,sky[3]);
      }
    }
    ctx.drawImage(current.city,0,0);
  }
  return {draw};
})();
