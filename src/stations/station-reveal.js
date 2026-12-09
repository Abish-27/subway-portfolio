import * as THREE from 'three';

// A single temporary screen pass. Once the signal resolves, the target and
// shader are disposed and the normal renderer resumes without this overhead.
export function createStationReveal(renderer){
  const size=renderer.getDrawingBufferSize(new THREE.Vector2());
  const target=new THREE.WebGLRenderTarget(size.x,size.y,{depthBuffer:true});
  target.texture.colorSpace=THREE.LinearSRGBColorSpace;
  const material=new THREE.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{sceneImage:{value:target.texture},resolution:{value:size},progress:{value:0},time:{value:0},calm:{value:0}},
    vertexShader:`varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}`,
    fragmentShader:`
      uniform sampler2D sceneImage;
      uniform vec2 resolution;
      uniform float progress,time,calm;
      varying vec2 vUv;
      float hash(float p){return fract(sin(p*127.1+311.7)*43758.5453);}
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
          float resolve=smoothstep(.15,.94,progress);
          float block=mix(13.0,1.0,resolve);
          vec2 cells=resolution/block;
          vec2 uv=(floor(vUv*cells)+.5)/cells;
          float beat=floor(time*9.0);
          float row=floor(vUv.y*19.0);
          float broken=step(.82,hash(row+beat*29.0));
          uv.x+=(hash(row*7.0+beat)-.5)*.045*broken*(1.0-resolve);
          vec3 color=texture2D(sceneImage,clamp(uv,0.0,1.0)).rgb;
          float luminance=dot(color,vec3(.2126,.7152,.0722));
          float ink=step(bayer(floor(vUv*cells)),pow(clamp(luminance*1.9,0.0,1.0),.65));
          vec3 monochrome=mix(vec3(.003),vec3(.8),ink);
          float colorReturn=smoothstep(.38,.98,progress);
          vec3 signal=mix(monochrome,color,colorReturn);
          float scan=1.0-.07*(1.0-colorReturn)*step(.5,fract(gl_FragCoord.y*.5));
          gl_FragColor=vec4(signal*scan*smoothstep(0.0,.09,progress),1.0);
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
    render(scene,view,progress,time,reduced){
      material.uniforms.progress.value=progress;material.uniforms.time.value=time;material.uniforms.calm.value=reduced?1:0;
      renderer.setRenderTarget(target);renderer.render(scene,view);
      renderer.setRenderTarget(null);renderer.render(screen,camera);
    },
    dispose(){target.dispose();material.dispose();geometry.dispose();},
  };
}
