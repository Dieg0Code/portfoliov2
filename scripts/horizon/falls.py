"""Draw the Salto de Rininahue like an engraving: ink, paper, no greys.

Usage: python scripts/horizon/falls.py   (standard library only, about a second)
Writes public/horizon/rininahue.svg (what stays still) and
src/components/home/salto-water.ts (what moves). The layout follows
Diego's own footage (public/archive/rininahue-waterfall.mp4) and photos from the
water: two falls, the river's own on the left and a free fall beside it.
"""
import gzip, json, math, random, re
from pathlib import Path
R=random.Random(11); INK,PAPER,VIOLET='#0f0f10','#fcf9f1','#7862d8'; out=[]
f=lambda v:f'{v:.1f}'.rstrip('0').rstrip('.') if '.' in f'{v:.1f}' else f'{v:.1f}'
def P(pts,close=False): return 'M'+'L'.join(f'{f(x)} {f(y)}' for x,y in pts)+('Z' if close else '')
def S(pts):  # smooth open curve through points
    d=f'M{f(pts[0][0])} {f(pts[0][1])}'
    for i in range(1,len(pts)-1):
        mx,my=(pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2;d+=f'Q{f(pts[i][0])} {f(pts[i][1])} {f(mx)} {f(my)}'
    return d+f'L{f(pts[-1][0])} {f(pts[-1][1])}'
def fill(d,c): out.append(f'<path d="{d}" fill="{c}" stroke="none"/>')
def line(d,w,c=INK): 
    if d: out.append(f'<path d="{d}" stroke-width="{w:g}"'+('' if c==INK else f' stroke="{c}"')+'/>')
def lerp(pts,x):
    for (a,b),(c,d) in zip(pts,pts[1:]):
        if a<=x<=c: return b+(d-b)*(x-a)/(c-a)
    return pts[0][1] if x<pts[0][0] else pts[-1][1]

def crown(x,y,r,sq=.82,dark=.5,over=()):
    """One mass of leaves: ragged edge drawn only in the shade, hachures raked down its dark side."""
    h=[(R.uniform(.05,.13),k,R.random()*6.3) for k in (2,3,5)]
    rad=lambda a:r*(1+sum(m*math.sin(k*a+p) for m,k,p in h))
    n=max(12,int(r*3.1)); ring=[]
    for k in range(n):
        a=k*2*math.pi/n+R.uniform(-.06,.06); q=rad(a)*(1.07 if k%2 else .93)*R.uniform(.95,1.05)
        ring.append((x+q*math.cos(a),y+q*sq*math.sin(a),a))
    fill(P([p[:2] for p in ring],True),PAPER)
    # the edge: whole in the shade, a few leaves where the light falls
    thin=thick=''
    for k in range(n):
        ax,ay,a=ring[k];bx,by,_=ring[(k+1)%n]; lit=math.cos(a)*.62-math.sin(a)*.72
        if any(math.hypot(ax-p,(ay-q)/.82)<c*.84 for p,q,c in over): continue
        if R.random()<(.42 if lit>.35 else .75 if lit>-.1 else 1):
            t=f'M{f(ax)} {f(ay)}Q{f((ax+bx)/2+math.cos(a)*.9)} {f((ay+by)/2+math.sin(a)*.8)} {f(bx)} {f(by)}'
            if lit<-.25: thick+=t
            else: thin+=t
    # hachures: rows of short raked cuts that swell toward the lower left
    lobes=[(R.uniform(-.45,.5)*r,R.uniform(-.5,.35)*r*sq,R.uniform(.38,.6)*r) for _ in range(3)]
    v=-r*sq;row=0
    while v<r*sq:
        u=-r+R.random()
        while u<r:
            px,py=u+R.uniform(-.25,.25),v+R.uniform(-.5,.5);q=math.hypot(px,py/sq)/rad(math.atan2(py/sq,px))
            if q<.9 and not any(math.hypot(x+px-a,(y+py-b)/.82)<c*.84 for a,b,c in over):
                g=-px/r*.6+py/(r*sq)*.7
                for lx,ly,lr in lobes:
                    e=math.hypot(px-lx,py-ly)/lr
                    if e<1: g=g*.45+((-(px-lx)*.6+(py-ly)*.7)/lr)*.75;break
                g+=(dark-.5)+R.uniform(-.13,.13)
                if g>.06:
                    L=min(3.4,1.1+g*2.6)*R.uniform(.8,1.2);c=.25+px/r*.35
                    t=f'M{f(x+px)} {f(y+py-L/2)}l{f(-L*.42-c*.5)} {f(L)}'
                    if g>.40: thick+=t
                    else: thin+=t
            u+=1.3
        v+=2.1;row+=1
    line(thin,.42);line(thick,.8)

def grove(items):
    """Draw back to front. (x, y, r, squash, dark) is a clump of leaves, a string is a ready path.
    Strokes that a nearer clump would cover are never cut."""
    cl=[(i,c) for i,c in enumerate(items) if not isinstance(c,str)]
    for i,c in enumerate(items):
        if isinstance(c,str): line(c,.9);continue
        x,y,r,q,d=c
        crown(x,y,r,q,d,[(b[0],b[1],b[2]*min(1,b[3]/.82)) for j,b in cl if i<j<i+90 and abs(b[0]-x)<b[2]+r and abs(b[1]-y)<b[2]*1.3+r])

def coihue(x,y,h,w,dark=.5):
    """A tall native tree: a straight trunk, loose clouds of leaves stacked along it. y is the foot."""
    lean=R.uniform(-.06,.06)*h;it=[S([(x,y),(x+lean*.4,y-h*.45),(x+lean,y-h*.8)])]
    n=max(3,round(h/w*1.9));tone=R.choice((-.2,-.08,0,.1,.24))
    for k in range(n):
        t=.2+.72*k/(n-1);bw=w*.5*(.78+.34*math.sin(math.pi*t)-.34*t*t)
        for sd in ((-1,1) if k<n-1 else (0,)):
            cx=x+lean*t+sd*bw*R.uniform(.3,.6);cy=y-h*t+R.uniform(-2.5,2.5)
            it.append((cx,cy,max(3,bw*R.uniform(.72,.98)),R.uniform(.66,.92),dark+tone+(-.2 if sd>0 else .16 if sd<0 else -.12)+.3*(.55-t)))
    return it

def wood(rows):
    """Rows of trees from the back to the front."""
    out_=[]
    for foot,x0,x1,hh,ww,dk in rows:
        x=x0+R.uniform(0,5)
        while x<x1:
            w=ww*R.uniform(.75,1.3);h=hh(x)*R.uniform(.78,1.2);out_.append((foot(x)+R.uniform(-3,3),coihue(x,foot(x)+R.uniform(-3,3),max(10,h),w,dk+R.uniform(-.14,.14))));x+=w*R.uniform(.72,1.12)
    return [c for _,t in out_ for c in t]

L_=lambda *p:(lambda x:lerp(p,x))

# ---- the cordillera, far off: hairlines only, so the air between shows
Q=random.Random(5)
def range_(pts,rough,w,dens,deep,wide,ink=INK):
    """A ridge cut by spurs and ravines. The light comes from the right: every spur is dark on its left."""
    cuts=[pts[0][0]-wide]
    while cuts[-1]<pts[-1][0]+2*wide: cuts.append(cuts[-1]+wide*Q.uniform(.6,1.45))
    lean=[Q.uniform(-.35,.55) for _ in cuts];big=[Q.uniform(.45,1.25) for _ in cuts]
    def spur(x,down):          # which spur, and where across it (0 left foot, 1 right foot)
        for i in range(len(cuts)-1):
            l=cuts[i]+lean[i]*down+1.6*math.sin(down/5+i);r_=cuts[i+1]+lean[i+1]*down+1.6*math.sin(down/5+i+1)
            if l<=x<r_: return i,(x-l)/(r_-l)
        return 0,.9
    ridge=[];x=pts[0][0]
    while x<=pts[-1][0]:
        i,u=spur(x,0);ridge.append((x,lerp(pts,x)-rough*big[i]*(u/.55 if u<.55 else (1-u)/.45)**1.2+Q.uniform(-.3,.3)));x+=1.5
    fill(P(ridge+[(ridge[-1][0],150),(ridge[0][0],150)],True),PAPER);line(P(ridge),w*1.5,ink)
    top_=lambda v:lerp(ridge,v);fine=bold='';x=pts[0][0]
    while x<pts[-1][0]:
        down=.8+Q.random()*2
        while down<deep:
            y=top_(x)+down;i,u=spur(x,down);l=Q.uniform(2.4,5.2)*(1-.4*down/deep)
            dark=(1-u/.55 if u<.55 else 0)*big[i]                  # deepest in the ravine
            if u<.55 and Q.random()<dens*(1.15-down/deep)*(.55+.6*big[i]):
                q=P([(x,y),(x-l*(.28-.3*lean[i]),y+l)])
                if dark>.62: bold+=q
                else: fine+=q
            elif u>.6 and Q.random()<.07*(1-down/deep): fine+=P([(x,y),(x+l*.3,y+l*.8)])
            down+=l+Q.uniform(.4,1.6)
        x+=1.35
    line(fine,w,ink);line(bold,w*1.45,ink)
range_([(56,60),(92,45),(118,31),(136,41),(158,24),(180,38),(198,31),(234,48)],5,.5,.85,32,15,VIOLET)
range_([(56,76),(104,61),(140,67),(186,55),(234,64)],3.5,.42,.7,16,18)
range_([(560,64),(606,46),(652,32),(690,44),(736,28),(758,46),(780,60),(802,82),(822,100),(846,112),(930,116),(985,116),(1050,113),(1100,115),(1138,108),(1166,97),(1186,88),(1206,78)],5.5,.5,.85,40,24,VIOLET)
range_([(600,78),(700,64),(745,73),(782,90),(822,110),(866,120),(980,122),(1050,119),(1120,121),(1170,114),(1206,105)],3.5,.42,.7,22,27)

# ---- behind the notch: the valley the river comes from, small and pale
grove(wood([(L_((96,84),(210,84)),92,214,lambda x:27,15,.12),(L_((96,93),(210,93)),92,214,lambda x:20,14,.28)]))
fill('M112 90L196 90L196 100L112 100Z',PAPER)
line('M118 92.5h22M146 91.6h30M126 95h40M172 94.4h14',.5)

# ---- left bank
bankL=L_((-6,62),(40,66),(80,76),(112,92),(128,112),(134,140))
fill('M-6 150'+''.join(f'L{x} {f(bankL(x)-16)}' for x in range(-6,125,8))+'L128 108L134 128L139 141L60 146Z',INK)
grove(wood([(L_((-6,56),(60,60),(100,78),(122,96)),-6,108,lambda x:48-x*.14,23,.36),(L_((-6,86),(60,90),(118,110)),-8,116,lambda x:42-x*.1,24,.5),(L_((-6,114),(60,117),(128,128)),-6,124,lambda x:38-x*.08,23,.62),(L_((-6,141),(70,142),(134,142)),-8,128,lambda x:34-x*.08,22,.74)]))
grove([(118,88,7,.8,.5),(122,97,7,.8,.6),(127,107,7,.8,.6),(129,118,6.5,.8,.7),(131,129,6.5,.8,.75)]+[(x,142+R.uniform(-3,1)-(x>96)*2,R.uniform(5,9),.7,.8) for x in range(-2,134,8)])

# ---- the wall of forest over the cave and down the right bank
lip=[(214,92),(224,76),(238,62),(262,54),(300,54),(350,58),(400,64),(440,70),(480,72),(520,76),(560,88),(600,106),(640,120),(720,134),(800,142),(870,147)]
crest=[(206,70),(236,48),(262,40),(300,36),(360,34),(430,36),(500,42),(560,54),(620,72),(680,92),(740,110),(800,126),(860,140)]
fill('M206 100'+''.join(f'L{x} {y-9 if x<700 else y+3}' for x,y in crest)+'L870 146L600 140L440 130L240 134Z',INK)
def pole(x,y,h):
    lean=R.uniform(-2.5,2.5);it=[S([(x,y),(x+lean*.3,y-h*.5),(x+lean,y-h)])]
    for t in (.62,.74,.86,.97):
        sd=R.choice((-1,1))*(t<.95);cx,cy=x+lean*t+sd*R.uniform(2,4.5),y-h*t;it+=[P([(x+lean*(t-.07),y-h*(t-.07)),(cx,cy)]),(cx,cy,R.uniform(2.4,3.9),.62,.62)]
    return it
for x,h in [(250,30),(292,32),(303,26),(338,31),(377,30),(389,24),(431,33),(470,32),(481,26),(532,34),(573,33),(612,30),(676,31),(728,27)]: grove(pole(x,lerp(crest,x)-4,min(h,lerp(crest,x)-8)))
hC=lambda x:lerp([(206,22),(260,33),(320,31),(420,33),(520,33),(620,30),(700,27),(780,21),(860,12)],x)
grove(wood([(lambda x:lerp(crest,x),212,846,lambda x:hC(x)*.8,23,.3),(lambda x:min(lerp(crest,x)+22,lerp(lip,x)+9),216,850,lambda x:hC(x)*.9,22,.46),(lambda x:lerp(lip,x)+9,300,560,lambda x:19,19,.6)]))
def slope(k): return lambda x:min(lerp(crest,x)+20+k*18,lerp([(520,84),(560,96),(600,114),(640,126),(720,137),(800,143),(870,146)],x)+3)
grove(wood([(slope(1),536,846,lambda x:hC(x)*.95,22,.56),(slope(2),560,800,lambda x:hC(x)*.95,22,.66),(slope(3),590,740,lambda x:hC(x)*.9,20,.76)]))

# ---- far bank, downstream
fill('M850 146'+''.join(f'L{x} {f(135+1.5*math.sin(x/60))}' for x in range(870,1201,15))+'L1200 142Z',INK)
grove(wood([(lambda x:140+1.2*math.sin(x/60),850,1204,lambda x:11+3*math.sin(x/37)+2*math.sin(x/13),11,.4)]))
grove([(x,142.5+R.uniform(-1,.5),R.uniform(2.5,4.5),.6,.72) for x in range(846,1204,6)])

# ---- the cave
arch=[(226,136),(229,112),(236,92),(250,78),(272,70),(300,67),(332,70),(362,78),(390,91),(412,108),(424,126)]
rim=[(212,136),(216,104),(224,80),(240,64),(268,56),(300,55),(340,59),(380,66),(420,76),(436,90)]
fill('M'+'L'.join(f'{x} {y}' for x,y in rim)+'L438 130'+''.join(f'L{x} {y}' for x,y in arch[::-1])+'Z',PAPER)
thin=thick=''
for k in range(9):
    x=218+R.random()*5
    while x<430:
        w=R.uniform(5,16);q=[]
        for i in range(4):
            u=min(432,x+w*i/3);a0,b0=lerp(rim,u),lerp(arch,u);q.append((u,a0+(b0-a0)*(k+.5)/9+R.uniform(-.7,.7)))
        if R.random()<.52+.06*k:
            if k>4 or R.random()<.3: thick+=S(q)
            else: thin+=S(q)
        x+=w+R.uniform(1,4)
line(thin,.5);line(thick,1.05)
fill(S(arch)+'L424 130L330 133L226 137Z',INK)
CX,CY=318,137;d1=d2=''
for k in range(16):
    s=.965-k*.05;a=math.pi*1.02
    while a<math.pi*1.99:
        ln=R.uniform(.03,.2);side=.55+.45*math.cos(a)
        if R.random()<(.98-.055*k)*side:
            pts=[(CX+105*s*math.cos(a+ln*i/4),CY+70*s*math.sin(a+ln*i/4)+R.uniform(-.5,.5)) for i in range(5)]
            if all(lerp(arch,u)+1.5<v<131 for u,v in pts):
                if k<5: d1+=S(pts)
                else: d2+=S(pts)
        a+=ln+R.uniform(.015,.06)
line(d1,.62,PAPER);line(d2,.42,PAPER)

# ---- basalt wall in the sun
foot=[(420,131),(480,134),(560,138),(640,141)]
face=lambda x:.62+.34*math.sin(x/19+1.2)+.14*math.sin(x/6.7)
for tier,(up,lo) in enumerate([(0,.55),(.42,1)]):
    x=420+tier*2
    while x<606:
        w=R.uniform(3.8,8.4);a0=lerp([(420,78),(450,70),(500,72),(540,84),(575,102),(606,124)],x);b0=lerp(foot,x)+2
        y=a0+(b0-a0)*up+R.uniform(-5,5)*(1 if tier else .6);bt=a0+(b0-a0)*lo+(0 if tier else 8);lit=max(0,min(1,face(x)+R.uniform(-.25,.25)));lean=(x-500)/420
        while y<bt:
            h=min(R.uniform(9,30),bt-y);j=R.uniform(-.7,.7);sl=lean*h*.25
            out.append(f'<path d="{P([(x+j,y),(x+w*.55+j,y-2.2),(x+w+j,y+.8),(x+w+sl,y+h),(x+sl,y+h)],True)}" fill="{PAPER}" stroke-width="{.8 if lit<.4 else .5}"/>')
            d='';cut=w*(.92-.74*lit)
            for k in range(int(h/1.2)):
                yy=y+1+k*1.2;q=sl*k*1.2/h
                if R.random()>.06+.3*lit: d+=f'M{f(x+.2+j+q)} {f(yy)}l{f(max(.8,cut*R.uniform(.8,1.1)))} {f(-.7)}'
            line(d,.98-.4*lit)
            if R.random()<.5: line(f'M{f(x+w*.57)} {f(y+1)}L{f(x+w*.55+sl)} {f(y+h-1)}',.45)
            y+=h
        x+=w

# ---- the pool, and the river leaving to the right
F1,B1=158,137;F2,B2=272,137          # the river's fall, the free fall
shore=[(424,130),(480,133),(540,137),(620,140.5),(700,143),(800,145),(870,145.5),(940,144),(1040,143.5),(1200,143)]
fill('M0 143L60 145L134 140L226 136L330 132L424 129'+''.join(f'L{x} {y}' for x,y in shore)+'L1200 171L0 171Z',PAPER)
yy=130.
while yy<171:
    t=(yy-130)/41;x=lerp([(130,412),(133,330),(136,228),(138,176),(141,126),(144,-2)],yy) if yy<144 else -2;thin=thick=''
    while x<1201:
        if x>424 and yy<lerp(shore,x)+1.2: x+=6;continue
        cave=math.exp(-((x-340)/88)**2)*max(0,1-(yy-130)/27)
        right=max(0,1-(yy-lerp(shore,x))/(8+13*math.exp(-((x-650)/170)**2)))*(x>424)*(.62+.25*math.sin(x/31+yy*.9))
        near=max(0,1-(yy-143)/18)*(x<112)*(.85+.15*math.sin(x/17+yy));dk=max(cave,right,near)
        if abs(x-F2)<13+R.uniform(-5,5) and yy<160: dk*=.15
        foam=math.hypot((x-F1-14*t)/(56+50*t),(yy-B1)/21)
        L=R.uniform(6,24)*(1+.5*t)*(1 if x<900 else 1.4)
        if math.hypot((x-F1)/46,(yy-B1)/6.5)<1 or math.hypot((x-F2)/22,(yy-B2)/4)<1 or (x<F2<x+L and abs(yy-B2)<4): x+=3;continue
        if foam<1:
            L*=.45
            if R.random()>.25+.6*foam: x+=L+3;continue
        s_=f'M{f(x)} {f(yy)}q{f(L*.3)} {f(R.uniform(-.8,.8))} {f(L*.55)} 0q{f(L*.2)} {f(R.uniform(-.5,.5))} {f(L*.45)} 0'
        if dk>.34: thick+=s_
        elif dk>.16: thin+=s_
        elif R.random()<.8-.3*t-.18*math.sin(x/83+yy/6): thin+=s_
        x+=L+(R.uniform(.3,1.4) if dk>.34 else R.uniform(1,4) if dk>.16 else R.uniform(3,13))
    line(thick,1.2);line(thin,.5+.35*t);yy+=1.35+t*1.4

# ---- the stone beach
back=[(424,2),(470,7),(540,12),(620,12),(700,8),(790,4),(860,2)]
fill('M424 129'+''.join(f'L{x} {f(lerp(shore,x)-lerp(back,x))}' for x in range(430,861,15))+''.join(f'L{x} {f(lerp(shore,x)+.8)}' for x in range(860,423,-15))+'Z',INK)
st=[]
for _ in range(5000):
    x=R.uniform(430,860);r=(1.1+2.8*math.sin(math.pi*(x-430)/435))*R.uniform(.5,1.4);y=lerp(shore,x)-R.random()*lerp(back,x)+1
    if all(math.hypot(x-a,(y-b)*1.5)>(r+c)*.85 for a,b,c in st): st.append((x,y,r))
for x,y,r in sorted(st,key=lambda c:c[1]):
    n=7;a=R.random()*6;q=[(x+r*R.uniform(.85,1.2)*math.cos(a+k*6.283/n),y+r*.66*R.uniform(.85,1.15)*math.sin(a+k*6.283/n)) for k in range(n)]
    out.append(f'<path d="{P(q,True)}" fill="{PAPER}" stroke-width=".55"/>')
    if r>1.5: line(''.join(f'M{f(x-r*.75+k*.6)} {f(y-.15*r+k*.3)}l{f(r*.45)} {f(r*.35)}' for k in range(int(r*1.2))),.55)

# ---- the mossy buttress between the two falls
bt=[(178,142),(179,122),(182,104),(189,92),(200,86),(212,88),(222,97),(229,112),(233,128),(236,139)]
fill(S(bt)+'Z',PAPER);line(S(bt),.9);thin=thick=''
for k in range(31):
    yy=93+k*1.55+1;lft=lerp([(86,199),(92,189),(104,182),(122,179),(142,178)],yy);rgt=lerp([(88,212),(97,222),(112,229),(128,233),(142,236)],yy);x=lft+.6
    while x<rgt-1:
        u=(x-lft)/(rgt-lft);w=R.uniform(2,7)
        g=(abs(u-.66)*1.5 if u<.66 else (u-.66)*2.2)+.14*math.sin(yy/3.1+u)
        if R.random()<.55+g:
            st_=f'M{f(x)} {f(yy)}q{f(w*.5)} {f(1+.8*(.5-u))} {f(min(w,rgt-x))} {f(.9*(u-.4))}'
            if g>.34: thick+=st_
            else: thin+=st_
        x+=w+R.uniform(.4,2)
line(thin,.5);line(thick,1.1)
grove([(x,y,r,.7,d) for x,y,r,d in [(186,96,6,.7),(228,104,5,.7),(193,89,7,.5),(220,93,7,.55),(207,86,8,.4),(184,109,5.5,.8),(199,98,6,.6),(213,102,5.5,.6),(231,118,4,.8),(193,110,4,.75),(207,112,3.4,.6),(186,124,3.6,.8)]])

# ---- falling water
W=random.Random(3)
def fall(top,bot,mid,wid,strands,heavy):
    n=int((bot-top)/2.6);sd=lambda s:[(mid(y)+s*(wid(y)+R.uniform(-.8,.8)*(1+heavy)),y) for y in [top+i*(bot-top)/n for i in range(n+1)]]
    fill(P(sd(-1)+sd(1)[::-1],True),PAPER);runs=[]
    for k in range(strands):   # the strands themselves move, so they go to the page and not to the plate
        o=(k-(strands-1)/2)/(strands/2)*.95;y0=top+W.random()*5
        runs.append(S([(mid(v)+o*wid(v)+W.uniform(-.35,.35)*(1+heavy),v) for v in [y0+(bot-2-y0)*i/7 for i in range(8)]]))
    return runs
def cloud(x,y,r): return P([(x+r*(1+.09*math.sin(5*u+x))*math.cos(u),y+r*.62*(1+.09*math.sin(5*u+x))*math.sin(u)) for u in [i*.3 for i in range(21)]],True)
def boil(X,Y,puffs):
    for x,y,r in puffs: fill(cloud(X+x,Y+y,r),PAPER)
    line(''.join(S([(X+x+r*math.cos(u),Y+y+r*.6*math.sin(u)) for u in [a0+i*.2 for i in range(6)]]) for x,y,r in puffs for a0 in (R.uniform(1.8,2.6),) if r>3),.5)
    line(''.join(S([(X+x+r*.6*math.cos(u),Y+y+r*.4*math.sin(u)) for u in [3.4+i*.25 for i in range(5)]]) for x,y,r in puffs if r>5),.4)
# the river: low, wide, violent, thrown forward from the notch
rt=lambda y:(y-91)/(B1-91)
RIVER=fall(91,B1,lambda y:151+rt(y)**1.5*8,lambda y:19+rt(y)**1.7*9,22,1)
line('M130 91.4q10 -1.6 20 -.4q10 1 22 -.6',.8)
boil(F1,B1,[(-30,1,6),(-20,-3,8),(-8,-5.5,9),(5,-6,9.5),(17,-3.5,8.5),(28,0,7),(-12,3,12),(10,3,13),(34,3,5),(-36,3.5,4)])
drops=''
for _ in range(60):
    a=R.uniform(math.pi*1.08,math.pi*1.92);q=R.uniform(24,42);x,y=F1+q*math.cos(a),B1-4+q*.55*math.sin(a);drops+=f'M{f(x)} {f(y)}l{f(1.1*math.cos(a))} {f(.8*math.sin(a))}'
line(drops,.6)
# the free fall: one tall thread clear of the wall
T2=48;ft=lambda y:(y-T2)/(B2-T2)
FREE=fall(T2,B2,lambda y:264+ft(y)**.8*8,lambda y:5.2+ft(y)**.8*6.6,10,.2)
d=''
for x0,x1,dens in [(276,287,.75),(281,294,.55),(288,303,.4),(257,257,.35)]:
    y=lerp(arch,x0)+1
    while y<B2-5:
        z=y+R.uniform(3,13)
        if R.random()<dens: g=lambda v:x0+(x1-x0)*((v-66)/70)**.8 if v>66 else x0;d+=P([(g(y),y),(g(min(z,B2-4)),min(z,B2-4))])
        y=z+R.uniform(1.5,5)
line(d,.5,PAPER)
haze=''
for _ in range(230):   # mist lying on the water inside the cave
    q=abs(R.gauss(0,1));x=F2+q*42;y=131.5-abs(R.gauss(0,1))*6*math.exp(-q*.6)
    if x<416 and y>lerp(arch,x)+3: haze+=f'M{f(x)} {f(y)}h{f(R.uniform(1,4.5))}'
line(haze,.42,PAPER)
sp=''
for _ in range(60):
    a=R.uniform(math.pi*1.03,math.pi*1.97);q=R.uniform(11,27);x,y=F2+q*math.cos(a),B2-3+q*.62*math.sin(a)
    if x>238: sp+=f'M{f(x)} {f(y)}l{f(1.3*math.cos(a))} {f(.9*math.sin(a))}'
line(sp,.7,PAPER)
boil(F2,B2,[(-13,.5,4.5),(-9,-3.5,6.5),(0,-5,8),(9,-3.5,6.5),(16,.5,5),(0,1.5,14)])

dark_=''
for k in range(12):    # the column again, broken up by the pool
    y=143+k*2.3;w=11-k*.3
    if R.random()<.7: x=F2+R.uniform(-.8,.6)*w;dark_+=f'M{f(x)} {f(y)}q{f(1.2)} {f(R.uniform(-.6,.6))} {f(R.uniform(2,4.5))} 0'
    for sd in (-1,1): dark_+=f'M{f(F2+sd*(w+R.uniform(1,4)))} {f(y)}h{f(sd*R.uniform(4,11))}'
line(dark_,.5)

# ---- everything that hangs over the lip
hang=[]
for x in range(222,440,8):
    if abs(x-264)<9: continue
    y=lerp(rim,x)
    hang.append((x+R.uniform(-2,2),y+R.uniform(-3,2),R.uniform(5,9.5),.8,.5+R.uniform(-.1,.25)))
    if R.random()<.6: hang.append((x,y+R.uniform(5,11),R.uniform(2.2,4),1.5,.75))
for x in range(430,600,8):
    y=lerp([(430,74),(450,68),(500,70),(540,82),(575,100),(606,122)],x);hang.append((x,y+R.uniform(-4,3),R.uniform(5,9.5),.8,.45+R.uniform(-.1,.3)))
    if R.random()<.55: hang.append((x+2,y+R.uniform(8,22),R.uniform(2.5,4.5),1.5,.8))
hang+=[(253,50,7,.8,.6),(276,49,7.5,.8,.4),(264,42,7,.8,.4)]
grove(sorted(hang,key=lambda c:c[1]))
vines=''
for x in range(232,424,3):
    if abs(x-267)>10 and R.random()<.55: y=lerp(arch,x);vines+=S([(x,y-1),(x+R.uniform(-1,1),y+3),(x+R.uniform(-1.4,1.4),y+R.uniform(4,11))])
line(vines,.55,PAPER)
grove([(x,139+R.uniform(-2,3)-(x<600)*2,R.uniform(4,7),.75,.8) for x in (598,612,628,646,668,690,716,742,770,800)])

# ---- the cordillera again, broken up in the river
B=random.Random(9);d=''
for k in range(9):
    y=147+k*2.5
    for x0,x1,dens in [(815,900,.8),(900,1110,.35),(1110,1196,.75)]:
        x=x0+B.random()*14
        while x<x1:
            l=B.uniform(5,17)
            if B.random()<dens*(1-k/12): d+=f'M{f(x)} {f(y+B.uniform(-.5,.5))}q{f(l/2)} {f(B.uniform(-.7,.7))} {f(l)} 0'
            x+=l+B.uniform(5,16)
line(d,.8,VIOLET)

def log(x,y,x2,y2,w):
    n=math.hypot(x2-x,y2-y);nx,ny=-(y2-y)/n*w,(x2-x)/n*w;mx,my=(x+x2)/2+nx*.8,(y+y2)/2+ny*.8
    out.append(f'<path d="{S([(x+nx,y+ny),(mx+nx*.8,my+ny*.8),(x2+nx*.4,y2+ny*.4),(x2-nx*.4,y2-ny*.4),(mx-nx*.8,my-ny*.8),(x-nx,y-ny)])}Z" fill="{PAPER}" stroke-width=".7"/>')
    line(S([(x+nx*.5,y+ny*.5),(mx+nx*.45,my+ny*.45),(x2,y2)])+S([(x+nx*.1,y+ny*.1),(mx,my)]),.6)
for q in [(486,133,511,124,1.3),(494,135,522,129,1.1),(676,141,702,133,1.2)]: log(*q)

# ---- boulders at our feet
def boulder(x,y,w,h):
    n=13;o=[(x-w/2+w*i/(n-1),y-h*math.sin(math.pi*(.06+.88*i/(n-1)))**.62*R.uniform(.88,1.08)) for i in range(n)]
    o[0]=(x-w/2-1,y);o[-1]=(x+w/2+1,y);fill(P(o,True),PAPER)
    edge=lambda u:lerp(o,u);kx=x+w*R.uniform(-.12,.08);thin=thick=''
    u=x-w/2+1
    while u<x+w/2-1:                                   # planes: left face in shade, top in the sun, right face half-lit
        top_=edge(u);v=(u-(x-w/2))/w
        if u<kx: st0=top_+1+R.random()*2;ln=(y-st0)*R.uniform(.75,1);thick+=S([(u,st0),(u-1.2,st0+ln*.5),(u-1.6-w*.02,st0+ln)])
        else:
            st0=top_+(y-top_)*(.5+.25*math.sin(u/5.))+R.uniform(-1,1.5);thin+=S([(u,st0),(u+.8,(st0+y)/2),(u+1.8,y-R.random()*1.5)])
        u+=1.25 if u<kx else 1.7
    line(thin,.5);line(thick,1);line(P(o),1.1)
    m=edge(kx);line(S([(kx,m+.5),(kx+w*.05,m+(y-m)*.4),(kx-w*.02,m+(y-m)*.7),(kx+w*.04,y)]),1)
    for _ in range(3):
        a=x+w*R.uniform(.05,.36);b=edge(a)+(y-edge(a))*R.uniform(.15,.4);line(S([(a,b),(a+w*.05,b+1.2),(a+w*.1,b+.6)]),.5)
    line(''.join(f'M{f(x-w/2-R.uniform(1,7))} {f(y+.6+k*1.6)}h{f(w+R.uniform(2,12))}' for k in range(3)),1)
for b in [(512,151,17,6),(538,154,26,10),(790,154,22,7),(8,160,60,22),(52,164,40,15),(566,163,46,18),(612,168,58,25),(664,166,40,15),(700,172,52,17),(84,171,38,12),(752,173,34,10),(20,176,54,20)]: boulder(*b)

def pack(d):
    """Same path, relative and in tenths of a unit: about a third smaller."""
    if 'a' in d: return None
    d=re.sub(r'h(-?[\d.]+)',r'l\1 0',d);o='';x=y=sx=sy=0
    for c,a in re.findall(r'([MLQqlZ])([^MLQqlZ]*)',d):
        if c=='Z': o+='z';x,y=sx,sy;continue
        n=[round(float(v)*10) for v in re.findall(r'-?[\d.]+',a)]
        if c in 'MLQ': n=[v-(x if k%2==0 else y) for k,v in enumerate(n)]
        x+=n[-2];y+=n[-1];o+=c.lower()+''.join((' ' if k and v>=0 else '')+str(v) for k,v in enumerate(n))
        if c=='M': sx,sy=x,y
    return o
def shrink(tag):
    d=re.search(r' d="([^"]*)"',tag).group(1);p=pack(d)
    if p is None: return tag.replace('<path','<path transform="scale(10)"',1)
    return re.sub(r'stroke-width="([\d.]+)"',lambda m:f'stroke-width="{float(m[1])*10:g}"',tag.replace(d,p))

s=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 170"><g fill="none" stroke="{INK}" stroke-linecap="round" stroke-linejoin="round" transform="scale(.1)">'+''.join(map(shrink,out))+'</g></svg>'
(Path(__file__).resolve().parents[2]/'public'/'horizon'/'rininahue.svg').write_text(s)
print(len(out),'paths,',len(gzip.compress(s.encode())),'bytes gzipped')

# ---- the water that moves, handed to the page as data
def ring(rx,ry):
    """A ripple as it really looks: lopsided, wavering and broken."""
    a=W.random()*6.3;end=a+6.0;d='';ph=[W.random()*6.3 for _ in range(3)]
    while a<end:
        n=W.uniform(.45,1.35);m=max(4,int(n/.13))
        w=lambda u:1+.09*math.sin(2*u+ph[0])+.06*math.sin(5*u+ph[1])+.035*math.sin(9*u+ph[2])
        d+=S([(rx*w(u)*math.cos(u),ry*w(u)*math.sin(u)) for u in [a+n*i/m for i in range(m+1)]]);a+=n+W.uniform(.12,.5)
    return d
def puff(r):
    return P([(r*(1+.13*math.sin(5*u+r))*math.cos(u),-.72*r*(1+.13*math.sin(5*u+r))*abs(math.sin(u))**.8) for u in [math.pi*i/14 for i in range(15)]])
def stream(x0,x1,y,dy):
    ph=W.random()*6;return S([(x,y+dy*(x-x0)/(x1-x0)+.8*math.sin(x/9+ph)+.5*math.sin(x/4.3)) for x in range(x0,x1+1,6)])
water=dict(
 river=RIVER,free=FREE,
 rings=[ring(20,4.2),ring(22,4.6),ring(19,4),ring(21,4.4)],
 wash=[ring(42,6.5),ring(46,7),ring(40,6)],
 puffs=[[f(x),f(y),puff(q)] for x,y,q in [(134,139,6),(143,137,8),(153,136,9.5),(164,136,9),(175,138,8),(184,140,6),(262,138.5,5),(272,137.5,7),(282,138.5,5.5)]],
 current=[stream(*q) for q in [(196,480,146,1),(110,500,150.5,1),(118,496,155.5,2),(112,490,162,2),(300,496,140.5,1),(690,776,149,2),(812,1196,150,-1),(818,1200,155,0),(800,1200,160.5,0),(790,1200,166,0)]],
 glints=[stream(*q) for q in [(196,236,151,0),(408,462,147,0),(842,880,157,0),(960,1034,152,0),(1086,1134,163,0)]])
(Path(__file__).resolve().parents[2]/'src'/'components'/'home'/'salto-water.ts').write_text('/* Written by scripts/horizon/falls.py. Do not edit by hand. */\nexport const SALTO_WATER = '+json.dumps(water,indent=2)+' as const;\n',encoding='utf8')
