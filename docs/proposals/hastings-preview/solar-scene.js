(() => {
  const T = window.HastingsThree;
  window.makeSolarScene = canvas => {
    const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:false, powerPreference:'low-power'});
    renderer.setClearColor(0x030510,0);
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(44,1,.1,180);
    const hash=i=>{const x=Math.sin(i*91.345+12.425)*17483.254;return x-Math.floor(x)};
    const vertex = 'varying vec3 local; void main(){local=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
    const noise = `
      float cell(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
      float n(vec3 v){vec3 i=floor(v),f=fract(v); f=f*f*(3.-2.*f);
        return mix(mix(mix(cell(i),cell(i+vec3(1,0,0)),f.x),mix(cell(i+vec3(0,1,0)),cell(i+vec3(1,1,0)),f.x),f.y),
        mix(mix(cell(i+vec3(0,0,1)),cell(i+vec3(1,0,1)),f.x),mix(cell(i+vec3(0,1,1)),cell(i+vec3(1,1,1)),f.x),f.y),f.z);}
    `;
    const sun = new T.Mesh(new T.SphereGeometry(1.28,48,32), new T.ShaderMaterial({
      uniforms:{time:{value:0}}, vertexShader:
        'varying vec3 local,normalView,eye;void main(){local=position;vec4 p=modelViewMatrix*vec4(position,1.);normalView=normalize(normalMatrix*normal);eye=-p.xyz;gl_Position=projectionMatrix*p;}',
      fragmentShader:`uniform float time;varying vec3 local,normalView,eye;${noise}
        void main(){
          vec3 p=normalize(local)*24.+vec3(time*.22,0.,0.);
          float grains=n(p)*.63+n(p*2.8)*.24+n(p*6.7)*.13;
          float cells=smoothstep(.15,.84,grains);
          float limb=pow(max(0.,dot(normalize(normalView),normalize(eye))),.37);
          vec3 hot=mix(vec3(1.,.50,.15),vec3(1.,.988,.875),.33+limb*.63);
          vec3 light=hot*(.70+cells*.27)+vec3(.12,.095,.06)*limb;
          gl_FragColor=vec4(light,1.);
        }`
    }));
    const planet = new T.Mesh(new T.SphereGeometry(1.41,48,32), new T.ShaderMaterial({
      uniforms:{time:{value:0},cool:{value:0}},
      vertexShader:vertex,
      fragmentShader:`uniform float time,cool;varying vec3 local; ${noise}
        void main(){vec3 p=normalize(local);
          float plates=n(p*5.+3.)*.69+n(p*16.)*.31;
          float cracks=1.-smoothstep(.028,.11,abs(plates-.47));
          float hot=clamp(cracks+(1.-cool)*.56-cool*.17,0.,1.);
          vec3 lava=mix(vec3(.38,.035,.009),vec3(1.,.78,.28),hot*hot);
          vec3 crust=mix(vec3(.042,.042,.070),vec3(.22,.19,.19),plates);
          float light=.19+.81*max(0.,dot(p,normalize(vec3(-.56,.60,1.))));
          gl_FragColor=vec4(crust*light+lava*hot*(1.-cool*.55),1.);
        }`
    }));
    scene.add(sun,planet);
    // One analytic additive billboard provides the corona and bloom spill without a post-processing pass.
    const halo = new T.Mesh(new T.PlaneGeometry(11,11), new T.ShaderMaterial({
      transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
      uniforms:{time:{value:0},strength:{value:1}},
      vertexShader:'varying vec2 screen;void main(){screen=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform float time,strength;varying vec2 screen;
        void main(){
          float r=length(screen),a=atan(screen.y,screen.x);
          float edge=max(0.,r-.225);
          float structure=.68+.13*cos(a*7.+time*.13)+.12*sin(a*11.+r*8.)+.07*sin(a*22.-r*17.);
          float corona=exp(-edge*11.)*structure*smoothstep(.18,.25,r);
          float spill=exp(-r*5.)*.38;
          float brightness=(corona*.53+spill)*(1.-smoothstep(.68,1.,r))*strength;
          vec3 hue=mix(vec3(1.,.80,.51),vec3(1.,.35,.13),smoothstep(.22,.75,r));
          gl_FragColor=vec4(hue,brightness);
        }`
    }));
    halo.renderOrder=4;scene.add(halo);
    const count=6500, blob=new Float32Array(count*3);
    for(let i=0;i<count;i++)blob.set([hash(i)*Math.PI*2,hash(i+count),hash(i+count*2)],i*3);
    const geometry=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(blob,3));
    const dust = new T.Points(geometry, new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{t:{value:0},formation:{value:0},zoom:{value:1}},
      vertexShader:`uniform float t,formation,zoom; varying float opacity; varying vec3 tint;
        void main(){float seed=position.z;float r=1.7+pow(position.y,1.55)*13.;
        float a=position.x+t*(.92/r)+r*.45;float wave=sin(a*2.+r*.49);
        float ring=r+wave*.94;vec3 orbit=vec3(cos(a)*ring,(seed-.50)*(.53+r*.085),sin(a)*ring);
        vec3 accrete=vec3(3.8,0.,.3)+vec3(cos(a*2.),sin(a+seed*6.),sin(a*2.))*r*(1.-formation)*.62;
        vec3 p=mix(orbit,accrete,smoothstep(0.,.72,formation)*step(.40,seed));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((34.+seed*37.)*zoom/-mv.z,1.,8.);
        tint=mix(vec3(.55,.30,.64),vec3(1.,.54,.17),1.-position.y*.76);
        opacity=(.31+seed*.65)*(.68+.32*wave)*(1.-formation*.86);
        }`,
      fragmentShader:`varying vec3 tint;varying float opacity;
        void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(tint,(1.-smoothstep(.05,.51,r))*opacity);}`
    }));
    dust.frustumCulled=false;scene.add(dust);
    return (stage, seconds, duration, lite) => {
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const pixel=Math.min(devicePixelRatio,lite?.8:1.35);
      if(canvas.width!==Math.floor(w*pixel)||canvas.height!==Math.floor(h*pixel)){
        renderer.setPixelRatio(pixel);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
      }
      const u=Math.max(0,Math.min(1,seconds/duration)), smooth=u*u*(3-2*u);
      sun.visible=halo.visible=stage>0;dust.visible=stage===1||stage===2;planet.visible=stage>1;
      sun.material.uniforms.time.value=seconds;const welcome = stage===3;
      const wide=Math.max(.66,Math.min(1.45,w/h));
      sun.position.set(stage===1?0:welcome?-(w<690?3.35:5.2)*wide:-2.7*wide*smooth,welcome?2.05:0,welcome?-.8:-.4*smooth);
      halo.position.copy(sun.position);
      halo.material.uniforms.time.value=seconds;
      halo.material.uniforms.strength.value=stage===1?.74+.26*u:welcome?.71:1-smooth*.43;
      dust.material.uniforms.t.value=seconds+(stage===2?5.4:0);
      dust.material.uniforms.formation.value=stage===2?smooth:0;
      dust.material.uniforms.zoom.value=pixel;geometry.setDrawRange(0,lite?2000:count);
      planet.position.set(welcome?(w<690?3.2:4.75)*wide:3.8, welcome?-.5:0,.3);planet.rotation.y=seconds*.68;
      planet.scale.setScalar(.055+.96*T.MathUtils.smoothstep(u,0,.64));
      planet.material.uniforms.time.value=seconds;planet.material.uniforms.cool.value=T.MathUtils.smoothstep(u,.37,1);
      if(stage===1){
        camera.position.set(6-5*smooth,10-4*smooth, 23-5*smooth);camera.lookAt(0,0,0);
      } else if(welcome){
        camera.position.set(.1,2.4,Math.max(14,15/wide));camera.lookAt(.15,.45,0);
      } else {
        camera.position.set(1+5*smooth,6-4.6*smooth,17-7*smooth);
        camera.lookAt(2.15*smooth,0,.3);
      }
      halo.quaternion.copy(camera.quaternion);
      renderer.render(scene,camera);
    };
  };
})();
