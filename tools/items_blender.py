import bpy, sys, math, os
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; OUT,SIZE,SAMPLES=a[0],int(a[1]),int(a[2]); NAMES=a[3:]
R=math.radians
def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return [x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c]+[1]
def mat(h,rough=.45,metal=0,coat=0,emit=0):
    m=bpy.data.materials.new('m'); m.use_nodes=True
    b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=lin(h); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if coat: b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.12
    if emit: b.inputs['Emission Color'].default_value=lin(h); b.inputs['Emission Strength'].default_value=emit
    return m
root=None
def fin(o,m,bev=0,seg=4,smooth=True):
    o.data.materials.append(m)
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=R(35)
        o.modifiers.new('w','WEIGHTED_NORMAL')
    if smooth and hasattr(o.data,'polygons'):
        for p in o.data.polygons: p.use_smooth=True
    o.parent=root; return o
def box(s,l,m,bev=.05,rot=(0,0,0),seg=4):
    bpy.ops.mesh.primitive_cube_add(size=1,location=l,rotation=[R(x) for x in rot]); o=bpy.context.object
    o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return fin(o,m,bev,seg)
def cyl(r,d,l,m,rot=(0,0,0),bev=.02,v=64):
    bpy.ops.mesh.primitive_cylinder_add(vertices=v,radius=r,depth=d,location=l,rotation=[R(x) for x in rot]); return fin(bpy.context.object,m,bev,3)
def ball(s,l,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=1,location=l,rotation=[R(x) for x in rot]); o=bpy.context.object; o.scale=s
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return fin(o,m)
def tor(R1,r,l,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R1,minor_radius=r,major_segments=96,minor_segments=24,location=l,rotation=[R(x) for x in rot]); return fin(bpy.context.object,m)
def poly(pts,y,d,m,bev=.03,seg=4):
    """outline in X/Z, front face at y, thickness d going back"""
    n=len(pts); area=sum(pts[i][0]*pts[(i+1)%n][1]-pts[(i+1)%n][0]*pts[i][1] for i in range(n))
    if area<0: pts=pts[::-1]
    v=[(x,y,z) for x,z in pts]+[(x,y+d,z) for x,z in pts]
    f=[list(range(n)),list(range(2*n-1,n-1,-1))]+[[i,i+n,(i+1)%n+n,(i+1)%n] for i in range(n)]
    me=bpy.data.meshes.new('p'); me.from_pydata(v,[],f); me.update(); o=bpy.data.objects.new('p',me); bpy.context.collection.objects.link(o)
    return fin(o,m,bev,seg)
def tube(pts,r,m,cyclic=False,smooth=True):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; c.use_fill_caps=True; c.resolution_u=24
    s=c.splines.new('BEZIER' if smooth else 'POLY')
    if smooth:
        s.bezier_points.add(len(pts)-1)
        for p,q in zip(s.bezier_points,pts): p.co=q; p.handle_left_type=p.handle_right_type='AUTO'
    else:
        s.points.add(len(pts)-1)
        for p,q in zip(s.points,pts): p.co=(*q,1)
    s.use_cyclic_u=cyclic; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o); c.materials.append(m); o.parent=root; return o
def text(t,size,l,m,rot=(90,0,0),d=.012):
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.size=size; c.extrude=d; c.align_x='CENTER'; c.align_y='CENTER'
    c.font=bpy.data.fonts.load('C:/Windows/Fonts/arialbd.ttf',check_existing=True)
    o=bpy.data.objects.new('t',c); bpy.context.collection.objects.link(o); o.location=l; o.rotation_euler=[R(x) for x in rot]; c.materials.append(m); o.parent=root; return o
def cut(o,c):
    b=o.modifiers.new('x','BOOLEAN'); b.operation='DIFFERENCE'; b.object=c; b.solver='EXACT'; o.modifiers.move(len(o.modifiers)-1,0); c.hide_render=True; c.hide_viewport=False; c.display_type='WIRE'

def money():
    g,g2,pap,band,dk=mat('#3fae5a',.55),mat('#8fe08f',.5),mat('#dff2cf',.7),mat('#d8ff3e',.4,coat=.4),mat('#1f6f3a',.5)
    def bundle(x,y,z,rz):
        global root; keep=root; e=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(e); e.location=(x,y,z); e.rotation_euler=(0,0,R(rz)); e.parent=keep; root=e
        for i in range(9): box((2.1-(i%2)*.025,1.0-(i%2)*.025,.042),(((i*37)%5-2)*.006,((i*23)%5-2)*.006,-.18+i*.045),pap if i%2 else g,.008,seg=2)
        box((2.1,1.0,.03),(0,0,.215),g,.01)
        box((1.92,.84,.012),(0,0,.235),g2,.004); box((1.84,.76,.014),(0,0,.237),g,.004)
        cyl(.3,.02,(-.0,0,.243),g2,bev=.005)
        for sx in(-1,1): text('100',.22,(sx*.72,0,.245),g2,(0,0,0),.006)
        box((.44,1.03,.5),(0,0,.008),band,.02); text('$',.4,(0,0,.262),dk,(0,0,0),.008); text('$',.3,(0,-.518,.0),dk,(90,0,0),.008)
        root=keep
    bundle(-.05,.1,-.5,6); bundle(.08,.0,.0,-7); bundle(-.02,.02,.5,10)
    return (28,0,-32)
def deagle():
    st,dk,gr,br=mat('#c9cede',.24,.95),mat('#4a4760',.35,.8),mat('#1d1a28',.6),mat('#d8ff3e',.35,coat=.5)
    s=poly([(-1.55,.28),(-1.55,.72),(-1.42,.8),(1.1,.8),(1.3,.7),(1.3,.28)],-.17,.34,st,.05)
    poly([(-1.3,.82),(-1.3,.9),(1.0,.9),(1.0,.82),(1.0,.76),(-1.3,.76)],-.07,.14,dk,.015)
    f=poly([(-1.46,.3),(-1.46,.12),(-.5,.06),(.4,.06),(.62,-.02),(1.18,-.04),(1.42,.1),(1.42,.3)],-.15,.3,dk,.04)
    poly([(.52,.05),(1.2,.05),(1.3,-.1),(1.56,-1.12),(1.44,-1.24),(.98,-1.24),(.88,-1.14),(.76,-.5),(.6,-.18)],-.19,.38,gr,.07)
    for i in range(6): box((.42,.4,.035),(1.07+i*.032,0,-.3-i*.13),mat('#35304a',.5),.012,(0,14,0))
    cyl(.09,.42,(1.12,0,-.2),br,(90,0,0),.02)
    tube([(.62,0,.02),(.58,0,-.32),(.3,0,-.42),(-.02,0,-.36),(-.1,0,.05)],.05,dk)
    tube([(.36,0,.05),(.3,0,-.1),(.33,0,-.25)],.05,st)
    for i in range(7): box((.035,.37,.38),(.72+i*.075,0,.52),dk,.008,(0,-12,0))
    box((.5,.36,.17),(-.15,0,.62),dk,.03)
    cyl(.12,.05,(-1.56,0,.54),dk,(0,90,0),.01); cyl(.075,.06,(-1.57,0,.54),mat('#08070c',.9),(0,90,0),.005)
    box((.16,.09,.1),(-1.25,0,.93),br,.02); box((.14,.2,.1),(.95,0,.93),dk,.02)
    poly([(1.2,.72),(1.5,.86),(1.56,.76),(1.36,.5),(1.26,.5)],-.06,.12,dk,.02)
    for x,z in((-1.0,.18),(.45,.16)): cyl(.05,.33,(x,0,z),st,(90,0,0),.01)
    text('MYRP .50',.17,(-.85,-.172,.5),dk,(90,0,0),.006)
    return (6,0,-24)
def medkit():
    red,dr,wh,dk,li=mat('#ff3d5a',.35,coat=.5),mat('#b81f3c',.45),mat('#ffffff',.35,coat=.3),mat('#2a2440',.4),mat('#d8ff3e',.35,coat=.4)
    box((2.2,1.0,.92),(0,0,-.42),red,.16,seg=6); box((2.2,1.0,.56),(0,0,.36),red,.16,seg=6); box((2.1,.92,.12),(0,0,.06),dr,.02)
    for x in(-.72,.72): box((.3,.12,.42),(x,-.5,.06),li,.05); box((.18,.06,.1),(x,-.58,.0),dk,.02)
    cyl(.47,.06,(0,-.5,-.02),wh,(90,0,0),.02); box((.58,.08,.2),(0,-.54,-.02),red,.03); box((.2,.08,.58),(0,-.54,-.02),red,.03)
    tube([(-.5,0,.6),(-.5,0,.86),(-.36,0,1.0),(.36,0,1.0),(.5,0,.86),(.5,0,.6)],.085,dk,smooth=False)
    for x in(-.5,.5): box((.26,.3,.12),(x,0,.66),dk,.04)
    for x in(-1,1):
        for z in(-.8,.55): box((.2,1.04,.2),(x*1.02,0,z),dr,.07)
    return (16,0,-28)
def armour():
    b,b2,dk,li=mat('#1f5fd6',.6),mat('#4a8bff',.55),mat('#1b1f3a',.55),mat('#d8ff3e',.4,coat=.4)
    body=[(-.42,.95),(-.36,.62),(-.18,.46),(.18,.46),(.36,.62),(.42,.95),(.82,.98),(.8,.55),(.98,.3),(1.02,-.95),(.9,-1.08),(-.9,-1.08),(-1.02,-.95),(-.98,.3),(-.8,.55),(-.82,.98)]
    poly(body,-.28,.34,b,.13,6); poly([(x*.97,z) for x,z in body],.2,.26,dk,.1,6)
    for x in(-.62,.62): tube([(x,-.15,.88),(x,-.05,1.08),(x,.15,1.1),(x,.32,.9)],.13,dk); box((.3,.12,.16),(x,-.3,.76),li,.04)
    poly([(-.6,.34),(.6,.34),(.72,.2),(.72,-.18),(-.72,-.18),(-.72,.2)],-.36,.12,b2,.05)
    box((.98,.05,.26),(0,-.38,.09),dk,.03); text('MYRP',.24,(0,-.41,.09),li,(90,0,0),.01)
    for i,x in enumerate((-.62,0,.62)): box((.5,.24,.6),(x,-.36,-.62),b2,.07); box((.52,.27,.2),(x,-.37,-.4),dk,.05); box((.14,.04,.1),(x,-.52,-.42),li,.02)
    for x in(-1,1): box((.12,.5,.5),(x*1.02,0,-.45),dk,.05)
    return (8,0,-24)
def materials():
    w,w2,me,li=mat('#c98645',.6),mat('#e0a25e',.6),mat('#4a4466',.35,.7),mat('#d8ff3e',.4,coat=.3)
    box((1.7,1.7,1.7),(0,0,0),mat('#8f5a2c',.7),.02)
    for k in range(5):
        z=-.68+k*.34; c=[w2,w,w2,w,w2][k]
        box((1.74,1.78,.31),(0,0,z),c,.03)
        box((.31,1.7,.06),(z,0,.87),c,.02)
    for sx in(-1,1):
        for sy in(-1,1): box((.3,.3,1.96),(sx*.8,sy*.8,0),w,.05)
        for z in(-.84,.84): box((1.5,.14,.28),(0,sx*.9,z),w,.04); box((.14,1.5,.28),(sx*.9,0,z),w,.04)
    box((1.85,.1,.27),(0,-.9,0),w2,.04,(0,42,0)); box((.1,1.85,.27),(.9,0,0),w2,.04,(42,0,0))
    for sx in(-1,1):
        for sy in(-1,1):
            for sz in(-1,1): box((.4,.4,.4),(sx*.82,sy*.82,sz*.82),me,.06)
    return (24,0,-38)
def pizza():
    cr,ch,pe,pe2,gr,sa=mat('#d98a3d',.6),mat('#ffc83d',.38,coat=.4),mat('#d93636',.4,coat=.3),mat('#a81f2a',.5),mat('#5fc23a',.5),mat('#c8391f',.5)
    def wedge(r,a0,a1,z,h,m,bev): 
        p=[(0,0)]+[(r*math.cos(R(a0+(a1-a0)*i/48)),r*math.sin(R(a0+(a1-a0)*i/48))) for i in range(49)]
        o=poly(p,-h/2,h,m,bev); o.rotation_euler=(R(-90),0,0); o.location=(0,0,z+h/2-h/2); bpy.context.view_layer.update(); return o
    import random; random.seed(4)
    def part(a0,a1,off,lift,tops):
        global root; keep=root; e=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(e); m=R((a0+a1)/2); e.location=(off*math.cos(m),off*math.sin(m),lift); e.parent=keep; root=e
        wedge(1.22,a0,a1,0,.14,cr,.02); wedge(1.12,a0,a1,.09,.05,sa,.01); wedge(1.08,a0,a1,.13,.08,ch,.03)
        n=int((a1-a0)/4)
        tube([(1.2*math.cos(R(a0+2+(a1-a0-4)*i/n)),1.2*math.sin(R(a0+2+(a1-a0-4)*i/n)),.08+.01*math.sin(i*2.1)) for i in range(n+1)],.15,cr)
        for r,an in tops:
            x,y=r*math.cos(R(an)),r*math.sin(R(an)); cyl(.2,.06,(x,y,.19),pe,(random.uniform(-4,4),random.uniform(-4,4),0),.025); tor(.185,.022,(x,y,.21),pe2)
        for _ in range(int((a1-a0)/16)):
            an=random.uniform(a0+9,a1-9); r=random.uniform(.35,.98); box((.16,.06,.04),(r*math.cos(R(an)),r*math.sin(R(an)),.2),gr,.015,(0,0,random.uniform(0,180)))
        root=keep
    part(-42,270,0,0,[(.78,-15),(.8,30),(.8,75),(.78,122),(.8,165),(.78,210),(.8,250),(.3,60),(.32,170)])
    part(-86,-46,.42,.16,[(.82,-66),(.45,-66)])
    return (46,0,-12)
def lockpick():
    ye,st,dk,li,vi=mat('#ff9d1e',.35,coat=.6),mat('#d5d9e8',.22,.95),mat('#14121c',.6),mat('#d8ff3e',.35,coat=.5),mat('#ffb84a',.4,coat=.4)
    tube([(-.46,0,.1),(-.46,0,.7),(-.3,0,1.0),(0,0,1.12),(.3,0,1.0),(.46,0,.7),(.46,0,.1)],.12,st)
    box((1.6,.62,1.3),(0,0,-.42),ye,.18,seg=6); box((1.34,.66,1.04),(0,0,-.42),vi,.12,seg=5)
    cyl(.3,.1,(0,-.34,-.34),li,(90,0,0),.03); cyl(.1,.12,(0,-.35,-.28),dk,(90,0,0),.01); poly([(-.05,-.3),(.05,-.3),(.09,-.54),(-.09,-.54)],-.41,.1,dk,.01)
    def pick(ax,az,tail):
        d=Vector((ax,-.75,az)); s=Vector((0,-.3,-.3)); e=s+d
        tube([s,e],.045,st,smooth=False); h=e+d.normalized()*.6; tube([e-d.normalized()*.03,h],.12,li if tail else dk,smooth=False); tube([e-d.normalized()*.04,e+d.normalized()*.06],.14,st,smooth=False)
    pick(.85,-.05,1); pick(.55,-.62,0)
    return (8,0,-20)
def skin():
    sk,ha,su,su2,sh,ti,gl,li=mat('#e8a777',.5),mat('#2b1d1a',.55),mat('#231e38',.6),mat('#372f58',.55),mat('#ffffff',.5),mat('#6b3df0',.4,coat=.3),mat('#07060b',.08,coat=1),mat('#d8ff3e',.35,coat=.5)
    t=[(-.3,.02),(-.55,-.1),(-1.0,-.24),(-1.22,-.5),(-1.32,-1.3),(1.32,-1.3),(1.22,-.5),(1.0,-.24),(.55,-.1),(.3,.02)]
    poly(t,-.42,.84,su,.24,8)
    poly([(-.3,.02),(.3,.02),(.0,-1.2)],-.45,.1,sh,.01)
    poly([(-.09,-.1),(.09,-.1),(.07,-.24),(.15,-1.0),(0,-1.2),(-.15,-1.0),(-.07,-.24)],-.5,.07,ti,.02)
    for s in(-1,1):
        poly([(s*.3,.05),(s*.52,-.08),(s*.62,-.42),(s*.5,-.5),(s*.58,-.62),(s*.04,-1.24),(s*.0,-1.2)],-.52,.09,su2,.02)
        poly([(s*.02,-.03),(s*.3,.1),(s*.3,-.12),(s*.14,-.22)],-.52,.08,sh,.015)
    box((.24,.03,.12),(.82,-.44,-.62),li,.02,(0,-6,0))
    cyl(.27,.5,(0,.02,.12),sk,(0,0,0),.02)
    h=ball((.47,.52,.6),(0,-.03,.72),sk); box((.62,.7,.42),(0,-.1,.42),sk,.2,seg=8)
    for s in(-1,1): ball((.08,.13,.16),(s*.48,.02,.66),sk)
    hb=ball((.52,.56,.52),(0,.07,.88),ha); c=box((1.4,1.0,1.0),(0,-.62,.5),ha,0); cut(hb,c); c2=box((1.4,1.6,.8),(0,-.1,.3),ha,0); cut(hb,c2)
    ball((.45,.32,.2),(.03,-.3,1.2),ha,(12,8,0)); box((.09,.26,.3),(-.47,-.1,.86),ha,.03); box((.09,.26,.3),(.47,-.1,.86),ha,.03)
    for s in(-1,1): poly([(s*.05,.86),(s*.43,.88),(s*.41,.68),(s*.3,.6),(s*.14,.61),(s*.06,.72)],-.6,.08,gl,.03); box((.05,.6,.05),(s*.47,-.28,.82),gl,.015); box((.28,.06,.06),(s*.22,-.53,.95),ha,.02,(0,s*-5,0))
    box((.14,.06,.05),(0,-.57,.82),gl,.015); ball((.075,.12,.13),(0,-.56,.62),sk); box((.26,.04,.035),(0,-.47,.38),mat('#a55a48',.5),.015)
    return (4,0,-16)

def carton(w,d,h,l,rz,label=True,side='#c98645',top='#dba164'):
    """a cardboard box with tape and a label"""
    global root; keep=root; e=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(e); e.location=l; e.rotation_euler=(0,0,R(rz)); e.parent=keep; root=e
    c,t,tape,wh,dk=mat(side,.7),mat(top,.7),mat('#d8ff3e',.35,coat=.4),mat('#ffffff',.6),mat('#14121c',.6)
    box((w,d,h),(0,0,0),c,.05); box((w*.985,d*.485,.03),(0,-d*.25,h/2),t,.01); box((w*.985,d*.485,.03),(0,d*.25,h/2),t,.01)
    box((w*1.006,.26,.04),(0,0,h/2+.012),tape,.01); box((.03,.26,h*.38),(w/2,0,h*.31),tape,.01); box((.03,.26,h*.38),(-w/2,0,h*.31),tape,.01)
    if label:
        box((w*.42,.03,h*.42),(-w*.2,-d/2-.005,-h*.08),wh,.01)
        for i in range(3): box((w*(.3-.06*i),.02,h*.035),(-w*(.2+.03*i),-d/2-.025,h*(.02-.09*i)),dk,.004)
        for i in range(2): poly([(w*(.22+.16*i)-.09,h*.02),(w*(.22+.16*i)+.09,h*.02),(w*(.22+.16*i),h*.2)],-d/2-.03,.03,dk,.005); box((.06,.02,h*.2),(w*(.22+.16*i),-d/2-.015,-h*.08),dk,.004)
    root=keep
def parcel1():
    carton(2.0,1.4,1.0,(0,0,0),0); return (24,0,-34)
def parcel2():
    carton(2.2,1.7,1.2,(0,0,-.6),0); carton(1.4,1.1,.75,(-.15,.05,.4),16,True,'#6b3df0','#8159ff'); return (20,0,-34)
def parcel3():
    carton(1.7,1.6,1.3,(-.9,.1,-.65),4); carton(1.5,1.5,1.1,(.85,-.1,-.75),-8,True,'#6b3df0','#8159ff'); carton(1.6,1.3,.9,(-.75,.05,.47),-10,True,'#e0a25e','#efbb80'); carton(.95,.9,.65,(.75,-.1,.14),12)
    return (18,0,-28)

ITEMS=dict(parcel1=parcel1,parcel2=parcel2,parcel3=parcel3,money=money,deagle=deagle,skin=skin,medkit=medkit,armour=armour,materials=materials,pizza=pizza,lockpick=lockpick)
for name in NAMES:
    bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
    root=bpy.data.objects.new('root',None); sc.collection.objects.link(root)
    rx,ry,rz=ITEMS[name](); 
    # turn the object, keep the camera still; light is the same for every item
    from mathutils import Euler
    root.rotation_euler=(Euler((R(rx),0,0)).to_matrix()@Euler((0,0,R(rz))).to_matrix()).to_euler()
    cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); cam.data.lens=70; cam.rotation_euler=(R(90),0,0); cam.location=(0,-9,0); sc.camera=cam
    def area(l,size,power,col):
        d=bpy.data.lights.new('l','AREA'); d.size=size; d.energy=power; d.color=lin(col)[:3]; o=bpy.data.objects.new('l',d); o.location=l; o.rotation_euler=(-Vector(l)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
    area((-3.5,-5,5),3,620,'#fff4e6'); area((4.5,-3.5,.5),3,170,'#c9b8ff'); area((4,4,3),2.5,900,'#8d5cff'); area((-4.5,3.5,1),2.5,500,'#d8ff3e')
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; bg=next(n for n in w.node_tree.nodes if n.type=='BACKGROUND'); bg.inputs[0].default_value=lin('#8f86b8'); bg.inputs[1].default_value=.45
    sc.render.engine='CYCLES'; sc.cycles.samples=SAMPLES; sc.cycles.use_denoising=True; sc.cycles.device='CPU'; sc.render.threads_mode='FIXED'; sc.render.threads=5
    sc.render.film_transparent=True; sc.view_settings.view_transform='Standard'
    sc.render.resolution_x=sc.render.resolution_y=SIZE; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'
    # fit
    from bpy_extras.object_utils import world_to_camera_view as w2c
    bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
    P=[]
    for o in sc.objects:
        if o.type in('MESH','CURVE','FONT') and not o.hide_render:
            e=o.evaluated_get(dg); me=e.to_mesh(); P+=[(o.matrix_world@v.co) for v in me.vertices]; e.to_mesh_clear()
    for _ in range(3):
        q=[w2c(sc,cam,p) for p in P]; x0,x1=min(p.x for p in q),max(p.x for p in q); y0,y1=min(p.y for p in q),max(p.y for p in q)
        dist=-cam.location.y; view=dist*36/70
        cam.location.x+=((x0+x1)/2-.5)*view; cam.location.z+=((y0+y1)/2-.5)*view; cam.location.y*=max(x1-x0,y1-y0)/.94; bpy.context.view_layer.update()
    sc.render.filepath=os.path.join(OUT,name+'.png'); bpy.ops.render.render(write_still=True); print('DONE',name)
