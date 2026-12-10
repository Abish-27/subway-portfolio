const cityDefinitions = {
  newyork: {
    id:'newyork', city:'New York', systemName:'New York Subway', line:'Games', code:'G', color:'#75ad73',
    background:'#090d10', fog:.033, ambient:.5, key:'#ffd4a0', keyIntensity:.78,
    stops:['Flock','Graviton','Lunch Brake',"Hunter’s Hollow",'Trial in Error','Midnight Assassin','Missiles'], local:'DOWNTOWN · GAMES LINE',
    character:'Riveted steel · ceramic mosaics · late-night amber',
  },
  mumbai: {
    id:'mumbai', city:'Mumbai', systemName:'Mumbai Local', line:'Experience', code:'E', color:'#62a8e5',
    background:'#0b1422', fog:.025, ambient:.68, key:'#ffce92', keyIntensity:1,
    stops:['Tides','BACSA','Mindgate Internship','UofT','Volunteering','UWC High School'], local:'अनुभव मार्ग · EXPERIENCE LINE',
    character:'Elevated platforms · blue enamel · monsoon reflections',
  },
  toronto: {
    id:'toronto', city:'Toronto', systemName:'Toronto TTC', line:'Projects & Builds', code:'P', color:'#d2604d',
    background:'#111413', fog:.031, ambient:.65, key:'#ffe2b2', keyIntensity:1,
    stops:['NeuroNorth','SHADE','Banger Generator','Watchtower','Glacier','Timetable Builder','Stock Trader','Ghostnote','SCRAT'], local:'NORTHBOUND · PROJECTS & BUILDS',
    character:'Glazed tile · bold lettering · red platform seating',
  },
  singapore: {
    id:'singapore', city:'Singapore', systemName:'Singapore MRT', line:'Music & Creative', code:'C', color:'#dfa64a',
    background:'#091318', fog:.03, ambient:.6, key:'#ffe5bd', keyIntensity:.75,
    stops:['Silver Linings','Drumming History','Art','Performances','Video Editing'], local:'创意 · CREATIVE CIRCLE',
    character:'Curved metal · glass doors · restrained cyan light',
  },
};

const hiddenStops = {
  toronto: new Set(['Glacier', 'Stock Trader', 'Ghostnote', 'SCRAT']),
  newyork: new Set(['Missiles']),
  singapore: new Set(['Performances']),
};

// Filter arrays aligned with the complete stop order, including the map coordinates.
export function selectVisibleStopEntries(cityId, entries) {
  const hidden = hiddenStops[cityId];
  return hidden ? entries.filter((_, index) => !hidden.has(cityDefinitions[cityId].stops[index])) : entries;
}

export const cities = Object.fromEntries(Object.entries(cityDefinitions).map(([id, city]) => [
  id,
  { ...city, stops: selectVisibleStopEntries(id, city.stops) },
]));
