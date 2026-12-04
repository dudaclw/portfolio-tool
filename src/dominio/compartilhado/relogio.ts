import type { Data, Instante } from './tipos';

/**
 * Relógio injetado: o domínio nunca lê a hora do sistema, apenas chama `agora()`.
 * O relógio real fica em infra; os testes usam `relogioFixo`.
 */
export type Relogio = () => Instante;

export function relogioFixo(instante: Instante): Relogio {
  return () => instante;
}

/** Data de calendário (UTC) de um instante: '2026-10-09T12:00:00Z' → '2026-10-09'. */
export function dataDoInstante(instante: Instante): Data {
  return instante.slice(0, 10);
}

/**
 * Converte um instante na data de calendário de quem usa o app (o fuso fica em infra).
 * Sem injeção, vale a data UTC (`dataDoInstante`), que é o que os testes do domínio usam.
 */
export type DataLocal = (instante: Instante) => Data;

/** "Hoje" segundo o relógio injetado, na data de calendário de `paraData`. */
export function hoje(agora: Relogio, paraData: DataLocal = dataDoInstante): Data {
  return paraData(agora());
}
