"""Author in metres, Y up. Run with bpy 4.3 from the project root."""
from pathlib import Path
from math import sin,cos,pi,copysign
import bpy, bmesh
import numpy as np
from mathutils import Vector
root=Path.cwd()
bpy.ops.wm.read_factory_settings(use_empty=True)
def build(name,vs,fs,mat,sub=0,bevel=0):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([(x,-z,y) for x,y,z in vs],[],fs)
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    obj.data.materials.append(bpy.data.materials.get(mat) or bpy.data.materials.new(mat))
    for f in mesh.polygons:f.use_smooth=True
    if sub:
        m=obj.modifiers.new('Form','SUBSURF')
        m.levels=sub
        m.render_levels=sub
    if bevel:
        m=obj.modifiers.new('Edge breaks','BEVEL')
        m.width=bevel;m.segments=3;m.harden_normals=True
        m=obj.modifiers.new('Machining','WEIGHTED_NORMAL')
        m.keep_sharp=True
    uv=mesh.uv_layers.new(name='Surface')
    for f in mesh.polygons:
        a=max(range(3),key=lambda i:abs(f.normal[i]))
        for j in f.loop_indices:
            p=mesh.vertices[mesh.loops[j].vertex_index].co
            uv.data[j].uv=(p[(a+1)%3]*4,p[(a+2)%3]*4)
    obj.select_set(False)
    return obj

def loft(name,sections,mat,shape,sub=1,N=32):
    vs=[];faces=[]
    for i,section in enumerate(sections):
        for j in range(N):
            a=2*pi*j/N
            vs.append(shape(section,a))
            q=i*N+j;r=i*N+(j+1)%N
            if i:faces.append((q-N,r-N,r,q))
    faces.extend([tuple(range(N-1,-1,-1)),tuple(range(len(vs)-N,len(vs)))])
    return build(name,vs,faces,mat,sub)

def power(x,p=.52):return copysign(abs(x)**p,x)

def pad(s,a):
    x,y,w,d,r=s
    return (x,y+d*power(cos(a))+r*abs(sin(a))**6,w*power(sin(a)))
loft('Squab',[(-.25,.494,.13,.023,0),(-.225,.49,.201,.066,.021),(-.115,.476,.22,.066,.05),(.045,.485,.233,.065,.055),(.184,.506,.225,.062,.029),(.24,.508,.201,.046,.018),(.244,.497,.184,.022,.01)],'SeatLeather',pad,2)
def back(s,a):
    x,y,w,d,r=s
    return (x+d*power(cos(a))+r*abs(sin(a))**5,y,w*power(sin(a)))
loft("Backrest",[(-.174,.435,.16,.055,.02),(-.172,.52,.198,.074,.064),(-.185,.657,.214,.071,.083),(-.199,.754,.221,.07,.088),(-.222,.84,.228,.067,.064),(-.232,.964,.226,.064,.039),(-.244,1.008,.185,.058,.022),(-.241,1.04,.149,.05,.015),(-.244,1.042,.124,.03,.008)],"SeatLeather",back,2)
loft("Headrest",[(-.223,1.077,.092,.047,0),(-.227,1.088,.13,.068,0),(-.244,1.166,.138,.073,.006),(-.238,1.222,.118,.062,.003),(-.241,1.23,.09,.038,0)],'SeatLeather',back,2)
loft("Insert",[(-.104,.549,.084,.002,.017),(-.098,.613,.131,.014,.023),(-.127,.737,.135,.014,.02),(-.157,.891,.144,.014,.018),(-.174,.987,.13,.012,.006),(-.177,1.016,.082,.003,.004)],"SeatFabric",back,1)
# Forged, twisted split spoke with milled face.
def spoke(s,a):
    r,c,w,z,d=s
    return c+w*power(cos(a),.25),r,z+d*power(sin(a),.26)
loft('Forging',[(.041,-.004,.023,.091,.018),(.063,0,.026,.089,.023),(.093,.01,.017,.095,.02),(.159,.033,.013,.106,.017),(.202,.054,.018,.106,.014),(.215,.055,.022,.095,.022)],'MachinedSteel',spoke,1,16)
loft('Mill',[(.049,0,.009,.108,.003),(.082,.01,.008,.113,.003),(.156,.033,.006,.123,.002),(.206,.056,.011,.12,.003)],'Aluminium',spoke,1,12)
# Multi-piston caliper shell.
loft('Caliper',[(.102,-.068,.013,.005,.024),(.137,-.057,.029,.007,.042),(.152,-.021,.029,.008,.047),(.147,.051,.032,.005,.045),(.125,.082,.029,.006,.041),(.119,.089,.019,.003,.028)],'Brake',back,2)
outline=[(-.022,-.041),(.018,-.046),(.022,.023),(.006,.042),(-.019,.04)]
build('Retainer',[(x+.138,y,.054+z) for z in [0,.006] for x,y in outline],[(0,1,2,3,4),(5,6,7,8,9)]+[(i,(i+1)%5,(i+1)%5+5,i+5) for i in range(5)],'Steel',0,.002)
# CC0 MakeHuman body group. Cut only the head and hands for the articulated uniform.
verts=[];faces=[];group=''
for line in (root/'.qa/source/base.obj').read_text().splitlines():
    p=line.split()
    if not p:continue
    if p[0]=='v':verts.append([float(v) for v in p[1:4]])
    if p[0]=='g':group=p[1]
    if p[0]=='f' and group=='body':faces.append([int(v.split('/')[0])-1 for v in p[1:]])
v=np.array(verts)
def region(name,mask,pts):
    fs=[f for f in faces if all(mask[i] for i in f)]
    indices=sorted(set(sum(fs,[])))
    mapping={n:i for i,n in enumerate(indices)}
    build(name,pts[indices],[[mapping[i] for i in f] for f in fs],'Skin' if name=='Head' else 'Glove',1)
region('Head',v[:,1]>6.17,(v-[0,6.93,.21])*[.103,.103,-.103])
for s in [-1,1]:
    offset=(v-[s*4.31,2.45,1.75])*[.095,.095,-.095]
    direction=Vector((.47*s,-1.14,-1.25)).normalized()
    rot=direction.rotation_difference(Vector((0,-.87,-.5)).normalized())
    region('HandL' if s<0 else 'HandR',(offset@np.array(direction)>-.015)&(v[:,0]*s>3.25),np.array([rot@Vector(p) for p in offset])+[0,.065,.036])
for name,h,r in [('Sleeve2',.335,.063),('Cuff2',.329,.049),('Thigh2',.435,.089),('Shin2',.421,.071)]:
    upper=name in ('Sleeve2','Thigh2')
    def cloth(t,a):
        k=.8+.34*sin((t*.67+(.0 if upper else .18))*pi)+.054*sin(9*t*pi+2*sin(a))+.037*cos(17*pi*t+3*a)
        return (r*k*cos(a),t*h+.004*sin(2*a+11*t),r*k*1.1*sin(a)+.009*sin(t*pi))
    loft(name,[i/26 for i in range(27)],'WorkwearFabric',cloth,1,16)
def coat(s,a):
    y,w,d=s
    wrinkle=.004*sin(47*y+2*cos(a))+.003*cos(9*a+7*y)
    return ((w+wrinkle)*power(cos(a),.82),y+.005*sin(3*a+y*16),(d+wrinkle)*power(sin(a),.85))
loft('Tunic',[(.079,.155,.107),(.13,.188,.125),(.16,.179,.12),(.188,.189,.138),(.2,.179,.122),(.239,.175,.118),(.272,.177,.123),(.316,.19,.129),(.358,.2,.142),(.407,.213,.139),(.435,.216,.134),(.47,.213,.117),(.489,.186,.106),(.511,.101,.084),(.551,.084,.079)],'WorkwearFabric',coat,1)
loft('Hardhat',[(.099,.113,.145),(.104,.122,.157),(.113,.122,.158),(.115,.108,.119),(.134,.11,.121),(.17,.099,.11),(.19,.078,.095),(.206,.05,.065),(.21,.031,.048)],'SafetyHelmet',lambda s,a:(s[1]*cos(a),s[0],s[2]*sin(a)-max(0,s[2]-.122)*.74),2)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'assets-source/blender/modules.blend'),compress=True)
for detail in ['full','lite']:
    if detail=='lite':
        for obj in bpy.context.scene.objects:
            mod=obj.modifiers.new("LOD","DECIMATE")
            mod.ratio=.36
    bpy.ops.export_scene.gltf(filepath=str(root/f".qa/modules-{detail}.glb"),export_format='GLB',export_apply=True,export_yup=True,export_materials='NONE',export_texcoords=True,export_normals=True)
