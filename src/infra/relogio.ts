import type { DataLocal, Relogio } from '@/dominio/compartilhado/relogio';

/**
 * Relógio real do app. Com RELOGIO_FIXO definido (ISO 8601 em UTC), "agora" fica congelado,
 * o que torna testes de aceite e demonstrações determinísticos.
 */
export function criarRelogio(ambiente: Record<string, string | undefined> = process.env): Relogio {
  const fixo = ambiente.RELOGIO_FIXO?.trim();
  if (fixo) {
    if (Number.isNaN(Date.parse(fixo))) {
      throw new Error(
        `RELOGIO_FIXO inválido: "${fixo}". Use ISO 8601, por exemplo 2026-10-09T12:00:00Z.`,
      );
    }
    return () => fixo;
  }
  return () => new Date().toISOString();
}

export const FUSO_PADRAO = 'America/Sao_Paulo';

/**
 * Converte instantes UTC na data de calendário do fuso de quem usa o app. Sem isso, no Brasil
 * (UTC−3) o app passava para o dia seguinte às 21h. O fuso vem de FUSO_HORARIO (nome IANA, por
 * exemplo America/Sao_Paulo) e por padrão é o de Brasília.
 */
export function criarDataLocal(
  ambiente: Record<string, string | undefined> = process.env,
): DataLocal {
  const fuso = ambiente.FUSO_HORARIO?.trim() || FUSO_PADRAO;
  let formato: Intl.DateTimeFormat;
  try {
    // en-CA formata como AAAA-MM-DD.
    formato = new Intl.DateTimeFormat('en-CA', {
      timeZone: fuso,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  } catch {
    throw new Error(
      `FUSO_HORARIO inválido: "${fuso}". Use um nome IANA, por exemplo ${FUSO_PADRAO}.`,
    );
  }
  return (instante) => formato.format(new Date(instante));
}
