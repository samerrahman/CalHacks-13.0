import { type CSSProperties } from 'react';
import type { GameAction, GameState, Sector } from '../game/state';
import { config } from '../game/config';
import { calmBreath, calmInhale, calmMatched, conduitConnected, energizedTiles, FAULT_SOUNDS, faultSounds, heartElevated, listeningTo, pulseFlash, pulseRequirement, tileOpenings } from '../game/tasks';
import './thinking.css';

// Sonar rings on the radar scope, innermost first; keys 1–4 mark the same rings.
export const SECTORS: [Sector, string, string][] = [['NEAR', 'Ring 1', 'Near the wall'], ['A', 'Ring 2', 'Clearing'], ['B', 'Ring 3', 'Service path'], ['C', 'Ring 4', 'Far out']];
type Send = (action: GameAction) => void;

/** Live-data line shared by the Presage-aware tasks. Coarse accepted trend only; no BPM. */
function heartLine(g: GameState, elevated: string, steady: string): string {
  if (g.sensor.source === 'manual' || g.sensor.quality !== 'accepted') return 'No live pulse: the task runs on its standard rules.';
  return heartElevated(g) ? elevated : g.sensor.trend === 'STEADY' || g.sensor.trend === 'RECOVERED' ? steady : 'Live pulse connected; no sustained trend yet.';
}

const PIPE: [number, string][] = [[1, 'M20 20V0'], [2, 'M20 20H40'], [4, 'M20 20V40'], [8, 'M20 20H0']];
/** Co-op hides the power glow and the joined reading: the friend's manual has the solved route. */
export function ConduitTask({ g, send, coop = g.mode === 'coop' }: { g: GameState; send: Send; coop?: boolean }) {
  const r = g.tasks.routing, lit = coop ? new Set<number>() : energizedTiles(r), joined = !coop && conduitConnected(r);
  return <>
    <div className="glass-brief">
      <p>{coop ? 'Tell your friend which rows IN and OUT are on. Their manual has the solved board: turn each tile as they say, then engage.' : 'Click tiles to turn them until the glow runs from left to right, then engage.'}</p>
      <p className="glass-note">{coop ? 'Only the route in the manual holds. Any other arcs loudly.' : 'Turning tiles is quiet. Engaging a broken conduit is loud.'}</p>
      <div className="task-progress"><span>Conduit {r.round + 1} / {r.rounds}{coop ? ` · IN row ${r.start + 1} · OUT row ${r.end + 1}` : ''}</span><span>{coop ? 'NO POWER READING · ASK THE MANUAL' : joined ? 'CONNECTED · PRESS T' : 'NOT CONNECTED'}</span></div>
      <div className="terminal-actions"><button className="transmit" onClick={() => send({ type: 'engage' })}><kbd>T</kbd> Engage relay</button></div>
    </div>
    <div className="glass-work"><div className="conduit" style={{ gridTemplateColumns: `14px repeat(${r.size}, 1fr) 14px` }}>
      {Array.from({ length: r.size }, (_, row) => <div key={row} className="conduit-row">
        <i className={row === r.start ? 'conduit-port in' : 'conduit-port'} aria-hidden="true">{coop && row === r.start ? <b>IN {row + 1}</b> : null}</i>
        {Array.from({ length: r.size }, (_, col) => { const tile = row * r.size + col, open = tileOpenings(r.kinds[tile]!, r.turns[tile]!);
          return <button key={tile} className={`conduit-tile ${lit.has(tile) ? 'lit' : ''}`} title={coop ? `Row ${row + 1}, column ${col + 1}` : undefined} aria-label={`Conduit tile row ${row + 1} column ${col + 1}${lit.has(tile) ? ', powered' : ''}`} onClick={() => send({ type: 'rotate', tile })}>
            <svg viewBox="0 0 40 40" aria-hidden="true">{PIPE.filter(([bit]) => open & bit).map(([bit, d]) => <path key={bit} d={d}/>)}{open ? <circle cx="20" cy="20" r="4.5"/> : null}</svg></button>; })}
        <i className={row === r.end ? `conduit-port out ${joined ? 'joined' : ''}` : 'conduit-port'} aria-hidden="true">{coop && row === r.end ? <b>OUT {row + 1}</b> : null}</i>
      </div>)}
    </div></div>
  </>;
}

/** Faults are found by ear: plain numbered buttons, the rack's sound key while it plays, and a caption of what is audible.
 * In co-op the key never plays (listeningTo is null) and the friend's manual maps each sound to its machine. */
export function FaultTask({ g, send, coop = g.mode === 'coop' }: { g: GameState; send: Send; coop?: boolean }) {
  const f = g.tasks.faults, sounds = faultSounds(g), playing = coop ? null : listeningTo(g);
  const heard = f.active.map(machine => FAULT_SOUNDS[sounds[machine]!]);
  return <>
    <div className="glass-brief">
      <p>{coop ? 'Tell your friend what you hear. Their manual says which machine makes that sound.' : playing !== null ? 'Listen: each machine plays its fault sound in turn. Remember which number makes which sound.' : 'Press the number of the machine that is making the noise.'}</p>
      <p className="glass-note">{f.maximumActive > 1 && `Up to ${f.maximumActive} can fail at once. `}A wrong guess is loud.</p>
      <div className="task-progress"><span>{f.completed} / {f.required} faults fixed</span><span>{coop ? '1–4 · ASK THE MANUAL' : '1–4 · BY EAR'}</span></div>
    </div>
    <div className="glass-work">
    <div className="fault-grid listen-grid">{[0, 1, 2, 3].map(i => <button key={i} data-tutorial={!coop && i === f.active[0] ? 'fault-box-1' : undefined} className={`machine ${playing === i ? 'playing' : ''}`} aria-label={playing === i ? `Machine ${i + 1}: ${FAULT_SOUNDS[sounds[i]!]}` : `Machine ${i + 1}`} onClick={() => send({ type: 'input', value: i + 1 })}>
      <kbd>{i + 1}</kbd><b>{playing === i ? FAULT_SOUNDS[sounds[i]!] : ''}</b></button>)}</div>
    <div className="you-hear" data-testid="fault-hearing" aria-live="polite"><span>YOU HEAR</span><b>{playing !== null ? 'The rack key' : heard.length ? heard.join(' + ') : 'Nothing from the rack'}</b></div>
    {!coop && g.mode === 'tutorial' && <div className="terminal-actions"><button onClick={() => send({ type: 'listen' })} disabled={playing !== null}><kbd>L</kbd> Listen to the rack again</button></div>}
    </div>
  </>;
}

export function LocateTerminal({ g, onRadar }: { g: GameState; onRadar: () => void }) {
  const l = g.tasks.locate;
  return <><div className="glass-brief">
      <p>{g.mode === 'coop' ? 'The emitter needs to know where it is, but your radar is dark. Your friend can see how far out it is, and their manual says which key to press.' : 'The emitter needs to know where it is. Read the radar and mark the ring it is in.'}</p>
      <p className="glass-note">It keeps moving. A wrong mark is loud.</p>
      <div className="task-progress"><span>{l.marks} / {l.required} positions marked</span><span>RADAR · KEYS 1–4</span></div>
    </div>
    <div className="glass-work"><button className="radar-link" onClick={onRadar}><svg viewBox="-50 -50 100 100" aria-hidden="true">{RING_EDGES.slice(1).map(edge => <circle key={edge} r={edge / RANGE * 48}/>)}<path d="M0 0L34 -34"/></svg>Look at the radar</button></div></>;
}

/** The radar plot's ring boundaries in metres, as drawn on the scope (drawSonar in src/render/displays.ts). */
const RANGE = 24, RING_EDGES = [0, 7, 14, 22, RANGE];
/** Clickable rings over the real radar. The numbered buttons in LocatePanel are the keyboard and screen-reader equivalent. */
export function RadarRings({ g, send }: { g: GameState; send: Send }) {
  const recharging = g.tasks.locate.lastMarkAt + config.tasks.locate.spacingSeconds > g.time;
  const disc = (r: number) => `M${-r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 ${-r} 0`;
  return <svg className={`radar-rings ${recharging ? 'recharging' : ''}`} viewBox={`${-RANGE} ${-RANGE} ${RANGE * 2} ${RANGE * 2}`} aria-hidden="true">
    {SECTORS.map(([sector], i) => <path key={sector} data-ring={i + 1} fillRule="evenodd" d={disc(RING_EDGES[i + 1]!) + (i ? disc(RING_EDGES[i]!) : '')} onClick={() => { if (!recharging) send({ type: 'mark', sector }); }}/>)}
  </svg>;
}

export function LocatePanel({ g, send }: { g: GameState; send: Send }) {
  const l = g.tasks.locate, wait = Math.max(0, l.lastMarkAt + config.tasks.locate.spacingSeconds - g.time);
  return <div className="locate-panel" data-testid="locate-panel">
    <div className="locate-heading"><span>MARK ITS POSITION · {l.marks} / {l.required}</span><small>{wait > 0 ? `Marker recharging · ${wait.toFixed(1)}s` : g.mode === 'coop' ? 'Ask your friend which key, then mark' : 'Mark the ring it is in'}</small></div>
    {/* Co-op: the keys stand for rings in a per-run order only the friend's manual gives. */}
    <div className="locate-buttons">{g.mode === 'coop' ? [1, 2, 3, 4].map(key => <button key={key} disabled={wait > 0} onClick={() => send({ type: 'input', value: key })}><kbd>{key}</kbd><span>Key {key}</span><small>Ask the manual</small></button>)
      : SECTORS.map(([sector, label, detail], i) => <button key={sector} disabled={wait > 0} onClick={() => send({ type: 'mark', sector })}><kbd>{i + 1}</kbd><span>{label}</span><small>{detail}</small></button>)}</div>
  </div>;
}

export function PulseTask({ g, send }: { g: GameState; send: Send }) {
  const p = g.tasks.pulse, need = pulseRequirement(g), flash = pulseFlash(g);
  return <>
    <div className="glass-brief">
      <p>It tracks heartbeats. Tap the heart, or <kbd>1</kbd>, in time with the false pulse. {need.beats} beats in a row lock it.</p>
      <div className="task-progress"><span data-testid="pulse-streak">{p.streak} / {need.beats} beats in rhythm</span><span>{heartElevated(g) ? 'TIGHTER TIMING' : 'TAP 1 · PAD'}</span></div>
      {p.personal && <small className="heart-line">Tuned to your own resting heartbeat from calibration.</small>}
      <small className="heart-line">{heartLine(g, 'Your own pulse is elevated and bleeding through: more beats, tighter timing.', 'Your pulse is steady; the mask holds at standard timing.')}</small>
    </div>
    <div className="glass-work"><button className="pulse-pad" aria-label="Tap the false heartbeat" onPointerDown={event => { event.preventDefault(); send({ type: 'tap' }); }} onKeyDown={event => { if (event.key === 'Enter') send({ type: 'tap' }); }}
      style={{ '--beat': flash.toFixed(3) } as CSSProperties}><span aria-hidden="true">♥</span></button></div>
  </>;
}

export function CalmTask({ g, send, coop = g.mode === 'coop' }: { g: GameState; send: Send; coop?: boolean }) {
  // In co-op the pacer is the friend's to call: the ring only shows whether B is held.
  const c = g.tasks.calm, inhale = calmInhale(g), size = coop ? (c.holding ? .85 : .25) : calmBreath(g), matched = coop || calmMatched(g);
  const hold = (holding: boolean) => send({ type: 'breathe', holding });
  return <>
    <div className="glass-brief">
      <p>{coop ? <>Only your friend sees the pacer. Hold <kbd>B</kbd> or the ring when they say in, let go when they say out.</> : <>It's listening for you. Hold <kbd>B</kbd> or the ring while it grows, let go while it shrinks.</>}</p>
      <progress aria-label="Calm hold progress" max={c.required} value={c.progress}/>
      <div className="task-progress"><span>{Math.floor(c.progress)} / {c.required} calm seconds</span><span>{coop ? 'PACER · ASK YOUR FRIEND' : matched ? 'IN TIME' : 'OUT OF TIME'}</span></div>
      {c.personal && <small className="heart-line">{c.halfSeconds < config.tasks.calm.breathSeconds - 1e-9 ? 'Started at your own breathing pace · slowing with every breath.' : 'Slowed from your own pace to a calm, steady breath.'}</small>}
      <small className="heart-line">{heartLine(g, 'Your pulse is elevated: it can still hear you, so progress is slower.', 'Your pulse is steady: progress is faster.')}</small>
    </div>
    <div className="glass-work">
    <button className={`calm-ring ${matched ? 'matched' : 'off'}`} aria-label="Hold to breathe in, release to breathe out" aria-pressed={c.holding}
      onPointerDown={event => { event.preventDefault(); hold(true); }} onPointerUp={() => hold(false)} onPointerLeave={() => { if (c.holding) hold(false); }}
      style={{ '--breath': size.toFixed(3) } as CSSProperties}><i/><span>{coop ? (c.holding ? 'HOLDING · B' : 'RELEASED') : inhale ? 'BREATHE IN · HOLD' : 'BREATHE OUT · RELEASE'}</span></button>
    </div>
  </>;
}
