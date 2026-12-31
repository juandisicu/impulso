// Rayos en WebGL2. Adaptado del componente Lightning de React Bits (licencia MIT), sin React.
// Uso: const L = Lightning(canvas, {color, bolts, ...}); L.strike(x, y) con x,y en píxeles del canvas; L.set({...}).
(function () {
const MAX_BOLTS = 4, MAX_STRIKES = 4, LEADER = 0.11, LIFE = 1.3;
const VERTEX = `#version 300 es
in vec2 aPosition;
void main(){gl_Position=vec4(aPosition,0.0,1.0);}`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uResolution;uniform float uPhase;uniform vec3 uColor;uniform float uIntensity;uniform float uSize;
uniform float uThickness;uniform float uGlow;uniform float uFlicker;uniform float uBranches;uniform float uXOffset;
uniform float uAngle;uniform float uSpread;uniform int uBolts;uniform vec4 uPointer;
uniform vec4 uStrikes[${MAX_STRIKES}];uniform vec4 uStrikeInfo[${MAX_STRIKES}];
uniform float uFlash;uniform float uIntro;uniform float uFade;uniform float uOpacity;uniform int uOctaves;
out vec4 outColor;
const float TAU=6.28318530718;const float PERIOD=8.0;const float WARP=2.1;
vec2 hash22(vec2 p){vec3 p3=fract(vec3(p.xyx)*vec3(0.1031,0.1030,0.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.xx+p3.yz)*p3.zy)*2.0-1.0;}
float hash11(float p){p=fract(p*0.1031);p*=p+33.33;p*=p+p;return fract(p);}
float gnoise(vec2 p,float period){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*f*(f*(f*6.0-15.0)+10.0);
 float a=dot(hash22(mod(i,period)),f);float b=dot(hash22(mod(i+vec2(1.0,0.0),period)),f-vec2(1.0,0.0));
 float c=dot(hash22(mod(i+vec2(0.0,1.0),period)),f-vec2(0.0,1.0));float d=dot(hash22(mod(i+vec2(1.0,1.0),period)),f-vec2(1.0,1.0));
 return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}
float fbm(vec2 p,int octaves){float value=0.0;float amplitude=0.5;float period=PERIOD;
 for(int i=0;i<8;i++){if(i>=octaves)break;value+=amplitude*gnoise(p,period);p=p*2.0+vec2(17.0,31.0);period*=2.0;amplitude*=0.5;}return value;}
float warpField(vec2 q,float base,float reach,int octaves){float value=0.0;float amplitude=0.5;float period=PERIOD;
 for(int i=0;i<8;i++){if(i>=octaves)break;float weight=1.0;
  if(i>=3){float estimate=abs(base+value*WARP);weight=1.0-smoothstep(reach*0.6,reach,estimate);if(weight<=0.0)break;reach*=0.62;}
  value+=amplitude*gnoise(q,period)*weight;q=q*2.0+vec2(17.0,31.0);period*=2.0;amplitude*=0.5;}
 return value*WARP;}
float flicker(float seed){float steady=0.82+0.18*sin(TAU*(uPhase*13.0+seed))*sin(TAU*(uPhase*7.0+seed*1.7));float burst=0.0;
 for(int j=0;j<3;j++){float at=hash11(seed*17.0+float(j)*5.3);float since=fract(uPhase-at)*10.0;burst+=exp(-since*7.0)*(0.75+0.45*sin(since*70.0));}
 return mix(1.0,steady+burst*0.9,uFlicker);}
float glow(float d,float width){float reach=d/(width*3.5);return width/(d+width*0.08)/(1.0+reach*reach);}
vec2 gDrift;float gWidth;float gCore;float gPixel;
vec3 bolt(vec2 p,vec2 offset,float seed,float pinned,float front,float strength,float branches,float blink,float branchGain,vec2 range,float heat,int octaves){
 vec2 q=p*uSize+gDrift+offset;float pin=pinned>0.5?fbm(gDrift+offset,octaves)*WARP:0.0;
 float warp=warpField(q,p.x-pin,1.3*max(1.0,uGlow),octaves)-pin;
 float crackle=heat>0.001?heat*0.012*gnoise(q*9.0+vec2(41.0,7.0),PERIOD*9.0):0.0;
 float x=p.x+warp+crackle;float d=length(vec2(x,max(front-p.y,0.0)));
 float energy=glow(d,gWidth*(1.0+heat*0.6))*strength;
 float core=(1.0-smoothstep(gCore-gPixel,gCore+gPixel,d))*min(strength,1.6);
 float line=glow(d,gWidth*0.55)*strength;
 for(int k=0;k<6;k++){float order=float(k)+0.5;if(order>branches+heat*2.0)break;
  float h=seed*31.0+float(k)*13.7;float start=mix(range.x,range.y,hash11(h));float span=mix(0.22,0.7,hash11(h+3.0));
  if(pinned>0.5)span=min(span,max(start-0.04,0.06));
  float along=(start-p.y)/span;if(along<=0.0||along>=1.0)continue;
  float side=hash11(h+1.0)>0.5?1.0:-1.0;float slope=mix(0.35,1.15,hash11(h+2.0));
  float off=x-side*slope*(start-p.y);if(abs(off)-0.12*along>gWidth*13.0)continue;
  float gain=branchGain;
  if(blink>0.5){float window=fract(uPhase*3.0+hash11(h+4.0));float shown=smoothstep(0.0,0.03,window)*(1.0-smoothstep(0.3,0.42,window));
   gain*=max(shown,heat*0.8);if(gain<=0.001)continue;gain*=flicker(seed+order);}
  if(gain<=0.001)continue;
  vec2 jq=q*3.0+vec2(order*11.0,order*5.0);
  float jag=(gnoise(jq,PERIOD*3.0)*0.12+gnoise(jq*3.0+vec2(5.0,9.0),PERIOD*9.0)*0.035)*along;
  float bd=abs(off-jag);float taper=pow(1.0-along,1.6)*smoothstep(0.0,0.2,along)*smoothstep(front,front+0.08,p.y);
  energy+=glow(bd,gWidth*0.4)*taper*gain;line+=glow(bd,gWidth*0.2)*taper*gain;
  core+=(1.0-smoothstep(gCore*0.6-gPixel,gCore*0.6+gPixel,bd))*taper*min(gain,1.0)*0.8;}
 return vec3(energy,core,line);}
void main(){
 vec2 uv=(2.0*gl_FragCoord.xy-uResolution)/uResolution.y;gPixel=2.0/uResolution.y;gDrift=vec2(PERIOD)*uPhase;
 gWidth=0.07*uGlow;gCore=0.0032*uThickness;float ca=cos(uAngle);float sa=sin(uAngle);mat2 turn=mat2(ca,-sa,sa,ca);
 vec2 local=turn*uv;float heat=0.0;int octaves=uOctaves;
 float energy=0.0;float core=0.0;float line=0.0;
 for(int b=0;b<${MAX_BOLTS};b++){if(b>=uBolts)break;float seed=float(b)*7.13+0.37;
  float lane=uXOffset+(float(b)-0.5*float(uBolts-1))*uSpread;vec2 p=local-vec2(lane,0.0);
  float reveal=uIntro>=1.0?1.0:smoothstep(0.0,0.08,uv.y-(1.1-2.4*uIntro));
  float strength=flicker(seed)*reveal*(1.0+uFlash);
  vec3 hit=bolt(p,vec2(float(b)*3.0,float(b)*5.0),seed,0.0,-1000.0,strength,uBranches*6.0,1.0,reveal,vec2(-0.75,0.9),heat,octaves);
  energy+=hit.x;core+=hit.y;line+=hit.z;}
 for(int j=0;j<${MAX_STRIKES};j++){vec4 strike=uStrikes[j];if(strike.w<=0.001)continue;vec4 info=uStrikeInfo[j];
  vec2 p=local-turn*strike.xy;if(p.y<strike.z-1.6)continue;
  vec3 hit=bolt(p,vec2(info.x*0.731,info.x*1.377),info.x,1.0,strike.z,strike.w,uBranches*6.0,0.0,strike.w,vec2(0.12,info.y),heat,octaves);
  energy+=hit.x+info.z*strike.w*glow(length(p),gWidth*0.5)*0.12;core+=hit.y;line+=hit.z;}
 float e=energy*uIntensity*0.6;float hot=clamp(core+smoothstep(6.0,20.0,e)*0.55,0.0,1.0);
 vec2 edge=min(gl_FragCoord.xy,uResolution-gl_FragCoord.xy)/(uResolution.y*max(uFade,0.0001)*0.5);
 float fade=uFade>0.0?smoothstep(0.0,1.0,edge.x)*smoothstep(0.0,1.0,edge.y):1.0;
 vec3 lit=1.0-exp(-uColor*e*0.9);vec3 rgb=mix(lit,vec3(1.0),hot);float alpha=clamp(max(rgb.r,max(rgb.g,rgb.b)),0.0,1.0);
 float keep=fade*uOpacity;outColor=vec4(rgb*keep,alpha*keep);}`;
const UN = ['uResolution','uPhase','uColor','uIntensity','uSize','uThickness','uGlow','uFlicker','uBranches','uXOffset','uAngle','uSpread','uBolts','uStrikes','uStrikeInfo','uFlash','uIntro','uFade','uOpacity','uOctaves'];
const toRgb = c => { const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c).trim()); if (!m) return [.5,.6,1];
  const h = m[1].length === 3 ? m[1].replace(/./g, d => d + d) : m[1]; return [0,2,4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
const sstep = t => { const x = Math.min(1, Math.max(0, t)); return x * x * x * (x * (x * 6 - 15) + 10); };

window.Lightning = function (canvas, opts) {
  const s = Object.assign({ color:'#4d6bff', bolts:1, spread:.6, branches:.5, xOffset:0, angle:0, size:1, thickness:1, glow:1,
    intensity:1, speed:1, flicker:.6, intro:true, fade:0, opacity:1, dpr:1.5, onFlash:null }, opts || {});
  const gl = canvas.getContext('webgl2', { alpha:true, premultipliedAlpha:true, antialias:false });
  const dead = { strike(){}, set(){}, ok:false };
  if (!gl) return dead;
  const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERTEX)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAGMENT)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return dead;
  const U = Object.fromEntries(UN.map(n => [n, gl.getUniformLocation(pr, n)]));
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,1,1]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(pr, 'aPosition');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const view = { w:1, h:1 };
  const strikes = Array.from({ length:MAX_STRIKES }, () => ({ x:0, y:0, born:-1, seed:0, reach:2 }));
  const sd = new Float32Array(MAX_STRIKES * 4), idt = new Float32Array(MAX_STRIKES * 4);
  let nx = 0, phase = .21, introStart = s.intro && !reduced ? -1 : null, visible = true, raf = 0, last = 0, slow = 0;
  const resize = () => { const r = canvas.getBoundingClientRect(), k = Math.min(s.dpr, devicePixelRatio || 1, 2);
    view.w = Math.max(1, r.width); view.h = Math.max(1, r.height);
    const w = Math.max(1, Math.round(view.w * k)), h = Math.max(1, Math.round(view.h * k));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } };
  const toUv = (x, y) => [(2 * x - view.w) / view.h, (view.h - 2 * y) / view.h];
  const draw = now => {
    const rgb = toRgb(s.color); let flash = 0;
    for (let j = 0; j < MAX_STRIKES; j++) { const st = strikes[j], age = st.born < 0 ? -1 : (now - st.born) / 1000, b = j * 4;
      if (age < 0 || age > LIFE) { sd.fill(0, b, b + 4); idt.fill(0, b, b + 4); continue; }
      const pg = Math.min(1, age / LEADER), since = age - LEADER; let env = .45 + .35 * pg;
      if (since >= 0) { env = 1.8 * Math.exp(-since * 5.5) * (.85 + .2 * Math.sin(since * 70));
        if (since > .17) env += Math.exp(-(since - .17) * 9); if (since > .33) env += .7 * Math.exp(-(since - .33) * 10);
        flash += .5 * Math.exp(-since * 9); if (since > .17) flash += .25 * Math.exp(-(since - .17) * 12); }
      env *= 1 - sstep((age - (LIFE - .4)) / .4);
      sd[b] = st.x; sd[b+1] = st.y; sd[b+2] = st.reach * (1 - pg ** 1.6); sd[b+3] = env;
      idt[b] = st.seed; idt[b+1] = st.reach; idt[b+2] = since >= 0 ? 1 : 0; idt[b+3] = 0; }
    if (s.onFlash) s.onFlash(Math.min(1, flash));
    const intro = introStart === null ? 1 : introStart < 0 ? 0 : Math.min(1, (now - introStart) / 420);
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    gl.uniform2f(U.uResolution, canvas.width, canvas.height); gl.uniform1f(U.uPhase, phase); gl.uniform3f(U.uColor, rgb[0], rgb[1], rgb[2]);
    gl.uniform1f(U.uIntensity, Math.max(0, s.intensity)); gl.uniform1f(U.uSize, Math.max(.05, s.size)); gl.uniform1f(U.uThickness, Math.max(0, s.thickness));
    gl.uniform1f(U.uGlow, Math.max(.01, s.glow)); gl.uniform1f(U.uFlicker, reduced ? 0 : Math.min(1, Math.max(0, s.flicker)));
    gl.uniform1f(U.uBranches, Math.min(1, Math.max(0, s.branches))); gl.uniform1f(U.uXOffset, s.xOffset); gl.uniform1f(U.uAngle, s.angle * Math.PI / 180);
    gl.uniform1f(U.uSpread, s.spread); gl.uniform1i(U.uBolts, Math.min(MAX_BOLTS, Math.max(0, Math.round(s.bolts))));
    gl.uniform4fv(U.uStrikes, sd); gl.uniform4fv(U.uStrikeInfo, idt); gl.uniform1f(U.uFlash, Math.min(1, flash)); gl.uniform1f(U.uIntro, intro);
    gl.uniform1f(U.uFade, Math.min(1, Math.max(0, s.fade))); gl.uniform1f(U.uOpacity, Math.min(1, Math.max(0, s.opacity)));
    // menos detalle en pantallas pequeñas para que el teléfono no se caliente
    gl.uniform1i(U.uOctaves, canvas.height > 1400 ? 8 : canvas.height > 500 ? 7 : 6);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const frame = now => { raf = 0; if (!visible || document.hidden) return;
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    if (introStart !== null && introStart < 0) introStart = now;
    if (!reduced) phase = (phase + dt * Math.max(0, s.speed) / 10) % 1;
    // si el teléfono va lento, baja la resolución una vez
    if (dt > .045) { if (++slow > 20 && s.dpr > .75) { s.dpr = .75; resize(); slow = -999; } } else if (slow > 0) slow--;
    draw(now);
    const striking = strikes.some(st => st.born >= 0 && now - st.born < LIFE * 1000 + 50);
    const moving = !reduced && s.speed > 0 && s.bolts > 0;
    if (moving || striking || (introStart !== null && now - introStart < 450)) raf = requestAnimationFrame(frame);
  };
  const wake = () => { if (raf || !visible || document.hidden) return; last = performance.now(); raf = requestAnimationFrame(frame); };
  new ResizeObserver(() => { resize(); draw(performance.now()); wake(); }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  resize(); draw(performance.now()); wake();
  return { ok:true,
    // rayo que cae del cielo hasta el punto (x, y) en píxeles del canvas
    strike(x, y) { if (reduced) return; const [ux, uy] = toUv(x, y), r = s.angle * Math.PI / 180, sa = Math.sin(r), ca = Math.cos(r);
      const top = (view.w / view.h) * Math.abs(sa) + Math.abs(ca), st = strikes[nx]; nx = (nx + 1) % MAX_STRIKES;
      st.x = ux; st.y = uy; st.reach = top - (-sa * ux + ca * uy) + .2; st.born = performance.now(); st.seed = Math.random() * 100; wake(); },
    set(o) { Object.assign(s, o); resize(); draw(performance.now()); wake(); } };
};
})();
