export function prefersLightRendering({mode,deviceMemory,hardwareConcurrency}={}){
  if(mode==='low')return true;
  if(mode==='high')return false;
  return (deviceMemory>0&&deviceMemory<=4)||(hardwareConcurrency>0&&hardwareConcurrency<=4);
}

export function renderingProfile({mobile=false,lowPower=false}={}){
  // This flag chooses rendering cost only; camera and UI layout still use the
  // viewport. Older desktop machines can use the same bounded phone settings.
  mobile=mobile||lowPower;
  return {mobile,lowPower,textureScale:mobile?.5:1,billboardScale:mobile?.65:1,
    maxPixelRatio:mobile?1.25:1.5,minPixelRatio:mobile?.85:1,
    shadowSize:mobile?512:1024,lightBudget:mobile?6:12,
    stationsAhead:mobile?3:4,cacheSize:mobile?1:2};
}

// Yield between construction chunks so touch/scroll events can be serviced.
export function yieldToBrowser(){
  if(globalThis.scheduler?.yield)return globalThis.scheduler.yield();
  return new Promise(resolve=>setTimeout(resolve,0));
}

export class RouteCache {
  constructor(limit=2){this.limit=limit;this.entries=new Map();}
  get(key){const value=this.entries.get(key);if(value){this.entries.delete(key);this.entries.set(key,value);}return value;}
  put(key,value){this.entries.set(key,value);while(this.entries.size>this.limit){const oldest=this.entries.keys().next().value;this.entries.get(oldest).dispose();this.entries.delete(oldest);}return value;}
  dispose(){for(const value of this.entries.values())value.dispose();this.entries.clear();}
}

export class FrameQuality {
  constructor(profile,deviceRatio=1){this.max=Math.min(deviceRatio,profile.maxPixelRatio);this.min=Math.min(this.max,profile.minPixelRatio);this.ratio=this.max;this.samples=[];this.lastChange=0;}
  sample(milliseconds,now){
    if(milliseconds<=0||milliseconds>250)return false;
    this.samples.push(milliseconds);if(this.samples.length<120)return false;
    const sorted=this.samples.splice(0).sort((a,b)=>a-b),p90=sorted[Math.floor(sorted.length*.9)];
    if(now-this.lastChange<6000)return false;
    const next=p90>25?Math.max(this.min,this.ratio-.15):p90<18?Math.min(this.max,this.ratio+.1):this.ratio;
    if(Math.abs(next-this.ratio)<.01)return false;
    this.ratio=next;this.lastChange=now;return true;
  }
}
