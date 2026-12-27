# Meus Idiomas — auditoria técnica e pedagógica (27/12/2026)
**Estado:** candidato de atualização 2.5-rc1, não aprovado para publicação. Base: `acea850afbceb9cc468270fe786b6b93979cf821` (25/12/2026). A versão 2.4 em produção permanece inalterada.

## Escopo e evidências
Repositório, HTML, manifesto, service worker e lista dos seis arquivos foram consultados. O HTML original e os dois arquivos textuais foram baixados e hashes Git conferidos. A URL https://flavia-caneva.github.io/Meus-Idiomas/ abriu no navegador, com quatro idiomas e autenticação da conta existente reconhecida. A interface indicava sincronização; isso não é prova de sincronização entre dois dispositivos. Não foram alterados registros pessoais nem configurações Firebase. Não foi feita validação profissional independente.

## Achados e alterações implementadas na candidata
| Gravidade | Achado | Implementação |
|---|---|---|
| Alta | Backup manual inexistente | Exportação JSON do perfil atual; restauração por união, com identificação de perfil, validações estruturais, confirmação e rejeição de arquivo de outro perfil. Não é criptografado; guardar privadamente. |
| Alta | Falhas de sincronização sem retentativa e possíveis falsos estados de sucesso | Retentativas limitadas, indicação de alterações pendentes e limite de tamanho preventivo para documento Firestore. |
| Alta | Gravação de voz poderia finalizar após troca de tela/perfil | Invalidação da gravação pendente, desligamento das faixas, revogação de URL local, cancelamento de áudio ao navegar. |
| Média | Desmarcação de favoritos/palavras podia voltar em sincronização | Registro de alterações com timestamps e aplicação do estado mais recente; legado preservado. |
| Média | Merge quadrático de listas, deduplicação de provas sem distinguir ciclo e chaves perigosas | União indexada, chave de prova inclui ciclo, bloqueio de chaves de protótipo. |
| Média | Prova final podia reabrir antes da data de recuperação | Checagem explícita da data de espera, sem renumerar provas existentes. |
| Média | Opções de prova podiam repetir traduções | Distratores únicos e embaralhamento Fisher-Yates. |
| Média | Boletim sem resumo mensal atual | Resumo de dias com atividade registrada, aulas concluídas, avaliações e acerto por respostas; não afirma tempo de estudo efetivo. |
| Média | Currículo curto e falta de leitura contextual | 3 aulas originais por idioma: pedidos de esclarecimento, leitura de aviso, argumentação com ressalvas. Gabaritos com contexto e explicação. |
| Média | Rótulos de proficiência amplos demais | Aviso explícito de que os níveis são referências de temas, não currículo integral nem certificação. |
| Média | Algumas explicações linguísticas imprecisas | Correções pontuais em inglês e coreano; não representa revisão linguística integral. |
| Baixa | Atualização PWA | Nome de cache incrementado; manifesto/ícones e visual mantidos. |
| Baixa | Falha de armazenamento local sem aviso | Tratamento de erro disponível com orientação para fazer backup. |

Nenhum idioma ou aula existente foi removido; os novos itens foram acrescentados ao fim do curso e os IDs anteriores preservados. Não foi alterado CSS, cores, estrutura de navegação, login nem caminho dos documentos. Nenhuma integração externa fictícia foi introduzida. Não foram excluídas as rotinas antigas, porque as provas usam seu histórico.

## Currículo da candidata
| Idioma | Aulas | Expressões das aulas (itens) | Entradas do dicionário original | Nota pedagógica preliminar /10 |
|---|---:|---:|---:|---:|
| Inglês | 23 | 79 | 48 | 5 |
| Coreano | 23 | 80 | 44 | 5 |
| Espanhol | 23 | 77 | 55 | 5 |
| Japonês | 24 | 81 | 48 | 5 |

23/23/23/24 aulas, 93 ao todo. São 12 novas aulas. Os cursos atuais são um material inicial/complementar, não formação completa A1–C1, TOPIK ou JLPT. Para atingir proficiência, ainda faltam vocabulário extensivo, leituras graduadas, escuta autêntica, produção livre com feedback, tarefas de interação, pragmática/cultura e avaliações validadas por nível. A cobertura foi analisada estruturalmente, com correções pontuais e expansão, não revisada por professores nativos. As notas são avaliação preliminar de cobertura e usabilidade, não certificação.

Referências de escopo: Conselho da Europa (descritores de atividades comunicativas e níveis) https://www.coe.int/en/web/common-european-framework-reference-languages/cefr-descriptors-search ; JLPT (sumário de competências) https://www.jlpt.jp/e/about/levelsummary.html ; portal TOPIK (classificação oficial) https://www.topik.go.kr/ . Não há equivalência automática entre esses sistemas.

## Segurança
Regras ativas no console Firestore conferidas (versão de 17/12/2026). A regra recursiva de documentos pessoais exige autenticação e igualdade entre UID autenticado e UID do caminho. O laboratório oficial foi executado com IDs fictícios e caminho de teste, sem gravar dados:
- GET sem autenticação: negado.
- GET autenticado com UID diferente do caminho: negado.
- GET com UID igual ao caminho: permitido.
Regras compartilhadas com outros aplicativos foram preservadas. A configuração pública do SDK cliente não é senha de administração. Proteção depende das regras de servidor. Não se declara isolamento entre contas de autenticação reais apenas com simulação; é necessário completar teste funcional com duas contas e dois dispositivos. Cache local permanece no aparelho e backup contém dados pessoais de estudo.

## Testes
`node test-audit.cjs`: 24 verificações agrupadas aprovadas, utilizando VM JavaScript, DOM/storage simulados, sem ligação ao Firebase. Inclui sintaxe dos scripts, renderização HTML de 13 telas por idioma, ativação, miniavaliação e conclusão, validade estrutural de todos os gabaritos, isolamento local, persistência, merge, desmarcação, backups (serialização e restauração), rejeição de perfil divergente, recuperação e manifesto/service worker. Teste browser headless foi tentado e não iniciado porque o executável Chromium não existe no caminho instalado. Não se declara renderização visual, instalação PWA, áudio, microfone, uso real em dispositivos ou comportamento do service worker em execução como aprovados. A versão 2.4 foi vista e autenticada no navegador real, mas não é o candidato.

## Classificação preliminar por área
| Área | Nota /10 | Motivo |
|---|---:|---|
| Eng. e manutenção | 6 | HTML monolítico; testes isolados adicionados, falta E2E. |
| Pedagogia | 5 | Trilha curta, tópicos úteis; não cobre integralmente níveis. |
| Personalização | 7 | Ativação independente, pausas, calendário, trilhas e revisão existentes; teste de nivelamento limitado. |
| Avaliações | 6 | Miniavaliações comentadas e gabaritos estruturais; sem aferição formal, escrita livre e escuta não validadas. |
| Boletim | 7 | Resumo mensal e histórico, sem medição efetiva de tempo. |
| Segurança | 8 | Regras reais lidas e três simulações aprovadas; faltam testes reais autenticados E2E. |
| Backup e sincronização | 6 | Implementado e verificado em isolamento, faltam dispositivos reais, conflitos simultâneos e restauração no navegador. |
| PWA e acessibilidade | 5 | Manifesto e lógica estática verificados; teste visual e offline não concluído. |
| Complementos | 6 | Dicionário, dicas, flashcards, escrita e voz local; sem integração ChatGPT, voz sem nota automática. |

## Critério de liberação
Não publicar para produção enquanto não houver E2E do candidato em navegador, prova de cadastro/login/logout com dois usuários fictícios, leitura/escrita isoladas, sincronização em dois dispositivos, backup real, atualização/offline, ausência de regressão visual mobile/desktop e confirmação de preservação de dados. Não foi concluída auditoria pedagógica integral; não declarar curso completo para proficiência. A implantação foi deliberadamente retida, conforme os critérios do pedido. Reversão: manter a branch main no commit original; não há migração destrutiva. 
