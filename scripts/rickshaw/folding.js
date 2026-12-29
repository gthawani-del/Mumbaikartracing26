import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { pose } from "../../src/mechanics.js";

// Positive Z is forward. Dimensions in metres. All joints use absolute poses
// so seeking backwards never accumulates transform errors.
export function buildRig() {
  const root = new T.Group(), joints = [];
  const mat = (color, metalness=.18, roughness=.38) =>
    new T.MeshStandardMaterial({color, metalness, roughness});
  const yellow=mat(0xffaa04), amber=mat(0xf07b03), ink=mat(0x121620),
    tyre=mat(0x0d0e12,0,.94), silver=mat(0x9cabbc,.56), blue=mat(0x053c68),
    red=mat(0xcb2411), visor=mat(0x102d43,.48,.13), white=mat(0xffefae);
  red.emissive.setHex(0x630403);
  const V=(...p)=>new T.Vector3(...p);
  function put(parent, obj, x,y,z) {
    parent.add(obj);obj.position.set(x,y,z);return obj;
  }
  const group=(parent,x=0,y=0,z=0)=>put(parent,new T.Group(),x,y,z);
  const box=(p,m,x,y,z,w,h,d,r=.014)=>put(p,new T.Mesh(
    new RoundedBoxGeometry(w,h,d,2,r),m),x,y,z);
  function oval(p,m,x,y,z,w,h,d) {
    const o=put(p,new T.Mesh(new T.SphereGeometry(1,24,14),m),x,y,z);
    o.scale.set(w,h,d);return o;
  }
  function rod(p,m,r,a,b) {
    const o=put(p,new T.Mesh(new T.CylinderGeometry(r,r,1,16),m),0,0,0);
    function connect(u,v) {
      const dir=v.clone().sub(u);
      o.scale.y=dir.length();o.position.lerpVectors(u,v,.5);
      o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());
    }
    if(a)connect(V(...a),V(...b));
    return connect;
  }
  function wheel(x,z,width) {
    const p=group(root,x,.33,z);
    for(const [r,w,m] of [[.33,width,tyre],[.23,width+.005,silver],[.202,width+.009,ink],[.093,width+.03,yellow]])
      rod(p,m,r,[-w/2,0,0],[w/2,0,0]);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      box(p,silver,0,.14*Math.cos(a),.14*Math.sin(a),width+.014,.125,.018).rotation.x=a;
    }
    return p;
  }
  const plate=box(root,ink,0,.718,-1.083,.43,.158,.038);
  box(plate,white,0,0,-.019,.396,.124,.015);
  joints.push(({open:o,fold:f})=>{
    plate.position.set(0,.718+.025*f,-1.083+.168*o);
  });
  const front=wheel(0,1.02,.16);
  oval(root,ink,0,.55,0,.23,.32,.42);
  oval(root,red,0,.865,.22,.255,.214,.37);
  oval(root,ink,0,.887,-.295,.24,.11,.41);
  box(root,red,0,.88,-.78,.31,.12,.33,.055);
  box(root,white,0,.759,-.9,.21,.095,.024);
  const neck=group(root,0,1.07,.47);
  oval(neck,blue,0,0,.07,.23,.2,.19);
  oval(neck,white,0,0,.213,.14,.086,.054);
  const body=group(root);
  oval(body,blue,0,.255,0,.26,.385,.186);
  oval(body,ink,0,.226,-.122,.201,.28,.102);
  for(let j=0;j<3;j++)box(body,yellow,0,.33-j*.05,-.221,.26,.018,.018);
  oval(body,ink,0,.546,0,.115,.115,.124);
  const helmet=group(body,0,.738,0);
  oval(helmet,yellow,0,0,0,.188,.207,.201);
  oval(helmet,ink,0,0,0,.046,.21,.204);
  oval(helmet,visor,0,0,.088,.19,.1,.164);
  joints.push(({rider:r,steering:h,axle:a})=>{
    front.position.z=1.02-.26*a;
    neck.position.set(0,1.015+.085*h,.62-.19*h);
    body.position.set(0,.99+.065*Math.sin(Math.PI*r),.028-.293*r);
    body.rotation.x=.345*r;helmet.rotation.x=-.26*r;
  });

  for(const s of [-1,1]) {
    // Two tyre halves meet flush at the centre, carried by sliding swing arms.
    const rear=wheel(.51*s,-.82,.109), fork=rod(root,yellow,.039),
      swing=rod(root,silver,.047), piston=rod(root,ink,.062);
    const grip=group(neck);
    rod(grip,ink,.033,[-.115,0,0],[.115,0,0]);
    rod(grip,silver,.014,[0,0,0],[.109*s,.18,.06]);
    oval(grip,ink,.109*s,.18,.06,.093,.056,.036);
    const bar=rod(neck,silver,.025),arm=rod(root,blue,.086),
      sleeve=rod(root,ink,.072),thigh=rod(root,blue,.11),shin=rod(root,ink,.081),
      glove=oval(root,ink,0,0,0,.082,.078,.087),
      boot=oval(root,ink,0,0,0,.093,.079,.172);
    oval(body,yellow,.222*s,.433,0,.102,.101,.115);
    const elbow=oval(root,blue,0,0,0,.094,.095,.094);
    joints.push(({axle:a,steering:h,rider:r})=>{
      rear.position.set(s*(.51-.455*a),.33,-.82+.06*a);
      const hub=rear.position.clone();hub.x+=.055*s;
      swing(V(.125*s,.48,.095),hub);
      piston(V(.117*s,.8,-.53),hub);
      fork(V(.112*s,.33,front.position.z),V(.112*s,neck.position.y,neck.position.z));
      grip.position.set(s*(.21+.165*h),0,-.06*h);
      bar(V(0,0,0),grip.position);
      glove.position.copy(grip.position).add(neck.position);
      elbow.position.set(s*(.3+.082*r),1.17-.045*r,.25-.39*r);
      arm(V(.222*s,.433,0).applyQuaternion(body.quaternion).add(body.position),elbow.position);
      sleeve(elbow.position,glove.position);
      const knee=V(s*(.18+.06*r),.69+.065*r,.39-.25*r);
      boot.position.set(.25*s,.37+.1*r,.388-.54*r);
      thigh(body.position.clone().add(V(.12*s,0,0)),knee);
      shin(knee,boot.position);
    });

    // Rigid overlapping roof leaves telescope rearward on two cantilever
    // arms. Parallel links keep each stack level as it lowers to the tail.
    const rail=group(root);
    for(let i=0;i<8;i++) {
      const slat=box(rail,yellow,0,0,0,.597,.076,.246,.038);
      box(slat,amber,.269*s,-.021,0,.055,.092,.238,.025);
      joints.push(({open:o})=>slat.position.set(-s*.013*i*o,
        .011*Math.cos(i*.82)+i*.023*o,(-.81+i*.213)*(1-o)));
    }
    const main=rod(root,ink,.035),hydraulic=rod(root,silver,.022);
    const window=group(root);
    box(window,ink,0,0,0,.574,.67,.094,.046);
    box(window,yellow,0,0,-.023,.575,.664,.112,.051);
    box(window,visor,-s*.09,.015,-.084,.372,.338,.041,.02);
    const pod=group(root);
    box(pod,ink,0,0,0,.574,.554,.245,.05);
    box(pod,yellow,0,.24,-.107,.568,.049,.066);
    box(pod,red,s*.225,.012,-.13,.063,.174,.026);
    for(let j=0;j<4;j++)box(pod,silver,-.08*s,.06-j*.044,-.123,.218,.011,.012);
    const skirt=group(root),nose=group(root);
    for(let i=0;i<6;i++){
      const plate=box(skirt,i===5?yellow:ink,0,0,0,.112,.263,.348,.03);
      const trim=box(skirt,yellow,0,.091,0,.117,.029,.34);
      joints.push(({dock:d})=>{
        plate.position.set(-s*i*.022*d,0,i*.3*(1-d));
        trim.position.set(plate.position.x,.091,plate.position.z);
      });
    }
    box(nose,yellow,0,0,0,.49,.542,.148,.055);
    box(nose,visor,0,.49,0,.468,.524,.042,.02);
    box(nose,ink,0,.756,0,.49,.042,.06);
    const stay=rod(root,silver,.03), brace=rod(root,ink,.046),
      latch=rod(root,amber,.026),strut=rod(root,silver,.027);
    box(pod,silver,0,-.255,-.12,.56,.03,.048);
    box(pod,red,s*.225,.12,-.127,.063,.045,.023);
    box(pod,amber,s*.225,.176,-.127,.063,.047,.023);
    box(nose,white,0,.02,.089,.208,.12,.044,.022);
    box(nose,ink,0,-.18,.078,.38,.046,.027);
    for(let i=0;i<3;i++)box(nose,amber,s*.24,-.09+i*.06,0,.022,.023,.124);
    joints.push(({open:o,fold:f,dock:d,fairing:q})=>{
      rail.position.set(s*(.286+.12*o-.235*d),1.943+.093*o-1.026*f,-.068-.711*o);
      rail.rotation.z=-s*1.48*d;
      const base=V(s*(.51-.32*d),.834,-.82);
      const top=rail.position.clone().add(V(.22*s,0,0).applyQuaternion(rail.quaternion));
      main(base,top);hydraulic(base.clone().add(V(0,-.05,.255)),top);
      window.position.set(s*(.287+.31*o-.32*d),1.578-.704*f,-.938+.32*d);
      window.rotation.y=s*1.57*o;window.rotation.x=-1.48*f;
      pod.position.set(s*(.287+.255*o-.33*d),.951-.206*d,-.935+.35*d);
      pod.rotation.y=s*1.57*o;pod.rotation.z=s*1.38*d;
      skirt.position.set(s*(.506-.27*d),.601+.115*d,-.79+.31*d);
      nose.position.set(s*(.244+.28*o-.318*q),1.043-.34*q,.784-.368*q);
      nose.rotation.order="ZXY";
      nose.rotation.y=-s*1.54*o;nose.rotation.x=-1.47*q;
      brace(V(.155*s,.691,-.537),pod.position);
      latch(pod.position,window.position);
      strut(pod.position,skirt.position);
      stay(V(.15*s,.588,.24),nose.position);
    });
  }
  return {root, frame(t) {const state=pose(t);for(const apply of joints)apply(state);}};
}
