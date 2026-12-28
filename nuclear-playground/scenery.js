// Nuclear Playground · harbour panoramas. Cache the painted scenery at its
// original resolution. Only sea glints, gulls and starlight change per frame.
window.Skyline = (() => {
  'use strict';
  const W = 768, TOP = -320, SEA = 288, END = 384;
  const { sin, cos, PI, floor, round, abs, max, min } = Math;
  const scenes = [];
  const moods = [
    {
      sky: [[-320,'18193d'],[-100,'382474'],[15,'6143ac'],[69,'9957bf'],[108,'d75e9f'],[148,'fa7e82'],[195,'ffab67'],[246,'ffda82'],[288,'ffaf6e']],
      high: ['6641a0','9147aa','c6529d','fa7496','ffaa84','ffe28d'],
      cloud: ['8540a1','ad469c','d04e90','f56b84','ff9868','ffe596'],
      low: ['e96789','f4787e','fe906e','ffad65','ffd07a','fff5a7'],
      hills: [['f68c77','ffa76b','ffcf78'],['d66482','ec7278','ff9a67'],['a65380','ca5c7e','ee7975']],
      town: [['d76880','eb7d77','ffb47f','ffde91'],['975079','c35c80','f58b71','ffd987']],
      sea: [[288,'fc9c76'],[300,'d66b8c'],[329,'874985'],[365,'55508b'],[384,'444482']],
      waves: ['713c70','ac5080','fa8690','ffbd77','fff9b6'],
      birds: ['75385c','ffbf7d']
    },
    {
      sky: [[-320,'132978'],[-130,'175bb9'],[-5,'107fcf'],[65,'1d9fe7'],[150,'5acef5'],[221,'a2edf8'],[288,'fff7c9']],
      high: ['71b8e5','98d8fa','c4f1fd','e7ffff','fafffb','fffbdc'],
      cloud: ['85c7ed','a9e0f7','c5f4fb','ddfaff','fffef7','fff7c6'],
      low: ['8fcbee','b5e2ee','d4f6fc','fffef3','fffbe1','fffada'],
      hills: [['83c9e3','a2d9e2','c8e8df'],['5b9ec4','73b8cf','a6dccd'],['4483ae','4f97b1','8cc7bd']],
      town: [['6aa5bd','87c5cb','e7edc2','f7fce1'],['436c9a','5793b3','b2dacb','f6ffe7']],
      sea: [[288,'79d5da'],[304,'37afcb'],[332,'1d82b5'],[358,'195695'],[384,'24437c']],
      waves: ['184894','1671b2','5ed8df','b6fff3','fffde6'],
      birds: ['206397','fffae1']
    },
    {
      sky: [[-320,'101025'],[-100,'101036'],[1,'121446'],[68,'1f2364'],[156,'393783'],[211,'6a5da8'],[266,'e076a5'],[288,'ff9c9e']],
      high: ['171644','252156','393578','5f57a6','8476b9','a89de3'],
      cloud: ['27205d','343073','504591','715fb1','ab78c0','ed91c6'],
      low: ['594199','7454a0','925cb1','b864ad','e887b1','ffc0ad'],
      hills: [['8058a1','9960ae','c37cb8'],['563e87','6c5096','a06eaa'],['352d69','453675','705492']],
      town: [['3a3479','573f87','9576bc','ffa776'],['282253','393370','6d4d88','ffe298']],
      sea: [[288,'744f9e'],[305,'463779'],[337,'282461'],[384,'151638']],
      waves: ['16143d','282465','7051a1','65bce5','dafffd'],
      birds: ['261746','f5e2fd']
    }
  ];

  const blend = (c, h, t) => {
    const a = parseInt(c,16), b = parseInt(h,16);
    const channel = shift => round((a >> shift & 255) * (1-t) + (b >> shift & 255) * t);
    return 'rgb(' + channel(16) + ',' + channel(8) + ',' + channel(0) + ')';
  };
  const ink = col => '#' + col;
  const makeCanvas = (y,h) => {
    const buf = document.createElement('canvas');
    buf.width = W;
    buf.height = h;
    const g = buf.getContext('2d', { alpha: false });
    g.translate(0,-y);
    return g;
  };

  function build(map) {
    const p = moods[map], night = map === 2, day = map === 1;
    let seed = 2977 + 203 * map;
    function random(n) {
      seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
      return floor(n * seed / 4294967296);
    }
    const stars = [], glints = [];
    const light = [{x:553,y:172,r:53},{x:523,y:116,r:28},{x:550,y:140,r:41}][map];
    const sky = makeCanvas(TOP,SEA-TOP), sea = makeCanvas(SEA,END-SEA);
    let g = sky;
    let previousColor;
    const rect = (x,y,w,h,c) => {
      if (previousColor !== c) {
        g.fillStyle = ink(c);
        previousColor = c;
      }
      g.fillRect(round(x),round(y),round(w),round(h));
    };
    const line = (x,y,u,v,c) => {
      const n = max(1,abs(u-x),abs(v-y));
      for(let i=0;i<=n;i++) rect(x+i*(u-x)/n,y+i*(v-y)/n,1,1,c);
    };
    function gradient(stops, step) {
      previousColor = null;
      for (let i=1;i<stops.length;i++) {
        const [a,c] = stops[i-1], [b,h] = stops[i];
        for (let y=a;y<b;y+=step) {
          g.fillStyle = blend(c,h,(y-a)/(b-a));
          g.fillRect(0,y,W,min(step,b-y));
        }
      }
    }
    function oval(x,y,w,h,c,clip={}) {
      for(let j=max(-h,clip.top??-h);j<=min(h,clip.bottom??h);j++) {
        const span = round(w*Math.sqrt(1-j*j/(h*h)));
        rect(x-span,y+j,span*2+1,1,c);
      }
    }
    function glow(x,y,r,c,a) {
      for(let j=16;j>=1;j--) {
        g.globalAlpha = a*(1.3-j/20);
        const size = round(j*r/16);
        oval(x,y,size,size,c);
      }
      g.globalAlpha = 1;
    }
    function aurora() {
      // Stagger the curtains so the crest sweeps above the moon.
      for(let k=0;k<3;k++) {
        const x0 = k===2?143:0, x1 = k===0?574:W;
        for(let x=x0;x<x1;x+=2) {
          const u=(x-x0)/(x1-x0);
          const y = [98,-88,72][k] + sin(x*.018+k*3)*39 + sin(x*.035+k*5)*10 + cos(x*.061)*4;
          const h = 95+round(34*sin(x*.025+k)) + random(35);
          const power = sin(PI*u) * (.54+.14*sin(x*.48)+.18*cos(x*.102)+random(14)*.01);
          for(let i=0;i<20;i++) {
            g.globalAlpha = power * min(1,(20-i)/17) ** 2;
            rect(x,round(y)-i*round(h/20),2,round(h/20),
              i>11 ? '6858e5' : i>5 ? '25bacd' : i>2 ? '18e4c0' : '98ffbe');
          }
        }
      }
      g.globalAlpha=1;
    }
    function heavens() {
      gradient(p.sky,3);
      const {x,y,r} = light;
      if(night) aurora();
      if(!day) {
        const count=night?790:270;
        for(let i=0;i<count;i++) {
          const a=random(W),b=TOP+random(night?524:389);
          const color = ['c5dbff','97dffc','ffe4ee','d5bdff'][random(4)];
          if(night && abs(a-x)<64 && abs(b-y)<64) continue;
          g.globalAlpha = (random(65)+35)*.01 * (night ? 1 : .68);
          rect(a,b,1,1,color);
          if(random(12)===0) {
            rect(a,b-1,1,3,color); rect(a-1,b,3,1,color);
            if(night) stars.push({x:a,y:b,phase:random(100)});
          }
        }
        g.globalAlpha=1;
      }
      if(!night) {
        // Feathered light through breaks in the upper bank.
        for(const [dx,width] of [[-535,39],[-422,104],[-267,17],[-202,54],[-59,12],[31,33],[136,15],[225,59]]) {
          for(let h=0;h<236;h+=2) {
            const f=h/185;
            g.globalAlpha=(day ? .16 : .125)*(1-h/236);
            rect(x+dx*f,y-h,width*f+1,2,day?'fffade':'ffdb88');
          }
        }
        g.globalAlpha=1;
      }
      glow(x,y,day?166:night?135:228,day?'fffdec':night?'7ca8ff':'ffdd68',day ? .08 : night ? .035 : .058);
      glow(x,y,r+24,night?'9ed8ff':'fffadb',night ? .065 : .088);
      if(night) {
        oval(x,y,r,r,'ceefff');
        oval(x+4,y-3,r-5,r-4,'f6fff1');
        for(const [u,v,a,b] of [[-21,-15,7,9],[-20,-6,12,5],[-9,-10,8,8],[-24,4,4,3],[21,11,7,6],[11,18,5,6],[7,13,4,4],[-17,22,5,5],[19,-17,3,3],[28,-13,4,7],[-1,-28,6,3]]) {
          oval(x+u,y+v,a,b,'d7eeff');
          oval(x+u,y+v,a,b,'b5e5f7',{top:-b+2});
        }
      } else if(day) {
        oval(x,y,r,r,'ffffec');
      } else {
        const cuts = [[-4,1],[5,1],[14,2],[23,3],[32,4],[41,5],[49,5]];
        for(let i=-r;i<=r;i++) {
          const w=round(Math.sqrt(r*r-i*i));
          const stripe=cuts.find(([a,h])=>i>=a&&i<a+h);
          let c = i<-6?'fffed5':i<9?'fffcb6':i<20?'fff39e':i<30?'ffeb8e':i<41?'ffdc7d':'ffce70';
          if(stripe)c=i<5?'ffb968':i<16?'ffa65c':i<30?'ff9e5c':'ff8a5d';
          rect(x-w,y+i,w*2+1,1,c);
        }
      }
    }
    // Each bank has its own silhouette. Nested fields of lobes share a rim
    // pointing towards the light source and taper into broken, flat wisps.
    function cloud(x,y,s,dir,tones,lobes) {
      const px = a => round(a*s);
      const draw = (a,b,w,h,c) => rect(x+dir*px(dir>0?a:a+w),y+px(b),max(1,px(w)),max(1,px(h)),tones[c]);
      const heads = [...lobes];
      // Cap each tower with a smaller curl on the sunward face.
      for(const [u,v,w,h] of lobes) {
        if(h<12) continue;
        heads.push([u+w*.47,v-h*.64,w*.4,h*.47],
          [u+w*.83,v-h*.43,w*.29,h*.33],
          [u+w*.89,v+h*.02,w*.31,h*.31]);
      }
      function field(a,b,z,c) {
        for(const [u,v,w,h] of heads) {
          const left=px(u+w*a),base=px(v+h*b),rx=max(1,px(w*z)),ry=max(1,px(h*z));
          oval(x+dir*left,y+base,rx,ry,tones[c],{bottom:-base});
        }
      }
      field(.08,.15,1,5);
      field(.025,.05,1,4);
      field(-.065,-.015,.95,3);
      field(-.15,-.04,.86,2);
      field(-.33,-.08,.80,1);
      for (const [u,v,w,h] of lobes) {
        if(h<10)continue;
        const rx=max(1,px(w*.60)), ry=max(1,px(h*.56));
        const a=x+dir*px(u-w*.31), b=px(v-h*.18);
        oval(a,y+b,rx,ry,tones[0],{bottom:-b});
        oval(a+dir*round(rx*.74),y+b+round(ry*.31),round(rx*.68),round(ry*.6),tones[0],{bottom:-b-round(ry*.31)});
        draw(u-w,v-h*.29,w*.86,2,1);
        draw(u-w*.23,v-h*.61,w*.58,1,2);
        draw(u-w*.76,v-h*.29+2,w*.24,1,1);
        draw(u+w*.68,v-h*.19,w*.38,1,4);
        for(let j=0;j<5;j++) {
          const depth=random(h*.57),end=u+w*.47+random(w*.35);
          draw(end-w*.52,v+depth,w*.16+random(w*.64),1+random(2),1+random(3));
        }
      }
      const first=lobes[0][0]-lobes[0][2],last=lobes.at(-1)[0]+lobes.at(-1)[2];
      draw(first,-3,last-first,4,3);
      draw(first+13,1,(last-first)*.86,1,4);
      for(let j=0;j<17;j++) {
        const u=first+random(last-first), v=random(10)-4;
        draw(u-18,v,5+random(50),1+random(2),v<0?2:random(2)+4);
      }
      draw(last-8,1,36,1,5);
    }
    function ribbon(x,y,w,c) {
      const h=round(w/28);
      rect(x,y,w,1,c[4]);
      rect(x+w*.1,y+1,w*.53,1,c[5]);
      rect(x+w*.43,y+3,w*.34,1,c[4]);
      rect(x+w*.78,y+1,w*.13,1,c[5]);
      for(let i=0;i<12;i++) {
        const a=random(w*.72), b=random(h)+1;
        rect(x+a,y-b,random(w*.23)+3,b,c[i%3+1]);
      }
      rect(x-7,y,4,1,c[5]);
    }
    function clouds() {
      const high = [
        [-6,-23,49,52],[30,-37,36,40],[68,-24,29,31],[89,-12,35,21],
        [123,-14,18,18],[137,-7,15,10],[151,-5,20,6],[173,-1,15,3]
      ];
      const bank = [
        [-31,-25,42,37],[3,-41,51,43],[33,-20,40,28],[72,-34,33,38],
        [96,-23,24,23],[116,-12,17,14],[128,-5,21,11],[152,-15,17,19],
        [169,-10,14,12],[186,-4,14,8],[208,-2,18,5],[225,-1,14,3]
      ];
      const feather = [
        [1,-3,19,5],[15,-7,15,8],[27,-3,15,6],[41,-5,8,7],
        [51,-4,10,4],[68,-2,14,3],[81,-1,14,2]
      ];
      if(!night) {
        cloud(50,-145,1.16,1,p.high,high);
        cloud(663,-198,.69,-1,p.high,high);
        cloud(760,-45,1,-1,p.high,bank);
        cloud(295,-68,.83,1,p.high,feather);
        ribbon(195,-121,114,p.high); ribbon(354,-226,152,p.high);
      }
      const a = night ? .73 : day ? 1.25 : 1;
      const b = night ? .55 : day ? .83 : 1;
      cloud(51,day?120:night?151:100,a,1,p.high,bank);
      cloud(764,day?112:night?146:97,b,-1,p.high,high);
      if(!night) {
        cloud(-23,56,.9,1,p.high,high);
        cloud(797,52,1.22,-1,p.high,high);
      }
      cloud(-29,day?165:156,1.1,1,p.cloud,bank);
      cloud(782,day?166:154,day?1.08:.73,-1,p.cloud,bank);
      cloud(304,night?162:117,day ? .61 : .75,1,p.cloud,feather);
      cloud(699,night?186:188,.89,-1,p.low,feather);
      cloud(184,181,.8,1,p.low,feather);
      cloud(339,213,1.27,1,p.low,feather);
      for(const [x,y,w] of [[106,13,109],[363,49,82],[452,37,44],[146,74,105],[264,86,57],
        [214,112,40],[378,141,73],[436,154,28],[299,169,109],[56,160,91],[642,127,50],
        [421,194,73],[464,203,54],[582,213,46],[604,185,59],[637,171,93],[95,205,117]]) {
        if(night && y<100) continue;
        ribbon(x,day?y+9:y,w,y<100?p.high:y<160?p.cloud:p.low);
      }
    }
    const ridges = [
      [[0,174],[38,191],[74,164],[98,181],[111,179],[169,213],[205,191],[222,202],[245,185],[303,225],[367,200],[421,213],[449,203],[496,234],[526,246],[567,250],[616,225],[640,204],[662,214],[713,164],[762,194],[768,188]],
      [[0,201],[74,230],[119,198],[164,221],[232,223],[327,250],[395,219],[421,225],[450,238],[470,237],[523,256],[564,259],[607,241],[637,243],[708,205],[737,188],[768,210]],
      [[0,233],[48,241],[83,226],[127,244],[220,230],[272,260],[312,247],[361,239],[390,249],[449,246],[481,258],[512,267],[574,274],[627,251],[661,255],[691,233],[728,240],[768,203]]
    ];
    function mountain(path, colors, index) {
      const heights = [];
      for(let j=1;j<path.length;j++) {
        const [x,y]=path[j-1], [u,v]=path[j];
        let noise=0;
        for(let a=x;a<u;a+=2) {
          noise = .72*noise+random(4)-1.5;
          const slope=y+(v-y)*(a-x)/(u-x);
          const b=round(slope+noise+2*sin(a*.22+index*1.8));
          heights[a]=heights[a+1]=b;
          rect(a,b,2,SEA-b,colors[0]);
        }
      }
      // Break the shaded faces into descending spurs instead of flat triangles.
      for(let pass=1;pass<=2;pass++) {
        for(let a=0;a<W;a+=2) {
          const dir=a>light.x?-1:1;
          const y=heights[a];
          const lit=heights[a+dir*7]-heights[a-dir*7];
          if(lit<pass*2 || (pass===2 && random(3)>0))continue;
          const len=pass===1 ? 25+random(16) : 6+random(10);
          let x=a;
          for(let j=0;j<len;j+=2) {
            const w=1+floor((len-j)*.35);
            x += dir*(random(4)-3);
            if(heights[x]<=y+j && heights[x+w]<=y+j)rect(x,y+j,w,2,colors[pass]);
          }
          if(lit>8)rect(a,y,2,1,colors[2]);
        }
      }
      for(let j=0;j<26;j++) {
        const x=random(W),y=heights[x]+random(21);
        rect(x,y,4+random(49),1,colors[1]+'a0');
      }
      if(index===0)glow(light.x,248,108,night?'fb93ba':day?'fffeda':'ffdf82',.047);
    }
    function skyline(k) {
      const c=p.town[k],step=k?9:5;
      for(let x=-5;x<W;) {
        const w=3+random(step),core=abs(x-light.x);
        const h=3+random(k?14:18)+random(9)+round(6*cos(x*.034));
        const y=SEA-max(2,round((h+(!random(10)?12:0))*(.25+min(.75,core/90))));
        const edge=x<light.x?x+w-2:x;
        rect(x,y,w,SEA-y,c[0]);
        rect(edge,y,2,SEA-y,c[1]);
        rect(edge,y,2,1,c[2]);
        if(w>=5) {
          const extra=random(5);
          rect(x+1,y-extra,w-3,extra,c[0]);
          if(!random(4))rect(x+2,y-8,1,9,c[0]);
        }
        for(let j=2;j<w-2;j+=3) {
          for(let l=y+2;l<SEA;l+=3) {
            if(!random(night?2:4))rect(x+j,l,1+random(2),1,c[random(2)?2:3]);
          }
        }
        x+=w+random(3);
      }
    }
    function crane(x,y,d) {
      const c=p.town[1][0];
      rect(x,y,3,SEA-y,c);
      line(x+1,y-7,x-9*d,y,c);
      line(x+1,y-7,x+22*d,y,c);
      line(x-10*d,y,x+25*d,y,c);
      line(x-10*d,y+1,x+25*d,y+1,c);
      rect(x+1,y-7,1,7,c);rect(x-9*d,y+1,4,3,c);
      rect(x+20*d,y+2,1,8,c);
      rect(x+20*d-1,y+9,2,2,c);
      rect(x+1,y-7,1,1,p.town[1][3]);
    }

    function harbor() {
      g = sea;
      const c = p.waves, center = light.x;
      gradient(p.sea,2);
      for(let i=0;i<410;i++) {
        const x=random(W),h=5+random(40);
        const color = p.town[1][random(3)]+'48';
        if(abs(x-center)>42) rect(x,SEA,2+random(4),h,color);
      }
      for(let row=0;row<END-SEA;row++) {
        const y=row+SEA;
        const col=day?'fffdec':night?'8dacf9':'ffb15e';
        const w=round(88-row*.41);
        rect(center-w+random(18),y,w*2,1,col+'1a');
        rect(center-w*.6+random(10),y,w,1,col+'49');
        rect(center-w*.35+random(5),y,w*.55,1,col+'35');
        for(let i=0;i<18;i++) {
          const x=random(W),width=3+random(7+row*.29);
          rect(x,y,width,1,c[random(3)]+(random(2)?'8f':'48'));
        }
        for(let j=0;j<5;j++){
          const x=center+random(w)-random(w);
          const width=3+random(9+row*.08);
          rect(x-width/2,y,width,1,c[abs(x-center)<w*.38?3:2]+(row<24?'e4':'8f'));
        }
      }
      rect(0,SEA,W,1,c[3]+'ac');
      for(let i=0;i<72;i++){
        const x=random(W);
        if(abs(x-center)<31)continue;
        rect(x,SEA,4+random(34),1,p.town[1][0]);
        if(!random(2)) rect(x,SEA+1,2+random(8),1,p.town[1][1]);
      }
      for(let i=0;i<293;i++) {
        const y=random(END-SEA);
        const x=i<120?center+random(42)-random(42):random(W);
        const col=abs(x-center)<(night?25:33)?c[4]:i<120?c[3]:c[2];
        glints.push({x,y:y+SEA,w:2+random(20),color:ink(col),phase:random(90)});
      }
    }
    heavens();
    clouds();
    for(let i=0;i<3;i++) mountain(ridges[i],p.hills[i],i);
    skyline(0);
    crane(492,259,1);
    crane(631,254,-1);
    crane(675,261,1);
    skyline(1);
    harbor();
    return { sky:sky.canvas, sea:sea.canvas, stars, glints };
  }

  const wings = [-2,-1,0,1,1,0,-1,-2];
  const birds = [[411,122,3],[426,117,4],[438,126,2],[623,105,2],[642,95,3],[660,100,2]];

  function drawWater(ctx,scene,t) {
    ctx.drawImage(scene.sea,0,SEA);
    for(const q of scene.glints) {
      const phase=q.phase+t*2.35;
      const width = round(q.w*sin(phase));
      if(width<=0)continue;
      ctx.fillStyle=q.color;
      ctx.fillRect(q.x+round(cos(phase*.5)*6-width*.5),q.y,width,1);
    }
  }
  function water(ctx,map,t=0) {
    if (!moods[map]) map=0;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    drawWater(ctx,scenes[map] ||= build(map),t);
    ctx.restore();
  }
  function paint(ctx,map,t=0) {
    if (!moods[map]) map=0; // Empty Shore shares Sunset Bay's sky.
    const scene = scenes[map] ||= build(map);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(scene.sky,0,TOP);
    if(map===2) {
      ctx.fillStyle='#fffad9';
      for(const s of scene.stars){
        if(sin(t*1.8+s.phase)<.93)continue;
        ctx.fillRect(s.x-2,s.y,5,1);
        ctx.fillRect(s.x,s.y-2,1,5);
      }
    } else {
      for(let j=0;j<birds.length;j++) {
        const [x,y,r]=birds[j];
        const a=x+round(14*sin(t*.4+j*.095)), b=y+round(2*sin(t*1.8+j));
        const h=wings[(floor(t*6)+j*3)%8];
        ctx.fillStyle=ink(moods[map].birds[0]);
        ctx.fillRect(a,b,2,1);
        for(let i=1;i<=r;i++) {
          const u=b+round(h*i/r)-1;
          ctx.fillRect(a-i,u,1,1);ctx.fillRect(a+i,u,1,1);
        }
        ctx.fillStyle=ink(moods[map].birds[1]);
        ctx.fillRect(a,b+1,1,1);
      }
    }
    drawWater(ctx,scene,t);
    ctx.restore();
  }
  return {paint, water};
})();
