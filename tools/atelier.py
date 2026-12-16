"""Build the four-model workshop from exported GLBs with all lit materials packed."""
import bpy, os, glob
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=32
scene.render.resolution_x=1920
scene.render.resolution_y=960
scene.world=bpy.data.worlds.new("暮霭")
scene.world.color=(.07,.088,.13)
for name,x in zip(['九尾','玄甲卫','应龙','娲皇宫'],[-5.4,-2,1.6,5.2]):
    fn=glob.glob('models/*/*_'+name+'.glb')[0]
    objects=set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(fn))
    added=set(scene.objects)-objects
    anchor=bpy.data.objects.new(name,None)
    scene.collection.objects.link(anchor)
    for obj in added:
        if obj.parent is None: obj.parent=anchor
    anchor.location.x=x
    anchor.rotation_euler.z=.35
def orient(obj,pos,focus=(0,0,1)):
    obj.location=pos
    obj.rotation_euler=(Vector(focus)-obj.location).to_track_quat('-Z','Y').to_euler()
for i,(pos,color,power) in enumerate([((-4,-5,8),(1,.81,.58),1650),((4,-1,6),(.59,.85,1),1150),((0,5,4),(.9,.66,.31),1800)]):
    bpy.ops.object.light_add(type='AREA')
    light=bpy.context.object
    light.data.energy=power
    light.data.color=color
    light.data.shape='DISK'
    light.data.size=6
    orient(light,pos)
bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=15
orient(cam,(0,-19,6))
scene.frame_end=68
scene.frame_set(1)
bpy.ops.file.pack_all()
os.makedirs('build',exist_ok=True)
assert sum(o.type=='ARMATURE' for o in scene.objects)==4
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('build/atelier.blend'),compress=True)
