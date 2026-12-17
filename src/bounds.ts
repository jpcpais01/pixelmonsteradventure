// Coordinates are anchored at the Willowbrook fountain across save versions.
export const W=2080,H=1296,E=1900,mapWidth=W+E
export const south=2256,mapHeight=H+south
export const limits=[W-100,H-100,E-100,south-100] as const
// Crossing coordinates are shared by collision, map, river mesh and foliage.
export const crossings=[7,399,-868,930]
export const atBridge=(y:number,r:number)=>crossings.some(v=>Math.abs(v-y)<=r)
