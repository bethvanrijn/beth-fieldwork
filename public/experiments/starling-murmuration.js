(() => {
  const root = document.getElementById('starling-murmuration');
  if (!root) return;
  const canvas = root.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  root.hidden = false;
  const play = root.querySelector('[data-play]');
  const turn = root.querySelector('[data-turn]');
  const status = root.querySelector('[role=status]');
  const W = 900, H = 540, count = 14400, tau = 2 * Math.PI;
  const {sin, cos, sqrt, exp, floor} = Math;
  let seed = 91432;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const noiseGrid = Float32Array.from({length:65536}, random);
  function noise(x,y) {
    const ix = floor(x), iy = floor(y);
    let a = x-ix, b = y-iy;
    a *= a*(3-2*a); b *= b*(3-2*b);
    const i = ((iy&255)<<8) + (ix&255);
    const v = k => noiseGrid[k&65535];
    return (1-b)*(v(i)*(1-a)+v(i+1)*a)+b*(v(i+256)*(1-a)+v(i+257)*a);
  }
  const sky = document.createElement('canvas');
  sky.width = W; sky.height = H;
  const sc = sky.getContext('2d');
  const palette = document.createElement('span');
  palette.hidden = true;
  root.appendChild(palette);
  function pigment(base, token, amount) {
    palette.style.color = 'color-mix(in srgb,'+base+' '+(100-amount)+'%, var('+token+', '+base+'))';
    sc.fillStyle = getComputedStyle(palette).color;
    sc.fillRect(0,0,1,1);
    return sc.getImageData(0,0,1,1).data.slice(0,3);
  }
  let birdColor;
  function landscape() {
    const top = pigment('#7598cd','--blue',9);
    const horizon = pigment('#ffd0aa','--orange',8);
    const haze = pigment('#aaaeca','--purple',7);
    const cloud = pigment('#77869e','--muted-foreground',6);
    const ridge = pigment('#29334a','--foreground',6);
    birdColor = 'rgb('+pigment('#131b30','--foreground',5).join(',')+')';
    const img = sc.createImageData(W,H);
    for(let y=0;y<H;y++) {
      const f = y/H;
      const warmth = Math.pow(f,3.8);
      for(let x=0;x<W;x++) {
        const broad = noise(x*.006,y*.028);
        const detail = .55*broad+.27*noise(x*.016,y*.055)+.13*noise(x*.038,y*.11)+.05*noise(x*.09,y*.2);
        const band = .76*exp(-Math.pow((f-.8)/.081,2))+.16*exp(-Math.pow((f-.57)/.032,2));
        const shade = Math.min(1,Math.max(0,(detail-.41)*3.5))*band;
        const light = warmth*(.65+.35*(1-x/W));
        const grain = (noiseGrid[(x*53+y*237)&65535]-.5)*2;
        for(let k=0;k<3;k++) {
          let c = top[k]+(haze[k]-top[k])*f;
          c += (horizon[k]-c)*light;
          img.data[(y*W+x)*4+k] = c+(cloud[k]-c)*shade+grain;
        }
        img.data[(y*W+x)*4+3]=255;
      }
    }
    sc.putImageData(img,0,0);
    const line = x => 509-12*x/W+8*sin(x*.007)+3*noise(x*.04,2);
    for(let layer=0;layer<2;layer++) {
      sc.fillStyle = 'rgb('+Array.from(ridge,(v,k)=>Math.round(v+(haze[k]-v)*(layer?0:.48))).join(',')+')';
      const yAt = x => line(x) + (layer?0:-11+6*sin(x*.011+2));
      sc.beginPath(); sc.moveTo(0,H);
      for(let x=0;x<=W;x++) sc.lineTo(x,yAt(x)-noise(x*.29,layer)*2);
      sc.lineTo(W,H); sc.fill();
      for(let i=0;i<660;i++) {
        const x=noiseGrid[i*5]*W, y=yAt(x), r=1+noiseGrid[i*5+1]*4;
        sc.beginPath(); sc.ellipse(x,y-1,r*.75,r*(.65+noise(x*.016,3)),0,0,tau); sc.fill();
      }
      for(let i=0;i<26;i++) {
        const x=noiseGrid[i*8+7]*W, y=yAt(x);
        sc.fillRect(x,y-3-noiseGrid[i*4]*3,4+noiseGrid[i+5]*6,8);
      }
    }
  }
  landscape();
  const birds = [];
  for(let i=0;i<count;i++) {
    const u=(random()+random()+random()-1.5)/1.5;
    const radius=sqrt(-2*Math.log(.01+.99*random())), angle=tau*random();
    birds.push({u,v:radius*cos(angle),z:radius*sin(angle),phase:tau*random(),
      group:i<count*.7?0:1,size:1.02+random()*.79,x:0,y:0,vx:0,vy:0});
  }
  let t=0, pulse=null, paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cell=12, cols=Math.ceil(W/cell)+2, rows=Math.ceil(H/cell)+2;
  const cells=cols*rows, density=new Uint16Array(cells);
  const sumX=new Float32Array(cells), sumY=new Float32Array(cells);
  const flowX=new Float32Array(cells), flowY=new Float32Array(cells);
  function cellOf(b) {
    return Math.max(0,Math.min(rows-1,floor(b.y/cell)+1))*cols+Math.max(0,Math.min(cols-1,floor(b.x/cell)+1));
  }
  function update(dt, initial=false) {
    density.fill(0); sumX.fill(0); sumY.fill(0); flowX.fill(0); flowY.fill(0);
    for(const b of birds) {
      const j=cellOf(b);
      density[j]++; sumX[j]+=b.x; sumY[j]+=b.y; flowX[j]+=b.vx; flowY[j]+=b.vy;
    }
    for(const b of birds) {
      const {u, v, z} = b;
      const main = b.group === 0;
      const s = t * .46 + b.group * 2.3;

      // A turn travels from the leading birds to the tail. Birds at the
      // front can already be stretching away while the rear is still banking.
      const phase = t * (main ? .71 : .61) - 1.65 * u + .16 * v
        + (main ? 0 : 1.7) + .32 * sin(.28 * t + b.group);
      const wave = .5 + .5 * cos(phase);
      const gathered = wave * wave * (3 - 2 * wave);
      const open = 1 - gathered;
      const bank = 1.28 * sin(.9 * s + 3.5 * u) + .85 * u;
      const across = v * (19 + 9 * cos(5 * u - s)) * (1 - .38 * Math.abs(u));
      const depth = z * (8 + 5 * gathered);
      const transverse = across * cos(bank) + depth * sin(bank);
      const along = across * sin(bank) - depth * cos(bank);

      // As the leaders wheel back, the ribbon folds over its own shadow.
      // Its densely layered middle carries a trailing fringe of stragglers.
      const fold = sin(4.7 * u + .72 * sin(s));
      const billow = cos(5.1 * u - .58 * sin(s));
      let x, y;
      if (main) {
        x = 414 + 100 * sin(.62 * s) + (115 + 270 * open) * u
          + (23 + 22 * open) * fold + .72 * along;
        y = 319 + 37 * sin(.81 * s) + (15 + 36 * open) * billow
          - (10 + 29 * open + 11 * sin(s)) * sin(2.8 * u)
          - 38 * gathered * Math.max(0, sin(3.8 * u)) ** 3
          + (.69 + .31 * open) * transverse
          + 15 * open * sin(6 * u - s);
      } else {
        x = 469 + 109 * sin(.27 * t + .3) + u * (30 + 62 * sin(.31 * t))
          + (17 + 26 * open) * fold + .72 * transverse;
        y = 151 + 35 * sin(.34 * t) + u * (74 + 105 * open)
          + 20 * billow + .63 * along;
      }
      x+=6*sin(t*1.2+2*v+3*u)+2.1*sin(b.phase+t*1.5);
      y+=5*cos(t*1.1+z+4*u)+1.9*cos(b.phase+t*1.3);
      if(initial) { b.x=x; b.y=y; continue; }
      const j=cellOf(b), n=density[j];
      const ax=(x-b.x)*6-3.7*b.vx+.7*(flowX[j]/n-b.vx)-.09*(sumX[j]/n-b.x);
      const ay=(y-b.y)*6-3.7*b.vy+.7*(flowY[j]/n-b.vy)-.09*(sumY[j]/n-b.y);
      b.vx+=dt*ax; b.vy+=dt*ay;
      if(pulse) {
        const dx=b.x-pulse.x, dy=b.y-pulse.y, r=Math.hypot(dx,dy);
        const age=t-pulse.start, delta=(r-age*155)/46;
        const kick=dt*1700*exp(-delta*delta-age*.76)/(r+3);
        b.vx+=dx*kick; b.vy+=dy*kick;
      }
      b.x+=dt*b.vx; b.y+=dt*b.vy;
    }
    if(pulse && t-pulse.start>4) pulse=null;
  }
  function draw() {
    ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
    ctx.globalAlpha=1; ctx.drawImage(sky,0,0);
    ctx.fillStyle=birdColor;
    for(let group=0;group<4;group++) {
      ctx.globalAlpha=.68+.10*group;
      ctx.beginPath();
      for(let i=group;i<count;i+=4) {
        // Short paths keep overlapping wings cheap to rasterize in dense folds.
        if ((i - group) % 256 === 0 && i !== group) {
          ctx.fill();
          ctx.beginPath();
        }
        const b=birds[i], wing=sin(b.phase*5+t*15), span=b.size*(1.03+.43*wing);
        const tilt=.30*sin(b.u*4+t*.8)+.12*b.z, lift=b.size*(.15+.69*wing);
        ctx.moveTo(b.x-span,b.y-lift-span*tilt);
        ctx.lineTo(b.x,b.y+.76*b.size);
        ctx.lineTo(b.x+span,b.y-lift+span*tilt);
        ctx.lineTo(b.x,b.y-.67*b.size); ctx.closePath();
      }
      ctx.fill();
    }
    ctx.globalAlpha=1;
  }
  function resize() {
    const r=canvas.getBoundingClientRect(), scale=Math.min(2,devicePixelRatio||1);
    canvas.width=Math.max(1,Math.round(r.width*scale)); canvas.height=Math.max(1,Math.round(r.height*scale));
    draw();
  }
  let last=null, frame=0, visible=true;
  function animate(now) {
    frame=0;
    if(paused||document.hidden||!visible)return;
    const dt=last===null?0:Math.min(.10,(now-last)/1000);
    last=now; t+=dt; update(dt); draw(); frame=requestAnimationFrame(animate);
  }
  function schedule() {
    cancelAnimationFrame(frame); last=null;
    if(!paused && !document.hidden && visible)frame=requestAnimationFrame(animate);
    play.textContent=paused?'Resume':'Pause';
  }
  play.onclick = () => { paused = !paused; schedule(); };
  function startle(x,y) {
    pulse={x,y,start:t};
    if(paused){paused=false;schedule();}
    status.textContent='A ripple spreads through the flock.';
  }
  turn.onclick=()=>{
    const b=birds[floor(random()*count*.7)];
    startle(b.x,b.y);
  };
  canvas.onpointerdown=e=>{
    const r=canvas.getBoundingClientRect();
    startle((e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height);
  };
  update(0,true); resize();
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule();}).observe(canvas);
  document.addEventListener('visibilitychange',schedule);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{landscape();draw();});
  schedule();
})();
