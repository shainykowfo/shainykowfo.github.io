// Stand-ins for the client's own screen recordings: a phone app and a manager dashboard.
// They render to plain MP4 files first. The ad only ever sees those files.
import React from "react";
import { AbsoluteFill } from "remotion";
import { C, Q, UI, inOut, mix, out, ramp, useT } from "./lib";

type Room = { st: string; rent: number; walk: number; wall: string; bed: string };
const ROOMS: Room[] = [
  { st: "Mill Rd 88", rent: 560, walk: 31, wall: "#F3D9C8", bed: "#8FB4D9" },
  { st: "Canal Row 5", rent: 590, walk: 24, wall: "#D5E6DA", bed: "#F2A65A" },
  { st: "Station St 41", rent: 610, walk: 17, wall: "#E4DDF0", bed: "#5B87B8" },
  { st: "Elm St 14", rent: 640, walk: 6, wall: "#CFE3F2", bed: "#FF7A5C" },
  { st: "Park Ln 9", rent: 655, walk: 11, wall: "#F6E7B8", bed: "#6FA08A" },
];
const byWalk = [...ROOMS].sort((a, b) => a.walk - b.walk);

const Picture: React.FC<{ r: Room; w: number; h: number; rad: number }> = ({ r, w, h, rad }) => (
  <svg width={w} height={h} viewBox="0 0 160 110" preserveAspectRatio="xMidYMid slice" style={{ borderRadius: rad, display: "block", flex: "none" }}>
    <rect width="160" height="110" fill={r.wall} /><rect y="82" width="160" height="28" fill="#C99B6D" />
    <rect x="16" y="14" width="42" height="46" fill="#fff" /><rect x="19" y="17" width="17" height="40" fill="#9CCBEE" /><rect x="38" y="17" width="17" height="40" fill="#9CCBEE" />
    <rect x="70" y="50" width="78" height="14" rx="3" fill="#8A6242" /><rect x="70" y="62" width="78" height="26" rx="4" fill={r.bed} /><rect x="120" y="55" width="26" height="13" rx="5" fill="#fff" />
    <rect x="70" y="86" width="6" height="8" fill="#8A6242" /><rect x="142" y="86" width="6" height="8" fill="#8A6242" />
    <rect x="22" y="68" width="34" height="4" fill="#8A6242" /><rect x="25" y="72" width="3" height="22" fill="#8A6242" /><rect x="50" y="72" width="3" height="22" fill="#8A6242" />
    <path d="M92 18h36v18h-36z" fill="#fff" /><path d="M96 33l9-10 7 7 5-4 8 7z" fill={r.bed} />
  </svg>
);
const Tap: React.FC<{ at: number; x: number; y: number }> = ({ at, x, y }) => {
  const t = useT(), a = ramp(t, at - 0.28, 0.24), z = ramp(t, at + 0.06, 0.32);
  return a > 0 && z < 1 ? <div style={{ position: "absolute", left: x - 26, top: y - 26, width: 52, height: 52, borderRadius: 99, background: "rgba(13,34,64,.28)", border: "2px solid #fff", opacity: a * (1 - z), transform: `scale(${1.5 - 0.6 * a + 0.5 * z})` }} /> : null;
};
const Walk: React.FC<{ n: number; hot?: boolean }> = ({ n, hot }) => <span style={{ background: hot ? C.coral : C.pale, color: hot ? "#fff" : C.ink, fontWeight: 800, fontSize: 17, padding: "5px 10px", borderRadius: 9 }}>{n} min</span>;

export const PhoneRec: React.FC = () => {
  const t = useT(), sort = Q.sort, detail = ramp(t, Q.ring - 0.05, 0.45, inOut), sheet = ramp(t, Q.tour, 0.45, out), done = t >= Q.booked - 0.12, okk = ramp(t, Q.booked - 0.12, 0.4);
  const sel = t >= sort - 0.02 ? 2 : 0, sx = mix(0, 2, ramp(t, sort - 0.02, 0.3, inOut));
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <div style={{ width: 390, height: 844, position: "relative", overflow: "hidden", transform: "scale(2)", transformOrigin: "0 0", fontFamily: UI, color: C.ink, letterSpacing: "-0.01em" }}>
        <div style={{ position: "absolute", inset: 0, padding: "62px 20px 0", transform: `translateX(${-detail * 120}px)` }}>
          <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-0.03em" }}>Rooms near campus</div>
          <div style={{ fontSize: 16, fontWeight: 500, color: C.mute, marginTop: 2 }}>5 rooms, free from January</div>
          <div style={{ position: "relative", display: "flex", background: C.pale, borderRadius: 13, height: 46, marginTop: 18 }}>
            <div style={{ position: "absolute", left: 4 + sx * 114, top: 4, width: 114, height: 38, borderRadius: 10, background: C.ink }} />
            {["Rent", "Size", "Walk"].map((s, i) => <div key={s} style={{ position: "relative", flex: 1, textAlign: "center", lineHeight: "46px", fontWeight: 700, fontSize: 17, color: i === sel ? "#fff" : C.ink }}>{s}</div>)}
          </div>
          <div style={{ position: "relative", marginTop: 18 }}>
            {ROOMS.map((r, i) => {
              const j = byWalk.indexOf(r), k = ramp(t, sort + 0.04 + j * 0.055, 0.55, inOut), y = mix(i, j, k) * 118, moving = k > 0 && k < 1 && i > j;
              return (
                <div key={r.st} style={{ position: "absolute", top: y, left: 0, right: 0, height: 108, display: "flex", gap: 14, alignItems: "center", background: "#fff", borderBottom: `1.5px solid ${C.line}`, zIndex: moving ? 2 : 1, transform: `scale(${moving ? 1 + 0.03 * Math.sin(k * Math.PI) : 1})` }}>
                  <Picture r={r} w={112} h={88} rad={12} />
                  <div style={{ flex: 1 }}><div style={{ fontWeight: 700, fontSize: 19 }}>{r.st}</div><div style={{ color: C.mute, fontWeight: 500, fontSize: 16, margin: "2px 0 8px" }}>${r.rent} a month</div><Walk n={r.walk} hot={j === 0 && k > 0.6} /></div>
                </div>
              );
            })}
          </div>
        </div>
        <div style={{ position: "absolute", inset: 0, background: "#fff", transform: `translateX(${(1 - detail) * 390}px)` }}>
          <Picture r={ROOMS[3]} w={390} h={330} rad={0} />
          <div style={{ padding: "20px 20px" }}>
            <div style={{ fontSize: 30, fontWeight: 800, letterSpacing: "-0.03em" }}>Elm St 14, room 3</div>
            <div style={{ fontSize: 17, fontWeight: 500, color: C.mute, marginTop: 2 }}>$640 a month, bills included</div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 18, background: C.pale, borderRadius: 16, padding: "14px 16px" }}>
              <div style={{ fontSize: 40, fontWeight: 800, color: C.coral, letterSpacing: "-0.04em", lineHeight: 1 }}>6 min</div><div style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.25 }}>walk to your<br />first lecture</div>
            </div>
            <div style={{ fontSize: 17, fontWeight: 600, marginTop: 18, lineHeight: 1.5 }}>3 roommates<br /><span style={{ color: C.mute, fontWeight: 500 }}>Two in biology, one in music</span></div>
          </div>
          <div style={{ position: "absolute", left: 20, right: 20, bottom: 40, height: 58, borderRadius: 16, background: C.coral, color: "#fff", fontWeight: 800, fontSize: 20, textAlign: "center", lineHeight: "58px" }}>Book a tour</div>
        </div>
        <div style={{ position: "absolute", inset: 0, background: `rgba(13,34,64,${0.45 * sheet})` }} />
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 470, background: "#fff", borderRadius: "28px 28px 0 0", padding: "26px 20px", transform: `translateY(${(1 - sheet) * 480}px)` }}>
          <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: "-0.03em" }}>{done ? "Tour booked" : "Pick a time"}</div>
          {!done ? <>
            {["Tue, 4:30 pm", "Wed, 10:00 am", "Thu, 1:15 pm"].map((s, i) => { const on = i === 0 && t >= Q.pick; return <div key={s} style={{ marginTop: 14, height: 62, borderRadius: 16, border: `2.5px solid ${on ? C.ink : C.line}`, background: on ? C.ink : "#fff", color: on ? "#fff" : C.ink, fontWeight: 700, fontSize: 20, lineHeight: "57px", padding: "0 18px" }}>{s}</div>; })}
            <div style={{ position: "absolute", left: 20, right: 20, bottom: 40, height: 62, borderRadius: 16, background: t >= Q.pick ? C.coral : "#C5D0DC", transform: `scale(${1 - 0.04 * Math.sin(Math.PI * ramp(t, Q.tap, 0.25))})`, color: "#fff", fontWeight: 800, fontSize: 20, textAlign: "center", lineHeight: "62px" }}>Book tour</div>
          </> : <div style={{ opacity: okk }}>
            <div style={{ display: "flex", justifyContent: "center", marginTop: 26 }}><svg width="150" height="150" viewBox="0 0 100 100" style={{ transform: `scale(${0.6 + 0.4 * okk})` }}><circle cx="50" cy="50" r="46" fill={C.coral} /><path d="M29 52l14 14 29-31" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="70" strokeDashoffset={70 * (1 - ramp(t, Q.booked, 0.4))} /></svg></div>
            <div style={{ textAlign: "center", fontSize: 26, fontWeight: 800, marginTop: 20 }}>Tue, 4:30 pm</div><div style={{ textAlign: "center", fontSize: 18, fontWeight: 500, color: C.mute, marginTop: 4 }}>Elm St 14, room 3</div>
          </div>}
        </div>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 50, display: "flex", justifyContent: "space-between", padding: "17px 30px 0", fontSize: 17, fontWeight: 700 }}><span>8:48</span><svg width="26" height="14" viewBox="0 0 26 14"><rect x="1" y="1" width="21" height="12" rx="3.5" fill="none" stroke={C.ink} strokeWidth="1.8" /><rect x="3.5" y="3.5" width="14" height="7" rx="1.5" fill={C.ink} /><rect x="23.4" y="4.5" width="2" height="5" rx="1" fill={C.ink} /></svg></div>
        <Tap at={sort} x={310} y={158} /><Tap at={Q.tour - 0.05} x={195} y={775} /><Tap at={Q.pick} x={150} y={466} /><Tap at={Q.tap} x={195} y={773} />
      </div>
    </AbsoluteFill>
  );
};

const DAYS = ["Mon 11", "Tue 12", "Wed 13", "Thu 14", "Fri 15"];
const TOURS = [[0, 1, "Mill Rd 88", "10:00"], [0, 4, "Park Ln 9", "2:00"], [1, 1.5, "Canal Row 5", "11:00"], [2, 0.5, "Park Ln 9", "9:30"], [2, 3, "Station St 41", "1:00"], [3, 2, "Mill Rd 88", "12:00"], [4, 1, "Canal Row 5", "10:00"], [4, 4.4, "Station St 41", "3:30"]] as const;
export const DeskRec: React.FC = () => {
  const t = useT(), k = ramp(t, Q.sees + 0.1, 0.5), n = t >= Q.sees + 0.15 ? 9 : 8, flash = 1 - ramp(t, Q.sees + 0.3, 1.2);
  return (
    <AbsoluteFill style={{ background: "#fff", fontFamily: UI, color: C.ink, letterSpacing: "-0.01em", flexDirection: "row" }}>
      <div style={{ width: 270, background: C.ink, color: "#fff", padding: "38px 30px" }}>
        <div style={{ fontFamily: UI, fontWeight: 800, fontSize: 34, letterSpacing: "-0.04em" }}>Walkup</div><div style={{ fontSize: 20, fontWeight: 500, color: "#A9BBD0" }}>for landlords</div>
        {["Rooms", "Tours", "Tenants", "Payments"].map((s, i) => <div key={s} style={{ marginTop: i ? 10 : 46, padding: "14px 18px", marginLeft: -18, borderRadius: 14, background: i === 1 ? "#24406A" : "none", fontWeight: 700, fontSize: 25 }}>{s}</div>)}
      </div>
      <div style={{ flex: 1, padding: "36px 40px", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}><div style={{ fontSize: 46, fontWeight: 800, letterSpacing: "-0.03em" }}>Tours this week</div><div style={{ fontSize: 46, fontWeight: 800, color: n === 9 ? C.coral : C.ink }}>{n}</div></div>
        <div style={{ display: "flex", gap: 14, marginTop: 24 }}>
          {DAYS.map((d, i) => (
            <div key={d} style={{ flex: 1 }}><div style={{ fontSize: 23, fontWeight: 700, color: C.mute, marginBottom: 12 }}>{d}</div>
              <div style={{ position: "relative", height: 690, background: "#F3F7FA", borderRadius: 16 }}>
                {TOURS.filter((x) => x[0] === i).map((x) => <div key={x[1]} style={{ position: "absolute", left: 8, right: 8, top: 12 + x[1] * 112, height: 104, borderRadius: 12, background: "#CFE0EF", padding: "14px 14px", fontSize: 21, fontWeight: 700, lineHeight: 1.25 }}>{x[2]}<br /><span style={{ fontWeight: 500 }}>{x[3]}</span></div>)}
                {i === 1 && k > 0 && <div style={{ position: "absolute", left: 8, right: 8, top: 12 + 4.4 * 112, height: 150, borderRadius: 12, background: C.coral, color: "#fff", padding: "14px 14px", fontSize: 23, fontWeight: 800, lineHeight: 1.25, transform: `translateY(${(1 - k) * -120}px) scale(${1 + 0.12 * flash * k})`, opacity: k, boxShadow: `0 0 0 ${10 * flash}px rgba(255,85,51,.25)` }}>Elm St 14, room 3<br />4:30</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
