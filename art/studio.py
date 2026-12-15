"""Render a studio plate from the editable kit without changing the web export."""
import bpy
from mathutils import Vector
from pathlib import Path
folder=Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(folder/'Arcade.blend'))
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=36
scene.cycles.use_denoising=True
scene.cycles.max_bounces=5
scene.render.resolution_x=1600
scene.render.resolution_y=996
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.filepath=str(folder/'Studio.png')
scene.world=bpy.data.worlds.new('Midnight')
scene.world.color=(.008,.015,.031)
def aim(o,target):
    o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
def light(position,color,energy,width,height):
    bpy.ops.object.light_add(type='AREA',location=position)
    lamp=bpy.context.object
    lamp.data.energy=energy
    lamp.data.shape='RECTANGLE'
    lamp.data.size=width
    lamp.data.size_y=height
    lamp.data.color=color
    aim(lamp,(0,0,.3))
light((-3,1,2),(.08,.66,1),235,2,.18)
light((3,1.6,1.9),(1,.28,.09),350,3,.2)
light((0,-1.2,4),(.76,.86,1),185,4,.5)
light((-1,-4,1.1),(.4,.61,1),52,3,.8)
light((4,-1,.6),(1,.48,.24),65,1.2,1)
bpy.ops.mesh.primitive_plane_add(size=90)
bpy.context.object.data.materials.append(bpy.data.materials['Carbon'])
def stage(name,pos,rotation,scale):
    o=bpy.data.objects[name]
    o.location=pos
    o.rotation_euler=rotation
    o.scale=(scale,)*3

def assemble(name,offset,rotation):
    bust=bpy.data.objects[name]
    stage(name,offset,(0,0,rotation),1.12)
    for kind,pos in [('Mantle',(.33,0,.447)),('Fist',(.27,-.389,.314)),('Boot',(.22,-.12,-.53))]:
        obj=bpy.data.objects[name+kind]
        if kind=='Boot':
            obj.location.z=-8
            continue
        twin=obj.copy()
        bpy.context.scene.collection.objects.link(twin)
        for piece in obj.children:
            dupe=piece.copy()
            scene.collection.objects.link(dupe)
            dupe.parent=twin
        for o,s in [(obj,1),(twin,-1)]:
            o.parent=bust
            o.location=Vector((s*pos[0],pos[1],pos[2]))
            o.scale.x=s
            if kind=='Fist':o.rotation_euler.x=-.45
assemble('Tide',(-.67,.33,.68),.56)
assemble('Kiln',(.67,.33,.68),-.56)
stage('Mica',(-1.99,-.11,1.04),(-.12,-.14,.36),1.36)
stage('Vex',(2.03,-.07,1.07),(-.16,.2,-.52),1.29)
stage('Lyra',(0,-1.18,.26),(.28,0,-.15),.75)
for child in ['LyraPort','LyraStarboard','LyraCrown','MicaLeft','MicaRight']:
    o=bpy.data.objects[child]
    o.parent=bpy.data.objects['Lyra' if child.startswith('Lyra') else 'Mica']
    o.location=(0,0,0)
bpy.ops.object.camera_add(location=(0,-8.45,3.95))
scene.camera=bpy.context.object
scene.camera.data.lens=46
aim(scene.camera,(0,-.22,.66))
bpy.ops.render.render(write_still=True)
