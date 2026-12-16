"""Blender 4.3. Characters for the playable exhibition, authored Y up, toward camera +Z."""
from pathlib import Path
root=Path(__file__).resolve().parents[1]
exec((root/'art'/'build.py').read_text(encoding='utf8').split("model('Mica'")[0])
def dye(name,color,shine=.52,glow=0):
    return material(name,tuple(((color>>s&255)/255)**2.2 for s in [16,8,0]),.045,shine,glow)
def oval(m,x,y,z,w,h,d):
    return gem(m,x,-z,y,w,d,h,20)
def stroke(m,path,span=.008):
    line(m,[(x,-z,y) for x,y,z in path],span)
def flowing(m,path,axis=(1,0,0),n=16):
    sweep(m,[(x,-z,y,w,h) for x,y,z,w,h in path],(axis[0],-axis[2],axis[1]),n)
fur=dye('Ginger',0xd65316)
cream=dye('Raw silk',0xffe4b2)
pitch=dye('Brush black',0x19132a)
wax=dye('Saffron waxed cotton',0xffb110)
shade=dye('Golden seams',0xbb4b16)
chestnut=dye('Leather',0x693017)
jade=dye('Sea glass',0x00b5a6,.28,.41)
light=dye('Glint',0xfff3d9,.2,1.2)
model('Fenn',0)
# A-line raincoat, lined hood, ears and fanned cheek fur
flowing(wax,[(0,-.33,-.1,.29,.21),(0,-.21,-.076,.257,.174),(0,-.035,0,.149,.131)])
oval(wax,0,.075,-.06,.351,.319,.29)
oval(shade,0,.046,.067,.328,.27,.245)
oval(fur,0,.073,.1,.298,.239,.246)
for s in sides:
    flowing(fur,[(s*.152,.202,.07,.146,.085),(s*.2,.32,.063,.098,.067),(s*.297,.532,.033,.006,.005)])
    flowing(pitch,[(s*.213,.246,.147,.079,.016),(s*.226,.33,.126,.055,.017),(s*.287,.5,.06,.003,.003)])
    flowing(cream,[(s*.209,.245,.173,.042,.014),(s*.242,.364,.129,.009,.008)])
    for j in range(3):
        flowing(cream,[(s*.075,-.039,.269,.071,.044),(s*.19,-.032+j*.02,.22,.077,.072),(s*(.33+.018*j),-.028+.056*j,.121,.001,.002)],axis=(0,1,0))
    oval(cream,s*.065,-.021,.296,.107,.074,.093)
    oval(pitch,s*.138,.102,.294,.054,.059,.032)
    oval(jade,s*.132,.097,.319,.031,.042,.017)
    oval(pitch,s*.133,.104,.331,.019,.033,.009)
    oval(light,s*.118,.123,.342,.01,.012,.006)
    stroke(pitch,[(s*.075,.123,.322),(s*.142,.157,.305),(s*.218,.153,.249)],.012)
    stroke(cream,[(s*.115,.189,.294),(s*.171,.199,.248)],.014)
    for i in range(3):
        stroke(chestnut,[(s*.123,-.01,.342),(s*.322,.002+i*.035,.295)],.0025)
    flowing(wax,[(s*.131,-.093,.01,.072,.064),(s*.212,-.16,.025,.092,.083),(s*.286,-.233,.128,.071,.064)])
    oval(pitch,s*.302,-.236,.137,.069,.063,.069)
    oval(pitch,s*.119,-.352,-.014,.073,.064,.123)
    for i in range(2):
        stroke(shade,[(s*.012,-.095-i*.056,.181),(s*.17,-.269,.103)],.006)
oval(pitch,0,.016,.389,.047,.029,.029)
oval(light,-.01,.028,.417,.009,.004,.005)
stroke(chestnut,[(-.185,-.103,.11),(-.044,-.223,.172),(.202,-.302,.047)],.022)
oval(bronze,0,-.157,.196,.048,.047,.043)
model('BrushTail',2)
flowing(fur,[(0,-.263,-.12,.062,.069),(.23,-.32,-.36,.115,.09),(.394,-.213,-.478,.148,.146),(.439,-.107,-.514,.133,.131)])
flowing(cream,[(.439,-.107,-.514,.134,.132),(.432,-.022,-.56,.096,.097),(.387,.125,-.624,.004,.004)])
model('River',4)
brown=dye('Chestnut fur',0x93451e)
sand=dye('Honey fur',0xe9964f)
vest=dye('Rescue orange',0xf94816)
oval(brown,0,.418,0,.309,.406,.267)
oval(sand,0,.412,.087,.265,.32,.205)
oval(brown,0,.953,.016,.424,.361,.371)
oval(sand,0,.89,.122,.399,.279,.293)
for s in sides:
    oval(brown,s*.372,1.095,0,.095,.102,.087)
    oval(chestnut,s*.379,1.103,.056,.063,.059,.042)
    oval(cream,s*.083,.879,.343,.164,.109,.102)
    oval(pitch,s*.192,1.039,.333,.058,.065,.034)
    oval(light,s*.184,1.062,.36,.015,.017,.012)
    stroke(chestnut,[(s*.15,1.127,.306),(s*.221,1.134,.265)],.012)
    for i in range(4):
        stroke(cream,[(s*.132,.869,.439),(s*.325,.844+i*.024,.411),(s*(.49-i*.028),.779+i*.065,.326)],.004)
        oval(chestnut,s*(.083+.028*i),.872+.024*sin(i*4),.442-i*.004,.007,.008,.006)
    oval(brown,s*.178,.093,.065,.137,.091,.184)
    for i in range(3):oval(sand,s*.18+(i-1)*.056,.098,.207,.032,.033,.052)
    for i in range(3):
        oval(vest,s*.185,.304+i*.143,.108,.171,.131,.237)
    oval(vest,s*.248,.664,.04,.121,.102,.211)
    flowing(brown,[(s*.269,.592,0,.099,.102),(s*.386,.438,.151,.103,.095),(s*.372,.511,.31,.082,.079)])
    oval(chestnut,s*.368,.522,.316,.088,.084,.085)
for i in range(2):
    stroke(pitch,[(-.328,.33+i*.182,.162),(-.215,.33+i*.182,.352),(0,.33+i*.182,.357),(.215,.33+i*.182,.352),(.328,.33+i*.182,.162)],.026)
    plate(gold,0,-.37,.33+i*.182,.103,.033,.072)
oval(pitch,0,.944,.443,.079,.044,.044)
oval(light,-.022,.959,.481,.015,.006,.008)
stroke(chestnut,[(0,.92,.445),(0,.865,.445),(-.04,.835,.445),(-.096,.852,.442)],.007)
stroke(chestnut,[(0,.865,.445),(.04,.835,.445),(.096,.852,.442)],.007)
model('Beacon',6)
for s in sides:stroke(bronze,[(0,0,0),(s*.1,-.047,0),(s*.115,-.17,0)],.014)
oval(sun,0,-.278,0,.106,.145,.106)
for y in [-.15,-.399]:
    band(coal,0,0,y,.134,.124,.046)
    band(bronze,0,0,y+.023,.132,.012,.012)
for i in range(6):
    a=pi*i/3
    stroke(bronze,[(.097*cos(a),-.167,.097*sin(a)),(.121*cos(a),-.28,.121*sin(a)),(.098*cos(a),-.38,.098*sin(a))],.008)
# Crouched racing posture, one foot gliding aft and wind-swept silver hair.
model('LyraRun',8)
navy=dye('Indigo racing silk',0x28519c)
aqua=dye('Sapphire stripe',0x44ddee)
hair=dye('Silver hair',0xb2a7ac)
skin=dye('Ochre',0xe49c6b)
flowing(navy,[(0,.57,.12,.199,.145),(.038,.68,.076,.175,.142),(.054,.815,-.06,.132,.104),(.036,1,-.218,.214,.144),(0,1.111,-.29,.181,.099)])
flowing(skin,[(0,1.07,-.303,.077,.07),(0,1.232,-.378,.076,.081)])
oval(skin,0,1.268,-.427,.136,.157,.145)
oval(hair,-.006,1.333,-.382,.159,.164,.161)
for i in range(13):
    a=(i-6)*.023
    flowing(hair if i%5 else cream,[(a*.69,1.416,-.457,.042,.044),(a,1.397,-.305,.051,.062),(a*1.07-.032,1.357,-.16,.043,.048),(a-.142,1.315+.063*sin(i),.059,.037,.038),(a-.29,1.353+.044*cos(i),.18+.037*sin(i),.002,.002)],n=9)
oval(wax,0,1.113,-.271,.213,.094,.197)
def joint(name,pivot,existing):
    # Retain shoulder and hip pivots when the runtime batches the torso.
    obj=bpy.data.objects.new(name,None)
    scene.collection.objects.link(obj)
    obj.parent=group
    x,y,z=pivot
    obj.location=(x,-z,y)
    for piece in list(group.children):
        if piece!=obj and piece not in existing:
            piece.parent=obj
            piece.location-=obj.location

for s in sides:
    suffix='L' if s<0 else 'R'
    # Elbow and forearm
    existing=set(group.children)
    elbow=(s*.398,1.058+.16*s,-.119)
    wrist=(s*.641,1.149+.25*s,.019)
    flowing(navy,[(s*.168,1.037,-.253,.085,.091),(*elbow,.061,.07),(*wrist,.044,.047)],(0,1,0))
    stroke(wax,[(s*.171,1.105,-.196),(elbow[0],elbow[1]+.023,elbow[2]+.059),(wrist[0],wrist[1]+.026,wrist[2]+.032)],.014)
    oval(cream,*wrist,.056,.054,.051)
    flowing(pitch,[(*wrist,.051,.04),(s*.708,wrist[1]+.031,.097,.044,.034),(s*.785,wrist[1]+.074,.11,.009,.021)],(0,1,0))
    joint('Arm'+suffix,(s*.168,1.037,-.253),existing)
    stroke(wax,[(s*.15,1.03,-.128),(.047,.877,.038),(s*.123,.68,.197)],.016)
    existing=set(group.children)
    knee=(s*.177,.424,-.223 if s>0 else .136)
    ankle=(s*.248,.124,.004 if s>0 else .476)
    flowing(navy,[(s*.091,.648,.113,.111,.122),(*knee,.086,.091),(*ankle,.054,.06)])
    stroke(aqua,[(s*.185,.647,.129),(knee[0]+s*.082,.424,knee[2]),(ankle[0]+s*.051,.124,ankle[2])],.023)
    x,y,z=ankle
    oval(cream,x,y,z-.063,.083,.091,.181)
    plate(coal,x,-z+.043,.053,.144,.398,.059)
    plate(ion,x,-z+.047,.02,.036,.48,.021)
    oval(orange,x,.121,z+.086,.066,.073,.041)
    oval(sun,x,.127,z+.122,.038,.031,.011)
    joint('Leg'+suffix,(s*.091,.648,.113),existing)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art'/'Silks.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'games'/'silks.glb'),export_format='GLB',export_apply=True,export_yup=True)
