import { Injectable, Logger } from '@nestjs/common';
import type { PushData } from '@forge/shared';
import { z } from 'zod';

const endpoint = 'https://exp.host/--/api/v2/push/send';
/** Tope de Expo por pedido. */
const batchSize = 100;
const timeoutMs = 10_000;

export type PushMessage = {
  to: string;
  title: string;
  body: string;
  data: PushData;
  channelId: string;
  sound: 'default';
};

const responseSchema = z.object({
  data: z.array(
    z.object({
      status: z.string(),
      message: z.string().optional(),
      details: z.object({ error: z.string().optional() }).optional(),
    }),
  ),
});

/** Manda avisos con Expo Push. Es un solo pedido HTTP: no hace falta su SDK. */
@Injectable()
export class PushSender {
  private readonly logger = new Logger(PushSender.name);

  /** Devuelve los tokens que ya no sirven: la app se desinstaló. */
  async send(messages: PushMessage[]): Promise<string[]> {
    const dead: string[] = [];
    for (let start = 0; start < messages.length; start += batchSize) {
      const batch = messages.slice(start, start + batchSize);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(batch),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) throw new Error(`Expo Push respondió ${response.status}`);
      const { data } = responseSchema.parse(await response.json());
      data.forEach((ticket, index) => {
        if (ticket.status === 'ok') return;
        const token = batch[index]?.to;
        if (ticket.details?.error === 'DeviceNotRegistered' && token) dead.push(token);
        else this.logger.warn(`Expo no aceptó un aviso: ${ticket.message ?? 'sin detalle'}`);
      });
    }
    return dead;
  }
}
