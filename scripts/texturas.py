"""Gera as texturas do 3D em public/tex.

Só precisa rodar de novo se quiser mudar a aparência da massa, do queijo etc.:
    pip install numpy scipy pillow && python scripts/texturas.py
"""
import os
import sys
from multiprocessing import Pool

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree

SAIDA = os.path.join(os.path.dirname(__file__), '..', 'public', 'tex')
os.makedirs(SAIDA, exist_ok=True)


def ruido(h, w, ly, lx, fmin, fmax, beta=1.8, seed=0):
    """Ruído fractal que repete sem emenda, com frequências em ciclos por unidade física."""
    rng = np.random.default_rng(seed)
    esp = np.fft.rfft2(rng.standard_normal((h, w)))
    fy = np.fft.fftfreq(h, ly / h)[:, None]
    fx = np.fft.rfftfreq(w, lx / w)[None, :]
    f = np.hypot(fx, fy)
    filtro = np.where((f >= fmin) & (f <= fmax), 1 / np.maximum(f, 1e-6) ** beta, 0)
    n = np.fft.irfft2(esp * filtro, (h, w))
    lo, hi = np.percentile(n, [1, 99])
    return np.clip((n - lo) / (hi - lo), 0, 1)


def grade(h, w, ly, lx):
    y, x = np.mgrid[0:h, 0:w]
    return (y + .5) / h * ly, (x + .5) / w * lx


def manchas(pts, raios, h, w, ly, lx, warp=None):
    """1 no centro de cada ponto, 0 na borda do raio. Repete nas bordas."""
    y, x = grade(h, w, ly, lx)
    if warp is not None:
        y, x = y + warp[0], x + warp[1]
    arv = cKDTree(np.mod(pts, [ly, lx]), boxsize=[ly, lx])
    q = np.stack([np.mod(y, ly).ravel(), np.mod(x, lx).ravel()], 1)
    d, i = arv.query(q, k=min(3, len(pts)))
    v = np.max(1 - d / np.asarray(raios)[i], axis=1)
    return np.clip(v, 0, 1).reshape(h, w)


def passo(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def cor(*c):
    return np.array(c, float)


def mistura(a, b, t):
    return a * (1 - t[..., None]) + b * t[..., None]


def rampa(v, paradas):
    xs = [p[0] for p in paradas]
    return np.stack([np.interp(v, xs, [p[1][k] for p in paradas]) for k in range(3)], -1)


def normal(alt, ly, lx, forca, repetir=True):
    h, w = alt.shape
    m = 'wrap' if repetir else 'edge'
    p = np.pad(alt, 1, mode=m)
    dy = (p[2:, 1:-1] - p[:-2, 1:-1]) * h / ly / 2 * forca
    dx = (p[1:-1, 2:] - p[1:-1, :-2]) * w / lx / 2 * forca
    n = np.stack([-dx, dy, np.ones_like(dx)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return n * 127.5 + 127.5


def salvar(nome, img, q=86):
    a = np.clip(img, 0, 255).astype(np.uint8)
    arq = os.path.join(SAIDA, nome + '.webp')
    Image.fromarray(a).save(arq, quality=q, method=6)
    print(f'{nome:18s}{a.shape} {os.path.getsize(arq) // 1024} KB')


def crosta():
    rng = np.random.default_rng(7)
    # crosta (u = volta, v = de dentro para baixo)
    H, W, LY, LX = 512, 4096, .5, 6.2832
    v, u = grade(H, W, LY, LX)
    v = v / LY
    calor = ruido(H, W, LY, LX, .3, 5, 1.4, 1)
    medio = ruido(H, W, LY, LX, 4, 30, 1.2, 2)
    fino = ruido(H, W, LY, LX, 30, 220, .7, 3)
    tosta = np.clip(.62 * calor + .38 * medio, 0, 1)
    topo = np.exp(-((v - .36) / .27) ** 2)
    c = rampa(v, [(0, (226, 168, 98)), (.18, (216, 140, 68)), (.4, (203, 118, 50)), (.62, (221, 158, 92)),
                  (.82, (238, 206, 156)), (1, (214, 164, 108))])
    c = mistura(c, cor(240, 204, 146), passo(.55, .2, tosta) * .6)
    c = mistura(c, cor(158, 76, 28), passo(.52, .86, tosta) * (.25 + .6 * topo))
    warp = ((ruido(H, W, LY, LX, 8, 60, 1, 4) - .5) * .03, (ruido(H, W, LY, LX, 8, 60, 1, 5) - .5) * .03)
    n = 2600
    pts = np.stack([rng.uniform(0, LY, n), rng.uniform(0, LX, n)], 1)
    poros = manchas(pts, rng.uniform(.006, .02, n), H, W, LY, LX, warp) * (.25 + .75 * topo)
    c = mistura(c, cor(120, 56, 22), passo(.1, .7, poros) * .62)
    n = 60
    pts = np.stack([np.clip(rng.normal(.17, .055, n), .03, .4), rng.uniform(0, LX, n)], 1)
    raios = rng.gamma(4, .011, n) + .018
    queima = manchas(pts, raios, H, W, LY, LX, (warp[0] * 1.6, warp[1] * 1.6))
    c = mistura(c, cor(142, 64, 22), passo(.0, .3, queima) * .8)
    c = mistura(c, cor(52, 24, 13), passo(.22, .62, queima) * .93)
    c = mistura(c, cor(24, 13, 9), passo(.6, .95, queima) * .8)
    farinha = passo(.62, .95, fino) * passo(.42, .7, v) * passo(1.02, .85, v)
    c = mistura(c, cor(250, 238, 218), farinha * .55)
    c *= (.9 + .2 * fino)[..., None]
    alt = .012 * medio + .0035 * fino + .013 * passo(0, .6, queima) - .006 * passo(.75, 1, queima) + .004 * poros
    salvar('crosta', c, 82)
    salvar('crosta_n', normal(gaussian_filter(alt, .8, mode='wrap'), LY, LX, 1.0), 84)


def queijo():
    rng = np.random.default_rng(7)
    # queijo derretido (projeção de cima, 2 unidades)
    N, L = 1024, 2.0
    lento = ruido(N, N, L, L, .5, 4, 1.5, 11)
    bolha = ruido(N, N, L, L, 4, 16, 1.2, 12)
    fino = ruido(N, N, L, L, 16, 120, .9, 13)
    c = mistura(np.full((N, N, 3), cor(250, 231, 178)), cor(240, 200, 120), passo(.35, .85, lento) * .8)
    c = mistura(c, cor(255, 246, 216), passo(.55, .95, bolha) * .55)
    oleo = passo(.58, .82, ruido(N, N, L, L, 2, 12, 1.1, 14))
    c = mistura(c, cor(232, 160, 66), oleo * .45)
    warp = ((ruido(N, N, L, L, 4, 22, 1.4, 15) - .5) * .055, (ruido(N, N, L, L, 4, 22, 1.4, 16) - .5) * .055)
    n = 190
    pts = rng.uniform(0, L, (n, 2))
    dour = manchas(pts, rng.gamma(3, .013, n) + .014, N, N, L, L, warp)
    c = mistura(c, cor(228, 150, 62), passo(.0, .34, dour) * .85)
    c = mistura(c, cor(190, 98, 36), passo(.3, .62, dour) * .85)
    c = mistura(c, cor(112, 52, 22), passo(.62, .95, dour) * .75)
    alt = .05 * lento + .034 * bolha + .003 * fino + .02 * passo(0, .7, dour)
    salvar('queijo', c * (.96 + .08 * fino)[..., None], 84)
    salvar('queijo_n', normal(gaussian_filter(alt, 1.2, mode='wrap'), L, L, 1.0), 84)
    # versão pizza: molho aparecendo por baixo
    furo = passo(.56, .74, ruido(N, N, L, L, 2, 14, 1.0, 17)) * (1 - passo(0, .3, dour))
    cm = mistura(c, cor(224, 120, 52), passo(.15, .6, furo) * .8)
    cm = mistura(cm, cor(188, 56, 24), passo(.5, 1, furo) * .8)
    salvar('queijo_molho', cm * (.96 + .08 * fino)[..., None], 84)


def molho():
    rng = np.random.default_rng(7)
    # molho de tomate
    N, L = 512, 1.0
    a = ruido(N, N, L, L, 1, 10, 1.3, 21)
    b = ruido(N, N, L, L, 10, 90, .8, 22)
    c = mistura(np.full((N, N, 3), cor(168, 30, 12)), cor(214, 72, 26), passo(.4, .9, a))
    c = mistura(c, cor(120, 16, 8), passo(.6, .95, b) * .5)
    n = 90
    erva = manchas(rng.uniform(0, L, (n, 2)), rng.uniform(.005, .011, n), N, N, L, L,
                   ((b - .5) * .012, (a - .5) * .012))
    c = mistura(c, cor(66, 74, 24), passo(.2, .5, erva) * .85)
    salvar('molho', c)
    salvar('molho_n', normal(gaussian_filter(.03 * a + .012 * b, 1, mode='wrap'), L, L, 1.0))


def cremes():
    rng = np.random.default_rng(7)
    # creme espatulado (chocolate, Nutella, doce de leite...)
    N, L = 1024, 2.0
    y, x = grade(N, N, L, L)
    y, x = y - 1, x - 1
    alt = .012 * ruido(N, N, L, L, .5, 4, 1.6, 31)
    wy = (ruido(N, N, L, L, .8, 5, 1.6, 32) - .5) * .16
    wx = (ruido(N, N, L, L, .8, 5, 1.6, 33) - .5) * .16
    r2 = np.random.default_rng(5)
    for k in range(64):
        ang = r2.uniform(0, 2 * np.pi)
        cy, cx = r2.uniform(-1, 1, 2)
        raio = r2.uniform(.3, .95)
        larg = r2.uniform(.08, .19)
        oy, ox = cy + np.sin(ang) * raio, cx + np.cos(ang) * raio
        dy, dx = y + wy - oy, x + wx - ox
        dist = np.hypot(dy, dx) - raio
        th = np.angle(np.exp(1j * (np.arctan2(dy, dx) - ang - np.pi)))
        comp = r2.uniform(.4, .95)
        dentro = passo(1, .72, np.abs(dist) / larg) * passo(1, .55, np.abs(th) / comp)
        perfil = .016 * (np.abs(dist) / larg) ** 2.2 + .0016 * np.sin(dist / larg * 7 + k)
        perfil += .02 * np.exp(-((np.abs(dist) / larg - .9) / .13) ** 2) * (dist > 0)
        base = .006 + r2.uniform(-.004, .006)
        alt = alt * (1 - dentro) + (base + perfil) * dentro
    alt = gaussian_filter(alt, 3)
    salvar('creme_n', normal(alt, L, L, 1.7, False), 88)
    cav = alt - gaussian_filter(alt, 14)
    cinza = np.clip(.86 + cav * 16, .55, 1.12) / 1.12
    salvar('creme', np.repeat((cinza * 255)[..., None], 3, 2), 84)
    # chocolate mesclado
    fluxo = x * 1.7 + 1.1 * np.sin(y * 2.4 + 1.1) + .55 * np.sin(x * 4.2 - y * 3.1)
    fluxo += (ruido(N, N, L, L, .5, 2.2, 2.2, 41) - .5) * 2.2
    onda = .5 + .5 * np.sin(fluxo * 5.2)
    clara = passo(.58, .7, onda)
    c = mistura(np.full((N, N, 3), cor(98, 48, 25)), cor(130, 72, 40), passo(.2, .6, onda))
    c = mistura(c, cor(240, 219, 168), clara)
    salvar('mesclado', c * cinza[..., None] * 1.08, 84)
    # creme maçaricado (chocolate branco tostado, mousse de limão)
    risco = ruido(N, N, L * 3.2, L, 1.6, 12, 1.1, 51)
    nuvem = ruido(N, N, L, L, 1, 7, 1.3, 52)
    q = passo(.5, .92, .6 * risco + .4 * nuvem)
    c = mistura(np.full((N, N, 3), cor(250, 236, 200)), cor(238, 200, 134), passo(.3, .8, nuvem) * .6)
    c = mistura(c, cor(214, 138, 62), passo(.1, .5, q) * .85)
    c = mistura(c, cor(128, 64, 26), passo(.5, 1, q) * .85)
    salvar('tostado', c * (.7 + .33 * cinza)[..., None], 84)


def grao():
    rng = np.random.default_rng(7)
    # grão fino geral
    N, L = 512, 1.0
    g = .5 * ruido(N, N, L, L, 6, 30, 1.0, 61) + .5 * ruido(N, N, L, L, 30, 200, .6, 62)
    salvar('grao_n', normal(gaussian_filter(g, .8, mode='wrap') * .02, L, L, 1.0), 86)


def fatias():
    rng = np.random.default_rng(7)
    # atlas das fatias (4 x 4, 512 px cada)
    C = 512
    yy, xx = np.mgrid[0:C, 0:C]
    py, px = (yy + .5) / C * 2.12 - 1.06, (xx + .5) / C * 2.12 - 1.06
    rr, tt = np.hypot(px, py), np.arctan2(py, px)
    F = lambda s, a, b, be=1.1: ruido(C, C, 2., 2., a, b, be, s)
    W2 = lambda s, k: ((F(s, 2, 14) - .5) * k, (F(s + 1, 2, 14) - .5) * k)
    cheio = lambda *c: np.full((C, C, 3), cor(*c))


    def pontos(n, rmin, rmax, seed, w=None, lim=1.0):
        g = np.random.default_rng(seed)
        p = g.uniform(0, 2.12, (n, 2))
        return manchas(p, g.uniform(rmin, rmax, n), C, C, 2.12, 2.12, w)


    cel, rel = [], []


    def fatia(c, a):
        cel.append(np.clip(c, 0, 255))
        rel.append(a)


    # 0 calabresa
    g1, g2 = pontos(130, .03, .085, 1, W2(70, .12)), pontos(340, .012, .034, 2, W2(72, .06))
    c = mistura(cheio(158, 34, 24), cor(196, 62, 40), F(73, 2, 12))
    c = mistura(c, cor(236, 178, 140), passo(.1, .5, g1) * .75)
    c = mistura(c, cor(240, 190, 156), passo(.1, .5, g2) * .6)
    c = mistura(c, cor(104, 18, 12), passo(.8, 1.0, rr) * .75)
    c = mistura(c, cor(70, 22, 12), passo(.62, .95, F(74, 1, 6)) * passo(.4, 1, rr) * .6)
    fatia(c, .03 * F(75, 3, 30) - .02 * g1 + .03 * passo(.8, .98, rr))
    # 1 pepperoni
    g1 = pontos(420, .012, .04, 3, W2(76, .06))
    c = mistura(cheio(196, 40, 22), cor(222, 76, 36), F(77, 1, 8))
    c = mistura(c, cor(240, 150, 92), passo(.15, .6, g1) * .6)
    c = mistura(c, cor(120, 20, 10), passo(.78, .98, rr) * .85)
    fatia(c, .02 * F(78, 4, 40) - .012 * g1 + .05 * passo(.75, .98, rr))
    # 2 tomate
    nlob = 5
    lob = np.abs(((tt / (2 * np.pi) * nlob + .08 * np.sin(tt * 2)) % 1) - .5) * 2
    camara = passo(.22, .42, lob) * passo(.26, .36, rr) * passo(.8, .72, rr)
    c = mistura(cheio(226, 58, 34), cor(240, 104, 66), F(79, 2, 14) * .8)
    c = mistura(c, cor(248, 158, 112), passo(.3, .0, rr) * .7)
    c = mistura(c, cor(200, 38, 18), camara * .8)
    g = np.random.default_rng(4)
    ps, rs = [], []
    for k in range(nlob):
        for j in range(13):
            a = (k + .5 + g.uniform(-.27, .27)) / nlob * 2 * np.pi
            r = g.uniform(.42, .7)
            ps.append([np.sin(a) * r + 1.06, np.cos(a) * r + 1.06])
            rs.append(g.uniform(.035, .055))
    sem = manchas(np.array(ps), rs, C, C, 2.12, 2.12)
    c = mistura(c, cor(236, 150, 60), passo(.05, .35, sem) * .7)
    c = mistura(c, cor(252, 226, 150), passo(.4, .7, sem) * .95)
    c = mistura(c, cor(196, 24, 16), passo(.86, .94, rr))
    fatia(c, .03 * (1 - camara) + .02 * passo(.3, .8, sem) + .01 * F(80, 5, 40))
    # 3 banana
    tri = .5 + .5 * np.cos(tt * 3)
    c = mistura(cheio(250, 230, 166), cor(240, 208, 122), F(81, 1, 8) * .7)
    miolo = passo(.42 + .1 * tri, .3 + .1 * tri, rr)
    c = mistura(c, cor(244, 214, 134), miolo * .8)
    raio3 = np.exp(-(np.angle(np.exp(1j * tt * 3)) / 3 * rr / .035) ** 2) * passo(.46, .3, rr)
    c = mistura(c, cor(206, 160, 82), raio3 * .7)
    ps = [[np.sin(k * np.pi / 3 + .5) * r + 1.06, np.cos(k * np.pi / 3 + .5) * r + 1.06] for k in range(6) for r in (.12, .2, .28)]
    c = mistura(c, cor(92, 56, 28), passo(.2, .6, manchas(np.array(ps), [.032] * 18, C, C, 2.12, 2.12)) * .85)
    c = mistura(c, cor(232, 196, 104), passo(.86, .98, rr))
    fatia(c, .02 * F(82, 2, 20) + .02 * passo(.4, .5, rr))
    # 4 morango (cortado no comprimento; ponta para baixo)
    centro = np.hypot(px * 1.35, (py + .1) * .75)
    raios = .5 + .5 * np.sin(np.arctan2(py + .1, px) * 34 + 3 * F(83, 2, 9))
    c = mistura(cheio(214, 20, 24), cor(236, 72, 58), passo(.9, .35, centro))
    c = mistura(c, cor(250, 178, 156), passo(.42, .08, centro) * .85)
    c = mistura(c, cor(255, 228, 214), raios * passo(.85, .4, centro) * passo(.1, .3, centro) * .38)
    c = mistura(c, cor(196, 16, 24), passo(.78, .95, centro))
    fatia(c, .006 * raios * passo(.9, .3, centro) + .008 * F(84, 4, 40))
    # 5 ovo
    w = W2(85, .1)
    rg = np.hypot(px + w[0], py + w[1] + .06)
    gema = passo(.56, .5, rg)
    c = mistura(cheio(252, 249, 240), cor(236, 230, 214), F(86, 1, 8) * .6)
    c = mistura(c, mistura(cheio(250, 188, 44), cor(240, 150, 26), F(87, 2, 20)), gema)
    fatia(c, .05 * gema + .012 * F(88, 5, 50) * gema)
    # 6 abobrinha
    c = mistura(cheio(224, 226, 160), cor(238, 236, 190), F(89, 2, 14))
    lob = np.abs(((tt / (2 * np.pi) * 3) % 1) - .5) * 2
    c = mistura(c, cor(196, 204, 118), passo(.2, .6, lob) * passo(.6, .3, rr) * .6)
    ps = [[np.sin(a) * r + 1.06, np.cos(a) * r + 1.06] for a, r in zip(np.linspace(0, 2 * np.pi, 22)[:-1], np.tile([.34, .46, .4], 7))]
    c = mistura(c, cor(250, 244, 206), passo(.2, .5, manchas(np.array(ps), [.06] * 21, C, C, 2.12, 2.12)) * .9)
    c = mistura(c, cor(196, 126, 50), passo(.6, .92, F(90, 1, 9)) * .55)
    c = mistura(c, cor(74, 112, 36), passo(.86, .93, rr))
    c = mistura(c, cor(36, 66, 20), passo(.94, 1., rr))
    fatia(c, .02 * F(91, 3, 30))
    # 7 lombo / presunto
    fib = ruido(C, C, 2., .55, 1, 14, 1.1, 92)
    c = mistura(cheio(236, 146, 134), cor(214, 108, 100), fib)
    c = mistura(c, cor(250, 206, 190), passo(.68, .95, F(93, 1, 9)) * .7)
    c = mistura(c, cor(158, 66, 48), passo(.86, 1.0, rr) * .85)
    c = mistura(c, cor(150, 62, 36), passo(.72, .98, F(94, 1, 7)) * .45)
    fatia(c, .03 * fib)
    # 8 linguiça toscana
    g1, g2 = pontos(110, .05, .13, 5, W2(95, .16)), pontos(160, .03, .08, 6, W2(97, .12))
    c = mistura(cheio(154, 58, 46), cor(190, 88, 70), passo(.1, .6, g1))
    c = mistura(c, cor(240, 200, 174), passo(.2, .6, g2) * .75)
    c = mistura(c, cor(86, 30, 18), passo(.6, .95, F(99, 1, 8)) * .7)
    fatia(c, .06 * g1 + .03 * F(100, 4, 40))
    # 9 uva verde
    c = mistura(cheio(186, 204, 92), cor(150, 178, 60), F(101, 1, 7))
    raios = .5 + .5 * np.sin(tt * 22 + 2 * F(102, 2, 8))
    c = mistura(c, cor(222, 230, 150), raios * passo(.95, .5, rr) * passo(.1, .4, rr) * .55)
    c = mistura(c, cor(232, 236, 170), np.exp(-(px / .07) ** 2) * passo(.75, .5, np.abs(py)) * .8)
    c = mistura(c, cor(120, 150, 40), passo(.84, 1., rr))
    fatia(c, .015 * raios)
    # 10 palmito
    an = .5 + .5 * np.sin(rr * 30 + 1.5 * F(103, 1, 5))
    c = mistura(cheio(250, 242, 212), cor(232, 216, 168), an * .6)
    c = mistura(c, cor(222, 190, 126), passo(.7, .98, F(104, 1, 9)) * .4)
    fatia(c, .02 * an + .01 * F(105, 5, 40))
    # 11 biscoito recheado (relevo)
    nerv = (np.cos(tt * 40) > 0) * passo(.8, .84, rr) * passo(.985, .95, rr)
    anel = np.exp(-((rr - .74) / .025) ** 2) + np.exp(-((rr - .4) / .03) ** 2)
    flor = sum(passo(.1, .06, np.hypot(px - np.cos(a) * r, py - np.sin(a) * r))
               for r, n in ((.57, 12), (.22, 4)) for a in np.linspace(0, 2 * np.pi, n + 1)[:-1])
    alt = .05 * np.clip(nerv + anel + flor, 0, 1) + .012 * F(106, 6, 60)
    c = mistura(cheio(34, 23, 20), cor(74, 54, 46), np.clip(alt * 14, 0, 1) * .7)
    fatia(c, alt)
    # 12 marshmallow maçaricado
    q = passo(.3, .8, .6 * F(107, 1, 6) + .4 * passo(1.05, .3, rr))
    c = mistura(cheio(255, 250, 240), cor(240, 200, 138), passo(.1, .5, q))
    c = mistura(c, cor(190, 112, 46), passo(.45, .8, q) * .9)
    c = mistura(c, cor(84, 42, 20), passo(.8, 1, q) * .85)
    fatia(c, .03 * F(108, 2, 16))
    # 13 bombom de avelã cortado
    an = .5 + .5 * np.sin(rr * 46)
    c = mistura(cheio(120, 70, 38), cor(206, 154, 92), an * passo(.55, .7, rr))
    c = mistura(c, cor(104, 56, 30), passo(.66, .5, rr))
    c = mistura(c, cor(240, 208, 156), passo(.36, .3, rr))
    c = mistura(c, cor(78, 40, 22), passo(.86, .96, rr))
    c = mistura(c, cor(212, 160, 96), pontos(200, .02, .05, 8) * passo(.8, .95, rr) * .8)
    fatia(c, .03 * F(109, 4, 40))
    # 14 carne grelhada
    fib = ruido(C, C, 2., .4, 1, 18, 1.0, 110)
    c = mistura(cheio(116, 62, 40), cor(158, 96, 64), fib)
    c = mistura(c, cor(54, 26, 16), passo(.55, .9, F(111, 1, 9)) * .8)
    fatia(c, .05 * fib + .02 * F(112, 6, 50))
    # 15 bacon (faixas no comprimento)
    wob = (F(113, .5, 5) - .5) * .5
    f = py + wob
    faixa = passo(.1, .3, np.sin(f * 7.5 + .6))
    c = mistura(cheio(146, 34, 22), cor(188, 62, 38), F(114, 2, 20))
    c = mistura(c, cor(240, 186, 134), faixa * .85)
    c = mistura(c, cor(92, 26, 14), passo(.62, .95, F(115, 1, 9)) * .75)
    fatia(c, .04 * faixa + .03 * F(116, 2, 14))

    A = np.vstack([np.hstack(cel[i:i + 4]) for i in range(0, 16, 4)])
    R = np.vstack([np.hstack([normal(gaussian_filter(a, 1.4), 2, 2, 1.6, False) for a in rel[i:i + 4]]) for i in range(0, 16, 4)])
    salvar('fatias', np.asarray(Image.fromarray(A.astype(np.uint8)).resize((2048, 2048), Image.LANCZOS)), 84)
    salvar('fatias_n', np.asarray(Image.fromarray(R.astype(np.uint8)).resize((1024, 1024), Image.LANCZOS)), 86)


PARTES = {f.__name__: f for f in (crosta, queijo, molho, cremes, grao, fatias)}


def rodar(nome):
    PARTES[nome]()


if __name__ == '__main__':
    # python scripts/texturas.py            gera tudo (em paralelo)
    # python scripts/texturas.py queijo     gera só uma parte
    with Pool(min(6, os.cpu_count() or 1)) as pool:
        pool.map(rodar, sys.argv[1:] or list(PARTES), chunksize=1)
