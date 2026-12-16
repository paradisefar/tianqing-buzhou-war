"""Create a high relief die, then bake a tileable tangent normal for game metalwork.
Run from repository root with blender -b -t 3 --python tools/bronze.py.
"""
import bpy, numpy as np, os
os.makedirs('build',exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=1
scene.cycles.device='CPU'
bpy.ops.mesh.primitive_grid_add(x_subdivisions=768,y_subdivisions=768,size=2)
die=bpy.context.object
die.name='双螭 · 雷纹铜范'
data=die.data
xyz=np.empty(3*len(data.vertices),dtype=np.float32)
data.vertices.foreach_get('co',xyz)
v=xyz.reshape((-1,3))
x=np.abs(v[:,0]);y=v[:,1]; pi=np.pi
def wire(d,w=.024):
 return np.sqrt(np.clip(1-(d/w)**2,0,1))
def arc(a,b,r,s=1):
 return wire(np.hypot(x-a,(y-b)*s)-r)
def line(a,b,c,d,r=.024):
 t=np.clip(((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2),0,1)
 return wire(np.hypot(x-a-t*(c-a),y-b-t*(d-b)),r)
z=wire(x-.948,.022)+wire(abs(y)-.95,.022)
z+=wire(abs(abs(y)-.84)-.059,.013)+wire(y+.795-.048*np.cos(x*9*pi),.019)
z+=wire(y-.848,.04)*(.46+.48*np.cos(x*20*pi))
z+=arc(.375,.106,.167,1.35)+arc(.375,.106,.244,1.3)
z+=1.8*wire(np.hypot(x-.36,y-.11),.09)
for curve in [[0,-.38,.085,.38],[.085,.38,.32,.52],[.32,.52,.57,.36],[.57,.36,.79,.49],[.79,.49,.74,.66],[.74,.66,.58,.58],[.18,.105,.07,.19],[.49,-.075,.65,-.195],[.65,-.195,.78,.02],[.78,.02,.73,.24],[.73,.24,.84,.28],[0,-.61,.31,-.55],[.31,-.55,.47,-.31],[.47,-.31,.25,-.24],[.25,-.24,.21,-.38],[.21,-.38,.3,-.405],[.68,-.45,.83,-.62],[.83,-.62,.855,-.32]]:
 z+=line(*curve,.03)
for q in range(3):z+=line(.155+.099*q,-.575,.168+.088*q,-.703,.02)
z+=wire(np.abs(y+.021*np.cos(16*x))-.728,.011)
z+=.8*arc(.66,-.397,.153)+.87*arc(.66,-.397,.08)
z+=.042*(np.cos(v[:,0]*223+y*319)+np.cos(x*407-y*153)+np.cos(x*87+76*y))
v[:,2]=.03+z*.018
data.vertices.foreach_set('co',xyz)
data.update()
bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_plane_add(size=2)
receiver=bpy.context.object
receiver.name='双螭 · 平面法线'
mat=bpy.data.materials.new('铜范烘焙')
mat.use_nodes=True
node=mat.node_tree.nodes.new('ShaderNodeTexImage')
im=node.image=bpy.data.images.new('双螭',1024,1024,alpha=False)
im.colorspace_settings.name='Non-Color'
mat.node_tree.nodes.active=node
receiver.data.materials.append(mat)
die.select_set(True)
bpy.ops.object.bake(type='NORMAL',normal_space='TANGENT',use_selected_to_active=True,cage_extrusion=.24,max_ray_distance=.45,margin=0)
im.filepath_raw=os.path.abspath('dist/v41/pbr/twin.png')
im.file_format='PNG'
im.save()
im.pack()
print('BAKED',len(data.polygons)*2,im.filepath_raw)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('build/bronze.blend'),compress=True)

im.scale(256,256)
im.filepath_raw=os.path.abspath('dist/v41/pbr/die.png')
im.save()
