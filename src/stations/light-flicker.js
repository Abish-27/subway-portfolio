// A visible faulty-tube sputter every 5–7 seconds. Only selected fixtures
// participate, with different phases; other platform lights remain steady.
export function lightFlicker(time,seed=0,depth=.3){
  const period=5.2+seed*.65;
  const phase=(time+seed*1.7)%period;
  const dip=(start,duration)=>{
    const progress=(phase-start)/duration;
    return progress>0&&progress<1?Math.sin(progress*Math.PI)**2:0;
  };
  return 1-depth*Math.max(dip(1,.3),.85*dip(1.6,.42));
}
