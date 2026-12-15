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
    center=sum((Vector(v) for v in vertices),Vector())/len(vertices)
    data.from_pydata([Vector(v)-center for v in vertices],[],faces)
    data.update()
    obj=bpy.data.objects.new(label,data)
    scene.collection.objects.link(obj)
    obj.parent=group
    obj.location=center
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

orange=material("Persimmon",(.98,.127,.008),.38,.29)
silk=material("Vermilion",(.69,.008,.03),.23,.4)
ruby=material("Warning",(1,.012,.002),.14,.24,5)
ox=material("Oxblood",(.45,.017,.012),.62,.31)
blue=material("Ultramarine",(.008,.045,.53),.58,.24)
indigo=material("Midnight",(.016,.009,.104),.52,.29)
orchid=material("Orchid",(.59,.012,.29),.52,.27)
iris=material("Iris",(.19,.013,.55),.55,.21)
teal=material("Opal",(.004,.41,.44),.45,.2,1)
bronze=material("Honey",(.98,.52,.105),.66,.22)
sides=(-1,1)

def sweep(m,path,axis=(1,0,0),n=10,smooth=True):
    """Variable-section tubes. Each station is x,y,z,half-width,half-depth."""
    points=[Vector(p[:3]) for p in path]
    vertices=[]
    faces=[]
    for i,(_,_,_,w,h) in enumerate(path):
        tangent=(points[min(len(points)-1,i+1)]-points[max(0,i-1)]).normalized()
        v=tangent.cross(Vector(axis)).normalized()
        u=v.cross(tangent).normalized()
        for j in range(n):
            a=2*pi*j/n
            vertices.append(points[i]+u*cos(a)*w+v*sin(a)*h)
        if i:
            for j in range(n):
                a=(i-1)*n+j;b=(i-1)*n+(j+1)%n
                faces.append((a,b,b+n,a+n))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(vertices)-n,len(vertices)))])
    o=part(m.name,m,vertices,faces,0)
    if smooth:
        for f in o.data.polygons:f.use_smooth=True
    return o

def gem(m,x,y,z,w,d,h,n=16):
    return sweep(m,[(x,y,z-h*cos(i*pi/10),w*max(.001,sin(i*pi/10)),d*max(.001,sin(i*pi/10))) for i in range(11)],n=n)

def line(m,path,r):
    t=(Vector(path[-1])-Vector(path[0])).normalized()
    sweep(m,[(*p,r,r) for p in path],(0,1,0) if abs(t.y)<.8 else (1,0,0),6)

def feather(m,base,tip,width,arch,axis=(1,0,0),edge=False):
    a=Vector(base);b=Vector(tip)
    def shape(t):return a.lerp(b,t)+Vector(arch)*sin(pi*t)
    def path(k,dz):
        return [(*(shape(t)+Vector((0,0,dz))),w*width*k,w*width*.24*k) for t,w in
                [(0,.22),(.19,.75),(.41,1),(.63,.81),(.86,.42),(1,.012)]]
    if edge:sweep(bronze,[(x,y,z,w,h*.52) for x,y,z,w,h in path(1.085,-.002)],axis,8,False)
    sweep(m,path(1,0),axis,8,False)

def fan(x,y,m,light):
    lathe(m,x,y,0,[(.107,-.036),(.12,.019),(.106,.044),(.085,.034),(.09,-.036)])
    band(steel,x,y,.039,.107,.01,.011)
    band(light,x,y,.04,.092,.006,.012)
    band(coal,x,y,.012,.035,.034,.034)
    band(light,x,y,.031,.023,.007,.009)
    for j in range(8):
        a=pi*j/4
        blade=plate(steel,x+.058*cos(a),y+.058*sin(a),.006,.067,.016,.008,.001)
        blade.rotation_euler.z=a+.29

model('Mica',-3)
gem(orange,0,0,.045,.261,.221,.216,36)
gem(coal,0,-.113,.035,.248,.166,.169,32)
gem(glass,0,-.132,.035,.239,.162,.158,36)
band(gold,0,0,-.17,.052,.021,.068)
gem(bronze,0,0,-.23,.066,.066,.061)
band(gold,0,0,-.242,.072,.012,.012)
plate(coal,0,-.06,-.26,.012,.013,.037)
for s in sides:
    for y in (-.136,.155):
        plate(coal,.27*s,y,0,.23,.045,.041)
        fan(s*.355,y,orange,ion)
    # Curved display smiles sit just above the convex glass.
    line(ion,[(s*(.101+.052*cos(i*pi/12)),-.298+.044*(1+cos(i*pi/12))*.5,.021+.055*sin(i*pi/12)) for i in range(13)],.011)
    for i in range(3):
        feather(ivory,(s*.143,-.232,-.058),(s*(.387-.04*i),-.218,.057-.072*i),.032,(0,-.022,-.011),(0,0,1))
    gem(gold,s*.172,-.246,-.054,.023,.014,.023)
    for i in range(3):
        plate(steel,s*.174,.136,.136-i*.043,.075,.028,.019).rotation_euler.y=s*.62
    for j in range(3):
        gem(bronze,s*(.024+.032*j),-.132,.216-.006*j,.007,.009,.007,8)
    # Ear planes angle out from the temple to clear the fans.
    sweep(orange,[(s*.123,0,.16,.115,.082),(s*.175,0,.285,.12,.072),(s*.246,0,.419,.061,.045),(s*.305,0,.529,.005,.005)],n=8,smooth=False)
    sweep(coal,[(s*.133,-.078,.206,.069,.016),(s*.18,-.073,.292,.078,.019),(s*.273,-.03,.46,.004,.007)],n=6)
    for j in range(3):
        line(ion,[(s*(.13+.031*j),-.096+.012*j,.232+.053*j),(s*(.202+.019*j),-.096+.012*j,.273+.049*j)],.008)
    for j in range(4):
        gem(gold,s*(.246+.014*j),-.04,.212+.046*j,.01,.01,.01,8)
    model("MicaLeft" if s<0 else "MicaRight",-3)
    feather(silk,(s*.06,.132,-.017),(s*.235,.675,-.15),.06,(s*.073,0,.036))
    line(bronze,[(s*.07,.14,.001),(s*.156,.29,.004),(s*.213,.415,-.03),(s*.241,.55,-.089)],.005)
    group=bpy.data.objects["Mica"]
for j in range(6):
    plate(coal,0,.216,.119-j*.033,.095,.028,.019)
    plate(ion,0,.233,.119-j*.033,.043,.006,.007)

model('Vex',-1.8)
loft('Mandible',coal,[(-.303,.034,-.092,.036),(-.195,.158,.043,.155),(.068,.192,.058,.137),(.24,.073,.01,.061)])
for i in range(6):
    r=.127-i*.019
    gem(coal,0,.145+i*.064,.044-i*.042,r,.092,r)
    band(ruby,0,.166+i*.064,.056-i*.042,r,.014,.018,'Y')
gem(ruby,0,-.261,.016,.077,.039,.077)
band(gold,0,-.282,.016,.084,.016,.026,'Y')
band(coal,0,-.299,.016,.057,.026,.014,'Y')
for j in range(8):
    a=j*pi/4
    gem(steel,.099*cos(a),-.244,.016+.099*sin(a),.013,.015,.013,8)
for s in sides:
    for y in (-.09,.17):
        plate(steel,s*.226,y,0,.25,.04,.031)
        fan(s*.34,y,coal,ruby)
    for i in range(3):
        feather(steel if not i else coal,(s*.099,0,.111),(s*(.545-.075*i),.442,.362-.073*i),.079,(0,0,.077),(0,0,1))
    for j in range(4):
        feather(steel if j%2 else coal,(s*.043,-.238,.126-j*.038),(s*.206,.074,.181-j*.038),.046,(s*.044,-.043,.011),(0,0,1))
        gem(gold,s*.174,-.12,.145-j*.038,.011,.011,.011,8)
    for j in range(2):
        sweep(coal,[(s*.093,-.103+j*.183,-.015,.036,.035),(s*.217,-.152+j*.172,-.096,.023,.025),(s*.202,-.165+j*.171,-.174,.002,.002)])
    feather(steel,(s*.058,-.223,.131),(s*.089,.182,.224),.07,(0,0,.057))
    line(ruby,[(s*.062,-.235,.053),(s*.167,-.19,.107)],.012)
    sweep(gold,[(s*.078,-.17,.134,.038,.038),(s*.196,-.133,.241,.023,.025),(s*.182,-.112,.347,.001,.001)],n=8)
    feather(coal,(s*.107,-.18,-.055),(s*.086,-.314,-.183),.033,(s*.021,0,0))

model('Lyra',0)
loft('Keel',gold,[(-1.04,.026,.23,.015),(-.45,.247,.31,.11),(.36,.243,.354,.153),(1.245,.012,.246,.012)])
gem(iris,0,.076,.389,.242,.674,.189,28)
gem(glass,0,.091,.438,.217,.58,.186,28)
for s in sides:
    x=s*.328
    loft('Thruster',indigo,[(-.895,.128,.308,.117),(-.126,.174,.352,.172),(.693,.017,.312,.022)],x)
    for r,t,m in [(.153,.776,gold),(.139,.862,steel),(.12,.908,bronze),(.103,.939,teal),(.078,.95,ion)]:
        band(m,x,-t,.308,r,.039,.052,'Y')
    for j in range(10):
        a=pi*j/5
        plate(gold,x+.131*cos(a),-.857,.308+.131*sin(a),.023,.117,.022)
    feather(orchid,(s*.025,.93,.339),(s*.47,-.653,.402),.144,(s*.109,0,.109),edge=True)
    model('LyraPort' if s<0 else 'LyraStarboard',0)
    for j in range(9):
        t=j/8
        feather([iris,orchid,indigo][j%3],(s*.17,.566-t*.673,.364),(s*(1.50-.99*t),-.375-1.04*t,.58-.35*t),.156,(s*.098,0,.142-.142*t),edge=True)
    for j in range(4):
        x=s*(1.11-.172*j);y=-.079-j*.158;z=.637-.051*j
        feather(iris,(s*.24,.506-.15*j,.47),(x+s*.185,y-.198,z-.026),.143,(0,0,.12),edge=True)
        # Attach the ocellus to the crest of its feather, including the arch.
        t=.76
        x=s*(.24*(1-t)+(abs(x)+.185)*t)
        y=(.506-.15*j)*(1-t)+(y-.198)*t
        z=.47*(1-t)+(z-.026)*t+.12*sin(pi*t)+.024
        for r,m,h in [(.117,bronze,0),(.103,teal,.011),(.064,ion,.022),(.043,indigo,.032)]:
            gem(m,x,y,z+h,r*.68,r*1.24,.024).rotation_euler.z=s*.73
    feather(orchid,(s*.491,-.623,.391),(s*.558,-1.807,.226),.075,(s*.194,0,.044),edge=True)
    group=bpy.data.objects['Lyra']
model('LyraCrown',0)
band(bronze,0,0,.825,.264,.024,.032)
band(ion,0,0,.804,.252,.009,.012)
for j in range(10):
    a=j*pi/5
    x=.25*cos(a);y=.25*sin(a)
    sweep(gold,[(x,y,.83,.039,.04),(x,y,.94 if j%2 else .9,.002,.002)],n=6)
    gem(ion,x,y,.856,.014,.014,.02,8)

for bull,name,x in [(False,'Tide',2),(True,'Kiln',3.6)]:
    armor=ox if bull else ivory
    trim=coal if bull else blue
    light=ruby if bull else ion
    model(name,x)
    loft('Sternum',coal,[(-.205,.179,.37,.125),(-.05,.293,.347,.233),(.172,.227,.346,.18)])
    for j in range(6):
        plate(steel if j%2 else coal,0,0,.013+j*.046,.33+j*.021,.28,.061,.008)
    plate(coal,0,0,.586,.192,.18,.181)
    for s in sides:
        for j in range(3):
            plate(armor,s*(.108+.01*j),-.128,.132+j*.096,.184+.046*j,.134,.095,.013).rotation_euler.y=-s*.37
            plate(gold,s*(.102+.011*j),-.197,.161+j*.096,.142+.039*j,.012,.014).rotation_euler.y=-s*.37
        plate(armor,s*.152,-.136,.419,.291,.188,.195,.024).rotation_euler.y=-s*.28
        feather(trim,(s*.013,-.247,.34),(s*.316,-.162,.517),.062,(0,-.049,.02),(0,0,1),True)
        for j in range(4):
            plate(steel,s*.15,.163,.286+j*.062,.16,.06,.038)
            gem(bronze,s*(.085+j*.039),-.231,.463+j*.012,.013,.014,.013,8)
        for j in range(3):
            feather(armor if j%2==0 else trim,(s*.135,-.09,.093),(s*(.281+.028*j),-.138+.127*j,-.183),.092,(0,0,.025),(0,1,0),True)
        feather(trim,(s*.092,.121,.082),(s*.245,.366,-.375),.101,(0,.077,0),edge=True)
    band(gold,0,-.235,.387,.062,.018,.04,'Y')
    gem(light,0,-.25,.387,.037,.025,.037)
    gem(coal,0,0,.741,.162,.175,.181,24)
    if bull:
        loft('Muzzle',ox,[(-.283,.09,.684,.065),(-.165,.154,.717,.109),(.107,.19,.781,.127)])
        plate(ox,0,-.034,.869,.256,.302,.113,.014)
        plate(coal,0,-.262,.717,.155,.062,.059)
        band(bronze,0,-.298,.666,.05,.012,.016,'Y')
        for s in sides:
            # Wide forward hooks keep the horn profile legible in side view.
            horn=[(s*.135,0,.826,.105,.089),(s*.246,-.01,.82,.089,.08),
                  (s*.335,-.066,.848,.07,.066),(s*.39,-.133,.922,.054,.05),
                  (s*.396,-.218,1.028,.031,.03),(s*.344,-.294,1.124,.001,.001)]
            sweep(bronze,horn,(0,1,0),14,False)
            for j in range(3):
                gem(gold,s*(.151+.044*j),-.012*j,.819,.035,.102-j*.007,.098-j*.006)
            plate(ox,s*.097,-.185,.853,.202,.105,.063).rotation_euler.y=-s*.354
            line(ruby,[(s*.037,-.233,.765),(s*.151,-.226,.809)],.017)
            sweep(ivory,[(s*.101,-.199,.614,.036,.033),(s*.144,-.26,.652,.023,.021),(s*.15,-.283,.729,.002,.002)])
            for j in range(3):
                plate(coal,s*.181,.025,.706+j*.047,.041,.166,.026).rotation_euler.x=-.41
                gem(gold,s*.195,-.087,.72+j*.046,.012,.012,.012,8)
    else:
        for j in range(13):
            t=(j-6)/6
            feather(blue if j%3 else indigo,(t*.07,-.111,.864),(t*.178,.592-.189*abs(t),.979-.253*abs(t)),.076,(t*.046,0,.236-.039*abs(t)),(1,0,0))
        for s in sides:
            for j in range(4):
                feather(blue,(s*.061,-.103,.871),(s*(.132+.028*j),.434,.701+j*.096),.053,(s*.044,0,.176),(0,0,1))
            feather(ivory,(0,-.234,.789),(s*.176,.174,.844),.092,(s*.057,-.025,.057),(0,0,1),True)
            line(ion,[(s*.021,-.234,.762),(s*.157,-.145,.804)],.014)
            gem(bronze,s*.164,.017,.757,.037,.077,.077)
            gem(indigo,s*.19,.017,.757,.026,.058,.058)
            gem(ion,s*.213,.017,.757,.007,.024,.024)
            feather(ivory,(s*.147,.046,.742),(s*.054,-.167,.598),.049,(0,-.022,0))
        sweep(bronze,[(0,-.154,.799,.088,.065),(0,-.242,.759,.063,.061),(0,-.293,.691,.033,.034),(0,-.271,.611,.002,.002)],n=8,smooth=False)
    model(name+'Mantle',x)
    group.location.z=1.54
    gem(armor,0,0,0,.188,.189,.17)
    if bull:
        band(gold,0,0,-.044,.195,.015,.035)
        for j in range(9):
            a=j*pi*2/9
            gem(bronze,.161*cos(a),.162*sin(a),.072,.041,.041,.044,10)
        gem(gold,0,0,.162,.067,.067,.049)
    else:
        for i in range(9):
            a=i*.47-1.88
            feather(blue if i%2 else indigo,(0,-.026,.143),(.264*cos(a),.152+.246*sin(a),-.205+.062*cos(a)),.071,(.073*cos(a),.097*sin(a),.116),(-sin(a),cos(a),0),i%3==0)
    model(name+'Fist',x)
    group.location.z=2.1
    plate(trim,0,.013,0,.264,.246,.236,.021)
    band(armor,0,.108,0,.148,.048,.074,'Y')
    band(gold,0,.056,0,.142,.019,.017,'Y')
    for j in range(4):
        dx=-.097+j*.065
        plate(bronze if bull else ivory,dx,-.089,.033,.063,.171,.139,.011)
        plate(steel,dx,-.141,-.054,.059,.065,.073)
        gem(gold,dx,-.076,.104,.013,.015,.008,8)
    plate(armor,.126,-.073,-.046,.073,.147,.105).rotation_euler.x=.42
    plate(light,0,.042,.137,.142,.019,.014)
    for s in sides:
        for j in range(3):
            plate(steel,s*.131,.021-j*.038,.057,.018,.019,.074)
            gem(gold,s*.143,.021-j*.038,.057,.009,.009,.009,8)
    model(name+'Boot',x)
    group.location.z=-.63
    loft('Sole',coal,[(-.252,.101,-.026,.043),(-.126,.142,-.023,.056),(.18,.111,-.02,.052)])
    loft('Sabatons',armor,[(-.242,.098,.017,.033),(-.072,.141,.048,.079),(.145,.116,.044,.045)])
    for j in range(3):
        plate(gold if j==0 else trim,0,-.199+j*.055,.067+j*.02,.209,.036,.024)
    for s in sides:
        plate(gold,s*.066,-.235,.019,.092,.059,.074,.012)
        feather(trim,(s*.11,.008,.031),(s*.147,.195,.207),.053,(0,.026,0),(0,0,1),True)

bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art'/'Arcade.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'games'/'arcade.glb'),export_format='GLB',export_apply=True,export_yup=True)
