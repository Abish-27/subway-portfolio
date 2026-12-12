import * as THREE from 'three';

// A single temporary screen pass. Once the signal resolves, the target and
// shader are disposed and the normal renderer resumes without this overhead.
export function createStationReveal(renderer){
  const size=renderer.getDrawingBufferSize(new THREE.Vector2());
  const target=new THREE.WebGLRenderTarget(size.x,size.y,{depthBuffer:true});
  target.texture.colorSpace=THREE.LinearSRGBColorSpace;
  const material=new THREE.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{sceneImage:{value:target.texture},resolution:{value:size},progress:{value:0},calm:{value:0}},
    vertexShader:`varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,
    fragmentShader:`
      uniform sampler2D sceneImage;
      uniform vec2 resolution;
      uniform float progress,calm;
      varying vec2 vUv;
      float bayer(vec2 p){
        vec2 a=mod(floor(p),2.0),b=mod(floor(p/2.0),2.0);
        float small=2.0*a.x+3.0*a.y-4.0*a.x*a.y;
        float large=2.0*b.x+3.0*b.y-4.0*b.x*b.y;
        return (4.0*small+large+.5)/16.0;
      }
      void main(){
        if(calm>.5){
          gl_FragColor=texture2D(sceneImage,vUv)*smoothstep(0.0,1.0,progress);
        }else{
          // Pull back from the counter as the blocks contract around it.
          const vec2 focus=vec2(.5,.44);
          vec2 offset=vUv-focus;
          float converge=smoothstep(.15,.97,progress);
          vec2 sceneUV=focus+offset*mix(.7,1.0,converge);
          float block=mix(18.0,1.0,smoothstep(.12,.94,progress));
          vec2 cell=floor((sceneUV-focus)*resolution/block+.5);
          vec2 pixelUV=focus+cell*block/resolution;
          vec3 color=texture2D(sceneImage,pixelUV).rgb;
          float luminance=dot(color,vec3(.2126,.7152,.0722));
          float ink=step(bayer(cell),pow(clamp(luminance*1.9,0.0,1.0),.65));
          vec3 monochrome=mix(vec3(.003),vec3(.8),ink);
          float colorReturn=smoothstep(.2,.84,progress);
          vec3 signal=mix(monochrome,color,colorReturn);
          float scan=1.0-.07*(1.0-colorReturn)*step(.5,fract(gl_FragCoord.y*.5));
          // Clear the outer pixels first so the last coarse blocks sit over the counter.
          float radius=length(offset*resolution)/length(max(focus,1.0-focus)*resolution);
          float pixelRadius=mix(1.18,-.18,smoothstep(.36,.98,progress));
          float clarity=smoothstep(pixelRadius-.18,pixelRadius+.18,radius);
          vec3 image=mix(signal*scan,texture2D(sceneImage,sceneUV).rgb,clarity);
          gl_FragColor=vec4(image*smoothstep(0.0,.09,progress),1.0);
        }
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const geometry=new THREE.PlaneGeometry(2,2);
  const screen=new THREE.Scene();screen.add(new THREE.Mesh(geometry,material));
  const camera=new THREE.Camera();
  return {
    resize(){renderer.getDrawingBufferSize(size);target.setSize(size.x,size.y);},
    render(scene,view,progress,reduced){
      material.uniforms.progress.value=progress;material.uniforms.calm.value=reduced?1:0;
      renderer.setRenderTarget(target);renderer.render(scene,view);
      renderer.setRenderTarget(null);renderer.render(screen,camera);
    },
    dispose(){target.dispose();material.dispose();geometry.dispose();},
  };
}
