// A fixed-step toy simulation. All numbers are in artwork pixels and game seconds.
window.Sandbox = (() => {
  const {tile:S,street,west,east,width,span}=City;
  const step=1/60;
  const limit=(v,a,b)=>Math.min(b,Math.max(a,v));
  const inBay=x=>x>=west && x<east;
  const price={house:80,block:180,tower:340,plant:220,bridge:480};
  let id=0;
  function structure(spec,map) {
    const {w,h,x,kind}=spec, img=City.sprite(spec,map);
    const pixels=img.getContext('2d').getImageData(0,0,w,h).data;
    const cols=w/S,rows=h/S,n=cols*rows;
    const bits=new Uint8Array(n),colors=[];
    let count=0;
    // Ignore transparent sky between antennae and under suspension cables.
    for(let i=0;i<n;i++){
      const offset=4*((i%cols)*S+Math.floor(i/cols)*S*w);
      let inside=0;
      for(let v=0;v<S;v++)for(let u=0;u<S;u++){
        const j=offset+4*(v*w+u);
        if(pixels[j+3]>60 && (++inside===1||inside===11))
          colors[i]='rgb('+pixels[j]+','+pixels[j+1]+','+pixels[j+2]+')';
      }
      if(inside){bits[i]=1;count++}
    }
    const y=street-h+(kind==='bridge'?18:0);
    // Track fallen masonry by column so the waterfront keeps the scars
    // of a collapse after the airborne fragments settle.
    return {...spec,y,img,colors,bits,cols,count,left:count,uid:++id,
      rubble:new Uint8Array(cols),burnUntil:new Float64Array(cols)};
  }
  function copyStructure(b){
    const img=City.canvas(b.w,b.h);
    img.getContext('2d').drawImage(b.img,0,0);
    return {...b,img,bits:b.bits.slice(),rubble:b.rubble.slice(),burnUntil:b.burnUntil.slice()};
  }
  function newCar(rng,x){
    const index=Math.floor(rng()*35),sign=rng()>.45?1:-1;
    return {img:City.vehicle(index),x,y:street+(sign===1?-2:3),dir:sign,
      vx:sign*(20+17*rng()),vy:0,r:0,spin:0,free:false};
  }
  function eachNeighbor(b,i,fn){
    if(i%b.cols)fn(i-1);
    if((i+1)%b.cols)fn(i+1);
    if(i>=b.cols)fn(i-b.cols);
    if(i+b.cols<b.bits.length)fn(i+b.cols);
  }
  const centerX=(b,i)=>b.x+(i%b.cols+.5)*S;
  const centerY=(b,i)=>b.y+(Math.floor(i/b.cols)+.5)*S;
  const remove=(b,i)=>{
    b.bits[i]=0;b.left--;b.rubble[i%b.cols]++;
    b.img.getContext('2d').clearRect(i%b.cols*S,Math.floor(i/b.cols)*S,S,S);
  };
  function tileAt(b,x,y){
    if(x<b.x||x>=b.x+b.w||y<b.y||y>=b.y+b.h)return -1;
    return Math.floor((x-b.x)/S)+Math.floor((y-b.y)/S)*b.cols;
  }
  const cloudCap=650;
  class World{
    constructor(map,lots){
      this.map=map;
      this.seed=712617+map;
      this.time=0;
      this.structures=[structure(span,map),...lots.map(lot=>structure(lot,map))];
      this.cars=Array.from({length:map===3?0:12},(_,i)=>newCar(()=>this.rand(),Math.round((i+this.rand()*.65)*width/12)));
      this.impactCost=0;
      this.bodies=[];this.particles=[];this.fires=[];this.events=[];
      this.shake=0;this.burnClock=0;this.count();
    }
    rand(){
      this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0;
      return this.seed/4294967296;
    }
    // Only the pre-action world is kept. Immutable sprites can be shared.
    copy(){
      const snapshot=Object.assign(Object.create(World.prototype),this);
      snapshot.structures=this.structures.map(copyStructure);
      for(const key of ['bodies','particles','events','cars','fires'])snapshot[key]=this[key].map(obj=>({...obj}));
      return snapshot;
    }
    count(){
      let lost=0,total=0,cost=this.impactCost;
      for(const b of this.structures){
        total+=b.count;lost+=b.count-b.left;
        cost+=(b.count-b.left)*price[b.kind];
      }
      this.percent=lost===total?100:Math.min(99,Math.round(100*lost/Math.max(total,1)));
      this.cost=cost;
    }
    place(spec,eraseX){
      if(spec?.kind==='car'){
        if(this.cars.length>=48)this.cars.shift();
        this.cars.push(newCar(()=>this.rand(),spec.x));return;
      }
      this.structures=this.structures.filter(b=>b.kind==='bridge'||(spec?
        b.x+b.w<=spec.x || b.x>=spec.x+spec.w :
        eraseX<b.x || eraseX>=b.x+b.w));
      if(spec)this.structures.push(structure(spec,this.map));
      this.fires=this.fires.filter(f=>this.structures.some(b=>f.uid===b.uid));
      this.count();
    }
    act(kind,x,y){
      if(kind==='quake'||kind==='twister')y=street;
      if(kind==='ufo')y=Math.max(y,165);
      if(this.events.length>=14)this.events.shift();
      this.events.push({kind,x,y,age:0,seed:Math.floor(this.rand()*10000),tick:0,dir:x>384?-1:1});
    }
    particle(x,y,vx,vy,life,size,color,kind='chip'){
      if(this.particles.length>=cloudCap)return;
      this.particles.push({x,y,vx,vy,life,max:life,size,color,kind});
    }
    smolder(b,i){
      if(this.fires.length>=40||!b.bits[i]||b.bits[i]===2)return;
      b.bits[i]=2;
      this.fires.push({uid:b.uid,i,x:centerX(b,i),y:centerY(b,i),ttl:.65+this.rand()*1.4});
    }
    detach(b,part,force){
      let minX=b.w,minY=b.h,maxX=0,maxY=0;
      for(const i of part){
        const x=i%b.cols*S,y=Math.floor(i/b.cols)*S;
        minX=Math.min(minX,x);maxX=Math.max(maxX,x+S);
        minY=Math.min(minY,y);maxY=Math.max(maxY,y+S);
      }
      const w=maxX-minX,h=maxY-minY,cx=b.x+minX+w/2,cy=b.y+minY+h/2;
      const dx=cx-force.x, sign=dx>0?1:-1;
      const vx=sign*(7+this.rand()*26)*force.power,vy=force.lift?-168:-this.rand()*32*force.power;
      if(part.length<=2 || this.bodies.length>=90){
        for(const i of part){
          this.particle(centerX(b,i),centerY(b,i),vx,vy-35*this.rand(),1.7,5,b.colors[i]);
          remove(b,i);
        }
        return;
      }
      const img=City.canvas(w,h),c=img.getContext('2d');
      for(const i of part){
        const u=i%b.cols*S,v=Math.floor(i/b.cols)*S;
        c.drawImage(b.img,u,v,S,S,u-minX,v-minY,S,S);remove(b,i);
      }
      this.bodies.push({img,x:cx,y:cy,vx,vy,spin:(.2+this.rand())*sign*force.power,r:0,age:0,free:true});
    }
    checkSupports(b,force){
      // Every connected island needs a route to a footing. Bridge loads
      // transfer sideways to the abutments or down either suspension pier.
      const marked=new Uint8Array(b.bits.length);
      for(let i=0;i<b.bits.length;i++){
        if(!b.bits[i]||marked[i])continue;
        const part=[i];marked[i]=1;
        let held=false;
        for(let q=0;q<part.length;q++){
          const j=part[q],x=j%b.cols*S+S/2;
          if(b.kind==='bridge'){
            if(j>=b.bits.length-b.cols&&(x<8||x>b.w-8||Math.abs(x-43)<6||Math.abs(x-b.w+43)<6))held=true;
          }else if(j>=b.bits.length-b.cols)held=true;
          eachNeighbor(b,j,k=>{if(b.bits[k]&&!marked[k]){marked[k]=1;part.push(k)}});
        }
        if(!held)this.detach(b,part,force);
      }
    }
    // Hit test against occupied cells. Glass at the fringe shatters before
    // the supporting wall breaks. Thermal effects spread via the grid.
    wave(x,y,rx,ry,power,fire=false,lift=false,porous=0){
      const force={x,power,lift};
      for(const b of this.structures){
        if(!b.left||b.x>x+rx+12||b.x+b.w<x-rx-12||b.y>y+ry+12||b.y+b.h<y-ry-12)continue;
        let changed=false;
        const c=b.img.getContext('2d');
        for(let i=0;i<b.bits.length;i++){
          if(!b.bits[i])continue;
          const cx=centerX(b,i),cy=centerY(b,i);
          const dx=(cx-x)/rx,dy=(cy-y)/ry,d=dx*dx+dy*dy;
          if(d>1.26)continue;
          if(d>.82+this.rand()*.29){
            if(this.rand()<.19){
              c.fillStyle='#22192caa';c.fillRect(cx-b.x-2,cy-b.y-2,4,3);
              this.particle(cx,cy,dx*82,-50+dy*50,.72,2,'#b2f1ff');
              if(fire&&this.rand()<.43)this.smolder(b,i);
            }
            continue;
          }
          if(porous&&this.rand()<porous)continue;
          if(fire||power>1.5)b.burnUntil[i%b.cols]=this.time+6+((i*43+b.x)%95)*.12;
          remove(b,i);changed=true;
          if(this.rand()<.41){
            const speed=(.35+this.rand())*135*power;
            this.particle(cx,cy,dx*speed+this.rand()*50-25,lift?-225:dy*speed-45-this.rand()*72,
              1+this.rand(),1+this.rand()*4,b.colors[i]);
          }
        }
        if(changed)this.checkSupports(b,force);
      }
      for(const v of [...this.cars,...this.bodies]){
        if(v.splashed)continue;
        const dx=(v.x-x)/rx,dy=(v.y-y)/ry;
        if(dx*dx+dy*dy>1.12)continue;
        if(!v.free)this.impactCost+=1400;
        v.free=true;v.sleep=false;
        v.vx=lift?(x-v.x)*2:power*(dx*135+this.rand()*60-30);
        v.vy=lift?-166:-power*(52+this.rand()*87);
        v.spin=(this.rand()-.5)*power*(v.dir?12:3);
      }
      this.count();
    }
    fireStep(){
      this.burnClock+=step;
      if(this.burnClock<.1)return;
      this.burnClock=0;
      const old=this.fires;this.fires=[];
      const check=new Set();
      for(const f of old){
        const b=this.structures.find(b=>b.uid===f.uid);
        if(!b||!b.bits[f.i])continue;
        f.ttl-=.1;
        if(f.ttl>0){
          this.fires.push(f);
          if(this.rand()<.4)this.particle(f.x,f.y-6,8+this.rand()*7,-20-this.rand()*13,1.7,4+this.rand()*8,'#362739','smoke');
          continue;
        }
        b.burnUntil[f.i%b.cols]=this.time+5;remove(b,f.i);check.add(b);
        const choices=[];
        eachNeighbor(b,f.i,i=>{if(b.bits[i]===1)choices.push(i)});
        if(choices.length&&this.rand()<.89)this.smolder(b,choices[Math.floor(this.rand()*choices.length)]);
        if(this.rand()<.28){
          for(const other of this.structures){
            if(other===b)continue;
            this.smolder(other,tileAt(other,f.x+Math.sign(other.x-b.x)*16,f.y-2));
          }
        }
      }
      for(const b of check)this.checkSupports(b,{x:b.x,power:.4});
      if(check.size)this.count();
    }
    tickEvent(e){
      const {kind,y,tick:n}=e;
      e.age=++e.tick*step;
      if(kind==='twister'&&n<240)e.x+=e.dir*.72;
      const x=e.x;
      if(kind==='nuke'&&n<=45&&n%5===0){
        const r=26+3.25*n;
        this.wave(x,y,r,r*.9,1.55,n>=35);
        this.shake=n<25?4:2;
      }
      if(kind==='meteor'&&n===48){
        this.wave(x,y,99,93,1.85,true);this.shake=5;
      }
      if(kind==='storm'&&[14,40,66].includes(n)){
        this.wave(x,y,31+n*.24,45+n*.44,1.1,true);this.shake=2;
      }
      if(kind==='quake'&&n<121&&n%10===0){
        this.wave(x+(this.rand()-.5)*128,street-5,32+this.rand()*64,17+this.rand()*20,.69,false,false,.57);
        this.shake=3.4;
      }
      if(kind==='twister'&&n<240&&n%9===0){
        this.wave(x,street-72,22,104,1,false,true,.46);
      }
      if(kind==='ufo'&&n>=42&&n<=222&&n%12===6){
        this.wave(x,y-105+(n-42)*.71,32,38,.65,false,true,.47);
      }
      if((kind==='twister'&&n<240)||(kind==='ufo'&&n>=42&&n<=222)){
        for(const v of [...this.bodies,...this.cars,...this.particles]){
          if((v.dir&&!v.free)||Math.abs(v.x-x)>50||v.y>street+5)continue;
          v.vx+=(x-v.x)*.26;v.vy=Math.min(v.vy,-96);
          v.sleep=false;
          if(kind==='ufo'&&v.y<y-114)v.gone=true;
        }
      }
    }
    body(v){
      if(v.sleep)return;
      if(!v.free){
        v.x+=v.vx*step;
        if(v.x>width+16)v.x=-15;
        if(v.x< -16)v.x=width+15;
        const b=this.structures[0];
        if(inBay(v.x)&&!b.bits[tileAt(b,v.x,street+4)]){
          v.free=true;v.spin=v.dir*3;this.impactCost+=1400;this.count();
        }
        return;
      }
      v.vy+=330*step;v.y+=v.vy*step;v.x+=v.vx*step;v.r+=v.spin*step;
      const bottom=(Math.abs(Math.sin(v.r))*v.img.width+Math.abs(Math.cos(v.r))*v.img.height)/2;
      if(!inBay(v.x)&&v.y+bottom>=street+7&&v.vy>0){
        v.y=street+7-bottom;
        if(v.vy>65)for(let i=0;i<7;i++){
          this.particle(v.x,street,(this.rand()-.5)*80,-this.rand()*45,.44,this.rand()*10+3,'#d49478','smoke');
        }
        if(v.vy<29){v.sleep=true;v.vy=0;return}
        v.vy*=-.23;v.vx*=.55;v.spin*=-.4;
      }
      if(v.y>street+34&&inBay(v.x)){
        if(!v.splashed){
          v.splashed=true;v.vy*=.32;
          for(let i=0;i<8;i++)this.particle(v.x,351,(this.rand()-.5)*65,-this.rand()*70,.4,2,'#fef5bf');
        }
        v.vy=Math.min(v.vy,58);
      }
      if(v.x< -128||v.x>width+128||v.y>480||v.y< -450)v.gone=true;
    }
    update(){
      this.time+=step;this.shake=Math.max(0,this.shake-.126);
      for(const e of this.events)this.tickEvent(e);
      this.events=this.events.filter(e=>e.age<({nuke:6.6,storm:2,meteor:4.5,quake:2.3,twister:4.5,ufo:5}[e.kind]));
      this.fireStep();
      for(const car of this.cars)this.body(car);
      for(const chunk of this.bodies)this.body(chunk);
      this.cars=this.cars.filter(v=>!v.gone);this.bodies=this.bodies.filter(v=>!v.gone);
      for(const p of this.particles){
        p.life-=step;
        p.x+=p.vx*step;p.y+=p.vy*step;
        if(p.kind==='chip'){
          p.vy+=260*step;
          if(p.y>street+7&&!inBay(p.x)&&p.vy>0){
            p.y=street+7;p.vy*=-.33;p.vx*=.51;
          }
        }
      }
      this.particles=this.particles.filter(p=>p.life>0&&!p.gone&&p.y<390);
    }
  }
  return {World,step,limit};
})();
