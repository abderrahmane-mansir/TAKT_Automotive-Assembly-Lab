import * as T from "three";
import { pattern } from "./assets";
import { pbr } from "./surfaces";
import { bake, box, cyl, group, ink, mesh, sides, tube, V, type Part } from "./parts";

// Landmarks in the MakeHuman mesh's local frame. The asset origin sits
// behind the ears, so pitch and yaw belong on a separate skull-base pivot.
export function crewHead(body: Part, skin: number, helmet: number) {
  const joint = group(body,0,.614,-.009);
  joint.name = "Neck joint";
  const head = group(joint,0,.041,.041);
  head.name = "Head";
  const geometry = pattern("Head").clone();
  const pos = geometry.attributes.position;
  const colors = new Float32Array(3*pos.count);
  const base = new T.Color(skin), lip = base.clone().multiply(new T.Color(0xd7b1a9)),
    hair = new T.Color(0x382524), shade = new T.Color();
  for(let i=0;i<pos.count;i++){
    const x = Math.abs(pos.getX(i)), y=pos.getY(i), z=pos.getZ(i);
    // Blend the cut edge of the nape inside the tapered collar neck.
    const nape=(1-T.MathUtils.smoothstep(y,-.077,-.02))*T.MathUtils.smoothstep(z,-.076,-.025);
    pos.setXYZ(i,pos.getX(i)*(1-.25*nape),y,T.MathUtils.lerp(z,-.022,nape));
    shade.copy(base);
    if(z<-.106){
      const mouth = (x/.024)**2 + ((y+.032)/.012)**2;
      shade.lerp(lip,1-T.MathUtils.smoothstep(mouth,.52,1.25));
      const socket = ((x-.032)/.024)**2 + ((y-.037)/.017)**2;
      shade.multiplyScalar(1-.23*Math.max(0,1-socket));
      if(y<.003 && y>-.009 && x<.015 && z<-.138)shade.multiplyScalar(.76);
    }
    if(x<.078 && z>-.089){
      const hairline = .052-.071*T.MathUtils.smoothstep(z,-.045,.028);
      shade.lerp(hair,T.MathUtils.smoothstep(y,hairline-.006,hairline+.002));
    }
    shade.toArray(colors,i*3);
  }
  geometry.computeVertexNormals();
  geometry.setAttribute("color",new T.BufferAttribute(colors,3));
  mesh(head,geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.79,side:T.DoubleSide}));
  const ball=new T.SphereGeometry(1,24,16);
  const oval=(c:number,x:number,y:number,z:number,w:number,h:number,d:number)=>{
    const m=mesh(head,ball,c,x,y,z);
    m.scale.set(w,h,d);
    return m;
  };
  const polymer = pbr("SafetyHelmet",helmet);
  const shell=mesh(head,pattern("Hardhat"),polymer,0,-.01,-.035);
  shell.scale.set(.94,.96,.96);
  cyl(head,ink,0,.084,-.035,.091,.015,"y",48).scale.z=1.23;
  cyl(head,polymer,0,.187,-.035,.042,.011,"y",36).scale.z=1.38;
  const lens = new T.MeshPhysicalMaterial({color:0x71c4e4,roughness:.18,clearcoat:.42,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide});
  for (const s of sides) {
    const x=s*.032;
    oval(0xede9da,x,.036,-.1068,.016,.0148,.0156);
    oval(0x503023,x,.036,-.121,.006,.006,.002);
    oval(0x151414,x,.036,-.1226,.0033,.0035,.001);
    oval(0xffffff,x-.0014,.038,-.1236,.00095,.00095,.0005);
    tube(head,0x39231e,.0028,[[s*.015,.051,-.13],[s*.032,.055,-.126],[s*.046,.055,-.12],[s*.056,.051,-.111]]);
    // A bent, rimmed polycarbonate lens with a clear opening over each eye.
    const lensPoint=(i:number)=>{
      const a=2*Math.PI*i/48;
      const u=Math.cos(a),v=Math.sin(a);
      const wide=.042+.0335*Math.sign(u)*Math.abs(u)**.57;
      return V(s*wide,.036+.022*Math.sign(v)*Math.abs(v)**.58+.037*(wide-.04),-.147+6.1*wide*wide);
    };
    const rim=Array.from({length:48},(_,i)=>lensPoint(i));
    const points=[V(s*.043,.036,-.1382),...rim], faces:number[]=[];
    for(let i=0;i<48;i++)faces.push(0,i+1,1+(i+1)%48);
    const screen=new T.BufferGeometry().setFromPoints(points);screen.setIndex(faces);screen.computeVertexNormals();
    mesh(head,screen,lens);
    mesh(head,new T.TubeGeometry(new T.CatmullRomCurve3(rim,true),48,.0022,8,true),ink);
    tube(head,ink,.004,[[s*.075,.042,-.113],[s*.081,.044,-.099],[s*.081,.047,-.05],[s*.08,.048,-.027],[s*.077,.038,-.007]]);
    box(head,0x34718b,s*.084,.045,-.089,.004,.005,.024,.002);
    // Low-profile hearing protection leaves the external ear visible.
    oval(0xe98a21,s*.082,.018,-.032,.0055,.0058,.005);
    cyl(head,0x3e464e,s*.087,.018,-.032,.003,.006,"x");
    box(head,ink,s*.092,.082,-.027,.014,.018,.046,.004);
    box(head,polymer,s*.096,.087,-.027,.015,.018,.036,.004);
    tube(head,helmet,.004,[[s*.027,.169,-.115],[s*.027,.185,-.091],[s*.027,.19,-.044],[s*.027,.187,.016],[s*.027,.173,.046]]);
  }
  tube(head,ink,.0035,[[-.013,.046,-.147],[0,.049,-.149],[.013,.046,-.147]]);
  box(head,ink,0,.074,.061,.084,.02,.025,.007);
  cyl(head,0x3c4148,0,.073,.077,.013,.009,"z");
  bake(head);
  return joint;
}
