import * as T from 'three';

// Instanced cubes, a small shared halo draw, and shared-atlas smoke. Simulation
// storage is fixed; cubes fracture once, never recursively.
export function createRailParticles({mobile=false,random=Math.random,atlas=null}={}){
  const sparkCapacity=mobile?72:180,smokeCapacity=mobile?8:16,childrenPerSplit=mobile?3:5;
  const bogies=[-1.65,1.65,3.55,6.75],launchSpeed=1.15;
  const palette=[new T.Color('#e8bc12'),new T.Color('#e88c08'),new T.Color('#e85504')];
  const position=new Float32Array(sparkCapacity*3),velocity=new Float32Array(sparkCapacity*3);
  const rotation=new Float32Array(sparkCapacity*3),spin=new Float32Array(sparkCapacity*3);
  const colors=new Float32Array(sparkCapacity*3),size=new Float32Array(sparkCapacity);
  const life=new Float32Array(sparkCapacity),duration=new Float32Array(sparkCapacity);
  const stage=new Uint8Array(sparkCapacity),smoked=new Uint8Array(sparkCapacity);
  const pendingSplits=new Uint16Array(sparkCapacity);
  const cubeGeometry=new T.BoxGeometry(1,1,1);
  const drawColor=new T.InstancedBufferAttribute(new Float32Array(sparkCapacity*3),3).setUsage(T.DynamicDrawUsage);
  const drawAlpha=new T.InstancedBufferAttribute(new Float32Array(sparkCapacity),1).setUsage(T.DynamicDrawUsage);
  cubeGeometry.setAttribute('cubeColor',drawColor);cubeGeometry.setAttribute('cubeAlpha',drawAlpha);
  const cubeMaterial=new T.ShaderMaterial({
    toneMapped:false,depthWrite:true,
    vertexShader:`
      attribute vec3 cubeColor;
      attribute float cubeAlpha;
      varying vec3 tint;
      varying vec3 localPosition;
      varying float dissolve;
      varying float faceLight;
      void main(){
        vec4 local=instanceMatrix*vec4(position,1.0);
        vec3 faceNormal=normalize(mat3(instanceMatrix)*normal);
        faceLight=.52+.48*max(0.0,dot(faceNormal,normalize(vec3(-.4,.8,.6))));
        tint=cubeColor;dissolve=cubeAlpha;localPosition=position;
        gl_Position=projectionMatrix*modelViewMatrix*local;
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying vec3 localPosition;
      varying float dissolve;
      varying float faceLight;
      void main(){
        // Screen-independent grain removes small pieces of the real cube faces.
        vec3 cell=floor((localPosition+.5)*12.0);
        float grain=fract(sin(dot(cell,vec3(12.9898,78.233,37.719)))*43758.5453);
        if(dissolve<.999&&grain>dissolve)discard;
        vec3 rim=smoothstep(vec3(.34),vec3(.5),abs(localPosition));
        float edgeGlow=max(rim.x*rim.y,max(rim.x*rim.z,rim.y*rim.z));
        gl_FragColor=vec4(tint*(faceLight+edgeGlow*.18),1.0);
        #include <colorspace_fragment>
      }`,
  });
  const cubes=new T.InstancedMesh(cubeGeometry,cubeMaterial,sparkCapacity);
  cubes.name='generated-rail-sparks';cubes.instanceMatrix.setUsage(T.DynamicDrawUsage);
  cubes.count=0;cubes.frustumCulled=false;cubes.visible=false;
  const transform=new T.Object3D();
  const haloGeometry=new T.BufferGeometry();
  const haloPosition=new T.BufferAttribute(new Float32Array(sparkCapacity*3),3).setUsage(T.DynamicDrawUsage);
  const haloSize=new T.BufferAttribute(new Float32Array(sparkCapacity),1).setUsage(T.DynamicDrawUsage);
  const haloColor=new T.BufferAttribute(drawColor.array,3).setUsage(T.DynamicDrawUsage);
  const haloAlpha=new T.BufferAttribute(drawAlpha.array,1).setUsage(T.DynamicDrawUsage);
  haloGeometry.setAttribute('position',haloPosition);haloGeometry.setAttribute('size',haloSize);
  haloGeometry.setAttribute('color',haloColor);haloGeometry.setAttribute('alpha',haloAlpha);
  haloGeometry.setDrawRange(0,0);
  const haloMaterial=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending,
    uniforms:{viewportScale:{value:600},maxSize:{value:mobile?32:48}},
    vertexShader:`
      attribute float size;
      attribute float alpha;
      attribute vec3 color;
      uniform float viewportScale;
      uniform float maxSize;
      varying vec4 tint;
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.0);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(size*viewportScale/max(1.0,-view.z),2.0,maxSize);
        tint=vec4(color,alpha);
      }`,
    fragmentShader:`
      varying vec4 tint;
      void main(){
        vec2 p=(gl_PointCoord-.5)*2.0;
        float r2=dot(p,p);
        float halo=exp(-r2*4.0)*(1.0-smoothstep(.6,1.0,r2));
        float opacity=halo*tint.a*.34;
        if(opacity<.004)discard;
        gl_FragColor=vec4(tint.rgb,opacity);
        #include <colorspace_fragment>
      }`,
  });
  const halos=new T.Points(haloGeometry,haloMaterial);halos.name='rail-cube-glow';
  halos.frustumCulled=false;halos.visible=false;halos.renderOrder=1;
  const smokePosition=new Float32Array(smokeCapacity*3),smokeVelocity=new Float32Array(smokeCapacity*3);
  const smokeLife=new Float32Array(smokeCapacity),smokeDuration=new Float32Array(smokeCapacity);
  const smokeSize=new Float32Array(smokeCapacity),smokeAlpha=new Float32Array(smokeCapacity),phase=new Float32Array(smokeCapacity);
  for(let i=0;i<smokeCapacity;i++)phase[i]=Math.floor(random()*72);
  const smokeGeometry=new T.BufferGeometry();
  for(const [name,array,count] of [['position',smokePosition,3],['size',smokeSize,1],['alpha',smokeAlpha,1]]){
    smokeGeometry.setAttribute(name,new T.BufferAttribute(array,count).setUsage(T.DynamicDrawUsage));
  }
  smokeGeometry.setAttribute('phase',new T.BufferAttribute(phase,1));
  if(atlas){atlas.colorSpace=T.SRGBColorSpace;atlas.generateMipmaps=false;atlas.minFilter=atlas.magFilter=T.LinearFilter;atlas.wrapS=atlas.wrapT=T.ClampToEdgeWrapping;}
  const smokeMaterial=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{sheet:{value:atlas},clock:{value:0},viewportScale:{value:600}},
    vertexShader:`
      attribute float alpha;
      attribute float size;
      attribute float phase;
      uniform float viewportScale;
      varying float opacity;
      varying float frameOffset;
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.0);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(size*viewportScale/max(1.0,-view.z),1.0,256.0);
        opacity=alpha;frameOffset=phase;
      }`,
    fragmentShader:`
      uniform sampler2D sheet;
      uniform float clock;
      varying float opacity;
      varying float frameOffset;
      void main(){
        vec2 q=vec2(gl_PointCoord.x,(.5-gl_PointCoord.y)/.483+.5);
        if(q.y<0.0||q.y>1.0)discard;
        vec2 frameUV=mix(vec2(.02,.45),vec2(.49,.98),q);
        float frame=mod(floor(clock*36.0)+frameOffset,72.0);
        vec2 cell=vec2(mod(frame,9.0),7.0-floor(frame/9.0));
        vec4 texel=texture2D(sheet,(cell+frameUV)/vec2(9.0,8.0));
        float peak=max(texel.r,max(texel.g,texel.b));
        float neutral=min(texel.r,min(texel.g,texel.b))/max(peak,.0001);
        float mask=smoothstep(.25,.65,neutral)*(1.0-smoothstep(.2,.48,peak));
        float edge=smoothstep(0.0,.08,q.x)*smoothstep(0.0,.08,1.0-q.x)
          *smoothstep(0.0,.08,q.y)*smoothstep(0.0,.08,1.0-q.y);
        float coverage=texel.a*mask*opacity*edge;
        if(coverage<.005)discard;
        gl_FragColor=vec4(texel.rgb*1.35,coverage);
        #include <colorspace_fragment>
      }`,
  });
  const smokePoints=new T.Points(smokeGeometry,smokeMaterial);smokePoints.name='sprite-sheet-smoke';
  smokePoints.frustumCulled=false;smokePoints.visible=false;
  const root=new T.Group();root.name='fracturing-rail-cubes-and-smoke';root.add(cubes,smokePoints,halos);root.visible=false;
  let previous=null,credit=0,smokeCredit=0,travelSign=-1,cursor=0,smokeCursor=0;
  let parents=0,fragments=0,smokeCount=0,splitEvents=0,smokeEmissions=0;
  function reset(z=null){
    previous=z;credit=smokeCredit=0;life.fill(0);smokeLife.fill(0);smokeAlpha.fill(0);
    parents=fragments=smokeCount=splitEvents=smokeEmissions=0;
    cubes.count=0;root.visible=cubes.visible=smokePoints.visible=halos.visible=false;haloGeometry.setDrawRange(0,0);
  }
  function freeCube(){
    for(let attempts=0;attempts<sparkCapacity;attempts++){const i=cursor++%sparkCapacity;if(life[i]===0)return i;}
    return -1; // Skip emission instead of allocating or replacing live fragments.
  }
  function tumble(i){const j=i*3;for(let axis=0;axis<3;axis++){rotation[j+axis]=random()*Math.PI;spin[j+axis]=(random()-.5)*5;}}
  function fracture(i){
    const j=i*3,px=position[j],py=position[j+1],pz=position[j+2];
    const vx=velocity[j],vy=velocity[j+1],vz=velocity[j+2],edge=size[i];
    const r=colors[j],g=colors[j+1],b=colors[j+2];
    splitEvents++;life[i]=0;
    for(let child=0;child<childrenPerSplit;child++){
      const slot=freeCube();if(slot<0)break;
      const k=slot*3,side=child%2?1:-1;
      position[k]=px+side*edge*.3;position[k+1]=py+(random()-.35)*edge;position[k+2]=pz+(random()-.5)*edge;
      velocity[k]=vx*.8+side*(.2+random()*.45);velocity[k+1]=Math.max(.22,vy)+.15+random()*.45;
      velocity[k+2]=vz-travelSign*(.35+random()*.9)*launchSpeed;
      size[slot]=edge*(.3+random()*.1);duration[slot]=life[slot]=(1.15+random()*.4)*.94;
      stage[slot]=1;smoked[slot]=0;colors[k]=r;colors[k+1]=g*.88;colors[k+2]=b*.7;tumble(slot);
    }
  }
  function emitSmoke(i){
    if(!atlas||smokeCredit<1)return;
    smokeCredit--;smokeEmissions++;
    const j=i*3,slot=smokeCursor++%smokeCapacity,k=slot*3;
    smokePosition[k]=position[j];smokePosition[k+1]=position[j+1]+.08;smokePosition[k+2]=position[j+2];
    smokeVelocity[k]=velocity[j]*.12;smokeVelocity[k+1]=.22+random()*.18;smokeVelocity[k+2]=-travelSign*(.25+random()*.3);
    smokeDuration[slot]=smokeLife[slot]=1.05+random()*.4;smokeSize[slot]=1.3+random()*.45;
    smoked[i]=1;
  }
  return {
    root,reset,
    get stats(){return {capacity:sparkCapacity+smokeCapacity,active:parents+fragments+smokeCount,
      sparkCapacity,smokeCapacity,sparks:parents+fragments,parents,fragments,smoke:smokeCount,splitEvents,smokeEmissions,
      drawCalls:Number(cubes.visible)+Number(smokePoints.visible)+Number(halos.visible)};},
    update(dt,z,{enabled=true,x=3.6,railY=.52,contacts=null,viewportHeight=900,pixelRatio=1}={}){
      if(!enabled){reset(z);return;}
      if(previous===null){previous=z;return;}
      const travel=z-previous;if(Math.abs(travel)>12){reset(z);return;}
      dt=Math.max(0,Math.min(dt,.05));if(!dt)return;
      const speed=Math.abs(travel)/dt;if(speed>.12)travelSign=Math.sign(travel);
      root.position.set(x,0,z);previous=z;
      credit+=speed>.12?Math.min(mobile?12:28,speed*(mobile?.65:1.4))*dt:0;
      smokeCredit=Math.min(2,smokeCredit+((speed>.12||parents||fragments)?dt*(mobile?7:12):0));
      const emissions=Math.floor(credit);credit-=emissions;
      for(let n=0;n<emissions;n++){
        const i=freeCube();if(i<0)break;
        const j=i*3,side=random()<.5?-1:1;
        // Favor the rear carriage: 10% / 15% / 30% / 45% across the four bogies.
        const wheel=random(),bogie=wheel<.1?0:wheel<.25?1:wheel<.55?2:3;
        position[j]=side*(contacts?.halfGauge??.86);position[j+1]=railY+.05;position[j+2]=(contacts?.bogies??bogies)[bogie];
        velocity[j]=side*(.55+random()*.65)*launchSpeed;velocity[j+1]=(.75+random()*.65)*launchSpeed;velocity[j+2]=-travelSign*(3.4+random()*1.8)*launchSpeed;
        duration[i]=life[i]=.36+random()*.14;size[i]=(.13+random()*.065)*.92;stage[i]=0;smoked[i]=0;
        const color=palette[Math.floor(random()*palette.length)];colors[j]=color.r;colors[j+1]=color.g;colors[j+2]=color.b;tumble(i);
      }
      let splitCount=0;
      for(let i=0;i<sparkCapacity;i++){
        if(life[i]<=0)continue;
        const j=i*3;life[i]=Math.max(0,life[i]-dt);
        for(let axis=0;axis<3;axis++){position[j+axis]+=velocity[j+axis]*dt;rotation[j+axis]+=spin[j+axis]*dt;}
        velocity[j+1]-=.85*dt;
        // A cheap rail-bed bounce keeps the longer-lived fragments visible.
        if(position[j+1]<railY+.035){position[j+1]=railY+.035;velocity[j+1]=Math.abs(velocity[j+1])*.2;}
        if(stage[i]===0){if(life[i]<=0){life[i]=-1;pendingSplits[splitCount++]=i;}}
        else if(!smoked[i]&&life[i]<duration[i]*.32)emitSmoke(i);
      }
      for(let request=0;request<splitCount;request++)fracture(pendingSplits[request]);
      parents=fragments=0;let drawn=0;
      for(let i=0;i<sparkCapacity;i++){
        if(life[i]<=0)continue;
        const j=i*3,age=1-life[i]/duration[i];
        const dissolve=stage[i]?T.MathUtils.smoothstep(age,.65,1):0;
        transform.position.fromArray(position,j);transform.rotation.set(rotation[j],rotation[j+1],rotation[j+2]);
        const cubeScale=size[i]*(1-dissolve*.7);
        transform.scale.setScalar(cubeScale);transform.updateMatrix();cubes.setMatrixAt(drawn,transform.matrix);
        haloPosition.setXYZ(drawn,position[j],position[j+1],position[j+2]);haloSize.setX(drawn,cubeScale*4.7);
        drawColor.setXYZ(drawn,colors[j],colors[j+1],colors[j+2]);drawAlpha.setX(drawn,1-dissolve);drawn++;
        if(stage[i])fragments++;else parents++;
      }
      cubes.count=drawn;cubes.visible=drawn>0;halos.visible=drawn>0;haloGeometry.setDrawRange(0,drawn);
      if(drawn){cubes.instanceMatrix.needsUpdate=true;drawColor.needsUpdate=true;drawAlpha.needsUpdate=true;
        haloPosition.needsUpdate=haloSize.needsUpdate=haloColor.needsUpdate=haloAlpha.needsUpdate=true;}
      smokeCount=0;
      for(let i=0;i<smokeCapacity;i++){
        if(smokeLife[i]<=0){smokeAlpha[i]=0;continue;}
        const j=i*3;smokeLife[i]=Math.max(0,smokeLife[i]-dt);
        for(let axis=0;axis<3;axis++)smokePosition[j+axis]+=smokeVelocity[j+axis]*dt;
        smokeSize[i]+=dt*.55;const age=1-smokeLife[i]/smokeDuration[i];
        smokeAlpha[i]=Math.min(1,age/.18)*Math.pow(1-age,1.3)*1.05;
        if(smokeLife[i]>0)smokeCount++;
      }
      smokePoints.visible=smokeCount>0;root.visible=cubes.visible||smokePoints.visible;
      haloMaterial.uniforms.viewportScale.value=smokeMaterial.uniforms.viewportScale.value=viewportHeight*pixelRatio*.95;smokeMaterial.uniforms.clock.value+=dt;
      if(smokePoints.visible){smokeGeometry.attributes.position.needsUpdate=true;smokeGeometry.attributes.alpha.needsUpdate=true;smokeGeometry.attributes.size.needsUpdate=true;}
    },
    dispose(){reset();root.removeFromParent();cubes.dispose();cubeGeometry.dispose();cubeMaterial.dispose();smokeGeometry.dispose();smokeMaterial.dispose();haloGeometry.dispose();haloMaterial.dispose();atlas?.dispose();},
  };
}
