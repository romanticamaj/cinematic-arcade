# Secondary coachwork, jet housings and carved brass fittings in local game axes.
parent=bpy.data.objects['Vector']
scarlet=mat('Cherry lacquer',0x8f0803,.44,.19)
tail=mat('Ruby LED',0xff1202,.23,.16,1.72)
for s in (-1,1):
    piece(scarlet,s*.89,.575,.1,.27,.42,3.91,b=.11)
    piece(ink,s*.63,.901,1.78,.067,.315,.37,tilt=.31)
    piece(scarlet,s*.99,1.015,1.84,.068,.22,.45,b=.035)
    piece(ink,s*.521,.668,2.134,.955,.175,.047)
    for j in range(15):
        piece(tail,s*(.136+.055*j),.671,2.165,.045,.082,.026,b=.008)
    piece(steel,s*.52,.81,2.031,.96,.032,.074)
    for z in [-1.28,1.33]:
        piece(scarlet,s*.961,.70,z,.342,.36,1.39,b=.111)
        for j in range(12):
            a=pi*j/11
            piece(ink,s*1.132,.35+.44*sin(a),z+.44*cos(a),.044,.079,.15,tilt=a)
        for j in range(9):
            a=2*pi*j/9
            piece(ivory,s*1.16,.356+.19*sin(a),z+.19*cos(a),.018,.038,.134,tilt=a)
    for j in range(4):
        piece(scarlet,s*(.105+j*.103),.19,2.122,.04,.176,.21,tilt=.12)
    for j in range(9):
        piece(steel,s*.71,1.152-.045*j,.63+j*.143,.036,.051,.135,tilt=-.22)
piece(ink,0,.475,2.165,.51,.182,.023)
for i in range(3):piece(ivory,.07*(i-1),.474,2.185,.035,.102,.015,r=.28)
parent=bpy.data.objects['Winch']
for s in (-1,1):
    for j in range(16):
        a=j*pi/8
        piece(gold,s*.74+.236*cos(a),.236*sin(a),1.21,.032,.097,.2,r=-a)
    for j in range(5):
        piece(ink,s*.72,.31,.24-j*.139,.31,.046,.074,tilt=.19)
    for j in range(6):
        piece(steel,s*(1.3-.1*j),.28,.36+.082*j,.146,.081,.112)
    piece(copper,s*.64,.51,.49,.05,.71,.051,tilt=.15)
    piece(warm,s*.64,.865,.44,.065,.09,.067,'ball')
model('LanternRaft',62)
rope=mat('Woven hemp',0xa75e2b,.03,.72)
timber=mat('Cedar',0x6d2d0f,.05,.61)
for k in range(-2,3):
    piece(timber if k%2 else copper,0,.11,k*.174,.188,3.28,.175,'drum',r=pi/2)
    for s in (-1,1):piece(rope,1.647*s,.11,k*.174,.14,.018,.133,'drum',r=pi/2)
for s in (-1,1):
    for i in range(3):piece(rope,s*(1.18+.049*i),.145,0,.042,.18,.89)
    piece(ink,s*1.51,.235,0,.115,.114,.82)
    piece(warm,s*1.51,.303,0,.041,.018,.62)
model('Aperture',68)
for k in range(8):
    a=k*pi/4
    piece(gold,.87*sin(a),.87*cos(a),.00,.692,.088,.127,r=a)
    piece(steel,.79*sin(a),.79*cos(a),.02,.6,.05,.15,r=a)
    piece(ivory,.925*sin(a),.925*cos(a),.04,.065,.153,.12,r=a)
for k in range(4):
    a=k*pi/2
    piece(gold,.55*sin(a),.55*cos(a),.02,.096,.49,.087,r=a)
piece(ink,0,0,.012,.612,.164,.612,'drum',tilt=pi/2)
piece(gold,0,0,.12,.399,.075,.399,'drum',tilt=pi/2)
piece(lit,0,0,.185,.207,.076,.207,'drum',tilt=pi/2)
