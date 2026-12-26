import { LOJA } from './config.js';

/** Aberta ou fechada agora, no horário de Brasília, onde quer que a pessoa esteja. */
export function statusLoja(agora = new Date()) {
  const [h, m] = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(agora).split(':').map(Number);
  const t = h + m / 60;
  if (t >= LOJA.abre && t < LOJA.fecha) return { aberta: true, texto: `Aberta agora, até as ${LOJA.fecha}h` };
  return { aberta: false, texto: t < LOJA.abre ? `Fechada agora, abre hoje às ${LOJA.abre}h` : `Fechada agora, abre amanhã às ${LOJA.abre}h` };
}
