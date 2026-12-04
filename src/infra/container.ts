import { randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import {
  criarCasosDeUsoDeBacklog,
  type CasosDeUsoDeBacklog,
} from '@/aplicacao/backlog/casos-de-uso';
import {
  criarCasosDeUsoDeSprints,
  type CasosDeUsoDeSprints,
} from '@/aplicacao/sprints/casos-de-uso';
import {
  criarCasosDeUsoDeProjetos,
  type CasosDeUsoDeProjetos,
} from '@/aplicacao/projetos/casos-de-uso';
import {
  criarCasosDeUsoDeMetricas,
  type CasosDeUsoDeMetricas,
} from '@/aplicacao/metricas/casos-de-uso';
import {
  criarCasosDeUsoDeRecursos,
  type CasosDeUsoDeRecursos,
} from '@/aplicacao/recursos/casos-de-uso';
import type { DataLocal, Relogio } from '@/dominio/compartilhado/relogio';
import type { Projeto } from '@/dominio/projetos/projeto';
import type { Alocacao, Ausencia, Pessoa } from '@/dominio/recursos/recursos';
import type {
  Repositorio,
  RepositorioAlocacoes,
  RepositorioAusencias,
  RepositorioFeriados,
  RepositorioHistorico,
  RepositorioItens,
  RepositorioSprints,
  Transacao,
} from '@/aplicacao/portas';
import { BancoEmArquivo } from './arquivo-json/banco-em-arquivo';
import type { Banco } from './comum/banco';
import type { Dados } from './comum/dados';
import {
  RepositorioDeColecao,
  RepositorioDeFeriados,
  RepositorioDeHistorico,
  RepositorioDeItens,
  RepositorioDeSprints,
} from './comum/repositorios';
import { BancoEmMemoria } from './memoria/banco-em-memoria';
import { criarDataLocal, criarRelogio } from './relogio';
import { montarDadosDeExemplo } from './seed/dados-de-exemplo';

/**
 * Único lugar que sabe qual armazenamento concreto está em uso. Trocar o modo de armazenamento
 * no futuro é mudar a escolha abaixo e acrescentar um adaptador.
 */

export type Armazenamento =
  { tipo: 'memoria'; dados?: Dados } | { tipo: 'arquivo'; caminho: string };

export interface OpcoesDoContainer {
  armazenamento: Armazenamento;
  relogio?: Relogio;
  /** Data de calendário de um instante. Padrão: fuso de FUSO_HORARIO (Brasília se vazio). */
  paraData?: DataLocal;
  gerarId?: () => string;
}

export interface Container {
  agora: Relogio;
  paraData: DataLocal;
  transacao: Transacao;
  repositorios: {
    projetos: Repositorio<Projeto>;
    pessoas: Repositorio<Pessoa>;
    itens: RepositorioItens;
    historico: RepositorioHistorico;
    sprints: RepositorioSprints;
    feriados: RepositorioFeriados;
    alocacoes: RepositorioAlocacoes;
    ausencias: RepositorioAusencias;
  };
  projetos: CasosDeUsoDeProjetos;
  backlog: CasosDeUsoDeBacklog;
  sprints: CasosDeUsoDeSprints;
  recursos: CasosDeUsoDeRecursos;
  metricas: CasosDeUsoDeMetricas;
  /** Acesso ao armazenamento, para o seed e para testes. */
  banco: Banco;
}

export function criarContainer(opcoes: OpcoesDoContainer): Container {
  const banco: Banco =
    opcoes.armazenamento.tipo === 'arquivo'
      ? new BancoEmArquivo(opcoes.armazenamento.caminho)
      : new BancoEmMemoria(opcoes.armazenamento.dados);
  const agora = opcoes.relogio ?? criarRelogio();
  const paraData = opcoes.paraData ?? criarDataLocal();
  const gerarId = opcoes.gerarId ?? randomUUID;

  const repositorios = {
    projetos: new RepositorioDeColecao<Projeto>(banco, 'projetos'),
    pessoas: new RepositorioDeColecao<Pessoa>(banco, 'pessoas'),
    itens: new RepositorioDeItens(banco),
    historico: new RepositorioDeHistorico(banco),
    sprints: new RepositorioDeSprints(banco),
    feriados: new RepositorioDeFeriados(banco),
    alocacoes: new RepositorioDeColecao<Alocacao>(banco, 'alocacoes'),
    ausencias: new RepositorioDeColecao<Ausencia>(banco, 'ausencias'),
  };

  return {
    agora,
    paraData,
    transacao: banco,
    repositorios,
    projetos: criarCasosDeUsoDeProjetos({
      projetos: repositorios.projetos,
      transacao: banco,
      gerarId,
    }),
    backlog: criarCasosDeUsoDeBacklog({
      projetos: repositorios.projetos,
      pessoas: repositorios.pessoas,
      itens: repositorios.itens,
      historico: repositorios.historico,
      transacao: banco,
      agora,
      gerarId,
    }),
    sprints: criarCasosDeUsoDeSprints({
      projetos: repositorios.projetos,
      pessoas: repositorios.pessoas,
      sprints: repositorios.sprints,
      itens: repositorios.itens,
      historico: repositorios.historico,
      feriados: repositorios.feriados,
      transacao: banco,
      agora,
      paraData,
      gerarId,
    }),
    metricas: criarCasosDeUsoDeMetricas({
      projetos: repositorios.projetos,
      sprints: repositorios.sprints,
      itens: repositorios.itens,
      historico: repositorios.historico,
      feriados: repositorios.feriados,
      pessoas: repositorios.pessoas,
      alocacoes: repositorios.alocacoes,
      agora,
      paraData,
    }),
    recursos: criarCasosDeUsoDeRecursos({
      pessoas: repositorios.pessoas,
      alocacoes: repositorios.alocacoes,
      ausencias: repositorios.ausencias,
      feriados: repositorios.feriados,
      projetos: repositorios.projetos,
      sprints: repositorios.sprints,
      itens: repositorios.itens,
      transacao: banco,
      agora,
      paraData,
      gerarId,
    }),
    banco,
  };
}

/**
 * `data/dados.json`, a menos que `ARQUIVO_DE_DADOS` aponte outro arquivo (o roteiro de aceite usa
 * uma cópia dos dados de exemplo, sem tocar nos dados de quem usa o app).
 */
export function caminhoPadraoDosDados(
  ambiente: Record<string, string | undefined> = process.env,
): string {
  const outro = ambiente.ARQUIVO_DE_DADOS?.trim();
  return outro ? resolve(outro) : join(process.cwd(), 'data', 'dados.json');
}

/** Instante usado como "hoje" no modo demonstração: é a data dos números do roteiro de aceite. */
export const AGORA_DA_DEMONSTRACAO = '2026-10-09T15:00:00Z';

/** No modo demonstração, os dados voltam ao exemplo depois deste tempo. */
export const VALIDADE_DA_DEMONSTRACAO_MS = 6 * 60 * 60 * 1000;

export function modoDemonstracao(
  ambiente: Record<string, string | undefined> = process.env,
): boolean {
  return ambiente.MODO_DEMO?.trim() === '1';
}

/**
 * Opções do container do processo. No modo demonstração (MODO_DEMO=1, usado na versão publicada),
 * os dados de exemplo ficam em memória, nada é gravado em disco e "hoje" fica fixo na data do
 * roteiro de aceite (a menos que RELOGIO_FIXO diga outra). Fora dele, o app usa o arquivo JSON.
 */
export function opcoesDoAmbiente(
  ambiente: Record<string, string | undefined> = process.env,
): OpcoesDoContainer {
  if (!modoDemonstracao(ambiente)) {
    return { armazenamento: { tipo: 'arquivo', caminho: caminhoPadraoDosDados(ambiente) } };
  }
  return {
    armazenamento: { tipo: 'memoria', dados: montarDadosDeExemplo(randomUUID) },
    relogio: criarRelogio({
      ...ambiente,
      RELOGIO_FIXO: ambiente.RELOGIO_FIXO?.trim() || AGORA_DA_DEMONSTRACAO,
    }),
  };
}

// Uma única instância por processo: o cache em memória do arquivo precisa ser compartilhado por
// todas as rotas e sobreviver ao recarregamento a quente do Next.js em desenvolvimento.
const CHAVE_GLOBAL = Symbol.for('portfolio-report.container');
type ComContainer = typeof globalThis & {
  [CHAVE_GLOBAL]?: Container;
  [CHAVE_CRIADO_EM]?: number;
};
const CHAVE_CRIADO_EM = Symbol.for('portfolio-report.container-criado-em');

export function obterContainer(): Container {
  const global = globalThis as ComContainer;
  const expirou =
    modoDemonstracao() && Date.now() - (global[CHAVE_CRIADO_EM] ?? 0) > VALIDADE_DA_DEMONSTRACAO_MS;
  if (!global[CHAVE_GLOBAL] || expirou) {
    global[CHAVE_GLOBAL] = criarContainer(opcoesDoAmbiente());
    global[CHAVE_CRIADO_EM] = Date.now();
  }
  return global[CHAVE_GLOBAL];
}

/** Troca o container do processo (testes de integração das rotas usam o de memória). */
export function definirContainer(container: Container | undefined): void {
  (globalThis as ComContainer)[CHAVE_GLOBAL] = container;
}
