// Original, short Web Audio effects. Audio starts only inside a user gesture.
window.Foley = (() => {
  let ctx,master,noise,enabled=true;
  function unlock(){
    if(!enabled||!window.AudioContext)return;
    if(!ctx){
      ctx=new AudioContext();
      master=ctx.createGain();master.gain.value=.42;
      const limiter=ctx.createDynamicsCompressor();
      master.connect(limiter).connect(ctx.destination);
      noise=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  }
  function mute(value){
    enabled=!value;
    if(ctx)master.gain.setTargetAtTime(enabled?.42:0,ctx.currentTime,.014);
    if(enabled)unlock();
  }
  function layer(mode,from,to,volume,duration,delay=0){
    if(!ctx||!enabled)return;
    const gain=ctx.createGain(),start=ctx.currentTime+delay;
    const source=mode==='noise'?ctx.createBufferSource():ctx.createOscillator();
    let pitch;
    if(mode==='noise'){
      source.buffer=noise;
      const filter=ctx.createBiquadFilter();filter.type='lowpass';
      source.connect(filter).connect(gain);pitch=filter.frequency;
    }else{
      source.type=mode;source.connect(gain);pitch=source.frequency;
    }
    gain.connect(master);
    pitch.setValueAtTime(from,start);pitch.exponentialRampToValueAtTime(to,start+duration);
    gain.gain.setValueAtTime(.001,start);gain.gain.linearRampToValueAtTime(volume,start+.012);
    gain.gain.exponentialRampToValueAtTime(.001,start+duration);
    source.start(start);source.stop(start+duration+.02);
  }
  function play(kind){
    if(!ctx||!enabled)return;
    if(kind==='switch')layer('triangle',550,290,.22,.065);
    else if(kind==='place'){layer('triangle',205,110,.4,.13);layer('noise',1850,300,.29,.14)}
    else if(kind==='ufo'){layer('sine',120,565,.16,.77);layer('triangle',550,122,.19,2.1,.66)}
    else if(kind==='twister'||kind==='quake'){
      layer('noise',kind==='twister'?980:215,90,1.2,3.6);
      for(let i=0;i<9;i++)layer('noise',550,72,.63,.42,.19*i);
    }else if(kind==='storm'){
      for(const t of [.24,.67,1.1]){
        layer('noise',5400,160,.68,.49,t);layer('sine',82,34,.55,.66,t);
      }
    }else{
      const d=kind==='meteor'?.8:0;
      if(d)layer('noise',2200,380,.43,.9);
      layer('noise',3400,185,.9,.59,d);layer('sine',138,32,.95,.8,d);
      layer('noise',630,72,1.33,3,d+.064);
      for(let i=0;i<7;i++)layer('noise',1200,110,.3,.58,d+.14*i);
    }
  }
  return {unlock,mute,play};
})();
