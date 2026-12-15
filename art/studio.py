"""Render a studio plate from the editable kit without changing the web export."""
import bpy
from mathutils import Vector
from pathlib import Path
folder=Path(__file__).resolve().parent
bpy.ops.wm.open_mainfile(filepath=str(folder/'Arcade.blend'))
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=16
scene.cycles.use_denoising=True
scene.cycles.max_bounces=5
scene.render.resolution_x=1600
scene.render.resolution_y=700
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
stage('Kestrel',(-1.82,.04,.55),(.22,-.18,.57),1.43)
stage('Solstice',(-.04,.03,.12),(.09,.12,-.73),.91)
stage('Sentinel',(1.63,0,.20),(0,0,-.53),1.28)
stage('Gauntlet',(1.08,-.47,.235),(.34,.32,-.4),1.36)
bpy.ops.object.camera_add(location=(0,-7.6,3.3))
scene.camera=bpy.context.object
scene.camera.data.lens=54
aim(scene.camera,(0,0,.59))
bpy.ops.render.render(write_still=True)
