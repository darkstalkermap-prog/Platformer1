// Art for the parts of the city shared by all maps. One unit is one logical pixel.
window.City = (() => {
  const width = 768, street = 318, west = 462, east = 648, tile = 6;
  const maps = ['Sunset Bay','Port Azure','Neon Heights','Empty Shore'];
  const schemes = [
    [['house',36,36],['block',42,78],['block',36,60],['tower',48,138],
      ['block',42,90],['tower',48,162],['tower',54,210],['block',36,108],
      ['tower',42,150],['block',42,78],['house',30,36]],
    [['plant',78,96],['house',36,30],['house',30,36],['block',48,84],
      ['plant',72,84],['block',42,60],['tower',48,144],['block',48,84],['house',36,36]],
    [['block',42,96],['tower',48,174],['tower',42,120],['block',42,72],
      ['tower',54,186],['tower',60,216],['tower',54,144],['block',42,108],['tower',42,156]],
    []
  ];
  const eastSide = [
    [['plant',72,84],['house',36,30]],
    [['block',42,90],['tower',60,186]],
    [['tower',48,150],['tower',60,198]], []
  ];
  function layout(map) {
    const lots=[];
    function add(row,a,b){
      if(!row.length)return;
      const gap=(b-a-row.reduce((n,v)=>n+v[1],0))/(row.length+1);
      let left=a+gap;
      row.forEach(([kind,w,h],i)=>{
        lots.push({kind,w,h,x:Math.round(left),seed:(37+i*73+map*43+a)%997});
        left+=w+gap;
      });
    }
    add(schemes[map],0,west);
    add(eastSide[map],east,width);
    return lots;
  }
  const span={kind:'bridge',x:west,w:east-west,h:102,seed:1};
  function canvas(w,h){
    const out=document.createElement('canvas');
    out.width=w;out.height=h;
    return out;
  }
  function pixel(c,color,x,y,w=1,h=1) {
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
  }
  function bridge(c,w,h,map){
    const deck=h-18, night=map===2;
    const edge=night?'#fcc278':'#ffd293', main=night?'#a43975':'#d44236',
      red=night?'#ed5782':'#ff7646',dark=night?'#291b43':'#542241',steel='#242439';
    const p=(color,x,y,a,b)=>pixel(c,color,x,y,a,b);
    // Suspension cables and their evenly spaced vertical hangers.
    for(let i=0;i<w;i++){
      const dx=Math.abs(i-w/2);
      const cy=dx<50?47-39*(dx/50)**2:8+(dx-50)*1.26;
      if(i%6===2) p(dark,i,cy,1,deck-Math.round(cy));
      p(dark,i,cy,1,3);p(red,i,cy,1,2);
      if(i%8===2)p(edge,i,cy-1,2,2);
    }
    for(const x of [43,w-43]){
      for(const i of [-6,3]){
        p(dark,x+i-1,3,6,deck-3);p(main,x+i,4,4,deck-4);
        p(red,x+i+2,4,1,deck-4);p(edge,x+i+3,4,1,deck-4);
        p(dark,x+i-1,3,6,3);p(edge,x+i,3,4);p(steel,x+i+1,1,2,2);p('#ff4934',x+i,0,3,2);
      }
      for(const y of [10,19,34,52,68]){
        p(dark,x-6,y,13,5);p(main,x-6,y,12,3);p(red,x-6,y,12,1);
        p(dark,x-3,y+5,2,2);p(dark,x+2,y+5,2,2);
      }
    }
    p(steel,0,deck-3,w,21);p(red,0,deck-3,w);p(dark,0,deck-2,w,2);
    p('#605069',0,deck,w,9);p('#403751',0,deck+5,w,4);
    p('#ab594d',0,deck+9,w,2);p(dark,0,deck+11,w,3);
    for(let x=0;x<w-4;x+=10){
      p('#ffcf82',x,deck+4,4,1);
      for(let i=0;i<10;i++)p(main,x+i,deck+16-Math.floor(Math.abs(i-5)*.9),1,2);
    }
    p(red,0,h-1,w);
  }
  function sprite(spec,map){
    const {kind,w,h,seed}=spec;
    const img=canvas(w,h),c=img.getContext('2d');
    if(kind==='bridge')bridge(c,w,h,map);
    else Facades.draw(c,kind,w,h,seed,map===3?0:map);
    return img;
  }
  function quay(map){
    const img=canvas(width,70),c=img.getContext('2d'),night=map===2;
    const p=(color,x,y,a,b)=>pixel(c,color,x,y+10,a,b);
    for(const [a,b] of [[0,west],[east,width]]){
      const w=b-a;
      p('#1b1c32',a,0,w,32);p('#53455a',a,1,w,8);p('#39354a',a,6,w,4);
      p(night?'#77a0b9':'#fc9774',a,0,w,1);p('#d98b76',a,10,w,1);
      p('#54425b',a,12,w,3);p('#30293e',a,16,w,12);
      for(let i=0;i<3;i++){
        for(let x=a+3+(i%2)*7;x<b-14;x+=15){
          p((x+i)%7>2?'#39334b':'#463750',x,16+i*4,14,3);
        }
      }
      for(let x=a+6;x<b-7;x+=30){
        p('#191b2d',x,14,6,17);p('#554058',x+4,15,2,14);
        p('#241d32',x-1,12,8,3);p('#d9a985',x,12,5,1);
        p('#ffcf83',x+1,18,3,1);
        p('#211c37',x+1,-2,3,3);
      }
      for(let x=a+2;x<b-5;x+=10)p('#ffcf82',x,4,4,1);
      for(let x=a;x<b-4;x+=5)p('#191a30',x,29,4,1+(x*13)%4);
    }
    // The anchor footings sit in the water behind the destructible deck.
    for(const x of [west+43,east-43]){
      p('#251d34',x-6,16,12,26);p('#914854',x-4,18,7,24);p('#d06c5a',x+3,18,2,24);
      p('#342741',x-10,34,20,9);p('#8e5464',x-8,34,17,3);p('#ffad76',x-8,34,16,1);
    }
    return img;
  }
  function vehicle(index){
    const truck=index%5===0;
    const img=canvas(truck?24:16,10),c=img.getContext('2d');
    const dark='#1c1930',p=(color,x,y,a,b)=>pixel(c,color,x,y,a,b);
    let color=['#fad18c','#f15442','#69d0cf','#ffb52d','#e9e4ea','#e06052','#82a3f9'][index%7];
    p(dark,0,5,img.width,4);
    if(truck){
      p(dark,0,0,15,7);p(color,1,1,13,5);p('#ff7540',1,4,13,2);
      p(dark,15,2,7,5);p('#eb493a',15,2,6,5);p('#ace0e5',17,3,4,2);
    }else{
      p(dark,3,3,9,3);p(color,4,2,7,1);p('#6eabc9',4,3,3,2);p('#baf0f5',8,3,3,2);
      p(color,0,5,15,3);p('#fff7bd',1,5,14,1);
    }
    p('#fffbb2',img.width-2,6,2,1);p('#ff4328',0,6,2,1);
    for(const x of [2,img.width-5]){p(dark,x,7,3,3);p('#978ca3',x+1,8);}
    return img;
  }
  return {width,street,west,east,tile,span,maps,layout,canvas,sprite,quay,pixel,vehicle};
})();
