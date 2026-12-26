"""Every shot: duration in seconds and a function that lights the set and returns step(t, u)."""
import math
from mathutils import Vector
def s1(g):
    """A strip of light slides over the spokes."""
    g["show_key"](False); a = g["area"]; k = a("strip", (-3, -3, 1), (0, 0, 1.3), .25, 5, 260); a("rim", (2.5, 2.6, 3.5), (0, 0, 1.2), .5, 4, 90, (.75, .85, 1)); a("under", (0, -1, -3), (0, 0, 1), 3, .2, 14, (1, .8, .55))
    def step(t, u):
        e = g["ease"](u); x = -3.4 + 6.4 * e; k.location = (x, -2.4, 1.6); k.rotation_quaternion = (Vector((0, 0, 1.3)) - k.location).to_track_quat("-Z", "Y"); g["wheel"].rotation_euler = (0, .03 * u, 0)
        g["shoot"](g["mix"]((-2.3, -2.3, -.2), (-1.7, -2.3, .1), u), g["mix"]((.0, .05, 1.15), (.25, .05, 1.05), u), 62, .9, (-.15, -.12, 1.0))
    return step
def s2(g):
    """Past the hub, between the spokes."""
    g["show_key"](False); a = g["area"]; a("top", (-1.6, -2.2, 3), (0, 0, 0), .5, 4, 220); a("back", (2.4, 2.4, .6), (0, 0, 0), .35, 4, 200, (.7, .82, 1)); a("warm", (-2.5, 1.4, -1.6), (0, 0, 0), .3, 3, 60, (1, .75, .45))
    def step(t, u):
        e = g["ease"](u); g["wheel"].rotation_euler = (0, .10 * u, 0); g["shoot"](g["mix"]((-1.35, -1.25, .75), (-.75, -1.7, .55), e), g["mix"]((.05, -.1, .02), (.05, -.1, .02), e), 55, 1.6, (0, -.30, .1))
    return step
def s3(g):
    """One slack spoke shivers out of tune."""
    g["show_key"](False); g["PLUCK"] = 1; a = g["area"]; a("strip", (-1.8, -2.2, -1.2), (0, 0, -1.6), .25, 4, 150); a("back", (1.8, 2.0, -1), (0, 0, -1.7), .3, 4, 130, (.7, .82, 1)); red = a("red", (1.4, -1.1, -2.6), (0, 0, -2.4), .8, .8, 0, g["COL"]["red"][:3])
    def step(t, u):
        g["pluck"](.045 * math.exp(-1.5 * t), t + .013); red.data.energy = 9 * min(1, t * 5); g["shoot"](g["mix"]((-1.9, -1.9, -1.35), (-1.65, -1.75, -1.5), u), (.12, 0, -2.3), 62, 1.3, g["nip"] - g["axis"] * .25)
    return step
def s4(g):
    """Macro: the key turns the nipple a quarter turn."""
    g["show_key"](True); n, ax = g["nip"], g["axis"]; c = n - ax * .09; a = g["area"]; a("strip", tuple(c + Vector((-.9, -1.2, .8))), tuple(c), .18, 1.6, 22); a("back", tuple(c + Vector((.9, 1.1, .5))), tuple(c), .2, 1.6, 26, (.72, .84, 1)); a("fill", tuple(c + Vector((.7, -1.3, -.1))), tuple(c), .9, .6, 11, (1, .9, .78)); a("rimglow", tuple(c + Vector((0, 1.6, -.6))), tuple(c + Vector((0, 0, -.2))), 2, .3, 16, (1, .8, .5))
    def step(t, u):
        e = g["ease"]((t - .35) / .8); r = math.radians(-38 + 90 * e); over = math.radians(2.2) * math.sin(max(0, t - 1.17) * 38) * math.exp(-max(0, t - 1.17) * 14) if t > 1.17 else 0
        g["key"].rotation_euler = (0, 0, r + over); g["SP"][g["HERO"]][2].rotation_euler = (0, 0, r + over); g["shoot"](c + g["mix"]((-.42, -1.02, .30), (-.24, -.92, .24), u), c + Vector((.02, -.03, .015)), 75, 2.2, c + Vector((0, -.03, 0)))
    return step
def s5(g):
    """Hero: the wheel spins up on the brand colour."""
    g["show_key"](False); a = g["area"]; g["backdrop"](g["COL"]["yellow"], 14); a("wall1", (3, 4, 12), (2, 14, 2), 20, 4, 2700); a("wall2", (2, 4, -12), (2, 14, -2), 20, 4, 2300); a("key", (-5, -5, 5), (0, 0, 0), 1.0, 5, 800); a("edge", (6, -1.5, 2), (0, 0, 0), .6, 6, 1100); a("low", (0, -5, -6), (0, 0, -2), 6, .6, 300)
    def step(t, u):
        e = g["ease"](u); g["wheel"].rotation_euler = (0, 1.7 * u * u, 0); g["shoot"](g["mix"]((-6.4, -8.6, 1.6), (-3.4, -11.4, .7), e), g["mix"]((.3, 0, .1), (1.7, 0, 0), e), 58, 1.6, (0, -.1, 0))
    return step
def s6(g):
    """End card: the wheel hangs still and true, room for the type on the left."""
    g["show_key"](False); a = g["area"]; g["backdrop"](g["COL"]["ink"], 7); a("wall", (6, 2, 5), (4, 7, 0), 4, 2, 500, (.8, .88, 1)); a("key", (-5, -5, 5), (2, 0, 0), .7, 6, 900); a("edge", (8, .8, 2), (0, 0, 0), .5, 6, 1500, (.8, .9, 1)); a("top", (1, .5, 7), (0, 0, 0), 5, .4, 700); a("gold", (-2, 3.5, -5), (0, 0, -2), 4, .5, 420, g["COL"]["yellow"][:3])
    def step(t, u):
        g["wheel"].rotation_euler = (0, .16 * (1 - g["ease"](t / 1.2)), 0); g["shoot"](g["mix"]((-3.6, -10.8, .5), (-3.2, -10.8, .4), u), (-2.6, 0, 0), 52, 1.8, (0, -.1, 0))
    return step
SHOTS = {1: (1.5, s1), 2: (1.5, s2), 3: (1.25, s3), 4: (2.0, s4), 5: (1.75, s5), 6: (2.0, s6)}   # a 10-second cut
EXPOSURE = {}
