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
          vec3 p=normalize(local);
          vec3 flow=p*5.+vec3(time*.08,0.,0.);
          float convection=n(flow);
          float grains=n(p*37.+vec3(convection*2.));
          float limb=max(0.,dot(normalize(normalView),normalize(eye)));
          vec3 amber=vec3(.75,.20,.027), white=vec3(1.,.99,.89);
          vec3 light=mix(amber,white,pow(limb,.48));
          light*=.92+.053*convection+.05*grains;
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
          float edge=max(0.,r-.23);
          float stream=.54+.19*cos(a*7.+r*12.)+.14*sin(a*13.-r*17.);
          float corona=exp(-edge*18.)*stream*smoothstep(.213,.24,r);
          float spill=exp(-r*6.5)*.49;
          float arc=.23+.027*exp(-pow(sin(a+.72+time*.09)*4.5,2.));
          float flare=exp(-abs(r-arc)*210.)*pow(max(0.,cos(a+.72)),60.);
          float secondFlare=pow(max(0.,cos(a-1.66+sin(r*17.)*.30)),36.)
                            *exp(-pow((r-.287)*37.,2.));
          float brightness=(corona*.47+spill+flare*.40+secondFlare*.13)*(1.-smoothstep(.70,1.,r))*strength;
          vec3 hue=mix(vec3(1.,.83,.48),vec3(1.,.34,.08),smoothstep(.23,.68,r));
          gl_FragColor=vec4(hue,brightness);
        }`
    }));
    halo.renderOrder=4;scene.add(halo);
    // The transparent sheet supplies continuous optical depth, with sparse motes above and below it.
    const discGeometry=new T.PlaneGeometry(32,32).rotateX(-Math.PI/2);
    const disc=new T.Mesh(discGeometry,new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      uniforms:{time:{value:0},fade:{value:1},lite:{value:false},cameraLocal:{value:new T.Vector3()}},
      vertexShader:vertex,
      fragmentShader:`uniform float time,fade;uniform bool lite;uniform vec3 cameraLocal;varying vec3 local;${noise}
        void main(){
          vec3 ray=normalize(local-cameraLocal);
          float impact=length(cross(ray,cameraLocal));
          vec2 p=local.xz;
          float r=length(p),a=atan(p.y,p.x);
          float twist=2.*a-r*.54+time*.20;
          float ripple=sin(twist)*.52+sin(3.*a+r*.23)*.17;
          float orbit=r+ripple;
          float turbulence=n(vec3(p*.43,2.));
          float wisps=n(vec3(orbit*1.7,cos(a)*2.7,sin(a)*2.7));
          if(!lite)wisps=mix(wisps,n(vec3(orbit*4.4,cos(a)*5.,sin(a)*5.)),.24);
          float gap=(1.-exp(-pow((orbit-5.2)*3.6,2.))*.83)
                   *(1.-exp(-pow((orbit-8.6)*2.8,2.))*.80)
                   *(1.-exp(-pow((orbit-11.5)*2.5,2.))*.58);
          float bands=.64+.24*cos(orbit*4.+turbulence*1.8)+.12*cos(orbit*8.6);
          float inner=exp(-max(0.,r-1.6)*.26);
          float edge=smoothstep(1.39,1.95,r)*(1.-smoothstep(11.0,15.6,r));
          float density=edge*gap*(.39+.61*bands)*(.63+.37*turbulence);
          vec3 gas=mix(vec3(.19,.10,.16),vec3(.91,.39,.105),inner);
          gas=mix(gas,vec3(1.,.74,.35),pow(inner,3.)*wisps);
          gl_FragColor=vec4(gas*(.65+wisps*.72),density*fade*smoothstep(1.17,1.65,impact));
        }`
    }));
    disc.renderOrder=1;scene.add(disc);
    const count=2200, blob=new Float32Array(count*3);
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
        opacity=(.10+seed*.27)*(.68+.32*wave)*(1.-formation*.86);
        }`,
      fragmentShader:`varying vec3 tint;varying float opacity;
        void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(tint,(1.-smoothstep(.05,.51,r))*opacity);}`
    }));
    dust.renderOrder=2;dust.frustumCulled=false;scene.add(dust);
    return (stage, seconds, duration, lite) => {
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const pixel=Math.min(devicePixelRatio,lite?.8:1.35);
      if(canvas.width!==Math.floor(w*pixel)||canvas.height!==Math.floor(h*pixel)){
        renderer.setPixelRatio(pixel);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
      }
      const u=Math.max(0,Math.min(1,seconds/duration)), smooth=u*u*(3-2*u);
      sun.visible=halo.visible=stage>0;disc.visible=dust.visible=stage===1||stage===2;planet.visible=stage>1;
      disc.material.uniforms.time.value=seconds+(stage===2?5.4:0);
      disc.material.uniforms.fade.value=stage===2?1-smooth:1;
      disc.material.uniforms.lite.value=lite;
      sun.material.uniforms.time.value=seconds;const welcome = stage===3;
      const wide=Math.min(1.45,w/h);
      const narrow=w<840;
      sun.position.set(stage===1?0:-2.7*wide*smooth,0,stage===1?0:-.4*smooth);
      disc.position.copy(sun.position);
      halo.material.uniforms.time.value=seconds;
      halo.material.uniforms.strength.value=stage===1?.74+.26*u:welcome?.71:1-smooth*.43;
      dust.material.uniforms.t.value=seconds+(stage===2?5.4:0);
      dust.material.uniforms.formation.value=stage===2?smooth:0;
      dust.material.uniforms.zoom.value=pixel;geometry.setDrawRange(0,lite?550:count);
      planet.position.set(3.8,0,.3);planet.rotation.y=seconds*.68;
      planet.scale.setScalar(.055+.96*T.MathUtils.smoothstep(u,0,.64));
      planet.material.uniforms.time.value=seconds;planet.material.uniforms.cool.value=T.MathUtils.smoothstep(u,.37,1);
      if(stage===1){
        camera.position.set(6-5*smooth,10-4*smooth, 23-5*smooth);camera.lookAt(0,0,0);
      } else if(welcome){
        camera.position.set(0,0,15);camera.lookAt(0,0,0);
        // Keep both bodies in the open areas beside or above the copy.
        const halfHeight=15*Math.tan(T.MathUtils.degToRad(camera.fov/2));
        const halfWidth=halfHeight*camera.aspect;
        const openHeight=narrow?Math.min(125,h*.44):h;
        const centerY=narrow?1-openHeight/h:.11;
        sun.position.set((narrow?-.44:-.70)*halfWidth,centerY*halfHeight,0);
        planet.position.set((narrow?.44:.70)*halfWidth,centerY*halfHeight,0);
        const scale=narrow?Math.min(1,openHeight/155,halfWidth*.40):1;
        sun.scale.setScalar(scale);halo.scale.setScalar(scale);
        planet.scale.multiplyScalar(scale);
      } else {
        camera.position.set(1+5*smooth,6-4.6*smooth,17-7*smooth);
        camera.lookAt(2.15*smooth,0,.3);
      }
      if(!welcome&&wide<1){
        // Pull back along the viewing axis to preserve horizontal framing on narrow screens.
        const focus=stage===1?new T.Vector3():new T.Vector3(2.15*smooth,0,.3);
        camera.position.sub(focus).multiplyScalar(1/wide).add(focus);
      }
      if(!welcome){sun.scale.setScalar(1);halo.scale.setScalar(1);}
      disc.material.uniforms.cameraLocal.value.copy(camera.position).sub(disc.position);
      halo.position.copy(sun.position);
      halo.quaternion.copy(camera.quaternion);
      renderer.render(scene,camera);
    };
  };
})();
