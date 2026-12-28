window.Renderer = (() => {
  const {width,street,pixel:p,canvas}=City;
  const banks=[];
  let previewKey='',preview;
  function drawBody(c,b){
    const w=b.img.width,h=b.img.height;
    c.save();c.translate(Math.round(b.x),Math.round(b.y));
    if(b.r)c.rotate(b.r);
    if(b.dir<0)c.scale(-1,1);
    if(b.splashed)c.globalAlpha=.55;
    c.drawImage(b.img,-Math.floor(w/2),-Math.floor(h/2));
    c.restore();
  }
  function flames(c,world){
    const time=Math.floor(world.time*14);
    for(const f of world.fires){
      let seed=f.i+time*17;
      for(let i=-4;i<=4;i+=2){
        const h=4+((seed+=13)*137%9)+4-Math.abs(i);
        p(c,'#ef4a28',f.x+i,f.y-h,2,h+2);
        p(c,'#ff9827',f.x+i,f.y-h*.65,2,Math.ceil(h*.65)+2);
        if(i%4)p(c,'#ffeda1',f.x+i,f.y-h*.5,2,Math.ceil(h*.5)+1);
      }
      p(c,'#ffed8c',f.x+time%5,f.y-9-time%13,1,2);
    }
  }
  // Chunky concrete, exposed rebar and embers remain after the flash.
  function ruins(c,world){
    const frame=Math.floor(world.time*8);
    for(const b of world.structures){
      if(b.kind==='bridge'||b.count===b.left)continue;
      for(let col=0;col<b.cols;col++){
        const count=b.rubble[col];
        if(count<2)continue;
        const x=b.x+col*6,seed=((x+415)*49189%3389)*843%256;
        const height=Math.min(25,Math.ceil(count*.48)+(seed%9));
        p(c,'#261c30',x,street-height,6,height+2);
        for(let j=0;j<height;j+=3){
          const n=(seed*13+j*19)%73;
          const dark=['#3d3041','#544051','#1c1a2f','#473449'][n%4];
          const u=x+n%4,v=street-j-(n%3);
          p(c,dark,u,v,3+n%3,3);
          p(c,n%3?'#836073':'#533951',u,v,1+n%4);
          p(c,'#1a172c',u-2,v+2,3,1);
          p(c,n%2?'#614a60':'#bc7354',x+n%6,v-2,1,2);
        }
        const y=street-height;
        if(height>7&&seed%5===0){
          p(c,'#562f35',x+2,y-6,1,7);p(c,'#322039',x+4,y-4,1,5);
          p(c,'#573241',x+1,y-4,5,1);
        }
        const life=b.burnUntil[col]-world.time;
        if(life<=0||seed%3===0)continue;
        const h=Math.floor((4+(seed+frame*7)%7)*Math.min(1,life/3));
        p(c,'#ff501524',x-4,y-h,12,h+7);
        p(c,'#ff4c2a',x,y+3-h,4,h+1);
        p(c,'#ff9423',x+2,y-h,2,h+3);
        p(c,'#ffdf62',x+1,y+1,2,3);
        const rise=(frame*2+seed)%27;
        p(c,'#ffb834',x+rise/3,y-rise,1,2);
        if(seed%4===0){
          for(let j=0;j<5;j++){
            const a=(world.time*16+seed+j*9)%45;
            const side=4+Math.floor(a*.2);
            c.globalAlpha=.48*(1-a/45);
            p(c,'#2b2335',x+a*.36+Math.sin(a*.2)*2,y-a-8,side,side);
          }
          c.globalAlpha=1;
        }
      }
    }
  }
  function scene(c,world,noShake){
    const {map,time}=world;
    Skyline.paint(c,map,time);
    c.save();
    if(!noShake&&world.shake){
      c.translate(Math.round(world.shake*Math.cos(time*72)),Math.round(world.shake*Math.sin(time*57)));
    }
    for(const b of world.structures){
      if(!b.left)continue;
      c.drawImage(b.img,b.x,b.y);
      if(b.kind==='plant'&&b.bits[1]){
        for(let j=0;j<8;j++){
          const u=(time*15+j*4)%32;
          const cx=b.x+10+Math.round(u*.55+2*Math.sin(u/5));
          p(c,'#55405a3a',cx,b.y-u+3,4+Math.round(u/5),4+Math.floor(u/6));
        }
      }
    }
    c.drawImage(banks[map] ||= City.quay(map),0,street-10);
    ruins(c,world);
    for(const v of world.cars)drawBody(c,v);
    for(const chunk of world.bodies)drawBody(c,chunk);
    flames(c,world);
    for(const v of world.particles){
      const size=Math.round(v.size);
      if(v.kind==='smoke'){
        c.globalAlpha=.56*v.life/v.max;
        p(c,v.color,v.x-size/2,v.y-size/2,size,size);
        p(c,v.color,v.x-size/3,v.y-size*.72,size*.7|0,size+3);
        c.globalAlpha=1;
      }
    }
    for(const e of world.events){
      Spectacle.draw(c,e.kind,e.x,e.y,e.age,e.seed);
      if(e.kind!=='nuke' && e.kind!=='meteor')continue;
      const age=e.age-(e.kind==='meteor'?.8:0);
      if(age<0||age>2.8)continue;
      const intensity=Math.min(.58,age*4,(2.8-age)*.3);
      for(let j=0;j<17;j++){
        const reach=60+Math.sin(j*11+time*3.7)*38;
        c.globalAlpha=(1-j/22)*intensity;
        p(c,j%3?'#ff921b':'#ffdf7e',e.x-reach,351+j*2,Math.round(2*reach));
      }
      c.globalAlpha=1;
    }
    for(const v of world.particles)if(v.kind==='chip'){
      p(c,v.color,v.x,v.y,Math.round(v.size),Math.round(v.size*.75));
    }
    // Wind breaks up the city lights reflected in the foreground water.
    c.globalAlpha=.28;
    for(let k=0;k<34;k+=2){
      const shift=Math.round(Math.sin(k*37+time*3)*4);
      c.drawImage(c.canvas,0,341-k*3-c.topY,c.canvas.width,1,c.leftX+shift,351+k,c.canvas.width,1);
    }
    c.globalAlpha=1;c.restore();
  }
  function blueprint(c,map,spec,x,lot){
    c.save();
    if(spec&&spec.kind!=='car'){
      const code=[map,spec.kind,spec.h,spec.seed].join('-');
      if(previewKey!==code){previewKey=code;preview=City.sprite(spec,map)}
      const y=street-spec.h;
      c.fillStyle='#191927a8';c.fillRect(spec.x,y,spec.w,spec.h);
      c.globalAlpha=.85;c.drawImage(preview,spec.x,y);
      c.fillStyle='#65ffd546';c.fillRect(spec.x,y,spec.w,spec.h);
      c.strokeStyle='#abffd6';c.setLineDash([4,2]);c.lineWidth=2;
      c.strokeRect(spec.x-1,y-1,spec.w+2,spec.h+2);
    }else if(spec){
      c.fillStyle='#5fffc687';c.fillRect(x-12,street-9,24,16);
    }else if(lot){
      c.fillStyle='#ff424a75';c.fillRect(lot.x,street-lot.h,lot.w,lot.h);
      c.strokeStyle='#ff9b9e';c.lineWidth=2;c.strokeRect(lot.x,street-lot.h,lot.w,lot.h);
    }
    c.restore();
  }
  function thumbnail(world){
    const img=canvas(width,312),c=img.getContext('2d');
    c.imageSmoothingEnabled=false;c.topY=72;c.leftX=0;c.translate(0,-72);
    scene(c,world,true);
    return img;
  }
  return {scene,blueprint,thumbnail};
})();
