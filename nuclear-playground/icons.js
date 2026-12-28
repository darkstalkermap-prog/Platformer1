// The toolbar sprites live on a 32 × 32 pixel grid. Fill a silhouette in layers,
// then add one continuous dark outline where its pixels meet the clear canvas.
window.Tools = (() => {
  const ink='#100f23', dark='#292446', steel='#524d76', mid='#817da5', silver='#c9d6f2';
  const white='#fffef1', lemon='#fff78d', gold='#ffd52c', amber='#ff9920', rust='#b7481f';
  const red='#ff3c36', crimson='#af2044', flame='#ff6a13', teal='#168ba2', sky='#4adbf3';
  const ice='#b3ffff', sea='#3272b0', navy='#283e79', pink='#ff70ad', grape='#9b6de3';

  function icon(kind) {
    const grid=Array(1024), canvas=document.createElement('canvas');
    canvas.width=canvas.height=32;
    function dot(x,y,c) {
      if(x>=0&&x<32&&y>=0&&y<32) grid[y*32+x]=c;
    }
    function box(x,y,w,h,c) {
      for(let a=0;a<h;a++)for(let b=0;b<w;b++)dot(x+b,y+a,c);
    }
    function line(c,x,y,...points) {
      for(let i=0;i<points.length;i+=2) {
        const u=points[i],v=points[i+1], n=Math.max(1,Math.abs(x-u),Math.abs(y-v));
        for(let j=0;j<=n;j++)dot(Math.round(x+(u-x)*j/n),Math.round(y+(v-y)*j/n),c);
        x=u;y=v;
      }
    }
    function shape(c,...pts) {
      const cross=[];
      for(let y=0;y<32;y++) {
        cross.length=0;
        for(let i=0,j=pts.length-2;i<pts.length;j=i,i+=2) {
          const a=pts[i+1], b=pts[j+1];
          if((a>y)!==(b>y))cross.push(pts[i]+(pts[j]-pts[i])*(y-a)/(b-a));
        }
        cross.sort((a,b)=>a-b);
        for(let i=0;i<cross.length;i+=2)for(let x=Math.ceil(cross[i]);x<=cross[i+1];x++)dot(x,y,c);
      }
      line(c,...pts,pts[0],pts[1]);
    }
    function oval(x,y,rx,ry,c){
      for(let i=-ry;i<=ry;i++){
        const a=Math.round(rx*Math.sqrt(1-i*i/(ry*ry)));
        box(x-a,y+i,a*2+1,1,c);
      }
    }
    function spark(x,y,c) {
      box(x-1,y,3,1,c);box(x,y-1,1,3,c);dot(x,y,white);
    }
    function nuke() {
      // Fins and tail assembly, with a black band behind the warning mark.
      shape(dark,14,9,15,5,20,1,24,1,23,7,25,9,30,8,30,13,25,17,19,16);
      shape(gold,15,6,20,1,23,1,22,6,20,9);
      line(lemon,15,6,20,1,23,1);
      shape(amber,23,12,30,9,30,12,25,17,22,15);
      line(gold,24,12,29,10);
      line(rust,25,16,30,12);
      shape(ink,16,10,24,3,28,7,21,15);
      shape(steel,18,10,25,3,28,4,28,6,21,13);
      line(silver,19,9,25,3,28,3);
      line(amber,23,8,27,4);
      shape(rust,2,18,12,8,15,7,19,7,25,13,25,17,14,28,11,30,6,29,2,26,1,23);
      shape(amber,2,18,13,7,18,7,24,13,23,17,14,27,10,29,6,28,2,25);
      shape(gold,2,18,13,7,18,7,22,12,21,16,11,26,6,27,2,24);
      shape(lemon,3,17,13,7,17,7,17,9,7,17,2,21);
      shape(ink,11,9,14,6,18,7,24,13,25,17,22,20,20,16,15,11);
      shape(steel,11,9,14,6,17,7,13,11);
      line(silver,12,9,14,7,15,7);
      line(white,3,18,9,12);
      line(lemon,17,7,19,7,24,12);
      line(gold,24,13,25,16);
      const symbol=[
        '...#.....#...','..##.....##..','.####...####.','.####...####.',
        '####.....####','####..#..####','####.###.####','......#......',
        '.............','.....###.....','....#####....','...#######...',
        '.....###.....'
      ];
      symbol.forEach((r,y)=>[...r].forEach((p,x)=>{if(p==='#')dot(5+x,13+y,ink)}));
      line(lemon,4,25,6,27,8,27);
      spark(10,11,white);
    }
    function meteor(){
      shape(crimson,1,23,2,15,5,11,4,7,9,9,16,2,15,7,23,4,30,1,28,10,24,15,29,13,24,21,19,23,21,25,13,29,6,29);
      shape(red,1,21,4,14,6,12,6,10,10,11,15,4,14,10,20,8,29,2,26,11,21,17,27,15,22,20,17,22,18,24,11,28,4,27);
      shape(flame,2,20,7,13,10,13,15,9,14,13,23,7,27,5,24,11,17,18,24,16,19,20,16,22,12,27,5,28);
      shape(gold,2,19,8,13,10,14,18,10,17,12,23,9,16,17,21,17,16,20,14,26,9,28,4,25);
      shape(lemon,3,18,7,15,12,13,15,14,20,11,16,16,15,22,12,24);
      shape(ink,2,20,7,15,12,14,16,17,17,22,14,28,10,30,5,29,2,26);
      shape(rust,3,20,7,16,12,15,16,18,16,22,13,27,9,28,4,26);
      shape('#6c3351',3,22,7,17,11,16,15,18,15,23,12,27,7,28,3,26);
      shape(dark,3,21,6,20,8,22,13,20,15,24,12,27,6,28,3,26);
      line(amber,4,19,7,16,12,15,16,18,16,21);
      line(flame,13,16,10,20,11,22,8,24,8,26);
      line(red,10,20,6,19);
      box(5,23,2,2,steel);box(12,23,2,2,ink);box(7,17,3,1,'#fb8053');
      box(20,2,2,2,amber);dot(26,24,gold);
    }
    function storm(){
      oval(8,13,7,6,navy);oval(16,10,9,8,navy);oval(24,14,6,5,navy);
      box(7,12,18,8,navy);
      oval(8,12,7,5,'#6565c7');oval(16,9,8,7,grape);oval(24,13,6,4,'#6565c7');
      oval(8,11,6,4,silver);oval(16,8,7,6,silver);oval(24,12,5,3,silver);
      oval(15,8,6,4,'#9a9ceb');oval(8,13,5,3,'#8c87db');
      oval(20,12,6,5,'#6c65bc');oval(25,14,5,3,'#8785df');
      line(white,2,12,4,9,7,8,9,8,11,4,14,3,17,3);
      line(ice,6,8,8,8,10,10);line(silver,22,11,25,10,28,11);
      shape(ink,15,10,23,10,18,16,24,16,10,30,13,21,8,21);
      shape(amber,16,11,22,11,16,17,22,17,11,29,15,20,9,20);
      shape(gold,16,11,20,11,15,17,21,17,12,27,16,19,10,19);
      line(white,17,11,11,18,18,18,14,23);
      line(sky,7,21,5,24);line(sky,26,20,24,24);dot(7,22,ice);dot(25,22,ice);
    }
    function twister(){
      shape(sea,2,6,28,6,24,11,23,16,17,22,16,27,11,30,12,25,10,21,10,17,5,12);
      shape(sky,4,8,24,8,18,16,14,21,14,27,11,30,12,24,11,19);
      function curl(x,y,w,h) {
        shape(navy,x,y+1,x+w,y-2,x+w-1,y+2,x+w-5,y+h,x+5,y+h+1,x+1,y+3);
        shape(teal,x,y,x+w,y-3,x+w-1,y+1,x+w-6,y+h-1,x+4,y+h,x+1,y+3);
        shape(sky,x,y,x+w-2,y-2,x+w-4,y+1,x+w-9,y+3,x+3,y+4,x+1,y+2);
        line(ice,x+1,y+1,x+5,y+2,x+w-7,y+1,x+w-2,y-2);
        line(white,x+2,y+1,x+4,y+2,x+7,y+2);
      }
      curl(10,21,10,4);curl(7,16,16,5);curl(4,11,23,6);curl(1,6,29,6);
      oval(15,5,14,4,ice);oval(15,5,11,3,sky);oval(15,5,9,2,sea);
      oval(15,5,6,1,navy);line(white,3,5,6,3,13,2);
      line(ice,19,25,22,23);line(sky,4,19,7,19);dot(26,18,ice);dot(9,28,white);
    }
    function quake(){
      // Split crust with hot exposed rock along the fault.
      shape('#673247',1,14,9,8,14,10,10,14,14,17,10,21,12,28,1,24);
      shape('#9e4d40',1,14,10,14,14,17,9,22,12,26,2,22);
      shape('#622d47',18,12,24,6,30,11,30,23,19,28,17,23,22,18);
      shape('#9f4744',19,14,25,12,29,14,28,20,19,25,17,23,22,18);
      shape('#e29352',1,14,9,8,14,10,10,14,14,17,9,18);
      shape('#ffc17a',17,11,24,6,30,10,24,15,20,15);
      line(lemon,1,14,9,8,13,10);line(lemon,17,11,24,6,30,10);
      line(ink,5,18,5,21,8,23,8,26);line(ink,27,14,24,18,25,22,23,25);
      shape(red,13,5,20,4,15,11,22,16,17,21,19,25,13,30,10,21,14,17,10,14);
      shape(flame,16,4,20,4,14,12,20,16,15,22,16,26,13,29,11,21,16,16,11,13);
      shape(gold,17,5,18,5,13,12,19,16,14,22,14,27,12,21,17,16,12,13);
      line(white,17,6,13,12,18,16,13,21,14,24);
      line(amber,9,5,6,2);box(22,1,2,2,gold);box(3,8,2,2,rust);
      box(20,27,2,2,amber);dot(7,5,lemon);
    }
    function ufo(){
      shape(teal,12,17,19,17,26,29,22,30,8,30,5,29);
      shape(sky,13,19,18,19,22,29,10,29);
      shape(ice,14,19,17,19,18,27,13,27);
      oval(16,18,10,4,dark);oval(16,19,7,3,teal);oval(16,20,5,2,ice);
      oval(15,14,14,6,navy);oval(16,14,14,5,grape);
      oval(16,13,13,4,'#eed9ff');oval(16,13,11,3,'#aa93fc');
      box(7,10,18,4,ink);oval(16,10,9,8,ink);
      oval(16,10,8,7,sky);oval(16,10,7,6,sea);
      oval(16,10,5,5,'#4dba56');oval(16,9,5,4,'#aef948');
      box(12,9,2,2,ink);box(13,10,2,2,ink);box(19,9,2,2,ink);box(18,10,2,2,ink);
      box(15,6,3,1,lemon);line(white,9,9,10,6,13,4,17,3);
      box(8,14,17,1,ink);box(10,15,13,1,grape);
      for(const [x,y] of [[4,14],[9,17],[16,18],[23,17],[28,14]]){
        box(x-1,y-1,3,3,navy);box(x-1,y,3,1,gold);dot(x,y,white);
      }
      spark(5,6,ice);spark(26,25,lemon);spark(6,24,white);
    }
    function tower(){
      box(14,1,1,8,steel);box(13,1,3,2,red);dot(14,1,lemon);
      box(10,5,10,6,navy);box(11,5,8,2,ice);box(15,7,4,3,sea);
      box(6,9,17,21,ink);box(7,10,6,19,navy);box(13,10,9,19,sea);
      box(6,9,17,1,ice);box(13,10,1,19,sky);box(21,10,1,19,ice);
      for(let j=11;j<28;j+=4) {
        box(8,j,4,2,sea);box(10,j,2,2,j===19?gold:grape);
        box(15,j,5,2,j<18?sky:j===19?gold:navy);box(15,j,2,1,j!==19?ice:white);
        box(17,j,1,2,sea);
      }
      box(19,17,10,13,ink);box(20,18,8,11,steel);box(19,17,10,1,silver);
      box(21,19,2,10,navy);box(24,18,4,11,mid);
      for(let i=0;i<3;i++)box(24,19+3*i,3,2,i===1?sky:gold);
      box(2,22,10,8,ink);box(3,23,8,6,steel);box(2,22,10,1,silver);
      box(4,25,2,2,lemon);box(8,25,2,2,gold);box(1,29,30,2,dark);
      spark(23,7,white);
    }
    function block(){
      box(4,9,24,21,ink);box(5,10,22,19,crimson);
      box(6,10,20,18,'#f18155');box(3,8,26,3,dark);box(3,8,26,1,lemon);
      box(9,2,14,8,ink);box(10,3,12,6,teal);
      shape(gold,12,4,20,4,18,7,14,7);
      box(13,3,1,2,white);box(16,3,1,2,white);box(19,3,1,2,white);
      for(let x=7;x<=22;x+=5) {
        box(x,11,4,4,dark);box(x+1,12,2,2,sky);box(x+1,12,2,1,ice);
      }
      box(6,19,20,9,navy);box(7,21,7,6,sky);box(17,21,7,6,sky);
      box(12,21,8,8,ink);box(13,21,6,8,sea);line(ice,7,25,10,22);line(ice,21,25,23,23);
      box(15,22,1,7,dark);box(2,17,28,4,ink);
      for(let i=0;i<7;i++){
        const x=i*4+2,c=i%2?white:red;
        shape(c,5+i*3,15,7+i*3,15,x+3,18,x,18);
        box(x,18,4,2,i%2?silver:crimson);
        box(x,18,4,1,c);
      }
      box(2,29,28,2,steel);box(10,29,12,1,silver);
    }
    function house(){
      box(22,4,5,12,crimson);box(22,4,2,11,red);box(21,3,7,2,amber);
      shape('#b44b3d',5,14,16,5,26,14,26,29,5,29);
      shape('#ffcc82',7,13,16,6,25,15,25,28,7,28);
      box(8,16,17,12,'#ffecaf');
      shape(dark,1,15,14,2,17,2,30,15,27,18,16,8,4,18);
      shape(crimson,1,15,14,2,17,2,30,15,28,16,16,6,3,16);
      line(red,2,15,15,2,16,2,29,15);line(red,4,14,15,3,16,3,27,14);
      line('#ff9863',1,15,14,2,17,2,21,6);
      box(14,11,4,4,dark);box(15,12,2,2,sky);
      box(9,18,6,6,navy);box(10,19,4,4,sky);box(10,19,2,2,ice);
      box(16,18,7,11,rust);box(17,19,5,10,crimson);box(18,20,3,3,amber);dot(21,25,lemon);
      box(3,28,26,2,dark);
      for(let i of [5,26]) {
        oval(i,26,4,3,'#14775e'); oval(i,25,3,3,'#64bf51');box(i-2,23,3,2,'#bcf355');
      }
      box(15,28,9,2,mid);box(16,28,7,1,silver);
    }
    function plant(){
      for(const [x,y] of [[5,5],[16,2]]) {
        box(x,y,5,18,crimson);box(x+1,y,2,18,red);
        for(let j=y+3;j<16;j+=6){box(x,j,5,3,mid);box(x+1,j,3,3,silver);}
        box(x-1,y,7,2,dark);box(x,y,5,1,amber);
      }
      shape(dark,2,18,10,13,10,18,19,12,19,17,29,11,29,30,2,30);
      shape(steel,3,19,10,15,10,19,19,14,19,19,28,13,28,29,3,29);
      line(silver,2,18,10,13,10,18,19,12,19,17,29,11);
      box(3,20,25,1,mid);
      for(let x=4;x<29;x+=5){
        box(x,21,4,4,ink);box(x,21,3,2,x===14?sky:amber);box(x,21,2,1,lemon);
      }
      box(2,25,27,1,silver);box(8,26,15,4,dark);
      for(let i=0;i<3;i++)shape(gold,10+i*4,27,12+i*4,27,10+i*4,29,8+i*4,29);
      box(1,30,30,1,dark);spark(25,5,amber);
    }
    function car(){
      shape(crimson,1,18,5,15,9,9,19,8,24,13,29,15,30,20,28,24,1,24);
      shape(red,2,17,6,14,10,9,19,9,24,13,29,15,30,20,3,21);
      shape(navy,6,15,10,9,19,9,24,15);
      shape(sky,8,14,11,10,18,10,22,14);
      shape(white,9,14,12,10,15,10,11,14);
      box(16,10,2,5,navy);line(silver,20,11,22,13);
      line('#ff9e70',1,18,5,15,9,9,18,8);box(4,15,21,1,'#ff8e64');
      box(2,17,4,3,gold);box(2,17,4,2,white);
      box(27,16,3,3,crimson);box(28,16,2,2,amber);
      box(15,17,3,1,ink);box(1,22,29,2,dark);box(12,22,7,1,amber);
      for(let x of [8,24]){
        oval(x,23,4,4,ink);oval(x,23,2,2,mid);box(x-1,22,2,2,silver);dot(x,23,dark);
      }
      line(sky,24,9,29,9);line(ice,22,6,26,6);spark(4,10,lemon);
    }
    function erase(){
      shape('#913857',2,19,18,3,24,3,30,9,30,14,14,30,9,30,2,24);
      shape('#ee5495',2,19,18,3,23,3,30,10,12,27,9,27);
      shape(pink,2,19,18,3,22,3,28,9,11,25,8,25);
      line('#ffd2d5',3,19,18,4,22,4,24,6);
      shape(navy,10,11,16,5,27,16,27,17,21,23,21,21);
      shape(sky,10,11,16,5,26,15,20,21);
      line(ice,11,12,17,6);line(white,12,11,16,7);
      line(sea,15,16,20,11);line(teal,17,18,22,13);
      line('#ffd1db',3,20,9,26,12,26,16,22);line(amber,23,29,28,29);
      box(28,24,2,2,pink);spark(6,7,white);
    }

    const images={nuke,meteor,storm,twister,quake,ufo,tower,block,house,plant,car,erase};
    if(Object.prototype.hasOwnProperty.call(images,kind))images[kind]();
    const ctx=canvas.getContext('2d');
    for(let i=0;i<1024;i++) {
      const x=i%32,y=i>>5;
      const border=grid[i-32]||grid[i+32]||(x&&grid[i-1])||(x<31&&grid[i+1]);
      if(!grid[i]&&!border)continue;
      ctx.fillStyle=grid[i]||ink;
      ctx.fillRect(x,y,1,1);
    }
    return canvas;
  }
  return {icon};
})();
