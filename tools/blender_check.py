import bpy,glob,math
for p in sorted(glob.glob("models/*/*.glb")):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=p)
    bpy.context.scene.frame_set(6)
    a=next(e for e in bpy.context.scene.objects if e.type=='ARMATURE')
    e=next(e for e in bpy.context.scene.objects if e.type=='MESH')
    assert len(a.data.bones)>=2 and len(e.data.vertices)>0 and len(bpy.data.actions)>=1
    assert all(math.isfinite(t) for t in e.dimensions)
    print("IMPORT_OK",p,len(a.data.bones),len(bpy.data.actions),tuple(round(t,2) for t in e.dimensions))
