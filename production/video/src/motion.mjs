export function positionOnPath(points, progress) {
  if (points.length<2 || !Number.isFinite(progress)) {
    throw new Error('A moving packet needs a route and finite progress.');
  }
  const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
  const total=lengths.reduce((a,b)=>a+b,0);
  if (lengths.some(n=>n<=0)) throw new Error('A route must have distinct consecutive points.');
  let distance=Math.min(1,Math.max(0,progress))*total;
  let i=0;
  while(i<lengths.length-1&&distance>lengths[i]) distance-=lengths[i++];
  const [ax,ay]=points[i];
  const [bx,by]=points[i+1];
  const t=Math.min(1,distance/lengths[i]);
  return [ax+(bx-ax)*t,ay+(by-ay)*t];
}
