import React, { useRef, useState } from 'react';
import { Joystick, useJoystick, speedFor, DEFAULT_ACCEL_EXPONENT } from '@jugaaadi/joystick';
import type { Axis, JoystickDelta, JoystickOperation } from '@jugaaadi/joystick';

/** Drag it and watch the accumulated position — the core pitch. */
export function BasicDemo() {
  const [pos, setPos] = useState({ x: 0, y: 0, z: 0 });
  const [dragging, setDragging] = useState(false);

  return (
    <div className="demo-split">
      <Joystick
        onStart={() => setDragging(true)}
        onEnd={() => setDragging(false)}
        onChange={(d: JoystickDelta) =>
          setPos((p) => ({
            x: p.x + (d.x ?? 0),
            y: p.y + (d.y ?? 0),
            z: p.z + (d.z ?? 0),
          }))
        }
      />
      <div className="demo-readout">
        x {pos.x.toFixed(1)}
        <br />
        y {pos.y.toFixed(1)}
        <br />
        z {pos.z.toFixed(1)}
        <br />
        <span style={{ opacity: 0.6 }}>{dragging ? 'dragging' : 'idle'}</span>
        <br />
        <button className="demo-reset" onClick={() => setPos({ x: 0, y: 0, z: 0 })}>
          reset
        </button>
      </div>
    </div>
  );
}

/** The operation switcher and Z toggle only appear when you ask for them. */
export function OperationsDemo() {
  const [op, setOp] = useState<JoystickOperation>('move');
  const [last, setLast] = useState<string>('—');

  return (
    <div className="demo-split">
      <Joystick
        operations={['move', 'rotate', 'scale', 'extrude', 'fillet']}
        operation={op}
        onOperationChange={setOp}
        onChange={(d) => setLast(`${d.operation}  x:${(d.x ?? 0).toFixed(2)} y:${(d.y ?? 0).toFixed(2)}`)}
        onAxisTap={(axis: Axis, dir) => setLast(`tap ${axis}${dir > 0 ? '+' : '-'}`)}
      />
      <div className="demo-readout">
        operation <b>{op}</b>
        <br />
        <span style={{ opacity: 0.75 }}>{last}</span>
      </div>
    </div>
  );
}

/** A single axis, no chrome — what a minimal embed looks like. */
export function MinimalDemo() {
  const [x, setX] = useState(0);

  return (
    <div className="demo-split">
      <Joystick
        axes={['x']}
        zToggle={false}
        collapsible={false}
        size={120}
        onChange={(d) => setX((v) => v + (d.x ?? 0))}
      />
      <div className="demo-readout">
        x {x.toFixed(1)}
        <br />
        <span style={{ opacity: 0.6 }}>one axis, no switcher, no Z</span>
      </div>
    </div>
  );
}

/** The headless hook driving a shell of your own. */
export function HeadlessDemo() {
  const [count, setCount] = useState(0);
  const { bind, state } = useJoystick({
    radius: 46,
    onChange: () => setCount((c) => c + 1),
  });

  return (
    <div className="demo-split">
      <div
        ref={bind}
        tabIndex={0}
        className="headless-pad"
        style={{ touchAction: 'none' }}
        aria-label="Custom joystick shell"
      >
        <div
          className="headless-thumb"
          style={{ transform: `translate(${state.x}px, ${state.y}px)` }}
        />
      </div>
      <div className="demo-readout">
        x {state.x.toFixed(0)} y {state.y.toFixed(0)}
        <br />
        magnitude {state.magnitude.toFixed(2)}
        <br />
        {state.dragging ? 'dragging' : 'idle'} · {count} frames
      </div>
    </div>
  );
}

/** The acceleration curve, plotted from the exported maths. */
export function CurveDemo() {
  const [exp, setExp] = useState<number>(DEFAULT_ACCEL_EXPONENT);
  const [max, setMax] = useState(6);

  const [settings, setSettings] = useState({
    speedMultiplier: 1, zoomMultiplier: 1, pressureMultiplier: 1, pressure: 0.5,
  });
  const { pressure, ...multipliers } = settings;
  const speedAt = (distance: number, accelExponent: number) =>
    speedFor(distance, { accelExponent, maxSpeedMultiplier: max, ...multipliers }, pressure);
  const curve = (accelExponent: number) =>
    Array.from({ length: 101 }, (_, i) => {
      const distance = i / 40;
      const speed = speedAt(distance, accelExponent);
      return `${i === 0 ? 'M' : 'L'}${i * 2.6},${110 - (speed / max) * 100}`;
    }).join(' ');

  return (
    <div>
      <svg viewBox="0 0 270 130" width="100%" height="150" style={{ maxWidth: 420 }}
        role="img" aria-label={`Move speed for exponent ${exp} compared with 2.2, capped at ${max} times`}>
        <line x1="0" y1="110" x2="265" y2="110" stroke="#64748b" />
        <line x1="104" y1="10" x2="104" y2="110" stroke="#64748b" strokeDasharray="2 3" />
        <text x="104" y="124" textAnchor="middle" fontSize="10" fill="currentColor">Ring</text>
        <path d={curve(2.2)} fill="none" stroke="#94a3b8" strokeDasharray="5 3" />
        <path d={curve(exp)} fill="none" stroke="#22d3ee" strokeWidth="2" />
      </svg>
      <div className="demo-sliders">
        <output>Speed at the ring <b>{speedAt(1, exp).toFixed(2)}×</b></output>
        {(['speedMultiplier', 'zoomMultiplier', 'pressureMultiplier', 'pressure'] as const).map((key) => (
          <label key={key}>
            {key === 'pressure' ? 'Simulated pressure' : key} <b>{settings[key].toFixed(2)}</b>
            <input type="range" min={key === 'pressure' ? 0.05 : 0} max={key === 'pressure' ? 1 : 3}
              step="0.05" value={settings[key]} onChange={(e) => {
                const value = Number(e.target.value);
                setSettings((current) => ({ ...current, [key]: value }));
              }} />
          </label>
        ))}
        <label>
          accelExponent <b>{exp.toFixed(1)}</b>
          <input type="range" min="1" max="4" step="0.1" value={exp}
            onChange={(e) => setExp(parseFloat(e.target.value))} />
        </label>
        <label>
          maxSpeedMultiplier <b>{max}</b>
          <input type="range" min="1" max="12" step="1" value={max}
            onChange={(e) => setMax(parseInt(e.target.value, 10))} />
        </label>
      </div>
      <div className="demo-hint">
        Drag distance runs from 0 to 2.5 ring radii. The solid line shows your settings.
        The dashed line uses the 2.2 exponent with the same multipliers and speed limit.
      </div>
    </div>
  );
}
