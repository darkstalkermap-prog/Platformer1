// Pixel architecture for the city skyline. Each seed keeps its silhouette in all three skies.
window.Facades = (() => {
  const palettes = [
    // Ink, side wall, recess, concrete, fascia, rim light, sun, lamps, cool lamps.
    ['#201b39','#392d54','#292644','#715171','#b56b7b','#ffae73','#fff0a6','#ffb564','#79e7ed'],
    ['#172741','#304769','#1e3758','#687d96','#afafad','#ffe6a1','#fffbd6','#ffc878','#91f5ff'],
    ['#100e29','#201c44','#151733','#444273','#735495','#e984bb','#ffc5c3','#ffb658','#58efff']
  ];
  // Tall glass mirrors the horizon as successive strips of sunset, sky or neon.
  const reflections = [
    [
      ['#ffcd7c','#ef9074','#c2617b','#814f7c','#4d446c','#343658'],
      ['#ffa885','#c783a2','#776994','#59568b','#3d4979','#2c3257'],
      ['#ffdda0','#ef9d75','#a56673','#665375','#455073','#2d3a5b']
    ],[
      ['#d4ffff','#7de4f5','#45accb','#357ba0','#365e8b','#243f64'],
      ['#ffe8be','#9fd7ed','#7da8d5','#6279aa','#405786','#2b4265'],
      ['#b6faf4','#65d3ce','#47a7ba','#4479a5','#345d87','#254963']
    ],[
      ['#ff87cd','#ad54c4','#6745a5','#483781','#322867','#20204a'],
      ['#6ce3ff','#338bc0','#305697','#294180','#252c62','#181e44'],
      ['#ff866f','#de4b95','#8c3888','#573577','#362966','#221a44']
    ]
  ];

  function draw(ctx, kind, w, h, seed=0, map=0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0,0,w,h);
    ctx.clip();
    const [ink,side,shade,wall,face,edge,sun,warm,blue]=palettes[map];
    const night=map===2;
    const signals=['#ff485d','#26dfde','#ffb438','#ff658f','#97eff6'];
    let state=Math.imul(seed+473,2654435761);
    function rand(n) {
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      return Math.floor(state*n/4294967296);
    }
    const style=seed+Math.floor(seed/12)*3;
    const accent=signals[rand(signals.length)];
    const glass=reflections[map][rand(3)];
    const round=Math.round;
    function rect(x,y,b,t,c) {
      if(b<=0||t<=0)return;
      ctx.fillStyle=c; ctx.fillRect(round(x),round(y),round(b),round(t));
    }
    function line(x,y,X,Y,c,t=1) {
      const n=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
      for(let i=0;i<=n;i++)rect(x+i*(X-x)/n,y+i*(Y-y)/n,t,t,c);
    }
    function glow(x,y,b,t,c) {
      rect(x-2,y-2,b+4,t+4,c+'14');
      rect(x-1,y-1,b+2,t+2,c+'33');
      rect(x,y,b,t,c);
    }
    function aerial(x,y,height) {
      rect(x,y-height,1,height,ink);
      rect(x-1,y-4,3,4,side); rect(x+1,y-3,1,3,face);
      rect(x-1,y-height+3,3,1,wall);
      glow(x,y-height,1,2,'#ff304a');
      rect(x,y-height,1,1,'#ffce93');
    }
    // A solid core, recessed left return, and the late sun catching its right edge.
    function mass(x,y,b,t,returnWidth,material=wall) {
      rect(x,y,b,t,ink);
      rect(x+1,y+1,b-2,t-1,side);
      rect(x+returnWidth,y+1,b-returnWidth-1,t-1,material);
      rect(x+returnWidth,y+1,1,t-1,face);
      rect(x+b-2,y+1,1,t-1,edge);
      rect(x+1,y,b-1,1,face); rect(x+returnWidth,y,b-returnWidth,1,edge);
    }
    function cornice(x,y,b,corner) {
      rect(x,y,b,4,ink); rect(x+1,y,b-2,2,wall);
      rect(x+corner,y,b-corner-1,2,face);
      rect(x+corner,y,b-corner,1,edge); rect(x+b-5,y,5,1,sun);
    }
    function duct(x,y,b,t) {
      mass(x,y-t,b,t,2);
      for(let j=2;j<t-1;j+=2)rect(x+4,y-t+j,b-6,1,shade);
      rect(x,y-1,b,1,ink);
    }
    function light(color) {
      return rand(5)===0?blue:color;
    }
    function entry(x,b,y,trim) {
      mass(x,y,b,h-y,Math.floor(b/4),shade);
      rect(x+2,y+1,b-4,h-y-2,ink);
      for(let j=x+3;j<x+b-5;j+=5){
        rect(j,y+2,4,h-y-4,glass[4]);
        rect(j,y+2,4,3,rand(3)?warm:glass[2]);
        rect(j,y+2,3,1,sun);
        rect(j,y+6,1,h-y-8,face);
      }
      rect(x+1,y,b-2,2,wall);rect(x+round(b*.26),y,b-round(b*.26)-2,1,trim);
      rect(x,y-1,b,1,ink);
      for(let j=x+2;j<x+b-1;j+=12)rect(j,y+1,2,h-y-2,side);
      rect(x,h-2,b,2,ink);rect(x+3,h-2,b-6,1,side);
    }
    // Curtain walls have continuous reflected bands crossing the mullions.
    function curtain(x,y,b,t,cut,step,mode) {
      const split=x+cut, end=x+b-1;
      mass(x,y,b,t,cut,shade);
      const flare=rand(Math.max(1,b-13))+6;
      const breaks=[0,.11,.24,.39,.56,.8];
      for(let u=1;u<b-1;u++){
        const left=u<cut;
        const f=left?1-u/cut:(u-cut)/(b-cut);
        const tilt=round((1-f)*(mode===1?.28:.13)*t);
        for(let k=0;k<6;k++){
          let start=k===0?0:round(breaks[k]*t)-tilt;
          let bottom=k===5?t:round(breaks[k+1]*t)-tilt;
          start=Math.max(0,start); bottom=Math.max(0,bottom);
          rect(x+u,y+start,1,bottom-start,glass[Math.min(5,k+(left?2:0))]);
        }
        if(left)rect(x+u,y,1,t,ink+'65');
        else if(u===flare||u===flare+1||u===flare-3)rect(x+u,y,1,t,sun+'37');
      }
      const pitch=mode===2?5:4;
      for(let j=x+2;j<end;j+=pitch)rect(j,y,1,t,shade+'8f');
      for(let a=y+1,level=0;a<y+t-2;a+=step,level++) {
        rect(x+1,a,b-2,2,shade);
        rect(split,a,b-cut-1,1,side);
        rect(split+1,a+2,b-cut-2,1,glass[1]+'52');
        if(mode===2 && level%3===1) {
          rect(split,a,b-cut-1,1,face);
          rect(end-6,a,6,1,edge);
        }
        const active=rand(4);
        for(let j=x+3;j<end-2;j+=pitch){
          const roll=rand(15);
          if(j===split||roll>active+(night?3:0))continue;
          const c=roll<2?light(warm):glass[rand(2)+1];
          rect(j,a+2,pitch-1,step-2,ink+'85');
          rect(j,a+3,pitch-1,step-4,c);
          rect(j,a+3,pitch-2,1,roll<2?sun:glass[1]);
        }
      }
      for(let j=3;j<cut-3;j+=4){
        rect(x+j,y,1,t,side+'7c');
        if(mode===0)rect(x+j+1,y,1,t,glass[1]+'26');
      }
      rect(split-1,y,1,t,shade);rect(split,y,1,t,face);
      rect(end-1,y,1,t,edge);
      if(mode===1) {
        rect(split+3,y,1,t,glass[1]);
        rect(end-5,y,2,t,side);
        rect(end-4,y,1,t,face);
      }
    }
    function highrise(){
      const type=(seed+Math.floor(seed/26)+2)%5;
      const cut=round(w*.27), center=round(w*.53), rim=night?accent:edge;
      const top=[35,24,19,31,18][type], base=h-14;
      const facing=[0,1,2,1,0][type];
      if(type===0) {
        // Tiered Art Deco crown, central mast and lit ribs.
        aerial(center,21,19);
        line(center,11,center-6,24,side);
        line(center+1,13,center+6,24,edge);
        mass(center-5,18,11,9,3);
        mass(9,24,w-18,9,cut-7);
        mass(4,30,w-8,9,cut-3);
        for(let j=13;j<w-11;j+=3)rect(j,25,1,5,warm);
        cornice(3,30,w-6,cut-3);
      } else if(type===1) {
        // Sloping blade and sunlit crown glazing.
        for(let i=1;i<w-1;i++){
          const a=4+Math.floor((w-i)*18/w);
          rect(i,a,1,top-a+1,ink);
          rect(i,a+1,1,top-a,i%4===0?side:glass[i<cut?3:1]);
          rect(i,a,1,1,rim);
        }
        aerial(w-5,12,10);
        rect(w-2,5,1,top-4,edge);
        line(0,22,w-2,5,rim);
      } else if(type===2) {
        duct(4,top,11,6); duct(w-18,top,12,8);
        aerial(8,top-4,13); aerial(w-10,top-5,9);
        mass(cut+2,top-9,round(w*.42),10,4,shade);
        for(let i=0;i<3;i++)rect(cut+8+i*3,top-6,2,4-i,rim);
      } else if(type===3){
        aerial(w-cut,19,17); duct(4,top,11,6);
        mass(7,top-10,w-11,12,cut-5);
        mass(13,top-16,w-21,8,cut-6);
        rect(17,top-14,w-29,3,shade);
        rect(18,top-13,w-31,1,accent);
      } else {
        aerial(cut-4,top+8,24); duct(w-15,top,10,7);
        mass(cut+3,top-12,w-cut-9,15,5,side);
        rect(cut+11,top-9,w-cut-20,5,shade);
        rect(cut+12,top-8,w-cut-22,2,rim);
      }
      const roof=type===4?top+8:top;
      curtain(1,roof,w-2,base-roof,cut,6+rand(2),facing);
      cornice(0,roof-1,w,cut);
      if(type===0||type===3) {
        for(let j=center-6;j<=center+6;j+=6) {
          const a=(type===3?26:23)+Math.abs(j-center);
          rect(j-1,a,3,base-a,side); rect(j,a,1,base-a,face);
          rect(j+1,a,1,base-a,rim);
          rect(j,a,2,4,sun);
        }
        rect(cut,top+3,2,base-top-3,wall);
      } else if(type===4) {
        const t=round(h*.22);
        curtain(cut+1,top,w-cut-2,t,5,6,0);
        cornice(cut,top-1,w-cut,4);
        cornice(cut,top+t-1,w-cut,4);
        for(let j=0;j<3;j++)rect(4+j*3,roof+4,1,base-roof-4,glass[1]);
      }
      if(type===2 || type===4) {
        const rail=round(h*.62);
        cornice(0,rail,w,cut); rect(cut,rail+2,w-cut-1,1,rim);
      }
      if(type===1||type===3)glow(w-4,top+4,1,base-top-6,rim);
      if(type===0||type===2) {
        const a=base-17; mass(0,a,w,18,cut,shade);
        for(let j=2;j<w-3;j+=4)rect(j,a+2,2,11,j<cut?wall:light(warm));
        cornice(0,a+14,w,cut);
      }
      entry(0,w,base,rim);
    }
    function tank(x,y,b,t){
      const a=y-t;
      for(let j=x+2;j<x+b-2;j+=5)rect(j,a+4,2,t-4,ink);
      line(x+2,y-2,x+b-3,y-7,side); line(x+2,y-7,x+b-3,y-2,side);
      mass(x,a+2,b,t-7,3,wall);
      rect(x+5,a+3,2,t-9,face);
      rect(x+1,a+5,b-2,1,ink); rect(x+1,y-7,b-2,1,side);
      rect(x+1,a+1,b-2,2,face);rect(x+3,a,b-6,1,edge);
    }
    function windows(x,y,b,t,period,balcony) {
      const pane=light(warm);
      for(let i=x;i<x+b-period+2;i+=period){
        const c=rand(10);
        const lit=c<(night?6:3);
        const a=lit?pane:glass[c%2+2];
        rect(i,y,period-1,t,ink);
        rect(i+1,y+1,period-3,t-2,a);
        rect(i+1,y+1,period-3,1,lit?sun:glass[1]);
        if(period>6)rect(i+Math.floor(period/2),y+1,1,t-2,shade);
        if(c%3===1)rect(i+1,y+2,2,t-3,shade);
        if(c===9) {
          rect(i+2,y+t-1,4,3,shade);
          rect(i+2,y+t-1,4,2,wall);rect(i+3,y+t-1,1,1,ink);
        }
      }
      if(balcony){
        rect(x-2,y+t-2,b+3,1,shade);
        for(let j=0;j<b+1;j+=4)rect(x+j,y+t-2,1,3,side);
        rect(x-2,y+t,b+4,3,ink);rect(x-2,y+t,b+3,1,edge);
        rect(x-2,y+t+1,b+3,1,face);
      }
    }
    function sign(x,y,word,vertical,c) {
      const glyphs={B:'65756',A:'25755',R:'65655',H:'55755',O:'75557',T:'72222',
        S:'74717',P:'75744',E:'74747',L:'44447',C:'74447',F:'74744',I:'72227',N:'57775',U:'55557',
        2:'71747',4:'55711'};
      const b=vertical?7:4*word.length+3,t=vertical?word.length*6+3:9;
      rect(x-1,y-1,b+2,t+2,ink);rect(x,y,b,t,c);rect(x+1,y+1,b-2,t-2,shade);
      for(let i=0;i<word.length;i++)for(let v=0;v<5;v++)for(let j=0;j<3;j++){
        if(glyphs[word[i]][v]&(4>>j))rect(x+2+j+(vertical?0:i*4),y+v+2+(vertical?i*6:0),1,1,sun);
      }
    }
    function block(){
      const type=(seed+Math.floor(seed/29)+2)%5, cut=round(w*.26), y=Math.min(h-34,14+rand(7));
      const base=h-(type===2?13:11), step=type===0?10:8;
      if(type%2===0) tank(6,y,13,y-2);
      else {
        duct(5,y,11,7);aerial(9,y-6,y-8);
        rect(3,5,11,1,ink);rect(5,3,8,1,ink);
      }
      if(type===1||type===4)sign(w-23,y-10,type===1?'CAFE':'PIER',false,accent);
      else {
        duct(w-17,y,11,7);aerial(w-12,y-5,y-7);
      }
      mass(1,y,w-2,base-y+3,cut,[wall,side,face,wall,side][type]);
      for(let a=y+4;a+5<base;a+=step){
        rect(2,a-1,cut-1,step-2,shade);
        for(let j=3;j<cut-1;j+=4){
          rect(j,a,2,4,rand(5)?wall:warm);
          rect(j,a+1,2,1,shade);
        }
        if(type===1||type===3)rect(cut+2,a-1,w-cut-5,step-1,ink);
        windows(cut+3,a,w-cut-6,step-3,type===2?6:8,type===0);
        if(type===1||type===3)rect(cut+2,a+step-3,w-cut-4,1,face);
      }
      cornice(0,y-1,w,cut);
      if(type===0||type===3){
        rect(3,y-4,w-6,1,ink);
        for(let j=3;j<w-3;j+=4)rect(j,y-4,1,4,ink);
      }
      entry(0,w,base,accent);
      if(type===2||type===4) {
        for(let j=cut;j<w-4;j+=4){
          rect(j,base,4,4,ink); rect(j,base,4,3,accent);
          rect(j,base,2,3,sun);
        }
      }
      if(type===0||type===3)sign(2,y+4,h>72?(type===0?'HOTEL':'SHOP'):'BAR',true,accent);
      if(type===1)sign(2,base-16,'24',true,warm);
      if(type===2)sign(cut+4,base-5,'BAR',false,accent);
      if(type===4)glow(w-4,y+3,1,base-y-4,accent);
    }
    function house(){
      const roofH=Math.floor(h*.32), r=roofH+3,cut=round(w*.24);
      const trim=[wall,face,side,glass[2]][style%4];
      mass(2,r,w-4,h-r,cut,trim);
      rect(5,4,4,r,side);rect(8,4,1,r,face);rect(4,3,6,2,ink);
      rect(5,3,5,1,edge);
      for(let j=0;j<roofH;j++) {
        const i=Math.floor((roofH-j)*.5);
        rect(i,3+j,w-2*i,1,j%3?side:wall);
        rect(w-i-2,3+j,2,1,face);
      }
      rect(0,r,w,3,ink);rect(cut,r,w-cut,1,edge);
      const gx=style%2===0?round(w*.64):round(w*.36),gy=style%3===0?0:3;
      for(let i=0;i<=r-gy;i++){
        const s=Math.round(i*.84);
        rect(gx-s,gy+i,s*2+1,1,face);
        rect(gx-s-1,gy+i,3,1,ink);
        rect(gx+s-1,gy+i,3,1,side);
        rect(gx+s+1,gy+i,1,1,edge);
      }
      rect(gx-2,r-6,5,5,shade);rect(gx-1,r-5,3,3,night?sun:glass[1]);
      const levels=h-r>20?2:1;
      for(let j=0;j<levels;j++) {
        const a=h-10-j*9;
        windows(cut+4,a,w-cut-8,6,7,false);
        rect(4,a+1,3,5,ink);rect(5,a+2,2,3,night?warm:glass[2]);
      }
      const door=style%2?cut+4:w-12;
      rect(door,h-11,7,11,ink);rect(door+1,h-10,5,9,side);
      rect(door+2,h-9,3,4,warm);rect(door+5,h-4,1,1,sun);
      rect(door-1,h-12,9,2,shade);rect(door,h-12,9,1,edge);
      const shrub=door<w/2?w-7:0;
      rect(shrub,h-5,7,4,shade);rect(shrub+1,h-6,4,4,night?side:'#295464');
      rect(shrub+3,h-7,2,2,night?wall:'#769465');
      rect(1,h-2,w-2,2,ink);rect(door-1,h-2,9,1,face);
    }
    function stack(x,y,b,t){
      mass(x,y,b,t,Math.floor(b*.34),wall);
      for(let i=3;i<t;i+=10) {
        rect(x+1,y+i,b-2,5,'#893955');
        rect(x+Math.floor(b*.42),y+i,Math.ceil(b*.56)-1,5,'#e55257');
        rect(x+b-2,y+i,1,5,edge);
      }
      rect(x-1,y,b+2,3,ink);rect(x+1,y,b,1,edge);
      glow(x+b-1,y-1,1,2,'#ff3030');
      line(x+1,y+3,x+1,y+t,shade);
      for(let j=y+5;j<y+t-3;j+=4)rect(x-1,j,3,1,side);
    }
    function plant(){
      const cut=round(w*.22), top=round(h*.58),type=style%3;
      stack(6,5,9,h-10);stack(18,type===1?11:2,8,h-5);
      if(type===0)stack(w-16,11,9,h-11);
      if(type===1) {
        const r=round(w*.22),x=w-r-3,y=6;
        for(let j=0;j<top-y;j++){
          const b=round(r*(.63+.3*((j-14)/18)**2));
          rect(x-b,y+j,b*2,1,ink);rect(x-b+1,y+j,b*2-2,1,side);
          rect(x-1,y+j,b,1,wall);rect(x+b-5,y+j,4,1,face);
          rect(x+b-2,y+j,1,1,edge);
        }
        cornice(x-r+2,y,r*2-4,r-1);
        rect(x-6,y+6,12,10,shade);
        for(let v=-4;v<=4;v++)for(let u=-4;u<=4;u++) {
          const rr=u*u+v*v;
          if(rr<=1||rr>=6&&rr<=20&&Math.sin(Math.atan2(v,u)*3)<0)rect(x+u,y+11+v,1,1,warm);
        }
      } else {
        const x=round(w*.53);
        tank(x,top+4,14,round(h*.42));aerial(x+8,top-round(h*.42)+5,9);
        rect(x-4,top-9,20,2,ink);
        rect(x-4,top-9,20,1,edge);
      }
      const span=top-14;
      for(let i=4;i<w-9;i+=6)line(i,span,i+5,span+6,side,2);
      rect(2,span,w-5,2,ink);rect(2,span,w-5,1,face);rect(3,span+6,w-6,2,ink);
      for(let j=6;j<w-4;j+=14)rect(j,span+7,2,16,side);
      mass(1,top,w-2,h-top,cut);
      for(let x=1;x<w-15;x+=15) {
        for(let i=0;i<7;i++){
          rect(x+13-i*2,top-6+i,2*i+1,1,shade);
          rect(x+13-i*2,top-6+i,2,1,face);
        }
        rect(x+11,top-3,2,3,glass[1]);
      }
      cornice(0,top,w,cut);
      windows(cut+2,top+5,w-cut-4,7,6,false);
      rect(2,top+13,w-4,3,shade);
      rect(cut+2,top+13,w-cut-8,1,edge);
      rect(cut,top+16,w-cut-3,h-top-29,side);
      for(let j=cut+2;j<w-5;j+=4)rect(j,top+17,1,h-top-31,wall);
      for(let x=cut;x<w-10;x+=17) {
        rect(x,h-11,14,11,ink);
        for(let i=1;i<9;i+=2)rect(x+1,h-11+i,12,1,wall);
        for(let i=1;i<13;i+=4)line(x+i,h-13,x+i+1,h-14,warm);
      }
      for(let i=0;i<2;i++) {
        const x=5+i*5,y=top+4+i*4;
        rect(x,y,4,h-y,ink); rect(x+1,y,2,h-y,wall);rect(x+2,y,1,h-y,face);
        rect(x,y,cut-x+3,4,shade);rect(x+1,y+1,cut-x+2,2,face);
      }
      rect(0,h-2,w,2,ink);
    }
    if(kind==='tower') highrise();
    else if(kind==='block') block();
    else if(kind==='house') house();
    else plant();
    ctx.restore();
  }
  return {draw};
})();
