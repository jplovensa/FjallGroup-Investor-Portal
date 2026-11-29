"""Render Fjäll's illustrative shell assembling in one Blender studio scene.
Usage: blender -b -t 8 -P scripts/render_shell_assembly.py -- /path/to/frames
Add a frame number after the output directory for a single review frame.
"""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

destination, *preview = sys.argv[sys.argv.index('--') + 1:]
destination = Path(destination)
destination.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 7
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 2
scene.cycles.transparent_max_bounces = 4
scene.render.resolution_x = 960
scene.render.resolution_y = 540
scene.render.resolution_percentage = 100
scene.render.fps = 18
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.compression = 12
scene.world.use_nodes = True
background = scene.world.node_tree.nodes.get('Background')
background.inputs[0].default_value = (.16, .22, .20, 1)
background.inputs[1].default_value = .48
scene.view_settings.view_transform = 'AgX'


def material(name, color, roughness=.65, metallic=0, texture=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    bsdf = nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metallic
    if texture:
        coord = nodes.new('ShaderNodeTexCoord')
        noise = nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = texture
        noise.inputs['Detail'].default_value = 2
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = .24
        bump.inputs['Distance'].default_value = .011
        links.new(coord.outputs['Object'], noise.inputs['Vector'])
        links.new(noise.outputs['Fac'], bump.inputs['Height'])
        links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return mat


board = material('Deep green model board', (.043, .072, .061), .83, texture=19)
ground = material('Evergreen studio', (.025, .045, .038), .9)
slab = material('Mineral plinth', (.31, .31, .27), .82, texture=48)
clad = material('GX-100 mineral facing', (.58, .56, .47), .88, texture=97)
core = material('Illustrative light EPS core', (.78, .76, .64), .86, texture=140)
timber = material('Smoked timber finish', (.23, .109, .048), .64, texture=76)
timber_alt = material('Smoked timber variation', (.28, .142, .068), .61, texture=63)
dark = material('Charcoal building frame', (.045, .059, .053), .39, .38)
cap = material('Charcoal roof finish', (.072, .081, .073), .51, .24, texture=62)
seam = material('Standing seam detail', (.117, .132, .119), .36, .30)
brass = material('Survey line inlay', (.38, .49, .35), .51, .15)
glass = material('Tinted glazing', (.255, .41, .35), .19, .17)
glass.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value = .30

movers = []


def block(size, at, mat, bevel=.018, start=None, end=None, offset=(0, 0, 0), group=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at)
    obj = bpy.context.object
    obj.dimensions = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new('Softened edges', 'BEVEL')
        mod.width = bevel
        mod.segments = 2
        obj.modifiers.new('Weighted corner normals', 'WEIGHTED_NORMAL')
    if group is not None:
        obj.parent = group
        obj.location = at
    if start is not None:
        movers.append((obj, Vector(at), Vector(offset), start, end))
    return obj


def make_shell(group=None, animate=True):
    def part(size, at, mat, start=0, end=0, offset=(0, 0, 0), bevel=.018):
        return block(size, at, mat, bevel, start if animate and end else None, end, offset, group)

    part((9.8, 5.15, .24), (0, 0, .12), slab, .08, .66, (0, 0, .3), bevel=.06)
    for i in range(30):
        part((.309, 4.92, .07), (-4.59 + .317*i, 0, .28), timber_alt if i%5==1 else timber, .45 + i*.013, .92 + i*.013, (0, .29, .18), bevel=.008)
    for row, y in enumerate((-2.39, 2.39)):
        for i, x in enumerate((-4.6, -2.3, 0, 2.3, 4.6)):
            t = 1.25 + .13*i + .25*row
            part((.15, .15, 2.62), (x, y, 1.63), dark, t, t+.8, (0, 0, 1.2))
        part((9.58, .21, .21), (0, y, 2.97), dark, 1.95+row*.3, 3.05+row*.15, (0, y*.32, 1.1))
    for i, x in enumerate((-4.6, -2.3, 0, 2.3, 4.6)):
        part((.15, 4.85, .17), (x, 0, 2.94), dark, 2.15+i*.10, 3.15+i*.08, (0, 0, 1.6))

    # The front cutaway keeps the distinct core and facings legible in motion.
    for i in range(6):
        x = -3.86 + 1.53*i
        t = 3.35 + .15*i
        part((1.51, .105, 2.49), (x, -2.34, 1.58), core, t, t+1.10, (0, -1.75, .47))
        for a in (-1, 1):
            part((1.505, .029, 2.485), (x, -2.34+a*.067, 1.58), clad, t, t+1.10, (0,-1.75,.47), bevel=.008)
    for side, x in enumerate((-4.63, 4.63)):
        for i in range(3 if side==0 else 1):
            y = -1.55 + i*1.53
            t = 3.55 + .25*i
            part((.149, 1.509, 2.49), (x,y,1.58), clad, t,t+1.25,(-1.72 if side==0 else 1.65,0,.53))
    for i in range(4):
        t = 4.57 + .20*i
        x = -1.72 + i*1.81
        part((1.77, .024, 2.31), (x,2.415,1.51), glass, t,t+.92,(0,1.75,.28), bevel=.006)
        part((.058, .075, 2.43), (x+.887,2.435,1.53), dark, t,t+.92,(0,1.75,.28))
    part((2.10,.15,2.49),(-3.55,2.39,1.59),clad,4.40,5.39,(0,1.6,.35))
    part((7.24,.09,.081),(1.04,2.43,2.72),dark,4.79,5.52,(0,1.75,.28))
    part((.027,2.94,2.30),(4.675,.76,1.51),glass,4.91,5.68,(1.66,0,.30),bevel=.006)

    for i in range(4):
        x=-3.81+i*2.54
        t=6.05+i*.25
        part((2.53,5.57,.14),(x,0,3.20),cap,t,t+1.39,(0,0,2.10),bevel=.036)
        for line in range(6):
            part((.028,5.48,.035),(x-1.12+line*.44,0,3.289),seam,t,t+1.39,(0,0,2.10),bevel=.005)
    for i in range(6):
        part((.1, .027, .24), (-4.32+.125*i, 2.48, 2.85), timber_alt, 5.1,5.55,(0,.55,.12), bevel=.004)


block((120,120,.2),(0,0,-.59),ground,0)
block((21.8,15.2,.41),(-.45,-.86,-.26),board,.14)
for x in (-10.92,10.03):
    block((.018,14.32,.009),(x,-.86,-.049),brass,0)
for y in (-7.98,6.25):
    block((20.95,.018,.009),(-.45,y,-.049),brass,0)
make_shell()
replica = bpy.data.objects.new('Repeat-site shell', None)
scene.collection.objects.link(replica)
make_shell(replica, animate=False)

bpy.ops.object.camera_add()
camera = bpy.context.object
camera.data.type = 'ORTHO'
scene.camera = camera


def area(name, at, energy, size, tint, target=(0,0,0)):
    bpy.ops.object.light_add(type='AREA', location=at)
    obj=bpy.context.object
    obj.name=name
    obj.data.energy=energy
    obj.data.shape='DISK'
    obj.data.size=size
    obj.data.color=tint
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()


area('Warm studio key',(1,5,9),2100,6,(1,.87,.73))
area('Soft frontal fill',(-9,2,6),900,7,(.76,.90,1))
area('Rim light',(4,-7,7),2300,7,(.87,1,.90))


def ease(t):
    t=max(0,min(1,t))
    return t*t*(3-2*t)


def update(frame):
    t=(frame-1)/18
    for obj, at, delta, start, end in movers:
        obj.hide_render = t < start
        obj.location = at + delta*(1-ease((t-start)/(end-start)))
    expand=ease((t-8.65)/2.2)
    replica.hide_render = t < 8.7
    for part in replica.children:
        part.hide_render=t < 8.7
    replica.location=(-5.5,-4.96,-2.7+2.7*expand)
    replica.scale=(.69,)*3
    yaw=.50+.26*ease(t/8.0)+.12*expand
    camera.location=(16*math.sin(yaw),16*math.cos(yaw),8.8+3.0*expand)
    center=Vector((2.65-2.20*expand,.00-2.40*expand,1.58))
    camera.rotation_euler=(center-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.ortho_scale=17.7+5.3*expand


frames=[int(preview[0])] if preview else range(1,217)
for frame in frames:
    update(frame)
    scene.render.filepath=str(destination / f'{frame:04d}.png')
    if not Path(scene.render.filepath).exists():
        bpy.ops.render.render(write_still=True)
