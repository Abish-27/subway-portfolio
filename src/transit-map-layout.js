import { selectVisibleStopEntries } from './stations/cities.js';

export const mapWidth = 1440;
export const mapHeight = 1000;
export const mapHub = { x: 700, y: 500, label: 'ABISH CENTRAL' };

// The points and label offsets follow the complete stop order in cities.js.
const routeLayouts = {
  toronto: {
    path: 'M700 500 C675 455 650 415 610 390 S535 330 490 330 H240 Q120 330 120 265 V160 Q120 130 160 130 H600',
    points: [[610,390],[490,330],[365,330],[240,330],[120,265],[120,160],[280,130],[440,130],[600,130]],
    labels: [[0,32],[0,32],[0,32],[0,32],[-22,0],[24,5],[0,-25],[0,-25],[0,-25]],
    heading: [70,65],
  },
  newyork: {
    path: 'M700 500 C665 520 630 540 590 560 S515 590 470 610 L230 690 Q110 725 110 750 V825 Q110 870 160 870 H260',
    points: [[590,560],[470,610],[350,650],[230,690],[110,750],[110,835],[260,870]],
    labels: [[0,-23],[0,-23],[0,-23],[0,-23],[24,2],[24,2],[0,33]],
    heading: [70,510],
  },
  mumbai: {
    path: 'M700 500 V855 Q700 895 660 895 H380',
    points: [[700,610],[700,705],[700,800],[700,895],[540,895],[380,895]],
    labels: [[24,5],[24,5],[24,5],[24,5],[0,33],[0,33]],
    heading: [860,830],
    doubleRail: true,
  },
  singapore: {
    path: 'M700 500 C785 500 820 520 900 520 A220 180 0 1 1 1340 520 A220 180 0 1 1 900 520',
    points: [[900,520],[1120,340],[1276,393],[1340,520],[1120,700]],
    labels: [[0,35],[0,-26],[0,-25],[0,35],[0,35]],
    heading: [1120,235],
    headingAlign: 'center',
    cityLabel: 'SINGAPORE CIRCLE',
  },
};

export const mapRoutes = Object.fromEntries(Object.entries(routeLayouts).map(([id, layout]) => [
  id,
  {
    ...layout,
    points: selectVisibleStopEntries(id, layout.points),
    labels: selectVisibleStopEntries(id, layout.labels),
  },
]));
