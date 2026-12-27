"""Couleurs : du « #rrggbb » des jeux vers ce que comprennent les lampes."""
import colorsys


def hexa(c, defaut=(1.0, 1.0, 1.0)):
    """'#ff8800' → (1.0, 0.533, 0.0). Tout ce qui n'est pas une couleur rend le défaut."""
    if isinstance(c, (tuple, list)) and len(c) == 3:
        try:
            return tuple(min(1.0, max(0.0, float(v))) for v in c)
        except (TypeError, ValueError):
            return defaut
    if not isinstance(c, str):
        return defaut
    c = c.strip().lstrip('#')
    if len(c) == 3:
        c = ''.join(x * 2 for x in c)
    if len(c) != 6:
        return defaut
    try:
        return tuple(int(c[i:i + 2], 16) / 255 for i in (0, 2, 4))
    except ValueError:
        return defaut


def en_hexa(rvb):
    return '#' + ''.join('%02x' % int(round(min(1.0, max(0.0, v)) * 255)) for v in rvb)


def pleine(rvb):
    """La teinte seule, poussée au plus clair : (0.5, 0.25, 0) → (1, 0.5, 0). Le noir devient un blanc chaud."""
    m = max(rvb)
    if m < 1e-4:
        return (1.0, 0.82, 0.62)
    return tuple(v / m for v in rvb)


def _lin(v):
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4


def clarte(rvb):
    """Luminance relative d'une couleur sRVB, de 0 à 1 (celle des règles d'accessibilité)."""
    r, v, b = (_lin(x) for x in rvb)
    return 0.2126 * r + 0.7152 * v + 0.0722 * b


def rouge_vif(rvb):
    """Un rouge saturé : celui dont les règles sur les éclairs se méfient le plus."""
    r, v, b = (_lin(x) for x in rvb)
    return r > 0.2 and r / (r + v + b + 1e-9) >= 0.8


def vers_xy(rvb):
    """sRVB → point (x, y) du diagramme CIE, par la matrice que donne Philips pour ses lampes."""
    r, v, b = (_lin(x) for x in rvb)
    X = r * 0.664511 + v * 0.154324 + b * 0.162028
    Y = r * 0.283881 + v * 0.668433 + b * 0.047685
    Z = r * 0.000088 + v * 0.072310 + b * 0.986039
    s = X + Y + Z
    if s < 1e-6:
        return (0.3227, 0.329)
    return (round(X / s, 4), round(Y / s, 4))


def depuis_xy(x, y, lum=1.0):
    """Le chemin inverse, pour montrer à l'écran la couleur qu'avait une lampe."""
    if y < 1e-6:
        return (1.0, 1.0, 1.0)
    Y = 1.0
    X = Y / y * x
    Z = Y / y * (1 - x - y)
    r = X * 1.656492 - Y * 0.354851 - Z * 0.255038
    v = -X * 0.707196 + Y * 1.655397 + Z * 0.036152
    b = X * 0.051713 - Y * 0.121364 + Z * 1.011530
    m = max(r, v, b, 1e-6)
    r, v, b = (max(0.0, c / m) for c in (r, v, b))

    def gam(c):
        return 12.92 * c if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055
    return tuple(min(1.0, gam(c)) * lum for c in (r, v, b))


def vers_mirek(rvb):
    """Pour une lampe qui ne fait que du blanc : plus la couleur est chaude, plus le blanc l'est (153 = froid, 500 = bougie)."""
    r, v, b = rvb
    chaud = (r - b + 1) / 2          # 0 : bleu, 1 : rouge
    return int(round(153 + (454 - 153) * min(1.0, max(0.0, chaud))))


def depuis_mirek(m):
    t = min(1.0, max(0.0, (m - 153) / (500 - 153)))
    return (1.0, 0.96 - 0.38 * t, 0.94 - 0.72 * t)


def vers_tsv(rvb):
    """(teinte en degrés, saturation, valeur), toutes deux de 0 à 1."""
    h, s, v = colorsys.rgb_to_hsv(*rvb)
    return (h * 360, s, v)


def melange(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))
