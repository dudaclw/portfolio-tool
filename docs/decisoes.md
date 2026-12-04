# Decisões

Decisões tomadas no caminho, com o motivo. As marcadas com ⚠ pedem retorno de quem valida o marco.

## M0

1. **"Hoje" é a data UTC do instante.** _(Substituída pela decisão 60.)_ `dataDoInstante` usa os 10 primeiros caracteres do instante ISO 8601 em UTC. Motivo: é o mais simples e mantém o domínio sem fuso. Efeito: no Brasil (UTC−3), entre 21h e 24h locais o app já considera o dia seguinte (afeta "dias úteis restantes" e o burndown nessa janela). Alternativa se incomodar: o relógio injetado passar a devolver o instante já deslocado para o fuso local, sem mudar o domínio.
2. **Repositório git inicializado** (branch `main`, remoto `origin` em https://github.com/dudaclw/portfolio-tool.git) a pedido do usuário, depois do M0. Os commits saem sem a linha `Co-Authored-By` do Claude, também a pedido. Nada foi enviado ao remoto (`git push`) sem pedido.
3. **Raiz do projeto é a pasta atual** (`portfolio-report`), não uma subpasta `mvp/`. Motivo: o `agent.md` já estava aqui.
4. **`CLAUDE.md` importa o `agent.md`** (`@agent.md`) em vez de duplicar as regras. Motivo: fonte única; o `agent.md` já contém a seção 2 inteira.
5. **Versões fixadas (sem `^`).** TypeScript 6.0.3 e não 7.0.2, porque o `typescript-eslint` (usado pelo `eslint-config-next`) aceita só TypeScript < 6.1. ESLint 9.39.5 e não 10, porque os plugins de React/import/jsx-a11y do `eslint-config-next` declaram suporte só até a série 9. `vite` entra como dependência explícita porque o Vitest 5 o exige como peer. Revisar quando o ecossistema alcançar.
6. **Node local é a v26.7.0** (não é LTS). O Vitest 5 exige Node ≥ 22.12 (ou 24/26); o README informa isso.
7. **Fronteira entre camadas com `no-restricted-imports` (regex)**, não `eslint-plugin-boundaries`. Motivo: zero dependência extra e regra legível em `eslint.config.mjs`. Está provada por `lint/fronteira-camadas.test.ts` e foi demonstrada à mão (importar `react` e usar `new Date()` em `src/dominio` quebra o `npm run lint`). Extras além da regra 4: o domínio proíbe o identificador `Date`; telas e componentes não importam `infra`; rotas só importam `infra` via `@/infra/container`.
8. **Datas por aritmética inteira, sem `Date`** (algoritmo de Howard Hinnant). Motivo: a regra 5 proíbe `new Date()` e `Date.now()` no domínio, e assim também não há dependência de fuso horário. O relógio real (`new Date()`) fica só em `src/infra/relogio.ts`.
9. **`npm run dev/build/start` definem `NEXT_TELEMETRY_DISABLED=1` por prefixo de variável** no script. Funciona em macOS e Linux; no Windows exigiria `cross-env` (não adicionado). Também está no `.env.example`.
10. **`npm run seed` e `npm run test:e2e` são stubs** (`scripts/seed.mjs`, `scripts/e2e-pendente.mjs`) que avisam em qual marco chegam. Motivo: a lista de comandos pede que existam desde já. O seed real (M1) será em TypeScript; como `tsx` não está na seção 3, decido lá entre `tsx` (justificado aqui) e o suporte nativo do Node a TypeScript.
11. **Só as dependências do M0 foram instaladas.** `zod`, `recharts`, `@playwright/test` entram nos marcos que os usam (M1, M3/M6, M6).
12. **`npm audit` aponta 5 vulnerabilidades "high"** em `braces`/`micromatch`/`fast-glob` (ReDoS em padrões de glob), todas dependências transitivas do `eslint-config-next`, usadas só pelo lint em desenvolvimento, nunca em tempo de execução. A correção sugerida é rebaixar para `eslint-config-next@14`, o que não se justifica. Aceito até haver atualização upstream.
13. **`tsconfig.json` com `"types": ["node"]`**, porque o TypeScript 6 deixou de carregar `@types/*` automaticamente, e `noUncheckedIndexedAccess` ligado além do modo estrito.
14. **`vitest.config.mts`** (e não `.ts`) para evitar o aviso do Vite sobre ESM em arquivo CommonJS, mantendo `npm test` sem avisos.
15. **Pasta `lint/`** na raiz guarda o teste de fronteira de camadas, por ele testar a configuração do ESLint e não o código de `src`.
16. **Regra 9 do `agent.md` ajustada** a seu pedido: decisão não prevista é registrada aqui e sinalizada a você para retorno.

## M1

17. ⚠ **Colunas "% concluído" e "sprint atual" do Painel ficam para depois.** Elas dependem de itens e sprints (M2/M3/M6), que ainda não existem. O Painel do M1 mostra nome, status, início e fim previsto; `GET /projetos` devolve o projeto sem os campos de resumo. Os campos entram quando os dados existirem.
18. ⚠ **Dois tipos de erro: `ErroDeValidacao` (422) e `ErroDeRegra` (409).** O critério do M1 pede 422 para "fim previsto anterior ao início", mas a regra 6 manda `ErroDeRegra` virar 409. Separei: dado de entrada inconsistente (período invertido, nome em branco, data inexistente, duração inválida) é `ErroDeValidacao`, validado no domínio, e vira 422 com a lista de campos; violação de regra de negócio (RN-xx) continua `ErroDeRegra` e vira 409. O Zod nas rotas só cuida de forma e tipo, com mensagens em pt-BR (`z.locales.ptBR()`).
19. **Dependências acrescentadas:** `zod` (seção 3, validação das rotas) e `tsx` (devDependency, não está na seção 3): roda `scripts/seed.ts` em TypeScript com o alias `@/`, o que o Node puro não resolve. É a opção mais simples.
20. **Transação por rascunho com `AsyncLocalStorage`.** `Banco` (em `src/infra/comum`) é a base dos dois adaptadores. Dentro de `executar`, leituras e escritas vão para uma cópia (rascunho) visível só àquela cadeia assíncrona; ela só vira o estado oficial depois de gravada com sucesso. Isso evita leitura suja de outras requisições e faz o erro no meio não deixar nada. Transações aninhadas participam da externa. Todas as escritas passam por uma fila. Repositórios entregam e guardam cópias (`structuredClone`).
21. **Todos os tipos da seção 4 já existem em `src/dominio`** (itens, histórico, sprints, pessoas, alocações, ausências, feriados), só como tipos, para o `Dados` do arquivo já ter a forma completa da seção 5. Repositórios e casos de uso só existem para projetos e pessoas por enquanto.
22. **Seed do M1 tem pessoas e projetos A e B.** Itens e histórico entram no M2, sprints no M3/M4, alocações, ausências e feriados no M5, sempre no mesmo `montarDadosDeExemplo`. Os ids do seed são `randomUUID()`.
23. **Suíte de contrato reutilizável** (`src/infra/comum/suite-de-contrato.ts`), usada pelos adaptadores de memória e de arquivo, como pede a "Evolução futura" 1.
24. **Testes de integração dos casos de uso ficam em `src/infra/integracao/`**, porque `aplicacao` não pode importar `infra` (nem em teste).
25. **Rotas testadas chamando os handlers diretamente**, com `definirContainer(criarContainer({ armazenamento: { tipo: 'memoria' } }))`. O container é um singleton em `globalThis`, para o cache do arquivo ser compartilhado entre rotas e sobreviver ao recarregamento a quente.
26. **Telas:** janela modal com o `<dialog>` nativo (foco preso, Esc fecha); formulário sem validação nativa do navegador (`noValidate`), para mostrar as mensagens da API ao lado de cada campo; na criação, Definição de Pronto em branco usa o padrão de 4 critérios; Definição de Pronto editada em uma caixa de texto, um critério por linha. O hook de dados se chama `useRecurso` (a regra de hooks do React exige o prefixo `use`).
27. **Lista de projetos ordenada por início e, em empate, por nome.** Editar projeto aceita qualquer troca de status (a seção 4 não restringe transições de status).
28. **O seed sobrescreve `data/dados.json`.** Com o app rodando, ele continuaria com os dados antigos em cache; por isso o README manda parar o app antes (a regra 5 do adaptador pede leitura única com cache).

## M2 — Backlog

29. **Transições de estado livres, exceto a RN-04.** A seção 4 só restringe a entrada em `concluido` (Definição de Pronto completa). Qualquer outro caminho entre estados é aceito, porque o escopo não descreve um fluxo obrigatório. A tentativa de ir para o estado em que o item já está é recusada como dado inválido (422), não como regra.
30. **A mensagem da RN-04 lista os critérios que faltam**, em vez de só dizer que faltam critérios. Motivo: a tela mostra a mensagem da API como veio (`detail`), então ela precisa bastar sozinha.
31. **Subir e descer troca de posição com o vizinho do mesmo grupo** (fora de sprint, ou dentro da mesma sprint). Como a operação só troca os valores de `ordem` entre dois itens, as posições do projeto seguem de 1 a N, sem lacunas nem repetição, como pede o critério do marco. Remover um item renumera os demais mantendo a ordem relativa.
32. **Remover o item apaga também o histórico de estados dele.** Motivo: o histórico existe para reconstruir o burndown, e item removido não entra em burndown nenhum. Só se remove item fora de sprint, como manda a seção 6.
33. **O corpo do item é editável a qualquer momento** (título, descrição, critérios de aceite, tipo, estimativa, responsável), inclusive com a sprint ativa. A seção 6 só limita a remoção. Reestimar um item dentro de uma sprint não muda a velocity dela (RN-06, decisão 42).
34. ⚠ **Um responsável por item, escolhido entre as pessoas cadastradas.** O tipo da seção 4 traz `responsavelId: string | null`, sem dizer que a pessoa precisa existir. Validamos que exista, para a tela não mostrar responsável fantasma. Como o cadastro de pessoas só chega no M5, o M2 adiantou `GET`/`POST /pessoas` para que o campo pudesse ser usado e testado.

## M3 — Sprints: planejar, iniciar e rodar

35. **O planejamento recebe o conjunto completo de itens desejado** (`itemIds`), não "adicione este" e "tire aquele". Motivo: é o que a seção 6 descreve (`PUT .../planejamento { meta, itemIds }`) e deixa a tela mandar o estado inteiro da escolha, sem sequência de chamadas.
36. **A RN-10 só vale para quem entra.** Item que já está na sprint não é revalidado a cada planejamento; do contrário, mexer na lista com a sprint em andamento recusaria itens que já estão legitimamente `em_andamento` ou `em_revisao`.
37. **Item que sai da sprint volta ao backlog como `pronto_para_sprint`, com histórico**, igual ao que a RN-05 manda no encerramento. Motivo: é o mesmo fato (o item deixou a sprint), e deixá-lo `em_andamento` fora de qualquer sprint seria um estado sem sentido.
38. **Item sem estimativa entra na sprint valendo 0 ponto.** A RN-10 não exige estimativa para entrar. A tela do backlog já mostra quantos itens estão sem estimativa, e a RN-11 os mantém fora da conta de progresso.
39. **Ordem das checagens ao iniciar: primeiro RN-02, depois RN-10.** Com duas sprints sem meta e uma já ativa, o erro que aparece é o da sprint ativa, que é o impedimento real.
40. **Sprint encerrada não aceita mais nenhuma alteração** (`SPRINT-ENCERRADA`). A seção 4 não prevê reabrir sprint, e a RN-01 já congela as datas depois do início.
41. **Feriados entram no M3**, antes do M5, porque "dias úteis restantes" aparece no Quadro e no Painel desde já. A carga inicial da seção 4 é gerada por ano (nacionais fixos mais a Sexta-feira Santa) e pode ser complementada à mão no M5.

## M4 — Review, retrospectiva e encerramento

42. ⚠ **Aceitar um item exige que ele esteja concluído.** A seção 4 não diz isso. Motivo: o aceite do Product Owner é sobre trabalho entregue, e é ele que entra na velocity (RN-06); aceitar item em andamento inflaria a velocity com trabalho que não acabou. "Não aceito" pode ser marcado em qualquer estado.
43. **Item sem resultado registrado conta como não aceito no encerramento.** É o que a RN-05 descreve ("itens sem resultado aceito voltam ao backlog") e evita que esquecer de marcar vire ponto de velocity.
44. **Encerrar é uma função pura no domínio; quem chama grava numa transação.** É o que garante o critério do marco: falha no meio do encerramento não altera nada.
45. **A retrospectiva é salva inteira a cada chamada** (`PUT`), inclusive as ações, e continua editável depois do encerramento. Motivo: as ações têm prazo e campo `concluida`, e aparecem em aberto no planejamento da sprint seguinte; sem isso não haveria como dar baixa numa ação cumprida depois que a sprint fechou. Linhas em branco são descartadas.

## M5 — Equipe, alocação e capacidade

46. **A RN-08 avisa e não bloqueia, em todas as camadas.** A alocação é gravada mesmo com sobrecarga, e os avisos vêm ao lado dos dados, no campo `avisos: [{ codigo, mensagem }]` da seção 6. A tela destaca o pico acima de 100% por texto e por marca, nunca só por cor (RNF-11).
47. **O mapa de carga é por semana, com o pico do período.** A seção 7 pede "pessoa × semana, com o pico de %". A semana começa na segunda-feira, e o pico é a maior soma de percentuais de um único dia dentro dela, não a média: é o pico que indica o conflito real.
48. **Capacidade desconta ausência por dia útil, não por período inteiro.** A fórmula da RN-07 é somada dia a dia, então uma ausência de dois dias tira exatamente dois dias daquela pessoa, como no exemplo da seção 4 (Bruno, 32 h).
49. ⚠ **Remover uma pessoa leva junto o que depende dela, numa transação só:** as alocações e as ausências dela são apagadas, e ela deixa de ser responsável por itens do backlog e por ações de retrospectiva (o campo fica vazio, o item e a ação continuam). A alternativa seria recusar a remoção enquanto houvesse vínculo, mas isso obrigaria a caçar item por item antes de tirar alguém que saiu da equipe. Nada é perdido além do vínculo, e a remoção pede confirmação na tela.
50. **Feriado tem a data como chave** (um por dia), por isso `DELETE /feriados/{data}` em vez de um id, como a seção 6 descreve.

## M6 — Métricas, visão macro e aceite final

51. **O burndown não inventa pontos no futuro.** Dias úteis posteriores a "hoje" entram na série com `restante` e `escopo` nulos, para a linha real parar em hoje enquanto a linha ideal segue até o fim. A seção 4 manda calcular "até hoje"; desenhar o restante atual nos dias que ainda não aconteceram daria a impressão de trabalho parado.
52. **Recharts exige `react-is` como peer dependency.** Foi instalado junto, fixado na mesma versão do React. Não é dependência nova de verdade: é o que o gráfico da seção 3 precisa para funcionar.
53. **A linha do tempo do Painel é feita com posicionamento em CSS, não com Recharts.** Motivo: é uma barra por projeto com marcas de sprint e uma linha vertical em "hoje", não um gráfico de eixos. Barras posicionadas em porcentagem são mais simples que um gráfico, continuam legíveis em tela estreita (rolagem horizontal) e deixam cada projeto ser um link de verdade, com o mesmo conteúdo disponível em texto.
54. **`ARQUIVO_DE_DADOS` aponta outro arquivo de dados.** O roteiro de aceite roda sobre uma cópia dos dados de exemplo e não toca em `data/dados.json`. Sem a variável, nada muda: continua `data/dados.json`.
55. **O roteiro de aceite usa o Google Chrome já instalado** (`channel: 'chrome'`), em vez de baixar o navegador do Playwright. Motivo: a seção 3 diz que, depois do `npm install`, nada mais precisa de rede. O README registra esse requisito.
56. **O próprio roteiro constrói e inicia o servidor**, com `RELOGIO_FIXO=2026-10-09T12:00:00Z`, porque o passo 11 precisa reiniciá-lo para conferir a persistência.

## Depois do MVP

57. ⚠ **`CLAUDE.md` e este arquivo foram apagados por engano no commit do M2** (`755f7e8`) e restaurados depois do M6. As decisões dos marcos M2 a M6 acima foram reconstruídas a partir do código e dos commits, então descrevem o que está implementado e foram conferidas contra ele, mas não passaram por você marco a marco, como manda a regra 9.
58. **Atualização de segurança das dependências.** O `npm audit` apontava duas falhas críticas e uma alta. Subimos o Next.js de 16.4.0 para 16.4.6 (execução remota de código na API de otimização de imagens com SVG, outra em funções `use cache`, e negação de serviço em Server Actions) e o Zod de 4.6.5 para 4.6.7 (esgotamento de memória ao validar coleções grandes). Um `npm audit fix` resolveu as transitivas (`cross-spawn`, `minimatch` e `@typescript-eslint`), sem rebaixar nada. O resultado é `found 0 vulnerabilities`, com typecheck, lint, 431 testes, build e roteiro de aceite passando. O app não aceita conexão de fora de `127.0.0.1` e não usa otimização de imagem, então a exposição real era pequena, mas não há motivo para ficar na versão vulnerável.
59. **`AGENTS.md` versionado.** É gerado pelo próprio `next dev` e se recria sozinho a cada execução; o bloco dentro dele pede para ser commitado. Deixá-lo fora do git faria o `git status` acusar arquivo novo para sempre. As regras do projeto continuam no `agent.md` e no `CLAUDE.md`.
60. **"Hoje" no fuso de quem usa o app (resolve a decisão 1).** O domínio continua sem `Date` e sem fuso: recebe uma função `DataLocal` (instante → data de calendário), injetada pelo container. Em infra, `criarDataLocal` usa `Intl.DateTimeFormat` com o fuso de `FUSO_HORARIO` (nome IANA), por padrão `America/Sao_Paulo`. Vale para "hoje" (dias úteis restantes, mapa de carga, burndown) e para o dia em que cada registro do histórico entra no burndown. Os instantes gravados continuam em UTC. Sem injeção, o domínio usa a data UTC, então os testes antigos seguem valendo. Motivo: no Brasil, entre 21h e meia-noite o app já mostrava o dia seguinte, e uma conclusão feita às 22h caía no burndown do dia seguinte.
