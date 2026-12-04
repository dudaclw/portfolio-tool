import { describe, expect, it } from 'vitest';
import {
  AGORA_DA_DEMONSTRACAO,
  criarContainer,
  modoDemonstracao,
  opcoesDoAmbiente,
} from './container';

describe('modo demonstração', () => {
  it('só liga com MODO_DEMO=1', () => {
    expect(modoDemonstracao({})).toBe(false);
    expect(modoDemonstracao({ MODO_DEMO: '0' })).toBe(false);
    expect(modoDemonstracao({ MODO_DEMO: '1' })).toBe(true);
  });

  it('fora dele, usa o arquivo de dados', () => {
    const opcoes = opcoesDoAmbiente({ ARQUIVO_DE_DADOS: '/tmp/dados.json' });
    expect(opcoes.armazenamento).toEqual({ tipo: 'arquivo', caminho: '/tmp/dados.json' });
  });

  it('nele, usa os dados de exemplo em memória e fixa hoje na data do roteiro de aceite', async () => {
    const opcoes = opcoesDoAmbiente({ MODO_DEMO: '1' });
    expect(opcoes.armazenamento.tipo).toBe('memoria');
    expect(opcoes.relogio?.()).toBe(AGORA_DA_DEMONSTRACAO);

    const container = criarContainer(opcoes);
    const projetos = await container.repositorios.projetos.listar();
    expect(projetos.map((p) => p.nome).sort()).toEqual(['Migração do RH', 'Portal do Cliente']);
  });

  it('nele, RELOGIO_FIXO ainda pode escolher outro hoje', () => {
    const opcoes = opcoesDoAmbiente({ MODO_DEMO: '1', RELOGIO_FIXO: '2026-11-03T12:00:00Z' });
    expect(opcoes.relogio?.()).toBe('2026-11-03T12:00:00Z');
  });
});
