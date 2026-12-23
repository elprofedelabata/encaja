import { useLayoutEffect, useRef, type PointerEvent, type MouseEvent } from 'react';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Deslizar con el dedo para pasar a la opción anterior o siguiente.
 * `handlers` va en la zona que escucha (con touch-action: pan-y) y `content` en lo que se mueve.
 */
export function useSwipe(index: number, count: number, onChange: (index: number) => void) {
  const content = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ x: number; y: number; time: number; dx: number; active: boolean } | null>(null);
  const swiped = useRef(false);
  const previous = useRef(index);

  // Lo nuevo entra desde el lado hacia el que se avanza, también al tocar un botón.
  useLayoutEffect(() => {
    const direction = Math.sign(index - previous.current);
    previous.current = index;
    if (!direction) return;
    scrollTo(0, 0);
    if (!calm()) {
      content.current?.animate(
        [{ transform: `translateX(${direction * 90}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: 200, easing: 'ease-out' });
    }
  }, [index]);

  const finish = (accept: boolean) => {
    const current = gesture.current;
    gesture.current = null;
    const element = content.current;
    if (!current?.active || !element) return;
    const from = element.style.transform;
    element.style.transform = '';
    const speed = Math.abs(current.dx) / (performance.now() - current.time);
    const next = index - Math.sign(current.dx);
    const far = Math.abs(current.dx) > 70 || (Math.abs(current.dx) > 25 && speed > 0.4);
    if (accept && far && next >= 0 && next < count) onChange(next);
    else if (!calm()) element.animate([{ transform: from }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
  };

  return {
    content,
    handlers: {
      onPointerDown: (event: PointerEvent) => {
        swiped.current = false;
        const scroller = (event.target as Element).closest('.scroll');
        if (event.pointerType === 'mouse' || !event.isPrimary || scroller) return;
        gesture.current = { x: event.clientX, y: event.clientY, time: performance.now(), dx: 0, active: false };
      },
      onPointerMove: (event: PointerEvent) => {
        const current = gesture.current;
        if (!current || !event.isPrimary) return;
        current.dx = event.clientX - current.x;
        if (!current.active) {
          const distance = Math.abs(current.dx);
          if (distance < 10 || distance < Math.abs(event.clientY - current.y) * 1.3) return;
          current.active = swiped.current = true;
        }
        const next = index - Math.sign(current.dx);
        const blocked = next < 0 || next >= count;
        content.current!.style.transform = `translateX(${current.dx * (blocked ? 0.2 : 0.75)}px)`;
      },
      onPointerUp: () => finish(true),
      onPointerCancel: () => finish(false),
      // Al soltar sobre un mueble no debe abrirse su ficha.
      onClickCapture: (event: MouseEvent) => {
        if (swiped.current) { event.preventDefault(); event.stopPropagation(); swiped.current = false; }
      },
    },
  };
}
