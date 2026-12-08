(() => {
  window.makeHastingsEffects = (T, scene, ground) => {
    const marker = new T.Object3D();
    const color = new T.Color();
    const random = n => { const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); };
    // The two canopy silhouettes are baked from staggered crowns, with one instance per tree.
    function crown(beech, lobes) {
      const positions=[], normals=[], shades=[];
      const broadleaf = new T.Vector3();
      const normal = new T.Vector3();
      for(let i=0;i<lobes;i++){
        const a=i*2.39996, fan=i/(lobes-1), radius=.16+random(i+21)*.62;
        const y=beech ? -.21+fan*1.49 : -.21+random(i+4)*.94;
        const width=(beech?.73:1.2)*(1-fan*.39);
        const cx=Math.cos(a)*radius*width, cz=Math.sin(a)*radius*width;
        const leaves=lobes>8?24:15;
        for(let j=0;j<leaves;j++){
          const seed=i*47+j, f=j/(leaves-1), turn=j*2.39996;
          const arc=(.14+.36*random(seed+9))*Math.sqrt(f);
          const x=cx+Math.cos(turn)*arc*width, z=cz+Math.sin(turn)*arc*width;
          const top=y+(random(seed+3)-.43)*.49+arc*.42;
          const size=(.092+.14*random(seed+19))*width;
          const lean=.18+.50*random(seed+12);
          broadleaf.set(size*Math.cos(turn),size*lean,size*Math.sin(turn));
          normal.set(-broadleaf.z,.56*size,broadleaf.x).normalize();
          const ax=broadleaf.x,az=broadleaf.z, bx=-az*.64,bz=ax*.64;
          const leaf=[
            [x-ax,top-.06,z-az],[x+bx,top+broadleaf.y,z+bz],[x+ax,top+.026,z+az],
            [x-ax,top-.06,z-az],[x+ax,top+.026,z+az],[x-bx,top+.015,z-bz],
          ];
          const tint=.57+.38*random(seed+8)+Math.max(0,top)*.21;
          for(const v of leaf){
            positions.push(...v);normals.push(normal.x,normal.y,normal.z);
            shades.push(tint,tint*.99,tint*.94);
          }
        }
      }
      return new T.BufferGeometry()
        .setAttribute('position',new T.Float32BufferAttribute(positions,3))
        .setAttribute('normal',new T.Float32BufferAttribute(normals,3))
        .setAttribute('color',new T.Float32BufferAttribute(shades,3));
    }
    const leafy=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
    const oakFull=crown(false,19), beechFull=crown(true,21);
    const oakLite=crown(false,8), beechLite=crown(true,8);
    const oak=new T.InstancedMesh(oakFull,leafy,225);
    const beech=new T.InstancedMesh(beechFull,leafy,215);
    const bushes=new T.InstancedMesh(oakLite,leafy,194);
    const trunks=new T.InstancedMesh(new T.CylinderGeometry(.19,.46,1,6),new T.MeshStandardMaterial({color:0x503a28}),1320);
    const shade=new T.InstancedMesh(new T.CircleGeometry(1,8),new T.MeshBasicMaterial({color:0x222a22,transparent:true,opacity:.19,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),440);
    const palette=[0x35472b,0x46502a,0x697140,0x7f843a,0xa47c38,0xc38a44,0x935b39,0x915238];
    const woods=[[-150,4,32,112],[150,16,32,105],[-103,153,74,29],[78,-67,62,19],[179,133,43,52]];
    for (let i=0;i<440+bushes.count;i++) {
      const hedge=i>=440;
      const [cx,cz,rx,rz]=woods[i%woods.length];
      const b=i-440;
      const x=hedge ? -150+b*1.58 : cx+(random(i)-.5)*2*rx;
      const z=hedge ? -68+7*Math.sin(x*.026)+(random(i+13)-.5)*2.8 : cz+(random(i+.7)-.5)*2*rz;
      const y=ground(x,z), h=hedge ? .66+random(i+3)*.74 : 5+random(i+3)*9;
      if (!hedge) {
        marker.position.set(x,y+h*.36,z);marker.rotation.set(.043,i,.041);marker.scale.set(1,h*.72,1);
        marker.updateMatrix();trunks.setMatrixAt(3*i,marker.matrix);
        marker.position.set(x+.5,y+h*.61,z);marker.rotation.set(.21,i,.60);marker.scale.set(.62,h*.44,.62);
        marker.updateMatrix();trunks.setMatrixAt(3*i+1,marker.matrix);
        marker.position.set(x-.61,y+h*.59,z-.29);marker.rotation.set(-.3,i+.8,-.65);marker.scale.set(.53,h*.41,.53);
        marker.updateMatrix();trunks.setMatrixAt(3*i+2,marker.matrix);
        marker.position.set(x-h*.66,y+.05,z-h*.18);marker.rotation.set(-Math.PI/2,0,.36);marker.scale.set(h*.94,2.4,1);
        marker.updateMatrix();shade.setMatrixAt(i,marker.matrix);
      }
      marker.position.set(x,y+h*(hedge?.57:.76),z);
      marker.rotation.set(i*.027,i,.08);
      marker.scale.set(h*(hedge?.96:.49), h*(hedge?.68:.48), h*(hedge?.94:.46));
      marker.updateMatrix();
      const tree=hedge?bushes:i<oak.count?oak:beech;
      const index=hedge?b:i<oak.count?i:i-oak.count;
      tree.setMatrixAt(index,marker.matrix);
      const choices=hedge?4:palette.length;
      color.setHex(palette[Math.floor(random(i+11)*choices)]).multiplyScalar(.76+random(i+6)*.33);
      tree.setColorAt(index,color);
    }
    scene.add(shade,trunks,bushes,oak,beech);
    const wet = new T.Mesh(new T.CircleGeometry(1,32),new T.MeshStandardMaterial({color:0x3b605a,roughness:.80,metalness:0}));
    wet.rotation.x=-Math.PI/2; wet.scale.set(15,6,1); wet.position.set(102,ground(102,124)+.45,124); scene.add(wet);
    const reeds = new T.InstancedMesh(new T.ConeGeometry(.15,1.2,3),new T.MeshStandardMaterial({color:0x8d7952}),105);
    for(let i=0;i<reeds.count;i++){
      const x=102+(13+random(i)*6)*Math.cos(i),z=124+(5.5+random(i+1)*3)*Math.sin(i);
      marker.position.set(x,ground(x,z)+.35,z); marker.rotation.set(.15,i,.22); marker.scale.setScalar(.6+random(i+3)*.7);
      marker.updateMatrix();reeds.setMatrixAt(i,marker.matrix);
    }
    scene.add(reeds);

    const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
    const brush=canvas.getContext('2d');
    const gradient=brush.createRadialGradient(32,32,0,32,32,32);
    gradient.addColorStop(0,'#ffffffd0');gradient.addColorStop(.55,'#ffffff65');gradient.addColorStop(1,'#ffffff00');
    brush.fillStyle=gradient;brush.fillRect(0,0,64,64);
    const plume = new T.CanvasTexture(canvas);
    const mist=[];
    for(let i=0;i<17;i++){
      const cloud=new T.Sprite(new T.SpriteMaterial({map:plume,color:i<12?0xdbe2d7:0x999387,transparent:true,opacity:.26,depthWrite:false,fog:false}));
      mist.push(cloud);scene.add(cloud);
    }
    const tracks=new Float32Array(180*6);
    const quiver=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(tracks,3));
    const shafts=new T.LineSegments(quiver,new T.LineBasicMaterial({color:0xe9d6a4,transparent:true,opacity:.79}));
    shafts.frustumCulled=false;scene.add(shafts);

    function standards(ink,design,x,z,moving) {
      const pole=new T.Mesh(new T.CylinderGeometry(.055,.085,6.8,8),new T.MeshStandardMaterial({color:0x5f3d29}));
      const art=document.createElement('canvas');art.width=256;art.height=144;
      const ctx=art.getContext('2d');ctx.fillStyle=ink;ctx.fillRect(0,0,256,144);
      ctx.strokeStyle='#e7ba66';ctx.lineWidth=5;ctx.strokeRect(6,6,244,132);
      ctx.strokeStyle='#f1d395';ctx.fillStyle='#f1d395';ctx.lineWidth=8;
      if(design==='cross'){
        ctx.fillRect(101,20,18,102);ctx.fillRect(62,52,96,18);
        ctx.beginPath();ctx.arc(110,62,39,0,Math.PI*2);ctx.stroke();
      } else if(design==='man'){
        ctx.beginPath();ctx.arc(109,37,11,0,Math.PI*2);ctx.fill();
        ctx.beginPath();ctx.moveTo(109,47);ctx.lineTo(105,91);ctx.lineTo(81,125);ctx.moveTo(105,91);ctx.lineTo(131,124);ctx.moveTo(105,56);ctx.lineTo(150,72);ctx.moveTo(151,28);ctx.lineTo(151,113);ctx.stroke();
        ctx.beginPath();ctx.arc(86,70,22,0,Math.PI*2);ctx.fill();
      } else {
        ctx.beginPath();ctx.moveTo(44,103);ctx.bezierCurveTo(68,124,86,43,128,78);
        ctx.bezierCurveTo(158,97,153,36,202,37);ctx.lineTo(225,55);ctx.lineTo(197,60);ctx.bezierCurveTo(169,42,183,114,126,101);ctx.stroke();
        ctx.beginPath();ctx.moveTo(118,83);ctx.lineTo(77,31);ctx.lineTo(146,59);ctx.lineTo(152,84);ctx.fill();
      }
      const texture=new T.CanvasTexture(art);texture.colorSpace=T.SRGBColorSpace;
      const cloth=new T.Mesh(new T.PlaneGeometry(3.25,1.85,10,4),new T.MeshStandardMaterial({map:texture,side:T.DoubleSide,roughness:1}));
      const flag=new T.Group();pole.position.y=3.4;cloth.position.set(1.62,5.65,0);flag.add(pole,cloth);scene.add(flag);
      return {flag,cloth,x,z,moving};
    }
    const flags=[
      standards('#822a27','dragon',-10,-3,false),
      standards('#3f3329','man',10,-1,false),
      standards('#ddd2b1','cross',-24,65,true),
      standards('#24454b','cross',37,73,true),
    ];
    return (time,advance,phase,still,lite)=>{
      oak.geometry=lite?oakLite:oakFull;
      beech.geometry=lite?beechLite:beechFull;
      shade.visible=!lite;
      for(const [i,{flag,cloth,x,z,moving}] of flags.entries()){
        const pos=moving?z-advance*1.55:z;
        flag.position.set(x,ground(x,pos),pos);
        flag.rotation.y=(moving?Math.PI:0)+.18;
        const vertices=cloth.geometry.attributes.position;
        for(let v=0;v<vertices.count;v++){
          const u=vertices.getX(v)+1.625;
          vertices.setZ(v,(still?0:.19*Math.sin(time*3.5+u*2+i)*u/3.25));
        }
        vertices.needsUpdate=true;
      }
      for(const [i,cloud] of mist.entries()){
        const smoke=i>=12;
        cloud.visible=(!lite||i%3===0)&&(!smoke||(!lite&&!still&&phase>=2));
        const drift=still?0:time*.37;
        const x=smoke?24+(i-12)*12+drift%14:-117+i*22+Math.sin(drift*.15+i)*7;
        const z=smoke?74-advance*1.65:108+Math.sin(i)*17;
        cloud.position.set(x,ground(x,z)+(smoke?1.5+i*.19:3.6),z);
        cloud.scale.set(smoke?16:49,smoke?8:8.5,1);
      }
      shafts.visible=!lite&&!still&&[1,2,4].includes(phase);
      if(shafts.visible){
        for(let i=0;i<tracks.length;i+=6){
          const t=(time*.59+i*.027)%1,x=-94+183*random(i),z=55-advance*.55-t*56;
          const y=ground(x,z)+1.8+16*Math.sin(Math.PI*t);
          tracks[i]=x;tracks[i+1]=y;tracks[i+2]=z;tracks[i+3]=x+.14;tracks[i+4]=y+Math.cos(t*Math.PI)*-.35;tracks[i+5]=z+1.45;
        }
        quiver.attributes.position.needsUpdate=true;
      }
    };
  };
})();
