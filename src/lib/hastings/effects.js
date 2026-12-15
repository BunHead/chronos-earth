import * as T from 'three';

export function makeBattleEffects(scene, ground) {
    const marker = new T.Object3D();
    const color = new T.Color();
    const random = n => { const x=Math.sin(n*127.1+311.7)*43758.5453; return x-Math.floor(x); };
    // Branch tips carry overlapping flattened sprays and scattered broad leaves.
    function crown(beech, detailed) {
      const positions=[], normals=[], shades=[];
      const lobe=new T.IcosahedronGeometry(1,0);
      const leaf=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([
        0,-1,0, -.68,-.32,0, 0,0,.19, -.68,-.32,0,-.73,.33,0,0,0,.19,
        -.73,.33,0,0,1,0,0,0,.19, 0,1,0,.73,.33,0,0,0,.19,
        .73,.33,0,.68,-.32,0,0,0,.19, .68,-.32,0,0,-1,0,0,0,.19,
      ],3));
      leaf.computeVertexNormals();
      function append(source,x,y,z,sx,sy,sz,rx,ry,rz,tint) {
        const mesh=source.clone().scale(sx,sy,sz).rotateX(rx).rotateY(ry).rotateZ(rz).translate(x,y,z);
        positions.push(...mesh.attributes.position.array);
        normals.push(...mesh.attributes.normal.array);
        for(let j=0;j<mesh.attributes.position.count;j++)shades.push(tint,tint*.95,tint*.84);
        mesh.dispose();
      }
      const width=beech?.75:1.11;
      for(let i=0;i<(detailed?16:8);i++){
        const a=i*2.39996, r=i===0?0:.28+random(i+1)*.47;
        const x=Math.cos(a)*r*width,z=Math.sin(a)*r*width;
        const y=i===0?.63:(.58-r)+(random(i+9)-.5)*.45;
        const size=.24+random(i+6)*.16;
        const brightness=.65+random(i+4)*.27+Math.max(0,y)*.28;
        append(lobe,x,y,z,size*width,size*(beech?.96:.62),size*width*.82,.18,a,.23,brightness);
        if(!detailed)continue;
        for(let j=0;j<10;j++){
          const seed=i*23+j*3.7, angle=j*2.39996+a;
          const dx=Math.cos(angle)*size, dz=Math.sin(angle)*size;
          const spread=.68+random(seed)*.47;
          const height=(random(seed+15)-.43)*size*1.6;
          const leafSize=.078+random(seed+3)*.064;
          append(leaf,x+dx*spread,y+height,z+dz*spread,leafSize*.72,leafSize,leafSize,
            .53+random(seed+4)*3.2,angle,random(seed+9)*2,
            brightness*(.70+random(seed+8)*.50));
        }
      }
      lobe.dispose();leaf.dispose();
      return new T.BufferGeometry()
        .setAttribute('position',new T.Float32BufferAttribute(positions,3))
        .setAttribute('normal',new T.Float32BufferAttribute(normals,3))
        .setAttribute('color',new T.Float32BufferAttribute(shades,3));
    }
    const leafy=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide});
    const oakFull=crown(false,true), beechFull=crown(true,true);
    const oakLite=crown(false,false), beechLite=crown(true,false);
    const oak=new T.InstancedMesh(oakFull,leafy,225);
    const beech=new T.InstancedMesh(beechFull,leafy,215);
    const bushes=new T.InstancedMesh(oakLite,leafy,194);
    const trunks=new T.InstancedMesh(new T.CylinderGeometry(.19,.46,1,6),new T.MeshStandardMaterial({color:0x503a28}),440*5);
    const shade=new T.InstancedMesh(new T.CircleGeometry(1,8),new T.MeshBasicMaterial({color:0x222a22,transparent:true,opacity:.19,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),440);
    const palette=[0x506339,0x777745,0x9b8d41,0xb78733,0xc98132,0xc56329,0xaa4e2e,0x894126];
    const up=new T.Vector3(0,1,0);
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
        marker.updateMatrix();trunks.setMatrixAt(i,marker.matrix);
        for(let limb=0;limb<4;limb++){
          const angle=i*2.39996+limb*Math.PI*.5;
          const from=new T.Vector3(x,y+h*(.45+limb*.035),z);
          const tip=new T.Vector3(x+Math.cos(angle)*h*.23,y+h*(.71+limb*.027),z+Math.sin(angle)*h*.23);
          const direction=tip.sub(from);
          marker.position.copy(from).addScaledVector(direction,.5);
          marker.quaternion.setFromUnitVectors(up,direction.clone().normalize());
          marker.scale.set(h*.067,direction.length(),h*.067);
          marker.updateMatrix();trunks.setMatrixAt(440+i*4+limb,marker.matrix);
        }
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
      standards('#ddd2b1','cross',-24,65,'foot'),
      standards('#24454b','cross',37,80,'horse'),
    ];
    return (time,offsets,cavalryFront,phase,still,lite,mistAmount,layers)=>{
      oak.geometry=lite?oakLite:oakFull;
      beech.geometry=lite?beechLite:beechFull;
      shade.visible=!lite;
      trunks.count=lite?440:440*5;
      for(const [i,{flag,cloth,x,z,moving}] of flags.entries()){
        const pos=z+offsets[moving||'english'];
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
        cloud.visible=(!lite||i%3===0)&&(!smoke||(!lite&&!still&&layers.dust&&phase>=2));
        cloud.material.opacity=smoke?.22:.32*mistAmount;
        const drift=still?0:time*.37;
        const x=smoke?8+(i-12)*9+drift%8:-117+i*22+Math.sin(drift*.15+i)*7;
        const z=smoke?cavalryFront+12:108+Math.sin(i)*17;
        cloud.position.set(x,ground(x,z)+(smoke?1.5+i*.19:3.6),z);
        cloud.scale.set(smoke?16:39+i%3*9,smoke?8:12+i%4*2,1);
      }
      shafts.visible=layers.arrows&&!lite&&!still&&[1,2,4].includes(phase);
      if(shafts.visible){
        for(let i=0;i<tracks.length;i+=6){
          const t=(time*.72+i%5*.023+Math.floor(i/55)*.33)%1;
          const fromX=(i%4===0?51:-79)+20*random(i), toX=-55+110*random(i+9);
          const fromZ=47+offsets.missile, toZ=offsets.english+2;
          const x=T.MathUtils.lerp(fromX,toX,t),z=T.MathUtils.lerp(fromZ,toZ,t);
          const y=ground(x,z)+1.8+16*Math.sin(Math.PI*t);
          tracks[i]=x;tracks[i+1]=y;tracks[i+2]=z;tracks[i+3]=x+.14;tracks[i+4]=y+Math.cos(t*Math.PI)*-.35;tracks[i+5]=z+1.45;
        }
        quiver.attributes.position.needsUpdate=true;
      }
    };
}
