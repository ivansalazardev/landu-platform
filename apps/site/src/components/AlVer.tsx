'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Añade la clase `visto` al entrar en pantalla. Sin ella, el contenido se ve igual, pero quieto. */
export function AlVer({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e!.isIntersecting) return;
        el.classList.add('visto');
        io.disconnect();
      },
      { threshold: 0.45 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
