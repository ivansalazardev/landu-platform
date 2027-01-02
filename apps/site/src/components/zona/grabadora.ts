import { MINUTOS_GRABANDO } from '@landu/contracts';
import { useEffect, useRef, useState } from 'react';

/** Lo que graba cada navegador, por orden de preferencia, y con qué nombre se manda. */
const FORMATOS = [
  ['audio/webm;codecs=opus', 'webm'],
  ['audio/mp4', 'mp4'],
  ['audio/ogg;codecs=opus', 'ogg'],
] as const;

export const puedeGrabar = () => typeof MediaRecorder !== 'undefined' && Boolean(navigator.mediaDevices);

/** Graba con el micrófono. Al parar, da el audio; si se cancela o se sale de la página, se tira. */
export function useGrabadora(alTerminar: (audio: File) => void) {
  const [segundos, setSegundos] = useState<number | null>(null);
  const [fallo, setFallo] = useState('');
  const activa = useRef<{ parar: (vale: boolean) => void } | null>(null);
  const pidiendo = useRef(false);
  const fuera = useRef(false);
  useEffect(() => {
    fuera.current = false;
    return () => {
      fuera.current = true;
      activa.current?.parar(false);
    };
  }, []);

  const empezar = async () => {
    if (pidiendo.current || activa.current) return;
    pidiendo.current = true;
    setFallo('');
    let micro: MediaStream;
    try {
      micro = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      const permiso = (e as Error).name === 'NotAllowedError';
      return setFallo(
        permiso
          ? 'El navegador no deja usar el micrófono. Dale permiso y vuelve a pulsar el micrófono.'
          : 'No encontramos ningún micrófono. Puedes escribirlo o añadir un audio.',
      );
    } finally {
      pidiendo.current = false;
    }
    const soltar = () => micro.getTracks().forEach((t) => t.stop());
    if (fuera.current) return soltar();
    try {
      grabar(micro, soltar);
    } catch {
      soltar();
      activa.current = null;
      setSegundos(null);
      setFallo('Este navegador no puede grabar. Puedes escribirlo o añadir un audio.');
    }
  };
  const grabar = (micro: MediaStream, soltar: () => void) => {
    const [tipo, extension] = FORMATOS.find(([t]) => MediaRecorder.isTypeSupported(t)) ?? ['', 'webm'];
    const g = new MediaRecorder(micro, { ...(tipo ? { mimeType: tipo } : {}), audioBitsPerSecond: 32_000 });
    const trozos: Blob[] = [];
    const desde = Date.now();
    let sirve = true;
    g.start();
    const reloj = setInterval(() => {
      const van = Math.floor((Date.now() - desde) / 1000);
      setSegundos(van);
      if (van >= MINUTOS_GRABANDO * 60) parar(true);
    }, 500);
    const parar = (vale: boolean) => {
      sirve = vale;
      if (g.state !== 'inactive') g.stop();
    };
    g.ondataavailable = (e) => trozos.push(e.data);
    // También si el micrófono se desconecta: lo grabado hasta entonces vale.
    g.onstop = () => {
      clearInterval(reloj);
      soltar();
      activa.current = null;
      setSegundos(null);
      if (sirve) alTerminar(new File(trozos, `grabacion.${extension}`, { type: tipo }));
    };
    activa.current = { parar };
    setSegundos(0);
  };
  return {
    segundos,
    fallo,
    empezar: () => void empezar(),
    parar: () => activa.current?.parar(true),
    cancelar: () => activa.current?.parar(false),
  };
}
