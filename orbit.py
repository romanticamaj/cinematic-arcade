"""Bake the procedural sky. Requires numpy, scipy and Pillow."""
import numpy as np
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image

rng=np.random.default_rng(37)
import sys
phone='--phone' in sys.argv
h,w=(1720,860) if phone else (1350,2400)
y,x=np.mgrid[:h,:w].astype('f')/h
x-=w/h/2
def noise(x,y,f):
    return map_coordinates(rng.normal(size=(512,512)).astype('f'),[y*f+250,x*f+250],mode='grid-wrap',order=1)
def cloud(a,b,f):
    return sum(noise(a,b,f*2**i)*.68**i for i in range(9))
def rgb(v,c):
    return v[...,None]*np.array(c,'f')
def glow(v):
    return np.exp(-abs(v))
def sat(v):
    return np.clip(v,0,1)
def mix(a,b,t):
    return a+(b-a)*sat(t)[...,None]
r=np.hypot
sky=np.zeros((h,w,3),'f')+[3,4,18]
n=cloud(x,y,4)
m=cloud(x+n*.036,y+n*.023,6)
v=y-.48+x*.48+.11*np.sin(x*6)+n*.043
dust=glow(v*5)*np.exp(np.clip(.54*m-.16*n,-3,2.2))*(.17+sat(abs(x)*1.3)**2)
sky+=rgb(dust,(24,17,64))+rgb(dust*sat(-x*3),(22,0,7))+rgb(dust*sat(x*3),(-17,14,6))
sky+=rgb(glow((y-.59)*4),(10,9,34))
for count,s,bright in [(20000,.45,60),(2600,.8,350),(350,1.25,1450)]:
    stars=np.zeros_like(sky)
    stars[rng.integers(h,size=count),rng.integers(w,size=count)]=rng.uniform(.1,1,(count,1))*rng.uniform([.55,.65,1],[1,1,1.4],(count,3))*bright
    sky+=gaussian_filter(stars,(s,s,0))+gaussian_filter(stars,(s*4,s*4,0))*3
def planet(cx,cy,R,side):
    global sky
    a,b=(x-cx)/R,(y-cy)/R
    d=r(a,b)
    z=np.sqrt(sat(1-d*d))
    u=.93*a-.37*b
    t=.37*a+.93*b
    light=sat(side*.77*a-.54*b-.55*z)
    band=t+.14*z+noise(a,b,3)*.008
    k=cloud(u*.12,band,8)
    if side<0:k=cloud(a,b,5)
    color=(122,78,231) if side>0 else (44,146,239)
    sky+=rgb(glow((d-1)*6)*(.16+light*.5),color)
    body=rgb(1+.12*k,(12,9,39))+rgb((light**.72)*(.87+.13*k)+glow((d-1)*12)*.25,color)
    body+=rgb(glow((d-1)*50)*(.27+light*1.6)+light**4*.7,(162,188,255))
    if side>0:
        ring=r(u,t*5.3)
        density=sat((ring-1.27)*16)*sat((2.25-ring)*8)*(.4+.11*np.sin(ring*88)+.07*np.cos(ring*243)+.33*glow((ring-1.5)*7))*(1-.96*glow((ring-1.88)*60))
        col=rgb(.8+.18*u,(169,130,255))
        sky=mix(sky,col,density*(t<0))
    sky=mix(sky,body,(1-d)*300)
    if side>0:sky=mix(sky,col,density*(t>=0))
planet(-.235,.441,.064,1) if phone else planet(-.791,.41,.158,1)
planet(.213,.413,.031,-1) if phone else planet(.727,.317,.069,-1)
v=y-.794-.163*x*x
sun=glow(x*4)
sky+=rgb(glow(v*12),(26,44,160))+rgb(glow(v*42)*(1+sun),(29,112,225))
land=cloud(x,y*4,8)
ground=rgb(1+land*.11,(7,12,41))+rgb(glow(v*27)*(.65+.17*land),(32,105,212))
ground+=rgb(sat((land-1.3)*.8)*glow(v*13),(50,76,120))
ground+=rgb(sat(land-.6)*sat(noise(x,y,430)-1)*glow((v-.07)*15),(255,158,92))
sky=mix(sky,ground,v*650)+rgb(glow(v*420)*(1+sun),(130,218,255))
sky*=sat((1.045-y)*7)[...,None]
Image.fromarray(np.clip(sky,0,255).astype('uint8')).save('public/portrait.webp' if phone else 'public/orbit.webp',quality=94)

