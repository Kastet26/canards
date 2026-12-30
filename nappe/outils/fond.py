"""Le lit de la rivière : galets roulés et gravier, 200 × 130 cm d'un seul tenant (rien ne se répète sur la table)."""
from socle import *
import time
sortie = sys.argv[1]; px = float(sys.argv[2]) if len(sys.argv) > 2 else 12.8; ech = int(sys.argv[3]) if len(sys.argv) > 3 else 48
L, H = (200, 130) if len(sys.argv) < 5 else (float(sys.argv[4]), float(sys.argv[5]))
t = time.time(); neuf(L, H, px, ech, transp=False, soleil=2.7, ciel=.85)
rd = random.Random(7)

def pierre():
    m = Mat('pierre'); info = m.n('ShaderNodeObjectInfo'); g = m.n('ShaderNodeNewGeometry'); co = m.n('ShaderNodeTexCoord')
    teinte = m.rampe((0, lin('#6f7a7c')), (.12, lin('#a39c8c')), (.24, lin('#c9b592')), (.36, lin('#8d7f6c')), (.48, lin('#d8cdb8')), (.58, lin('#a8794f')), (.68, lin('#7d8a86')), (.78, lin('#b79a72')), (.86, lin('#8a5f49')), (.93, lin('#ece6da')), (1, lin('#5c6468')))
    m.lie(info, 'Random', teinte, 'Fac')
    gros = m.n('ShaderNodeTexNoise', Scale=1.6, Detail=5.0, Roughness=.62); m.lie(co, 'Object', gros, 'Vector')
    fin = m.n('ShaderNodeTexNoise', Scale=9.0, Detail=6.0, Roughness=.75); m.lie(co, 'Object', fin, 'Vector')
    a = m.melange('OVERLAY', .55); m.lie(teinte, 'Color', a, 1); m.lie(gros, 0, a, 2)
    b = m.melange('OVERLAY', .5); m.lie(a, 0, b, 1); m.lie(fin, 0, b, 2)
    # quelques veines de quartz
    vague = m.n('ShaderNodeTexWave', Scale=.32, Distortion=11.0, Detail=4.0); m.lie(co, 'Object', vague, 'Vector'); vr = m.rampe((.965, (0, 0, 0)), (.995, (.8, .8, .8))); m.lie(vague, 0, vr, 'Fac')
    sel = m.n('ShaderNodeMath', {'operation': 'GREATER_THAN'}); mul = m.n('ShaderNodeMath', {'operation': 'MULTIPLY'}); h = m.n('ShaderNodeTexWhiteNoise', {'noise_dimensions': '1D'}); m.lie(info, 'Random', h, 'W'); m.lie(h, 'Value', sel, 0); sel.inputs[1].default_value = .88
    m.lie(sel, 0, mul, 0); m.lie(vr, 0, mul, 1); c = m.melange('MIX', 0); m.lie(mul, 0, c, 0); m.lie(b, 0, c, 1); c.inputs[2].default_value = (*lin('#e9e3d6'), 1)
    # un voile d'algues par endroits
    alg = m.n('ShaderNodeTexNoise', Scale=.045, Detail=3.0); m.lie(g, 'Position', alg, 'Vector'); ar = m.rampe((.52, (0, 0, 0)), (.72, (.55, .55, .55))); m.lie(alg, 0, ar, 'Fac'); d = m.melange('MIX', 0); m.lie(ar, 0, d, 0); m.lie(c, 0, d, 1); d.inputs[2].default_value = (*lin('#6f8a4a'), 1)
    m.lie(d, 0, m.p, 'Base Color'); m.set(Roughness=.42); bump = m.n('ShaderNodeBump', Strength=.25, Distance=.06); m.lie(fin, 0, bump, 'Height'); m.lie(bump, 0, m.p, 'Normal'); return m
def sable():
    m = Mat('sable'); g = m.n('ShaderNodeNewGeometry'); n = m.n('ShaderNodeTexNoise', Scale=2.4, Detail=8.0, Roughness=.8); m.lie(g, 'Position', n, 'Vector')
    r = m.rampe((.3, lin('#7d6a4c')), (.55, lin('#b59b6e')), (.75, lin('#dcc79c'))); m.lie(n, 0, r, 'Fac'); m.lie(r, 0, m.p, 'Base Color'); m.set(Roughness=.8)
    b = m.n('ShaderNodeBump', Strength=.8, Distance=.25); m.lie(n, 0, b, 'Height'); m.lie(b, 0, m.p, 'Normal'); return m
P = pierre(); S = sable()
M = [galet(i, plat=rd.uniform(.38, .72), bosse=rd.uniform(.1, .24), n=4 if i < 14 else 3, mat=P) for i in range(34)]
pose(maille('sol', [(-L, -H, -.35), (L, -H, -.35), (L, H, -.35), (-L, H, -.35)], [(0, 1, 2, 3)], S))
k = L * H / 26000
pts = semis(L, H, [(1.9, 3.6, int(1500 * k)), (1.1, 1.9, int(7000 * k)), (.55, 1.1, int(26000 * k)), (.28, .55, int(60000 * k))], serre=.9)
print('galets', len(pts), round(time.time() - t), 's', flush=True)
for x, y, r in pts:
    m = M[rd.randrange(14)] if r > 1.2 else M[rd.randrange(14, 34)]
    pose(m, (x, y, r * rd.uniform(.02, .3) + (.0 if r > 1 else -.05)), (rd.uniform(-.22, .22), rd.uniform(-.22, .22), rd.uniform(0, 6.3)), r * rd.uniform(1.0, 1.12))
rendu(os.path.join(sortie, 'fond.png')); print('fini', round(time.time() - t), 's')
