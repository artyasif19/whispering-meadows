import React, { useEffect, useRef, useState } from 'react';
import { formatKeyCode, matchesKeyCode } from '../game/systems/controls';
import { ActiveFishingState } from '../game/types';

interface FishingOverlayProps {
  fishing: ActiveFishingState;
  actionKeyCode?: string;
  pauseKeyCode?: string;
  onFinish: (caught: boolean) => void;
}

export function FishingOverlay({
  fishing,
  actionKeyCode = 'Space',
  pauseKeyCode = 'Escape',
  onFinish,
}: FishingOverlayProps) {
  const [barPos, setBarPos] = useState(fishing.barPos);
  const [fishPos, setFishPos] = useState(fishing.fishPos);
  const [progress, setProgress] = useState(fishing.progress);
  const holdingRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const actionKeyRef = useRef(actionKeyCode);
  actionKeyRef.current = actionKeyCode;
  const pauseKeyRef = useRef(pauseKeyCode);
  pauseKeyRef.current = pauseKeyCode;

  const stateRef = useRef({
    barPos: fishing.barPos,
    fishPos: fishing.fishPos,
    fishVel: 20,
    progress: fishing.progress,
    done: false,
  });

  useEffect(() => {
    stateRef.current = {
      barPos: fishing.barPos,
      fishPos: fishing.fishPos,
      fishVel: 20,
      progress: fishing.progress,
      done: false,
    };

    const down = (e: KeyboardEvent) => {
      if (matchesKeyCode(e.code, actionKeyRef.current) || e.code === 'Space' || e.key === 'ArrowUp') {
        e.preventDefault();
        holdingRef.current = true;
      }
      if (matchesKeyCode(e.code, pauseKeyRef.current) || e.key === 'Escape') {
        e.preventDefault();
        onFinishRef.current(false);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (matchesKeyCode(e.code, actionKeyRef.current) || e.code === 'Space' || e.key === 'ArrowUp') {
        holdingRef.current = false;
      }
    };
    const blur = () => {
      holdingRef.current = false;
    };

    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const st = stateRef.current;
      if (st.done) return;

      st.barPos += (holdingRef.current ? 58 : -44) * dt;
      st.barPos = Math.max(0, Math.min(100 - fishing.barSize, st.barPos));

      if (Math.random() < dt * (1.2 + fishing.fish.difficulty * 0.35)) {
        st.fishVel = (Math.random() - 0.5) * (36 + fishing.fish.difficulty * 14);
      }
      st.fishPos += st.fishVel * dt;
      if (st.fishPos < 4) {
        st.fishPos = 4;
        st.fishVel = Math.abs(st.fishVel);
      }
      if (st.fishPos > 92) {
        st.fishPos = 92;
        st.fishVel = -Math.abs(st.fishVel);
      }

      const inside = st.fishPos >= st.barPos - 3 && st.fishPos <= st.barPos + fishing.barSize + 3;
      st.progress += (inside ? 34 : -18) * dt;
      st.progress = Math.max(0, Math.min(100, st.progress));

      setBarPos(st.barPos);
      setFishPos(st.fishPos);
      setProgress(st.progress);

      if (st.progress >= 100) {
        st.done = true;
        onFinishRef.current(true);
        return;
      }
      if (st.progress <= 0) {
        st.done = true;
        onFinishRef.current(false);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [fishing]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#28324a]/50 p-4">
      <div className="storybook-panel w-full max-w-sm overflow-hidden rounded-[28px] text-center animate-gentle-in">
        <div className="cg-header-tan px-6 py-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#fffdf7]/90">
            {fishing.zoneLabel}
          </p>
          <h3 className="font-display text-2xl font-bold text-[#fffdf7]">Something Is Biting!</h3>
        </div>

        <div className="p-6">
          <p className="text-xs font-medium text-[#635147]">
            Hold <span className="font-bold text-[#342720]">{formatKeyCode(actionKeyCode)}</span> or the button to keep the golden float on the fish.
          </p>

          <div className="mt-5 flex items-center justify-center gap-5">
            <div className="relative h-56 w-14 overflow-hidden rounded-2xl border-2 border-[#3b2d26] bg-gradient-to-b from-[#89c4c2] to-[#46798c]">
              <div
                style={{
                  height: `${fishing.barSize}%`,
                  bottom: `${barPos}%`,
                }}
                className="absolute inset-x-1 rounded-xl border-2 border-[#3b2d26] bg-[#f7d87c]/85"
              />
              <div
                style={{
                  bottom: `${fishPos}%`,
                  backgroundColor: fishing.fish.color,
                }}
                className="absolute left-1/2 -ml-4 -mb-2.5 h-5 w-8 rounded-full border-2 border-[#342720] shadow"
              />
            </div>

            <div className="flex flex-col items-center gap-2">
              <div className="relative h-56 w-5 overflow-hidden rounded-full border-2 border-[#3b2d26] bg-[#efe2c6]">
                <div
                  style={{ height: `${progress}%` }}
                  className="absolute bottom-0 inset-x-0 bg-[#64bd9f]"
                />
              </div>
              <span className="font-mono-num text-xs font-bold text-[#342720]">
                {Math.round(progress)}%
              </span>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={(e) => {
                e.preventDefault();
                holdingRef.current = true;
              }}
              onPointerUp={() => {
                holdingRef.current = false;
              }}
              onPointerCancel={() => {
                holdingRef.current = false;
              }}
              onPointerLeave={() => {
                holdingRef.current = false;
              }}
              className="storybook-btn-primary cursor-pointer touch-none select-none rounded-2xl px-6 py-2.5 text-sm font-bold"
            >
              Hold to Reel
            </button>
            <button
              type="button"
              onClick={() => onFinishRef.current(false)}
              className="storybook-btn cursor-pointer rounded-2xl px-4 py-2.5 text-sm font-bold"
            >
              Release
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
