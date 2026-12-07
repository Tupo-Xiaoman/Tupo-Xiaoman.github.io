// Unit quaternions keep repeated full turns stable, without pole limits or Euler locks.
const unit = v => { const n=Math.hypot(...v)||1; return v.map(x=>x/n); };
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot = (a,b) => a.reduce((s,x,i)=>s+x*b[i],0);
const mul = (a,b) => unit([
  a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],
  a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],
  a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],
  a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]
]);
const axisAngle = (axis,angle) => [...unit(axis).map(x=>x*Math.sin(angle/2)),Math.cos(angle/2)];
const initial = mul(axisAngle([0,0,1],-.31),mul(axisAngle([1,0,0],-.26),axisAngle([0,1,0],-.14)));
function facing(p){
  const a=unit(p),b=[0,0,1],d=dot(a,b);
  return d<-.999999?axisAngle([0,1,0],Math.PI):unit([...cross(a,b),1+d]);
}
function mix(a,b,t){
  let d=dot(a,b);if(d<0){b=b.map(x=>-x);d=-d}
  if(d>.9995)return unit(a.map((x,i)=>x+(b[i]-x)*t));
  const angle=Math.acos(Math.min(1,d)),s=Math.sin(angle);
  return a.map((x,i)=>(x*Math.sin((1-t)*angle)+b[i]*Math.sin(t*angle))/s);
}
export function createOrbit(){
  let q=[...initial],velocity=[0,0,0],target=null,direction=1;
  return {
    apply([x,y,z]){
      // Avoid temporary vectors and map callbacks for every projected point on every frame.
      const [qx,qy,qz,qw]=q;
      const tx=2*(qy*z-qz*y),ty=2*(qz*x-qx*z),tz=2*(qx*y-qy*x);
      return [x+qw*tx+qy*tz-qz*ty,y+qw*ty+qz*tx-qx*tz,z+qw*tz+qx*ty-qy*tx];
    },
    drag(dx,dy,seconds){
      const delta=[-dy,dx,0],angle=Math.hypot(...delta);if(!angle)return;
      target=null;q=mul(axisAngle(delta,angle),q);
      const speed=Math.min(4.2,angle/Math.max(.008,seconds));
      const next=unit(delta).map(x=>x*speed);
      velocity=velocity.map((x,i)=>x*.2+next[i]*.8);
      if(Math.abs(velocity[1])>.05)direction=Math.sign(velocity[1]);
    },
    stop(){velocity=[0,0,0]},
    clear(){target=null;velocity=[0,0,0]},
    reset(){q=[...initial];target=null;velocity=[0,0,0];direction=1},
    focus(p,instant=false){target=facing(p);velocity=[0,0,0];if(instant)q=[...target]},
    step(dt,spin,reduced){
      if(reduced){velocity=[0,0,0];if(target)q=[...target];return {changed:false,coasting:false}}
      if(target){if(1-Math.abs(dot(q,target))<1e-8){q=[...target];return {changed:false,coasting:false}}q=mix(q,target,1-Math.exp(-dt*10));return {changed:true,coasting:false}}
      if(!spin)return {changed:false,coasting:false};
      const auto=[0,direction*Math.PI/36,0],decay=Math.exp(-dt*2.4);
      velocity=velocity.map((x,i)=>auto[i]+(x-auto[i])*decay);
      const speed=Math.hypot(...velocity);if(speed>1e-8)q=mul(axisAngle(velocity,speed*dt),q);
      return {changed:true,coasting:Math.hypot(...velocity.map((x,i)=>x-auto[i]))>.08};
    }
  };
}
