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
    const sun = new T.Mesh(new T.SphereGeometry(1.28,32,22), new T.ShaderMaterial({
      uniforms:{time:{value:0}}, vertexShader:vertex,
      fragmentShader:`uniform float time; varying vec3 local; ${noise}
        void main(){vec3 p=local*5.+time*.28;float x=n(p)*.68+n(p*3.)*.32;
        gl_FragColor=vec4(mix(vec3(1.,.28,.04),vec3(1.,.96,.56),x),1.);}`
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
    const canvasGlow=document.createElement('canvas');canvasGlow.width=canvasGlow.height=128;
    const ctx=canvasGlow.getContext('2d'), g=ctx.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0,'#fff0b9');g.addColorStop(.18,'#ff9a54cc');g.addColorStop(.45,'#f04b3238');g.addColorStop(1,'#c7382700');
    ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
    const halo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvasGlow),transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    halo.scale.setScalar(10);halo.renderOrder=3;scene.add(halo);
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
      sun.visible=halo.visible=dust.visible=stage>0;planet.visible=stage>1;
      sun.material.uniforms.time.value=seconds;sun.position.x=stage===1?0:-8*smooth;
      halo.position.copy(sun.position);halo.material.opacity=stage===1?Math.min(1,u*4):1-smooth*.9;
      dust.material.uniforms.t.value=seconds+(stage===2?5.4:0);
      dust.material.uniforms.formation.value=stage===2?smooth:0;
      dust.material.uniforms.zoom.value=pixel;geometry.setDrawRange(0,lite?2000:count);
      planet.position.set(3.8,0,.3);planet.rotation.y=seconds*.68;
      planet.scale.setScalar(.055+.96*T.MathUtils.smoothstep(u,0,.64));
      planet.material.uniforms.time.value=seconds;planet.material.uniforms.cool.value=T.MathUtils.smoothstep(u,.37,1);
      if(stage===1){
        camera.position.set(6-5*smooth,10-4*smooth, 23-5*smooth);camera.lookAt(0,0,0);
      } else {
        camera.position.set(1+5*smooth,6-4.6*smooth,17-11*smooth);
        camera.lookAt(3.8*smooth,0,.3);
      }
      renderer.render(scene,camera);
    };
  };
})();
