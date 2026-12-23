import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import './glass.css';

export type ScreenRect = { left: number; top: number; width: number; height: number };
/** Where a physical screen in the room is on the page right now, or null when it is out of view. */
export type ScreenRects = (screen: 'terminal' | 'cameras') => ScreenRect | null;

/** Draws its children on a physical screen in the 3D room. The contents are laid out at a fixed width and
 * scaled to the glass, so they move with the camera and always fit. Narrow windows get a plain full-width
 * layout instead (glass.css), because the glass is too small there to read. */
export default function Glass({ screen, rects, width, className, label, role, children }: { screen: 'terminal' | 'cameras'; rects?: ScreenRects; width: number; className: string; label: string; role?: string; children: ReactNode }) {
  const host = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    let frame = 0;
    const place = () => {
      const element = host.current, rect = rects?.(screen);
      if (element && rect) {
        const scale = rect.width / width;
        element.style.setProperty('--glass-x', `${rect.left.toFixed(1)}px`);
        element.style.setProperty('--glass-y', `${rect.top.toFixed(1)}px`);
        element.style.setProperty('--glass-scale', scale.toFixed(4));
        element.style.setProperty('--glass-height', `${(rect.height / scale).toFixed(1)}px`);
      }
      frame = requestAnimationFrame(place);
    };
    place();
    return () => cancelAnimationFrame(frame);
  }, [screen, rects, width]);
  return <section ref={host} className={`glass ${className}`} role={role} aria-label={label} style={{ '--glass-width': `${width}px` } as CSSProperties}>{children}</section>;
}
