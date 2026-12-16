"""Blender 4.3. Coordinates authored in game units (X, up, toward player)."""
import bpy, bmesh
from pathlib import Path
from math import sin,cos,pi
from mathutils import Matrix
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
def mat(name,c,metal=.52,rough=.29,power=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    rgb=tuple(((c>>i)&255)/255 for i in (16,8,0))+(1,)
    m.diffuse_color=rgb
    p=m.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',rgb),('Metallic',metal),('Roughness',rough),('Emission Color',rgb),('Emission Strength',power)]:
        p.inputs[k].default_value=v
    return m

ink=mat('Black enamel',0x03050a)
steel=mat('Nickel',0x38495c,.86)
gold=mat('Gold',0xe4771b,.77)
ivory=mat('Porcelain',0xffe1b3)
red=mat('Racing red',0xc30507)
blue=mat('Lapis',0x061584)
copper=mat('Rust',0x702210)
glass=mat('Smoked glass',0x02121d,.74,.12)
lit=mat('Signal',0x1bfbea,.14,.2,2.8)
warm=mat('Relay',0xff620b,.1,.3,3)
pink=mat('Cherry',0xed0839,.3,.2,1.4)
jade=mat('Jade',0x037b5a)
def model(name,x,z=0):
    global parent
    parent=bpy.data.objects.new(name,None)
    scene.collection.objects.link(parent)
    parent.location=(x,-z,0)
def piece(m,x,y,z,w,h,d,shape='box',b=.018,r=0,tilt=0):
    bm=bmesh.new()
    if shape=='ball':bmesh.ops.create_uvsphere(bm,u_segments=20,v_segments=12,radius=.5)
    elif shape=='box':bmesh.ops.create_cube(bm,size=1)
    else:bmesh.ops.create_cone(bm,cap_ends=True,segments=24,radius1=.5,radius2=.5 if shape=='drum' else .02,depth=1)
    bm.transform(Matrix.Diagonal((w,d,h,1)))
    if shape=='box' and b:
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(b,min(w,h,d)*.28),segments=2,affect='EDGES')
    data=bpy.data.meshes.new(m.name)
    bm.to_mesh(data);bm.free()
    if shape=='ball':
        for f in data.polygons:f.use_smooth=True
    obj=bpy.data.objects.new(m.name,data)
    scene.collection.objects.link(obj);obj.parent=parent
    obj.location=(x,-z,y);obj.rotation_euler=(tilt,r,0)
    data.materials.append(m)
    return obj

model('Cabinet',0)
piece(ink,0,1.57,0,1.87,3.14,1.34,b=.098)
piece(steel,0,.13,.02,2.02,.22,1.56,b=.065)
piece(ink,0,2.3,.49,1.98,1.55,.55,b=.1)
piece(gold,0,3.22,.32,2.09,.49,1.34,b=.072)
piece(ink,0,3.212,1,1.97,.394,.07)
piece(ink,0,1.36,.75,2.09,.25,.96,b=.058)
piece(gold,0,1.238,.79,2.08,.055,.83)
for s in (-1,1):
    piece(gold,s*.989,1.78,-.115,.104,3.25,1.41,b=.049)
    piece(ink,s*1.048,1.78,-.115,.035,3.09,1.33)
    for i in range(4):
        piece(warm,s*1.069,1.77,-.42+i*.13,.01,2.8,.023)
    piece(warm,s*.944,2.25,.784,.026,1.46,.035)
    piece(steel,s*.874,.744,.704,.059,1,.063)
    for j in range(6):
        piece(steel,s*.59,.45+j*.056,.677,.345,.022,.04)
piece(steel,0,.781,.681,.54,.724,.12)
piece(ink,0,.782,.753,.48,.63,.041)
for x in [-.105,.105]:
    piece(warm,x,.928,.788,.134,.186,.04)
    piece(ink,x,.92,.814,.023,.105,.02)
piece(gold,0,.62,.79,.31,.043,.06)
piece(steel,-.596,1.55,1,.075,.268,.075,'drum')
piece(red,-.596,1.704,1,.176,.176,.176,'ball')
for i,m in enumerate((lit,red,warm)):
    piece(steel,.28+.209*i,1.49,1,.184,.055,.184,'drum')
    piece(m,.28+.209*i,1.538,1,.151,.058,.151,'drum')

model('Portico',4)
for s in [-1,1]:
    piece(ink,s*.58,1,0,.43,2,.74)
    piece(steel,s*.58,.315,0,.6,.63,.88)
    piece(gold,s*.58,2,0,.52,.13,.81)
    for i in range(5):
        piece(lit,s*.58,.81+i*.218,.39,.25,.037,.024)
piece(steel,0,2.15,0,1.9,.24,1)
piece(warm,0,2.14,.514,1.64,.042,.033)
piece(ink,0,2.39,0,1.48,.245,.76)
piece(gold,0,2.57,0,.97,.141,.51)
model('Lantern',6)
piece(ink,0,1,0,.077,2,.077,'drum')
piece(warm,0,2,0,.38,.69,.38,'ball')
for h in [1.73,2.27]:piece(gold,0,h,0,.33,.087,.33,'drum')
piece(ink,0,2.4,0,.56,.29,.56,'cone')
model('Palm',9)
piece(copper,0,1.92,0,.29,4,.29,'drum',r=.09)
for i in range(12):
    a=i*pi/6
    f=piece(jade if i%2 else ink,-.18+cos(a)*.82,3.88+.33*(i%2),sin(a)*.82,2.35,.22,.55,'ball',r=.24 if i%2 else -.45)
    f.rotation_euler.z=-a
for i in range(7):piece(gold,-.035*i,.37+i*.48,0,.316,.052,.316,'drum')
model('Baton',12)
piece(steel,0,.17,0,2.22,.28,.39,b=.1)
piece(lit,0,.213,.192,1.97,.133,.044)
piece(lit,0,.317,0,1.92,.042,.176)
for s in [-1,1]:
    piece(gold,s*.992,.199,0,.19,.344,.45)
    piece(ink,s*.755,.21,0,.125,.322,.409)
piece(glass,0,.274,0,.48,.38,.45,'ball')
piece(lit,0,.421,.068,.26,.075,.142,'ball')
model('Mantis',14)
piece(blue,0,.24,0,.51,.35,1.26,'ball')
piece(glass,0,.39,-.14,.36,.24,.55,'ball')
for s in [-1,1]:
    piece(gold,s*.31,.22,.06,.38,.14,.73,tilt=.13)
    piece(ivory,s*.44,.21,.025,.215,.263,1.1,'ball')
    piece(lit,s*.414,.24,.492,.153,.154,.29,'ball')
    piece(blue,s*.429,.34,.25,.06,.365,.38,tilt=.4)
model('Pip',16)
piece(copper,0,.39,0,.68,.76,.51,'ball')
piece(ivory,0,.4,.14,.52,.54,.298,'ball')
piece(jade,0,.647,0,.77,.173,.655,'ball')
piece(copper,0,.93,0,.885,.685,.74,'ball')
for s in [-1,1]:
    piece(copper,s*.34,1.15,0,.227,.242,.15,'ball')
    piece(ivory,s*.128,.844,.321,.321,.216,.133,'ball')
    piece(ink,s*.191,1,.328,.109,.14,.062,'ball')
    piece(lit,s*.179,1.031,.361,.033,.036,.019,'ball')
    piece(copper,s*.22,.096,0,.292,.18,.47,'ball')
    piece(copper,s*.364,.4,.06,.187,.412,.255,'ball',r=s*.41)
piece(ink,0,.889,.398,.142,.093,.079,'ball')
piece(gold,0,1.244,0,.61,.168,.58,'ball')
piece(lit,0,1.315,0,.097,.092,.104,'ball')
model('Comet',19)
piece(red,0,.246,0,1.18,.385,2.36,b=.112)
piece(ink,0,.164,0,1.21,.144,2.24)
piece(glass,0,.533,.055,1.038,.443,1.47,b=.19)
piece(red,0,.772,.087,.964,.067,.914,b=.027)
piece(ink,0,.607,1.068,1.214,.059,.22)
piece(ink,0,.269,-1.191,.437,.114,.028)
for j in range(5):piece(steel,(j-2)*.078,.273,-1.209,.019,.097,.018)
for j in range(4):piece(steel,0,.683-j*.043,.594+j*.053,.87,.029,.034,tilt=-.13)
for s in [-1,1]:
    piece(steel,s*.43,.498,1.068,.072,.26,.1)
    piece(pink,s*.34,.319,1.185,.405,.124,.047)
    piece(lit,s*.383,.344,-1.18,.292,.1,.057)
    piece(steel,s*.602,.263,0,.036,.044,2.08)
    piece(ink,s*.521,.574,.049,.025,.365,.068)
    piece(steel,s*.522,.704,.026,.023,.018,1.198)
    piece(red,s*.537,.56,-.612,.046,.389,.069,tilt=-.46)
    piece(red,s*.521,.56,.65,.069,.404,.089,tilt=.4)
    piece(red,s*.57,.53,-.483,.19,.113,.144,b=.039)
    piece(ink,s*.61,.338,.21,.028,.032,.179)
    for z in [-.778,.744]:
        piece(ink,s*.574,.215,z,.44,.178,.44,'drum',r=pi/2)
        piece(steel,s*.677,.215,z,.319,.031,.319,'drum',r=pi/2)
        piece(ink,s*.699,.215,z,.249,.028,.249,'drum',r=pi/2)
        piece(gold,s*.723,.215,z,.119,.037,.119,'drum',r=pi/2)
        for i in range(6):
            a=i*pi/6
            piece(ink,s*.609,.215+.255*sin(a),z+.255*cos(a),.081,.072,.161,tilt=a)
            piece(steel,s*.715,.215+.085*sin(2*a),z+.085*cos(2*a),.022,.023,.086,tilt=2*a)
for x in [-.117,.117]:piece(warm,x,.142,1.15,.133,.135,.146,'ball')
model('Sage',22)
piece(jade,0,.31,0,.63,.67,.62,'ball')
piece(gold,0,.446,0,.665,.089,.655,'drum')
piece(glass,0,.67,0,.735,.56,.662,'ball')
for s in [-1,1]:
    piece(lit,s*.134,.67,.303,.075,.139,.042,'ball')
    piece(ivory,s*.29,.95,0,.23,.667,.26,'ball',r=s*.57)
piece(gold,0,.951,0,.49,.127,.499,'drum')
piece(lit,0,1.129,0,.222,.37,.222,'cone')
# Garden, harbour and roadside props are separate reusable kits.
petal=mat('Blossom',0xff5083,.14,.38)
amethyst=mat('Iolite',0x4a14c5,.41,.18)
model('Lotus',24)
piece(jade,0,.018,0,1.47,.105,1.42,'ball')
for i in range(12):
    a=i*pi/6
    blade=piece(petal if i%2 else ivory,cos(a)*.26,.22+sin(i*pi/2)*.035,sin(a)*.26,.658,.21,.247,'ball',r=-.31)
    blade.rotation_euler.z=-a
piece(warm,0,.309,0,.29,.194,.29,'ball')
model('Shrine',26)
for s in [-1,1]:
    piece(red,s*.711,1.04,0,.186,2.15,.185,'drum')
    piece(ink,s*.711,.229,0,.27,.46,.27,'drum')
    piece(gold,s*.711,.51,0,.222,.073,.222,'drum')
    piece(warm,s*.42,1.36,0,.229,.364,.213,'ball')
piece(red,0,1.671,0,2.245,.14,.204)
piece(ink,0,2.05,0,2.43,.15,.34)
piece(gold,0,1.856,0,.2,.461,.28)
for s in [-1,1]: piece(ink,s*1.326,2.108,0,.37,.17,.32,r=-s*.35)
model('Herbarium',29)
piece(steel,0,.087,0,1.11,.28,1.11,'drum')
piece(gold,0,.244,0,1.184,.121,1.184,'drum')
for i in range(10):
    a=pi*.2*i
    blade=piece(jade if i%2 else amethyst,cos(a)*.51,.584,sin(a)*.51,.26,1.254,.332,'ball',r=-.84)
    blade.rotation_euler.z=-a
piece(amethyst,0,.942,0,.62,1.416,.62,'cone')
for i in range(5):
    a=i*2*pi/5
    piece(lit,.19*cos(a),1.15,.19*sin(a),.041,.4,.041,'drum')
piece(pink,0,1.727,0,.267,.34,.267,'ball')
model('Pylon',32)
for h,w,m in [(.17,1.67,ink),(.39,1.54,gold),(.58,1.396,steel)]:
    piece(m,0,h,0,w,.21,w)
for s in [-1,1]:
    piece(steel,s*.57,1.74,0,.21,2.33,.73)
    piece(warm,s*.57,1.86,.393,.097,1.87,.044)
    piece(ink,s*.57,2.81,0,.42,.38,.87)
for i in range(8):
    piece(pink if i%2 else gold,0,.82+.24*i,0,.961,.088,.96,'drum')
piece(lit,0,2.589,0,.68,.68,.68,'ball')
exec((root/'art'/'forge.py').read_text(encoding='utf8'))
exec((root/'art'/'inlay.py').read_text(encoding='utf8'))
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art'/'Terminal.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'arcade'/'terminal.glb'),export_format='GLB',export_apply=True)
