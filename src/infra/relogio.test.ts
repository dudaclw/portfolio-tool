import { describe, expect, it } from 'vitest';
import { criarDataLocal, criarRelogio } from './relogio';

describe('criarRelogio', () => {
  it('usa RELOGIO_FIXO quando definido', () => {
    const agora = criarRelogio({ RELOGIO_FIXO: '2026-10-09T12:00:00Z' });
    expect(agora()).toBe('2026-10-09T12:00:00Z');
  });

  it('recusa RELOGIO_FIXO inválido', () => {
    expect(() => criarRelogio({ RELOGIO_FIXO: 'ontem' })).toThrow(/RELOGIO_FIXO inválido/);
  });

  it('sem variável, devolve um instante ISO 8601 em UTC', () => {
    const instante = criarRelogio({})();
    expect(instante).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });
});

describe('criarDataLocal', () => {
  it('por padrão usa o fuso de Brasília: 22h30 do dia 9 ainda é dia 9', () => {
    const paraData = criarDataLocal({});
    expect(paraData('2026-10-10T01:30:00Z')).toBe('2026-10-09');
    expect(paraData('2026-10-10T03:00:00Z')).toBe('2026-10-10');
  });

  it('respeita FUSO_HORARIO', () => {
    expect(criarDataLocal({ FUSO_HORARIO: 'UTC' })('2026-10-10T01:30:00Z')).toBe('2026-10-10');
    expect(criarDataLocal({ FUSO_HORARIO: 'Asia/Tokyo' })('2026-10-09T16:00:00Z')).toBe(
      '2026-10-10',
    );
  });

  it('recusa FUSO_HORARIO inválido', () => {
    expect(() => criarDataLocal({ FUSO_HORARIO: 'Lua/Base' })).toThrow(/FUSO_HORARIO inválido/);
  });
});
