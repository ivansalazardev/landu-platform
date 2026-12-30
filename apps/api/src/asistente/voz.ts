import { TranscribeAudioCommand, TranscribeClient } from '@aws-sdk/client-transcribe';
import type { RetosConfig } from '../retos/config';

/** De un audio, lo que dice. */
export type Transcribir = (audio: Uint8Array, hasta: AbortSignal) => Promise<string>;
export const VOZ = Symbol('VOZ');

/**
 * Amazon Transcribe, en una región de la Unión Europea. El audio va en la petición y el texto vuelve en la respuesta:
 * no se deja en ningún almacén. Las credenciales son las del propio servicio en AWS; no hay clave que guardar.
 */
export function crearTranscriptor(config: Pick<RetosConfig, 'VOZ_REGION' | 'VOZ_URL'>): Transcribir | null {
  if (!config.VOZ_REGION) return null;
  const cliente = new TranscribeClient({ region: config.VOZ_REGION, endpoint: config.VOZ_URL, maxAttempts: 2 });
  return async (audio, hasta) => {
    const r = await cliente.send(new TranscribeAudioCommand({ Media: { MediaBytes: audio }, Language: 'es' }), {
      abortSignal: hasta,
    });
    return r.TranscriptResponse?.Results?.Transcript?.trim() ?? '';
  };
}
