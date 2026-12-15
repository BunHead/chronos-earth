// A procedural 3D scene. All geometry, dust and material detail is calculated
// from the viewing ray. Nothing is downloaded for the film.
const vertex = `
  attribute vec2 corner;
  void main() { gl_Position = vec4(corner, 0., 1.); }
`;

const fragment = `
precision highp float;
uniform vec2 resolution;
uniform float time;
uniform float calm;
uniform float lite;

float rand3(vec3 p) {
  p = fract(p * .1031);
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f*f*(3.-2.*f);
  return mix(mix(mix(rand3(i),rand3(i+vec3(1,0,0)),f.x),
                 mix(rand3(i+vec3(0,1,0)),rand3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(rand3(i+vec3(0,0,1)),rand3(i+vec3(1,0,1)),f.x),
                 mix(rand3(i+vec3(0,1,1)),rand3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p) {
  return .55*noise(p) + .29*noise(p*2.11+4.) + .16*noise(p*4.19-7.);
}
vec2 sphere(vec3 origin, vec3 ray, vec3 centre, float radius) {
  vec3 o = origin-centre;
  float b = dot(o, ray);
  float h = b*b-dot(o,o)+radius*radius;
  if (h<0.) return vec2(-1.);
  return vec2(-b-sqrt(h), -b+sqrt(h));
}
vec3 rotateY(vec3 v, float a) {
  return vec3(cos(a)*v.x+sin(a)*v.z,v.y,-sin(a)*v.x+cos(a)*v.z);
}
// Distances to the nearest two crust plates. Warping the domain breaks up
// straight polygon edges. Smaller plates make the secondary seams.
vec2 plates(vec3 p) {
  vec3 i=floor(p), f=fract(p);
  vec2 best=vec2(20.);
  for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++) {
    vec3 g=vec3(float(x),float(y),float(z));
    vec3 cell=i+g;
    vec3 jitter=vec3(rand3(cell),rand3(cell+17.),rand3(cell+43.));
    vec3 d=g+.18+.64*jitter-f;
    float d2=dot(d,d);
    if(d2<best.x) best=vec2(d2,best.x);
    else best.y=min(best.y,d2);
  }
  return sqrt(best);
}
float stars(vec2 q) {
  vec2 cell=floor(q);
  float seed=rand3(vec3(cell,13.));
  vec2 at=vec2(rand3(vec3(cell,4.)),rand3(vec3(cell,9.)))*.75+.12;
  float core=exp(-dot(fract(q)-at,fract(q)-at)*145.);
  return smoothstep(.97,.999,seed)*core;
}
vec3 glow(vec3 origin, vec3 ray, vec3 centre, float radius, vec3 colour, float strength) {
  vec3 d=centre-origin;
  float gap=length(d-ray*dot(d,ray))-radius;
  if (gap < 0.) return colour*strength*exp(gap/(radius*.045));
  return colour*strength*(.75*exp(-gap/(radius*.055))+.21*exp(-gap/(radius*.23))+.04*exp(-gap/(radius*.75)));
}

void main() {
  vec2 q=(2.*gl_FragCoord.xy-resolution)/resolution.y;
  float aspect=resolution.x/resolution.y;
  float motion=time*(1.-calm);
  float forming=smoothstep(3.4,8.0,time);
  float hot=smoothstep(4.8,7.8,time);
  float cooling=smoothstep(10.75,13.5,time);
  float starFocus=1.-smoothstep(3.8,7.1,time);
  float accretion=smoothstep(2.4,4.9,time)*(1.-smoothstep(7.25,8.1,time));
  vec3 eye=vec3(0.,0.,4.65);
  float frameScale=min(1.,aspect*.93+.16);
  vec3 youngSun=vec3(mix(-4.9*frameScale,-.36,starFocus),mix(.65,.24,starFocus),-.42);
  float sunRadius=mix(.42,.54,starFocus);
  vec3 earth=vec3(mix(.80*frameScale,.10,forming),-.06+.12*forming, .22);
  float radius=mix(.10,1.31*frameScale,forming);
  // Refraction is a soft, continuous displacement near the hot limb.
  vec2 heat=q-vec2(earth.x,earth.y)*1.65/(eye.z-earth.z);
  float rim=abs(length(heat)-radius*.37);
  float haze=exp(-rim*28.)*hot*(1.-cooling)*(1.-calm);
  q+=.008*haze*vec2(sin(heat.y*43.+motion*.85),sin(heat.x*36.-motion*.73));
  vec3 ray=normalize(vec3(q,-1.7));
  vec3 colour=vec3(.002,.003,.009);
  float space=fbm(vec3(q*.7,6.));
  colour+=vec3(.036,.020,.047)*pow(space,2.2);
  float pin=stars(q*124.)+.53*stars(q*72.+13.);
  colour+=pin*vec3(.54,.66,.83);

  vec2 sunHit=sphere(eye,ray,youngSun,sunRadius);
  vec2 earthHit=sphere(eye,ray,earth,radius);
  float depth=100.;
  if(sunHit.x>0. && starFocus>.01) depth=sunHit.x;
  if(earthHit.x>0.) depth=min(depth,earthHit.x);

  // An inclined, vertically thick dust disc, lit from its inner edge.
  vec3 axis=normalize(vec3(-.23,.90,.38));
  float slope=dot(ray,axis);
  vec3 dust=vec3(0.);
  if(abs(slope)>.015 && starFocus>.006) {
    for(int i=0;i<8;i++) {
      if(lite>.5 && i>=5) break;
      float layer=(float(i)-3.5)*.035;
      float distance=(dot(youngSun-eye,axis)+layer)/slope;
      if(distance<=0. || distance>=depth) continue;
      vec3 p=eye+ray*distance-youngSun;
      p-=axis*dot(axis,p);
      float r=length(p);
      float centre=smoothstep(.53,.76,r);
      float edge=1.-smoothstep(1.9,3.18,r);
      float eddies=fbm(rotateY(p*3.5,motion*.023)+vec3(0.,layer*7.,0.));
      float gaps=.48+.52*pow(.5+.5*sin(29.*r+eddies*5.),1.7);
      float density=centre*edge*gaps*pow(eddies+.13,2.1)*exp(-abs(layer)*9.);
      vec3 tint=mix(vec3(1.8,.71,.29),vec3(.43,.24,.31),smoothstep(.8,2.6,r));
      dust+=tint*density/(1.+r*.6);
    }
    colour+=dust*starFocus;
  }

  if(sunHit.x>0. && depth==sunHit.x) {
    vec3 n=normalize(eye+ray*sunHit.x-youngSun);
    vec3 surface=rotateY(n,motion*.085);
    float granule=fbm(surface*43.)*.72+noise(surface*125.)*.28;
    float limb=pow(max(0.,dot(n,-ray)),.57);
    vec3 light=mix(vec3(1.3,.38,.055),vec3(4.5,3.05,1.50),limb)*(.72+granule*.58);
    colour=mix(colour,light,starFocus);
  }
  colour+=glow(eye,ray,youngSun,sunRadius,vec3(1.,.30,.061),starFocus*.67);

  // Cooled, black basalt plates separated by hot branching fissures.
  if(earthHit.x>0. && depth==earthHit.x) {
    vec3 n=normalize(eye+ray*earthHit.x-earth);
    vec3 surface=rotateY(n,motion*.17);
    vec3 warp=vec3(noise(surface*5.+1.),noise(surface*5.+18.),noise(surface*5.+42.))-.5;
    vec3 finer = vec3(noise(surface*17.+8.),noise(surface*17.+25.),noise(surface*17.+63.))-.5;
    vec3 p=surface*5.2+warp*1.22+finer*.38;
    vec2 cell=plates(p);
    float seam=cell.y-cell.x;
    float heatVariation=fbm(surface*19.+vec3(1.4,0.,0.));
    float hotLine=1.-smoothstep(.013,.041+heatVariation*.040,seam);
    float yellow=1.-smoothstep(.007,.027,seam);
    float glowLine=exp(-seam*18.);
    float grit=fbm(surface*54.)*.65+noise(surface*133.)*.35;
    float light=max(0.,dot(n,normalize(vec3(-.75,.40,.60))));
    float face=max(0.,dot(n,-ray));
    vec3 stone=mix(vec3(.009,.008,.012),vec3(.069,.041,.036),heatVariation);
    stone*=.20+light*.73+grit*.95;
    vec3 lava=(vec3(1.9,.055,.003)*glowLine*.38 +
      vec3(3.2,.48,.016)*hotLine + vec3(2.4,1.20,.22)*yellow)*( .50+heatVariation*.94 );
    lava*=.62+.38*face;
    vec3 warmRim=vec3(.42,.048,.006)*pow(1.-face,3.)*(.35+light*.65);
    vec3 cooled=stone*vec3(.61,.95,1.49)+vec3(.008,.037,.074)*pow(1.-face,2.6);
    colour=mix(stone+lava*hot+warmRim,cooled,cooling*.84);
  }

  // Individual fragments converge through the same view space. Their emission
  // and the nearby dust build continuously over many frames.
  for (int i=0;i<5;i++) {
    float seed=float(i)+1.;
    float impact=smoothstep(3.2+seed*.19,7.6+seed*.07,time);
    vec3 from=vec3(cos(seed*2.17)*2.45,sin(seed*2.41)*1.05,.72+sin(seed*3.)*.44);
    vec3 shard=mix(from,earth,impact);
    float size=(.052+.042*rand3(vec3(seed)))*(1.-smoothstep(.68,1.,impact));
    vec2 hit=sphere(eye,ray,shard,size);
    if(hit.x>0. && hit.x<depth) {
      vec3 n=normalize(eye+ray*hit.x-shard);
      float rocky=fbm(n*16.+seed);
      if(dot(n,-ray)>.08+rocky*.27) {
        float front=max(0.,dot(n,normalize(vec3(-.8,.25,.50))));
        vec3 ember=vec3(.68,.092,.014)*(1.-smoothstep(.04,.11,abs(rocky-.48)));
        vec3 ash=vec3(.068,.050,.048)*(.25+front)*(.5+rocky);
        colour=mix(colour,ash+ember*(.3+impact*.75),accretion);
      }
    }
    if(size>.003 && dot(shard-eye,ray)>0.) {
      colour+=glow(eye,ray,shard,size,vec3(1.,.11,.017),.26*accretion);
      vec3 tail=mix(shard,from,.26);
      vec3 offset=eye+ray*dot(shard-eye,ray)-shard;
      vec3 trail=tail-shard;
      float f=clamp(dot(offset,trail)/max(.0001,dot(trail,trail)),0.,1.);
      float streak=exp(-length(offset-trail*f)/(size*.67));
      colour+=vec3(.67,.10,.023)*streak*(1.-f)*accretion*.33;
    }
  }
  float air=hot*(1.-cooling);
  colour+=glow(eye,ray,earth,radius,vec3(1.1,.15,.012),air*.70);
  colour+=glow(eye,ray,earth,radius,vec3(.11,.33,.62),cooling*.20);

  vec3 film=1.-exp(-colour*1.22);
  film=pow(max(film,vec3(0.)),vec3(.84));
  film+=(rand3(vec3(gl_FragCoord.xy,7.))-.5)/255.;
  gl_FragColor=vec4(film,1.);
}
`;

export function createOpeningFilm(canvas: HTMLCanvasElement, lowPower: boolean) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const compile = (kind: number, source: string) => {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    return null;
  };
  const vs = compile(gl.VERTEX_SHADER, vertex);
  const fs = compile(gl.FRAGMENT_SHADER, fragment);
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  if (!vs || !fs || !program || !buffer) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'corner');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const resolution = gl.getUniformLocation(program, 'resolution');
  const time = gl.getUniformLocation(program, 'time');
  const calm = gl.getUniformLocation(program, 'calm');
  gl.uniform1f(gl.getUniformLocation(program, 'lite'), Number(lowPower));
  return {
    draw(width: number, height: number, seconds: number, reduced: boolean) {
      gl.viewport(0, 0, width, height);
      gl.uniform2f(resolution, width, height);
      gl.uniform1f(time, seconds);
      gl.uniform1f(calm, Number(reduced));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
