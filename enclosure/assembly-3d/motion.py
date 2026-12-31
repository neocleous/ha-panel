#!/usr/bin/env python3
"""Does any part of the guide pass through another? Reads what motion.mjs wrote.

    node enclosure/assembly-3d/motion.mjs /tmp/w && python3 enclosure/assembly-3d/motion.py /tmp/w [step ...]
    needs numpy, trimesh, scipy, open3d

At every sampled moment each moving body is measured against everything that is there: how deep one lies in the other.
Leads may push each other aside, and the envelopes are coarse, so between two leads and between a lead and an envelope the limit is 1.3 and 0.6.
A lead at the lip of its own clip: 1.3 (LIP).
A hit is a depth more than LIMIT over the depth when seated (threads, inserts and sockets overlap when seated).
Bodies named _env are the enclosure model's envelopes of bought parts, so the depth there is on the safe side.
"""
import json, sys
import numpy as np, trimesh, open3d as o3d
LIMIT = .3; SOFT = 1.3
OWN = {'LEAD_USB_RESP':'RESP_usbc_plug_env'}       # a lead and the plug that is a body of its own
PRINTED=('HOUSING','SLAB','FLOOR','SPKBOX','RESP_CARRIER','CRADLE','RADAR_HOLDER','BME_HOOD','GROMMET','MIC_CLAMP','TOUCH_CLIP','CABLE_CLIP')
RAYS=np.array([[.3723,.4729,.8032],[-.5311,.6177,.2913],[.7019,-.3391,-.5517],[-.2207,-.7713,.4591],[.1127,.0931,-.9713]]);RAYS/=np.linalg.norm(RAYS,axis=1)[:,None]
class Body:
    def __init__(s,d,n,step=1.0):
        p=np.fromfile(f'{d}/{n}.p','f4').reshape(-1,3);i=np.fromfile(f'{d}/{n}.i','u4').reshape(-1,3)
        m=trimesh.Trimesh(p,i,process=False);m.merge_vertices(merge_tex=True,merge_norm=True,digits_vertex=3)
        m.update_faces(m.nondegenerate_faces())
        if not n.startswith(PRINTED):
            cc=trimesh.graph.connected_components(m.face_adjacency,nodes=np.arange(len(m.faces)))
            F=m.faces.copy();t=m.triangles;v=np.einsum('ij,ij->i',t[:,0],np.cross(t[:,1],t[:,2]))
            for c in cc:
                if v[c].sum()<0:F[c]=F[c][:,::-1]
            m=trimesh.Trimesh(m.vertices,F,process=False)
        s.n=n;s.m=m;s.nrm=m.face_normals
        s.sc=o3d.t.geometry.RaycastingScene();s.sc.add_triangles(np.asarray(m.vertices,'f4'),np.asarray(m.faces,'u4'))
        rng=np.random.default_rng(1);k=max(200,min(60000,int(m.area/step**2)))
        q,f=trimesh.sample.sample_surface(m,k,seed=1)
        e=m.vertices[m.edges_unique];L=np.linalg.norm(e[:,1]-e[:,0],axis=1)
        E=[m.vertices]
        for a in (.25,.5,.75):E.append(e[L>step][:,0]*(1-a)+e[L>step][:,1]*a)
        s.pts=np.vstack([q]+E).astype('f4')
        s.lo,s.hi=m.bounds
    def depth(s,P):
        """depth>0 inside, for points P in this body's own frame"""
        P=np.asarray(P,'f4');d=np.zeros(len(P));k=np.all((P>s.lo-.01)&(P<s.hi+.01),1)
        if not k.any():return d
        Q=P[k];vote=np.zeros(len(Q),int);todo=np.arange(len(Q))
        for j,RAY in enumerate(RAYS):
            q=Q[todo]
            if not len(q):break
            r=np.hstack([q,np.tile(RAY.astype('f4'),(len(q),1))]).astype('f4')
            x=s.sc.list_intersections(o3d.core.Tensor(r));ri=x['ray_ids'].numpy();pi=x['primitive_ids'].numpy()
            w=np.bincount(ri,weights=np.sign(s.nrm[pi]@RAY),minlength=len(q)) if len(ri) else np.zeros(len(q))
            vote[todo]+=w>.5
            if j==0:todo=todo[w>.5]      # only the points called inside get the other rays
        a=vote>=4
        if a.any():
            o=np.zeros(len(Q));o[a]=s.sc.compute_distance(o3d.core.Tensor(Q[a])).numpy();d[k]=o
        return d
def clash(A,Ta,B,Tb):
    """greatest depth of A in B or B in A, and where (world)"""
    (Ra,ta),(Rb,tb)=Ta,Tb
    # world boxes
    def wb(X,R,t):
        c=(X.lo+X.hi)/2;h=(X.hi-X.lo)/2;C=R@c+t;H=np.abs(R)@h;return C-H,C+H
    la,ha=wb(A,Ra,ta);lb,hb=wb(B,Rb,tb);lo=np.maximum(la,lb);hi=np.minimum(ha,hb)
    if np.any(hi-lo<=.05):return 0,None
    best=(0,None)
    for X,Rx,tx,Y,Ry,ty in((A,Ra,ta,B,Rb,tb),(B,Rb,tb,A,Ra,ta)):
        W=X.pts@Rx.T+tx;k=np.all((W>lo)&(W<hi),1)
        if not k.any():continue
        W=W[k];d=Y.depth((W-ty)@Ry)
        j=d.argmax()
        if d[j]>best[0]:best=(float(d[j]),W[j])
    return best


W=sys.argv[1];STEPS=json.load(open(W+'/steps.json'));only=set(map(int,sys.argv[2:]));_B={}
def body(n):
    if n not in _B:_B[n]=Body(W+'/mesh',n)
    return _B[n]
def T(m):
    m=np.array(m).reshape(3,4);return m[:,:3],m[:,3]
PLUG={'LCD_board LEAD_LCD_5V','PI_ADAPTER LEAD_PI_POWER'}      # plugged in
LIP={'LEAD_PIGTAIL_20V':'CRADLE_5807','LEAD_SPK_L':'SPKBOX_L','LEAD_SPK_R':'SPKBOX_R','LEAD_RADAR':'RADAR_HOLDER','LEAD_TOUCH':'RADAR_HOLDER'}   # a lead goes past its clip's lip one wire at a time, but is moved here as one
ONE=(np.eye(3),np.zeros(3))
lead=lambda n:n.startswith('LEAD')
def limit(a,b):
    if lead(b):a,b=b,a
    if lead(a) and OWN.get(a.split('@')[0])==b:return 99
    if lead(a) and LIP.get(a.split('@')[0].split('~')[0])==b:return SOFT
    if a.startswith('LEAD_BME680') and b in ('BME_HOOD','SPKBOX_R'):return .6      # four loose wires, drawn as one bundle, in the gap between the two
    return SOFT if lead(a) and lead(b) else .6 if lead(a) and b.endswith('_env') else LIMIT
def at(it,j,u):                       # body j of an item at its time u: (name, pose)
    i=int(np.abs(np.array(it['us'])-u).argmin())
    return (it['shapes'][i] if it['shapes'] else it['n'][j]),T(it['ms'][i])
hits=0;seated=[]
for s in STEPS:
    si=s['no']
    if only and int(si[:-1]) not in only:continue
    res={}
    L=[b for b in s['still'] if '@' in b['n']]                        # leads lying ready must lie clear, too
    for a,b in enumerate(L):
        for o in s['still']:
            if o in L or OWN.get(b['n'].split('@')[0])==o['n']:continue
            d,w=clash(body(b['n']),T(b['m']),body(o['n']),T(o['m']))
            if d>1.6 and not (o['n']+' '+b['n'].split('@')[0]) in PLUG:res[b['n'],o['n']]=(d,1,w,0)
    for a,it in enumerate(s['items']):
        end_=it['slot'];bare=lambda n:n.split('@')[0]
        others=[(b['n'],lambda u,b=b:(b['n'],T(b['m']))) for b in s['still'] if b['until']>end_]
        for b,o in enumerate(s['items']):
            if b==a or it['fast'] and o['fast'] or o['n']==it['n']:continue
            for j,n in enumerate(o['n']):
                if o['until'][j]<=it['slot']:continue              # it went on in a later move
                if o['slot']+o['len']<=it['slot']:others.append((n,lambda u,o=o,j=j:at(o,j,1)))
                elif o['slot']==it['slot']:
                    if b>a:others.append((n,lambda u,o=o,j=j:at(o,j,u)))
                elif o['show']:others.append((n,lambda u,o=o,j=j:at(o,j,0)))
        for j,n in enumerate(it['n']):
            for on,f in others:
                if bare(on)==bare(n) and not it['fast']:continue
                end=None;best=(0,0,None)
                for u in it['us'][::-1]:
                    m,P=at(it,j,u);om,oP=f(u);d,w=clash(body(m),P,body(om),oP)
                    if end is None:end=d
                    if d>best[0]:best=(d,u,w)
                if best[0]>end+limit(n,on):res[n+(f'#{a}' if it['fast'] else ''),on]=(*best,end)
                elif end>.6:seated.append((si,n,on,round(end,1)))
        for k in [k for k in _B if '~' in k and not k.startswith(tuple(x for o in s['items'] for x in o['n']))]:del _B[k]
    hits+=len(res);print(f"{si} {s['t']}: {'free' if not res else str(len(res))+' hits'}",flush=True)
    for (n,o),(d,u,w,e) in sorted(res.items(),key=lambda r:-r[1][0]):print(f"     {n} in {o}: {d:.1f} deep at {u:.2f}, seated {e:.1f}, near {np.round(w).astype(int).tolist()}",flush=True)
if '-s' in sys.argv or not only:print('\nseated deeper than 0.6:',*[f'\n     {r[0]}: {r[1]} in {r[2]} {r[3]}' for r in seated])
sys.exit(1 if hits else 0)
