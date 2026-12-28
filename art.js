// Original pixel sprites. One design pixel is 1/12 of a tile.
const Art = (() => {
  const ink = '#202444', dark = '#342845', white = '#fffbea', cream = '#ffe1ab';
  const red = '#f33f37', deepRed = '#982c49', gold = '#ffb127';
  let c;
  function box(x,y,w,h,color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function line(x,y,u,v,color,w=1) {
    const n = Math.max(1,Math.abs(u-x),Math.abs(v-y));
    for (let j=0;j<=n;j++) box(x+(u-x)*j/n,y+(v-y)*j/n,w,w,color);
  }
  function at(x,y,z=1,d=1) {c.save();c.translate(Math.round(x),Math.round(y));c.scale(d*z,z);}
  function dot(x,y,r,color) {
    for(let j=-r;j<=r;j++) {
      const a=Math.round(Math.sqrt(r*r-j*j));
      box(x-a,y+j,a*2+1,1,color);
    }
  }
  function glint(x,y,r=3,color=white) {
    box(x-r,y,r*2+1,1,color);box(x,y-r,1,r*2+1,color);
    if(r>2) box(x-1,y-1,3,3,color);
    box(x,y,1,white);
  }
  function sprite(rows,pal,x,y) {
    for (const [j,row] of rows.entries()) {
      for(let i=0;i<row.length;i++) if (pal[row[i]]) box(x+i,y+j,1,1,pal[row[i]]);
    }
  }
  const envelope = [
    '.##############.',
    '#WWWWWWWWWWWWWW#',
    '#hWppWWWWWWppWh#',
    '#WhhWppWWppWhhW#',
    '#WWW#WWppWW#WWW#',
    '#WWW#WWWWWW#WWW#',
    '#Wrp#WWWWWW#prW#',
    '#WWWWWW##WWWWWW#',
    '#WWWWWWWWWWWWWW#',
    '#pppppppppppppp#',
    '.##############.'
  ];
  const paper={ '#':ink,W:white,p:'#ffdaa6',h:'#b07663',r:'#f97266',b:'#8ba4cd',v:'#dc4550',g:gold };
  const plane = [
    '...................###',
    '.............######WW#',
    '.......######WWWWWWW#.',
    '.######WWWWWWWWWWWbb#.',
    '#WWWWWWWWWWWWbb##bW#..',
    '.##WWWWWWbb###pppWW#..',
    '...##WWbb##WWWWWW##...',
    '.....###b#WWWWW##.....',
    '.......#b#WW###.......',
    '.......#b###..........',
    '.......##.............'
  ];
  function player(x,y,t,dir,form,scale=1,blink=false) {
    at(x,y,scale,dir);
    const fly=form==='glide',run=form==='run',jog=run?Math.floor(t*13)%4:0;
    const foot = (a,b)=>{box(a,-3,2,3,ink);box(a+b,-1,3,1,ink)};
    if(!fly) {
      if(form==='jump'||jog===1) {foot(-6,-1);foot(4,1);}
      else if(jog===3) {foot(-2,0);foot(1,0);}
      else {foot(-4,0);foot(3,0);}
    }
    c.translate(0,run&&(jog%2===1)?-1:form==='idle'&&Math.sin(t*3.5)>.58?-1:0);
    const sx=fly?-5:-6,sy=fly?-6:-7;
    for(let i=10;i>=0;i--) {
      const h=Math.round(Math.sin(t*8+i*.6)*1.1);
      const dx=sx-i,dy=sy+h-(fly?0:i>>2);
      box(dx,dy,1,4,deepRed);box(dx,dy,1,i===10?1:3,red);
      if(i<8) box(dx,dy,1,1,'#ff7850');
    }
    if(fly) sprite(plane,paper,-11,-11);
    else {
      sprite(envelope,paper,-8,-13);
      if(blink){box(-4,-9,1,3,white);box(3,-9,1,3,white);box(-4,-8,2,1,ink);box(2,-8,2,1,ink);}
      box(-8,-5,3,3,deepRed);box(-8,-5,2,2,red);
    }
    c.restore();
  }
  function mailbox(x,y,t,z=1,delivered=false) {
    at(x,y,z);
    box(-3,-15,6,15,ink);box(-2,-13,4,12,'#713a42');box(-2,-12,2,11,'#bc6252');
    box(-5,-2,10,2,ink);box(-4,-2,8,1,'#b56f53');
    box(-8,-22,17,12,ink);box(-7,-24,15,3,ink);box(-5,-25,11,1,ink);
    box(-7,-22,15,11,deepRed);box(-6,-23,13,3,red);box(-4,-24,9,1,red);
    box(-7,-21,10,9,red);box(-6,-22,9,3,'#ff6645');box(-4,-23,5,1,'#ff9862');
    box(-5,-20,7,3,dark);box(-5,-17,7,1,'#ff9378');box(-6,-15,1,2,'#ff8160');
    box(4,-21,3,8,'#c93244');box(4,-22,2,1,'#ff8a46');
    if(!delivered){
      box(5,-31,2,14,ink);box(6,-31,7,6,ink);box(6,-30,6,4,gold);
      box(6,-30,6,1,'#fff5ac');
    }else {box(5,-18,9,2,ink);box(10,-18,4,5,gold);}
    box(5,-19,2,2,cream);
    if (!delivered) {
      const dy = -36+Math.round(1.4*Math.sin(t*4));
      for(let i=0;i<3;i++) {box(i-3,dy+i,8-i*2,2,ink);box(i-2,dy+i,6-i*2,1,white);}
    }
    c.restore();
  }
  const stampRows=[
    '..##.##.##.##..',
    '.#wwwwwwwwwww#.',
    '.#wyyyyyyyyyw#.',
    '#wyoooooooooyw#',
    '#wyoooooooooyw#',
    '.#yoooooooooy#.',
    '#wyoooooooooyw#',
    '#wyoooooooooyw#',
    '#wyoooooooooyw#',
    '.#yoooooooooy#.',
    '#wyoooooooooyw#',
    '#wyyyyyyyyyyyw#',
    '.#wwwwwwwwwww#.',
    '..##.##.##.##..'
  ];
  // A different tiny postmark for each district. The album shares these sprites.
  const marks=[
    [8,28,28,127,62,28,54],  // star
    [62,127,85,0,62,42,62],  // shop
    [28,42,85,42,28,9,14],   // bloom
    [8,12,14,15,8,127,62],   // boat
    [33,51,22,8,52,102,66],  // sails
    [62,127,127,62,28,8,8],  // balloon
    [28,62,34,62,42,62,65],  // train
    [12,24,48,48,49,30,12],  // moon
    [3,7,14,93,62,16,56],    // telescope
    [8,42,8,28,62,127,0]     // sunrise
  ];
  const inks=['#ef8026','#ea4d47','#159866','#1b93bc','#4276d6','#e84c8b','#b54d46','#7154bb','#3d4595','#f16123'];
  function stamp(x,y,t,z=1,d=0) {
    at(x,y,z);
    sprite(stampRows,{'#':dark,w:white,y:'#ffcc3d',o:inks[d]},-7,-7);
    marks[d].forEach((bits,row)=>{
      for(let i=0;i<7;i++)box(i-3,row-4,1,1,bits&(64>>i)?'#fffec0':inks[d]);
    });
    if(t!=null) {
      if(Math.sin(t*5)>0)glint(-7,-6,2);
      if(Math.sin(t*5)<0)glint(7,5,2);
      if(Math.sin(t*3)>.4)glint(10,-8,2,'#ffec68');
    }
    c.restore();
  }
  function stampIcon(cv) {
    c=cv.getContext('2d');stamp(7,7,null,1,Number(cv.dataset.district||0));
  }
  // Each district has its own trim, wall, brick, shadow, window and lamp colours.
  const walls=[
   ['#ffb677','#f27b54','#d45c52','#9b4554','#523955','#ffdd80'],
   ['#ffcf76','#f09549','#dc6949','#a44342','#583251','#fff192'],
   ['#aee19d','#4eb3a0','#358ca1','#2b6684','#2b3b5d','#ffef9d'],
   ['#a5dbf3','#588dd8','#4768b5','#385594','#283b71','#ffe29b'],
   ['#fff1a3','#e7a359','#c66845','#913f45','#54284a','#fff2a1'],
   ['#ffc781','#e76a74','#c64865','#973560','#432858','#ffd558'],
   ['#fdb285','#b96476','#864b6d','#623856','#342449','#ffcd79'],
   ['#9794e5','#6661a8','#4e458b','#392f68','#211b46','#fff093'],
   ['#6abbd0','#435487','#32366a','#292652','#171936','#ffc871'],
   ['#ffb787','#dd6863','#be4e5c','#923750','#4c2850','#ffdfa1']
  ];
  function windowAt(x,y,p,lit,z) {
    at(x,y,z);
    box(-6,1,15,21,p[3]);box(-5,-1,11,20,p[0]);box(-4,-2,9,1,p[0]);
    box(-4,0,9,17,p[4]);box(-3,1,7,15,lit?p[5]:'#6b7999');
    if(lit) {box(-3,1,7,5,'#ffac57');box(-3,12,7,4,'#fff5aa');}
    else { line(-3,8,3,2,'#92b1c7');line(-3,9,3,3,'#92b1c7'); }
    box(0,0,1,17,p[4]);box(-4,6,9,1,p[4]);box(-7,17,15,2,p[4]);box(-7,17,15,1,p[0]);
    c.restore();
  }
  function roof(x,y,w,d,seed,big=false) {
    const p=walls[d],h=400;
    at(x,y);
    c.save();c.beginPath();c.rect(0,0,w,h);c.clip();
    box(0,0,w,h,ink);box(2,2,w-4,h,p[3]);box(4,2,w-8,h,p[1]);
    const z=big?2:1;
    for(let j=0;j<14;j++) {
      for(let i=0;i<w/(12*z);i++) {
        let a=i*12*z+(j%2)*6*z,b=10+6*j*z;
        const r=(i*17+j*j*3+seed*37+i*j)%11;
        if(r<=2){box(a,b,10*z,4*z,p[2]);box(a,b,9*z,1,p[0]);}
        if(r===3)box(a+3,b,4*z,z,p[0]);
      }
    }
    const n=Math.floor((w-3)/(22*z));
    for(let j=0;j<7;j++)for(let i=0;i<n;i++){
      windowAt(Math.round((i+.5)*w/n)-z,10+z*(6+j*32),p,d>=6||(i*3+j+seed)%4===2,z);
    }
    for(let j=0;j<16;j++) {
      box(2,10+j*7*z,(j%2?3:6)*z,6*z,p[2]);
      box(w-(j%2?6:4)*z-1,10+j*7*z,(j%2?6:4)*z,6*z,p[3]);
    }
    box(0,7,w,4,p[3]);box(0,6,w,2,p[4]);box(0,0,w,7,ink);
    box(1,1,w-2,5,p[3]);box(1,1,w-2,3,p[0]);box(1,1,w-2,1,white);
    for(let i=1;i<w-3;i+=14){box(i,2,1,4,p[3]);box(i+1,4,9,1,p[2]);}
    c.restore();c.restore();
  }
  function bush(x,y,z=1,flowers=false) {
    at(x,y,z);
    const leaves=[[-10,-3,3],[-6,-7,4],[-2,-9,4],[4,-7,4],[8,-4,4],[1,-3,5],[-6,-3,4]];
    for(const [a,b,r] of leaves)dot(a,b,r,'#244764');
    for(const [a,b,r] of leaves)dot(a,b,r-1,'#218170');
    for(const [a,b,r] of leaves){
      box(a-1,b-r+1,3,2,'#82c64e');box(a-2,b-r+3,2,1,'#46ad65');
      if(flowers&&r===3)glint(a,b-1,1,'#ff9099');
    }
    c.restore();
  }
  function pot(x,y,z) {
    at(x,y,z);
    bush(0,-5,.8,true);
    box(-7,-7,14,3,dark);box(-6,-6,12,1,'#ffc174');box(-6,-5,12,5,dark);
    box(-5,-4,10,4,'#da5351');box(-4,-4,3,4,'#ff8053');
    c.restore();
  }
  function aerial(x,y,z=1) {
    at(x,y,z);
    box(-2,-33,2,34,'#544264');box(-4,-5,6,5,dark);
    line(-11,-29,9,-33,'#544264');line(-10,-25,7,-28,'#544264');
    for(let i=-9;i<9;i+=4)box(i,-30-i*.22,1,8,'#544264');
    c.restore();
  }
  function title(ctx,w,h,t) {
    c=ctx;
    const narrow=w<380, ground=Math.round(h*.784), gap=Math.round(w*(narrow?.175:.21));
    const right=w-gap, z=narrow?1:2;
    aerial(14,ground,z);
    bush(19,ground,1.5,true);
    bush(w-7,ground-1,z);
    pot(w-17*z,ground,z);
    roof(-6,ground,gap+6,0,2,true);
    roof(right,ground,w-right+6,0,3,true);
    player(gap-(narrow?19:31),ground,t,1,'idle',2,t%3.4<.11);
    mailbox(right+(narrow?15:32),ground,t,2);
  }

  function ledge(p,t) {
    const w=Math.round(p.w*12);
    at(p.x*12,p.y*12);
    if(p.type==='awning') {
      box(0,0,w,7,ink);
      for(let i=1;i<w-1;i+=6) {
        const light=i%12>6;
        const width=Math.min(w-i-1,6);
        box(i,1,width,4,light?white:'#ff5840');
        box(i,5,width,2,light?'#f9c78a':'#b52e3a');
        box(i,6,width,2,ink);box(i+1,6,width-2,1,light?cream:'#e24230');
      }
      box(1,1,w-2,1,'#ffe4b6');
    }else if(p.type==='spring') {
      box(0,8,w,2,dark);
      for(let i=3;i<w-4;i+=9) {
        line(i,3,i+4,5,ink,2);line(i+4,5,i,8,ink,2);
      }
      box(0,0,w,5,ink);box(1,1,w-2,3,'#fa9c21');box(1,1,w-2,1,'#fff57a');
      for(let i=w/2-3;i>=0;i-=12){
        for(const x of new Set([i,w-i-6])) {
          const j=-3+Math.round(Math.sin(t*6)*.6);
          line(x,j,x+3,j-3,ink,2);line(x+3,j-3,x+6,j,ink,2);
          line(x,j,x+3,j-3,'#fffc60');line(x+3,j-3,x+6,j,'#fffc60');
        }
      }
    }else if(p.type==='ferry') {
      box(0,0,w,6,ink);box(1,1,w-2,4,'#128991');box(1,1,w-2,2,'#73fef0');
      for(let i=0;i<3;i++){box(i+2,3-i,1,2*i+1,white);box(w-3-i,3-i,1,2*i+1,white);}
      box(w/2-5,6,10,3,ink);box(w/2-3,7,6,1,'#63e6f4');
    }else if(p.type==='fragile') {
      if(p.gone) {
        for(let i=1;i<w;i+=5)box(i,1,3,1,white);
      }else{
        box(0,0,w,5,ink);
        for(let i=1;i<w-1;i+=6){
          box(i,1,Math.min(w-i-1,5),3,p.timer>40?'#ff6342':'#fb9dda');
          box(i,1,Math.min(w-i-1,5),1,white);
        }
        box(1,4,(w-2)*(1-p.timer/72),1,'#bd3c85');
      }
    }
    c.restore();
  }
  function wind(w,t) {
    const x=w.x*12,y=w.y*12,a=w.w*12,b=w.h*12;
    at(x,y);
    box(0,0,a,b,'#58eff440');
    for(let i=0;i<12;i++) {
      const v=(i*.68+t*.8)%1;
      box(1+(i*19)%(a-2),Math.floor((b-9)*(1-v)),1,8,'#c4ffffbd');
    }
    for(let j=0;j<Math.floor(b/18);j++) {
      const h=Math.round(b-5-18*j-(t*22)%18);
      if(h<6)continue;
      for(let k=0;k<2;k++){
        line(a/2-5,h+k,a/2,h-4+k,k?'#1388bc':white,2);
        line(a/2,h-4+k,a/2+5,h+k,k?'#1388bc':white,2);
      }
    }
    c.restore();
  }
  function scene(ctx,s,d,t,got) {
    c=ctx;
    for(const w of s.level.winds)wind(w,t);
    s.platforms.forEach((p,i)=>{
      if(p.type!=='roof')return;
      const x=p.x*12,y=p.y*12,w=p.w*12;
      if(p.x===0&&p.w>=6) {
        if(d%3!==2)aerial(6,y);
        bush(1,y,1,true);
      }
      if(p.x+p.w===40&&p.w>=6)pot(470,y,1);
      roof(Math.round(x),Math.round(y),Math.round(x+w)-Math.round(x),d,i+3);
    });
    for(const p of s.platforms)if(p.type!=='roof')ledge(p,t);
    for(const h of s.level.spikes){
      const n=Math.max(1,Math.round(h.w*2));
      for(let i=0;i<n;i++) {
        at(h.x*12+(i+.5)*h.w*12/n,h.y*12);
        for(let r=0;r<4;r++){
          box(-r,-8+r*2,r*2+1,2,ink);
          if(r)box(1-r,-8+r*2,2*r-1,2,'#ff3956');
        }
        box(0,-6,1,2,white);c.restore();
      }
    }
    const {goal,stamp:st}=s.level;
    mailbox(goal.x*12,goal.y*12,t,1,s.won);
    if(!s.stamp) {
      c.save();
      if(got)c.globalAlpha=.5;
      stamp(st.x*12,st.y*12+Math.sin(t*4)*1.6,t,1,d);
      c.restore();
    }
    if(!s.dead&&!s.won) {
      if(s.grounded)box(s.x*12-7,s.y*12,14,2,'#29214585');
      const mode=s.gliding?'glide':!s.grounded?'jump':Math.abs(s.vx)>.5?'run':'idle';
      player(s.x*12,s.y*12,s.tick/60,s.facing,mode,1,mode==='idle'&&t%3.4<.1);
    }
  }
  // Hand-lettered title in two enamel colours with a stepped drop shadow.
  const alphabet={
    P:['111110','111111','110011','110011','111111','111110','110000','110000','110000'],
    A:['011110','111111','110011','110011','111111','111111','110011','110011','110011'],
    E:['111111','111111','110000','110000','111110','110000','110000','111111','111111'],
    R:['111110','111111','110011','110011','111111','111110','110110','110011','110011'],
    O:['011110','111111','110011','110011','110011','110011','110011','111111','011110'],
    U:['110011','110011','110011','110011','110011','110011','110011','111111','011110'],
    T:['111111','111111','001100','001100','001100','001100','001100','001100','001100']
  };
  function logo(cv) {
    c=cv.getContext('2d');
    // Trail of the plane, with a loop behind the wordmark.
    const dotted=(x,y)=>{box(x,y+1,3,2,'#4076a8');box(x,y,3,2,white)};
    for(let i=0;i<11;i++)dotted(71+i*7,27-9*Math.sin(i*.2));
    for(let i=0;i<13;i++)dotted(148+14*Math.sin(i*.5+2.9),14-10*Math.cos(i*.5+2.9));
    for(let i=0;i<12;i++)dotted(154+i*7,24-6*Math.sin(i*.39));
    at(250,30,3);sprite(plane,paper,-10,-10);c.restore();
    const chars='PAPERROUTE'.split('');
    function layer(dx,dy,extra,style) {
      chars.forEach((ch,k)=>{
        const left=8+k*34+(k>=5?12:0),top=38+Math.floor((k-4.5)**2*.25);
        alphabet[ch].forEach((row,j)=>{
          for(let i=0;i<row.length;i++)if(row[i]==='1'){
            for(let scan=0;scan<5;scan++){
              const y=j*5+scan,x=left+i*5-Math.floor(y/7)+6;
              const base=k<5?['#fffef4','#fff1ce','#ffcb88']:['#fff595','#ffcd38','#ff8739'];
              const color=style==='front'?base[y<4?0:y<35?1:2]:style==='side'?(k<5?'#b96248':'#cb4432'):style;
              box(x+dx-extra,top+y+dy-extra,5+extra*2,1+extra*2,color);
            }
          }
        });
      });
    }
    layer(0,7,4,ink);layer(0,0,4,ink);layer(0,5,0,'side');layer(0,0,0,'front');
    for(const [x,y] of [[4,31],[361,89],[100,98],[342,29],[303,18],[56,94]])glint(x,y,3);
  }
  function sparkle(ctx,x,y,r,color){c=ctx;glint(Math.round(x),Math.round(y),r,color);}
  return {logo,title,scene,stampIcon,sparkle};
})();
