# Hero assets for the orbital terminal and the two vehicle chapters.
model('Vector',36)
ruby=mat('Vermilion',0xe01305,.57,.21)
rubber=mat('Carbon',0x030406,.16,.58)
piece(rubber,0,.24,0,1.94,.34,3.95,b=.14)
piece(ruby,0,.54,.01,1.94,.55,4.1,b=.17)
piece(ruby,0,.74,-1.28,1.84,.18,1.29,b=.08,tilt=.09)
piece(glass,0,.81,.09,1.66,.65,2.26,b=.31)
piece(ruby,0,1.126,.16,1.49,.075,1.11,b=.06)
piece(glass,0,.887,1.226,1.435,.149,1.286,b=.073,tilt=.265)
for i in range(8):
    piece(ink,0,1.157-i*.046,.64+i*.145,1.38,.033,.08,tilt=.23)
for i in range(17):
    piece(ink,(i-8)*.056,.324,2.048,.038,.35,.156,b=.01)
for s in [-1,1]:
    for z in [-1.28,1.33]:
        piece(ivory,s*.91,.56,z,.426,.57,1.47,b=.138)
        piece(rubber,s*.97,.356,z,.717,.333,.717,'drum',r=pi/2)
        for a,m in [(.57,steel),(.51,gold),(.45,ink),(.34,lit),(.25,steel)]:
            piece(m,s*(1.13+.06*(.6-a)),.356,z,a,.034,a,'drum',r=pi/2)
    piece(ink,s*.5,.69,2.048,.96,.208,.096)
    piece(warm,s*.5,.69,2.107,.883,.094,.033)
    piece(lit,s*.68,.65,-2.065,.487,.104,.062)
    piece(steel,s*.84,.807,-.041,.07,.764,.134,tilt=.07)
    piece(ink,s*1.036,.809,-.48,.31,.133,.19)
    piece(gold,s*1.008,.335,.12,.052,.061,1.27)
    for j in range(3):
        piece(ink,s*1.037,.55,.39+j*.114,.04,.29,.053,tilt=-.32)
    for r,m,z in [(.52,steel,2.092),(.438,ink,2.138),(.36,blue,2.148),(.286,ink,2.168),(.18,lit,2.191)]:
        piece(m,s*.674,.309,z,r,.075,r,'drum',tilt=pi/2)
    for i in range(12):
        a=i*pi/6
        piece(gold,s*.674+.22*sin(a),.309+.22*cos(a),2.195,.031,.105,.067,r=a)
model('Winch',41)
piece(ink,0,0,0,1.24,.96,2.4,'ball')
piece(gold,-.13,.36,-.26,.94,.73,1.46,'ball')
piece(glass,-.13,.39,-.33,.92,.73,1.33,'ball')
piece(steel,0,.03,.92,1,.68,.46,b=.14)
for i in range(13):piece(gold,(i-6)*.05,.073,1.18,.37,.038,.37,'drum',r=pi/2)
for s in [-1,1]:
    piece(ivory,s*.72,.014,.087,.52,.7,2.12,'ball')
    piece(steel,s*.92,0,.15,.96,.23,.38,r=-s*.27)
    for z,m,r in [(.94,ink,.57),(1.02,steel,.493),(1.11,lit,.374)]:
        piece(m,s*.74,0,z,r,.26,r,'drum',tilt=pi/2)
    for j in range(11):
        a=-.47+j*.18
        x=s*(.68+.93*cos(a));z=-.68-1.69*sin(a)
        segment=piece(ruby if j==4 else ivory,x,.25+.24*sin(a),z,.32-j*.018,.38-j*.019,.37,b=.069)
        segment.rotation_euler.z=-s*a*.69
        if j%2==0:piece(ink,x,.446+.24*sin(a)-j*.009,z,.085,.026,.125)
model('Dock',46)
for i in range(24):
    a=i*pi/12
    for radius,m,w,d in [(4.72,steel,1.24,.35),(4.42,ink,1.15,.27),(4.24,warm if i%3==0 else ivory,.84,.052)]:
        piece(m,sin(a)*radius,cos(a)*radius,0,w,d,.6 if d>.2 else .16,r=a)
    piece(gold,sin(a)*4.53,cos(a)*4.53,.35,.08,.62,.18,r=a)
model('Skiff',54)
piece(steel,0,0,0,1.3,.58,3.58,'ball')
piece(glass,0,.196,-.5,.68,.51,1.39,'ball')
for s in [-1,1]:
    piece(ivory,s*.97,0,.56,2.18,.18,.88).rotation_euler.z=-s*.46
    piece(ruby,s*1.48,.23,.96,.16,.91,.71,r=s*.46)
    piece(ink,s*.59,0,.52,.51,.57,1.92,'ball')
    piece(lit,s*.59,0,1.37,.37,.17,.37,'drum',tilt=pi/2)
