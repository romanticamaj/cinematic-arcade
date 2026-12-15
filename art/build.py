"""Build the editable Blender collection and Y-up web meshes. Run with bpy 4.3."""
from pathlib import Path
from math import sin,cos,pi
import bpy
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene

def material(name,rgb,metal=.75,rough=.28,emission=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    node=m.node_tree.nodes.get("Principled BSDF")
    for key,value in {"Base Color":(*rgb,1),"Metallic":metal,"Roughness":rough,
                      "Emission Color":(*rgb,1),"Emission Strength":emission}.items():
        node.inputs[key].default_value=value
    m.diffuse_color=(*rgb,1)
    return m

ivory=material("Ceramic",(.72,.81,.89),.53,.24)
coal=material("Carbon",(.012,.018,.028),.42,.37)
steel=material("Titanium",(.18,.23,.29))
gold=material("Brass",(.83,.37,.07),.83,.22)
glass=material("Obsidian",(.008,.055,.095),.69,.11)
ion=material("Plasma",(.015,.88,1),.12,.25,4)
sun=material("Amber",(1,.29,.015),.15,.26,5)

def model(name,x):
    global group
    group=bpy.data.objects.new(name,None)
    scene.collection.objects.link(group)
    group.location.x=x

def part(label,m,vertices,faces,bevel=.005):
    data=bpy.data.meshes.new(label)
    data.from_pydata(vertices,[],faces)
    data.update()
    obj=bpy.data.objects.new(label,data)
    scene.collection.objects.link(obj)
    obj.parent=group
    data.materials.append(m)
    if bevel:
        mod=obj.modifiers.new("Machined edges","BEVEL")
        mod.width=bevel
        mod.segments=2
        mod.harden_normals=True
        obj.modifiers.new("Panel normals","WEIGHTED_NORMAL")
    return obj

# Cross sections are (longitudinal position, half width, height centre, half height).
def loft(label,m,sections,x=0,bevel=.008):
    verts=[]
    for y,w,z,h in sections:
        verts.extend((x+w*a,y,z+h*b) for a,b in
            [(-.65,1),(.65,1),(1,.46),(.95,-.57),(.58,-1),(-.58,-1),(-.95,-.57),(-1,.46)])
    n=len(verts)
    faces=[tuple(reversed(range(8))),tuple(range(n-8,n))]
    for k in range(0,n-8,8):
        for i in range(8):
            a=k+i;b=k+(i+1)%8
            faces.append((a,b,b+8,a+8))
    return part(label,m,verts,faces,bevel)

def plate(m,x,y,z,w,d,h,b=.005):
    return loft(m.name,m,[(y-d/2,w/2,z,h/2),(y+d/2,w/2,z,h/2)],x,b)

def lathe(m,x,y,z,profile,axis='Z',steps=32):
    vertices=[]
    for r,t in profile:
        for i in range(steps):
            a=2*pi*i/steps
            u,v=r*cos(a),r*sin(a)
            vertices.append((x+u,y+v,z+t) if axis=='Z' else (x+u,y-t,z+v))
    faces=[]
    for j in range(len(profile)):
        for i in range(steps):
            a=j*steps+i;b=j*steps+(i+1)%steps
            faces.append((a,b,(b+steps)%len(vertices),(a+steps)%len(vertices)))
    return part(m.name,m,vertices,faces,0)

def band(m,x,y,z,r,w,d,axis='Z'):
    lathe(m,x,y,z,[(r,-d/2),(r,d/2),(r-w,d/2),(r-w,-d/2)],axis)

model('Kestrel',-2)
loft('Spine',coal,[(-.34,.095,0,.062),(-.14,.18,0,.104),(.16,.165,0,.086),(.35,.074,0,.05)])
loft('Cowling',ivory,[(-.29,.105,.052,.037),(-.04,.14,.105,.049),(.25,.104,.064,.044),(.32,.052,.024,.022)])
loft('Optics',glass,[(-.35,.064,.005,.052),(-.28,.107,.009,.064),(-.23,.08,0,.034)])
band(ion,0,-.35,0,.043,.011,.021,'Y')
for s in [-1,1]:
    plate(gold,s*.097,-.06,.148,.018,.13,.012)
    for j in range(6):
        plate(coal,s*.045,-.18+.026*j,.126+.009*j,.063,.012,.013,.002)
    for y in [-.206,.206]:
        x=.272*s
        plate(steel,x*.59,y*.82,0,.21,.083,.06).rotation_euler.z=s*y*1.7
        lathe(coal,x,y,0,[(.148,-.041),(.158,.024),(.14,.058),(.114,.046),(.119,-.048)])
        band(ivory,x,y,.053,.145,.022,.018)
        band(ion,x,y,.061,.124,.01,.014)
        band(gold,x,y,.024,.036,.034,.047)
        for j in range(10):
            a=pi*j/5
            blade=plate(steel,x+.077*cos(a),y+.077*sin(a),.009,.092,.02,.009,.001)
            blade.rotation_euler.z=a+.24

model('Solstice',0)
loft('Monocoque',ivory,[(-.82,.24,.26,.094),(-.4,.42,.28,.14),(.28,.31,.31,.146),(1.39,.032,.225,.021)])
loft('Canopy',glass,[(-.49,.123,.36,.055),(-.13,.244,.422,.16),(.32,.17,.411,.135),(.98,.026,.31,.026)])
for s in [-1,1]:
    x=s*.54
    loft('Nacelle',coal,[(-1.02,.154,.28,.154),(-.43,.21,.28,.17),(.45,.099,.3,.08),(.79,.021,.29,.02)],x)
    loft('Fairing',ivory,[(-.84,.145,.37,.066),(-.28,.196,.39,.102),(.74,.033,.31,.047)],x)
    loft('Spar',steel,[(-.72,.22,.245,.06),(.06,.265,.25,.046),(.62,.084,.237,.03)],s*.346)
    plate(gold,x,-.385,.49,.042,.46,.018)
    for j in range(5):
        plate(coal,x,-.76+.051*j,.449+j*.006,.15,.024,.015,.002)
    for r,t,m in [(.172,.95,steel),(.15,1.025,gold),(.124,1.054,sun),(.093,1.042,coal),(.065,1.06,ion)]:
        band(m,x,-t,.28,r,.028,.061,'Y')
    fin=loft('Stabilizer',ivory,[(-.94,.024,.58,.23),(-.47,.025,.45,.13),(-.12,.023,.39,.023)],s*.68)
    for j in range(3):
        plate(gold,s*.68,-.85+j*.068,.65-j*.04,.055,.027,.095)
    plate(ion,s*.314,-.715,.343,.026,.27,.019)
for j in range(6):
    plate(steel,0,-.78+j*.05,.384,.317,.029,.028)

model('Sentinel',2)
loft('Thorax',coal,[(-.193,.185,.375,.13),(-.04,.291,.354,.222),(.167,.214,.34,.192)])
for j in range(6):
    plate(steel if j%2 else coal,0,0,.015+j*.047,.33+j*.021,.28,.057,.008)
plate(coal,0,0,.59,.194,.18,.174)
loft('Faceplate',coal,[(-.208,.076,.716,.084),(-.135,.145,.73,.137),(.124,.136,.728,.144)])
loft('Crown',ivory,[(-.206,.094,.795,.024),(-.089,.153,.844,.077),(.101,.144,.785,.116),(.169,.084,.736,.07)])
plate(ion,0,-.212,.748,.183,.014,.019,.003)
plate(steel,0,-.186,.651,.127,.075,.074)
for j in range(-2,3):
    plate(coal,j*.019,-.226,.652,.011,.009,.05,.001)
for s in [-1,1]:
    plate(ivory,s*.144,0,.714,.052,.213,.133,.011)
    plate(gold,s*.172,.023,.72,.025,.117,.064)
    plate(ion,s*.187,.023,.72,.012,.072,.016)
    plate(ivory,s*.139,-.167,.434,.269,.135,.19,.018).rotation_euler.y=-s*.27
    for j in range(4):
        plate(steel,s*.135,.165,.3+j*.061,.161,.077,.041)
        plate(coal,s*.154,-.237,.41+j*.022,.097,.01,.011,.001)
    plate(ion,s*.14,-.241,.496,.158,.022,.015,.003)
    plate(ivory,s*.207,-.086,.274,.104,.198,.116).rotation_euler.y=s*.28
band(gold,0,-.239,.381,.077,.025,.041,'Y')
band(ion,0,-.259,.381,.05,.046,.02,'Y')

model('Gauntlet',3)
plate(coal,0,0,0,.222,.221,.202,.02)
for j in range(4):
    plate(ivory,-.09+j*.06,-.068,.029,.058,.17,.135,.012)
    plate(steel,-.09+j*.06,-.127,-.052,.055,.063,.07)
plate(gold,0,.059,.097,.19,.064,.028)
plate(ion,0,.027,.106,.142,.014,.013)

bpy.ops.wm.save_as_mainfile(filepath=str(root/'art'/'Arcade.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'games'/'arcade.glb'),export_format='GLB',export_apply=True,export_yup=True)
