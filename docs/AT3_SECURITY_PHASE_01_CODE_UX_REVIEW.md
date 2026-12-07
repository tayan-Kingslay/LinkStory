# AT3 — Revisão de código e UX: bloqueios e curtidas

**Branch:** `at3-local-dev-setup`  
**Data:** 07/12/2026  
**Escopo:** revisão estática da implementação existente de bloqueios, políticas relacionadas e interface do controle de bloqueio.  
**Status:** revisão concluída; etapa ainda **não aprovada para conclusão**.

## Resultado executivo

A revisão confirma que o recurso de bloqueio existe parcialmente, mas não está completo de ponta a ponta. O cliente permite criar/remover bloqueios, porém a proteção de curtidas e a limpeza de follows não estão cobertas de forma suficiente no banco. O commit de preparação da AT3 adicionou documentação, não alterou a lógica funcional.

## Achados de código

### Crítico — curtidas não respeitam bloqueios em todos os caminhos

As políticas remotas observadas para `post_likes`, `comment_likes` e `manga_likes` verificam apenas que o usuário está inserindo a própria curtida. As políticas de leitura também são permissivas. Um cliente pode tentar contornar a interface e chamar a API diretamente.

**Correção exigida:** validar o autor do conteúdo com `private.can_interact_with_user` nas políticas de INSERT e filtrar leituras para usuários autenticados bloqueados, sem retirar acesso legítimo de terceiros.

### Alto — follows existentes não são removidos ao bloquear

A migration existente `20261109021636_linkstory_user_blocks_and_enforce_interaction.sql` cria a tabela e as regras de interação, mas não cria rotina/trigger para remover follows preexistentes nas duas direções. Filtrar a leitura não apaga a relação persistida.

**Correção exigida:** implementar limpeza silenciosa e transacional de follows A→B e B→A quando um bloqueio é inserido; validar que não dispara notificações e que desbloquear não recria follows.

### Médio — retorno visual do bloqueio não atualiza a tela

Em `guard.js`, após bloquear, a mensagem diz que o conteúdo será atualizado ao sair da página. Isso deixa conteúdo e ações potencialmente visíveis até a navegação/recarregamento.

**Correção exigida:** após sucesso, atualizar a tela atual de forma consistente (remover/ocultar conteúdo e ações da conta bloqueada ou recarregar o estado seguro), sem depender do usuário sair manualmente.

### Médio — interface do controle usa estilos inline isolados

`mountBlockButton` cria controles sem uma camada visual compartilhada com os componentes atuais do LinkStory. A revisão não encontrou um sistema visual específico para esse botão/estado, e os estilos inline dificultam consistência entre perfil, post, mangá e outras superfícies.

**Correção exigida:** usar classes CSS compartilhadas, estados de foco/hover/disabled, contraste em tema claro/escuro e feedback acessível via `role="status"`. Manter o controle discreto e integrado ao menu contextual existente; evitar um botão chamativo repetido em toda tela.

### Médio — confirmação e estado de operação

O bloqueio é executado imediatamente ao tocar no botão, sem etapa de confirmação ou explicação do efeito. O texto de status existe, mas não há confirmação de impacto (por exemplo, remoção de follow) antes da ação.

**Correção exigida:** adicionar confirmação curta e clara quando o fluxo de produto exigir, impedir cliques repetidos durante a operação e comunicar sucesso/falha sem expor detalhes internos.

## Revisão visual / UX

- Não há uma nova tela de bloqueio nesta etapa; portanto, não existe base para aprovar uma modernização visual completa.
- O botão atual é funcionalmente simples, mas visualmente improvisado por usar estilos inline.
- A experiência precisa funcionar nos temas claro e escuro, em telas pequenas e com navegação por teclado/leitor de tela.
- O bloqueio deve ser uma ação contextual, não um elemento dominante que polui o perfil ou o feed.
- O estado bloqueado/desbloqueado deve ficar claro sem depender apenas da cor.

## Testes que ainda faltam

1. Contas fictícias A e B: bloqueio em ambas as direções; tentativa de curtir post, comentário e mangá por API direta deve ser negada.
2. Conta C sem bloqueio: curtidas legítimas continuam funcionando.
3. Follows A→B e B→A são removidos ao bloquear, sem notificações.
4. Após desbloquear, os follows não reaparecem automaticamente.
5. Testar leitura/remoção de curtidas e bloqueios pela API, além da interface.
6. Testar controle de bloqueio em tema claro/escuro, mobile, teclado e leitor de tela.
7. Executar build e testes automatizados. O `package.json` atual declara somente o script `build`; não há suíte de testes configurada.

## Limites desta revisão

Esta foi uma revisão estática baseada nos arquivos da branch e no catálogo/políticas do banco consultados anteriormente em modo somente leitura. Não houve execução de testes de integração, alteração de schema, aplicação de migration, nem mudança no banco de produção.

## Critério para avançar à próxima etapa

Não avançar ainda. Primeiro preparar a baseline local, implementar a correção de banco e UX desta etapa, executar os testes listados e validar o preview. A próxima etapa da AT3 só começa quando bloqueios e curtidas estiverem comprovadamente corretos.


---

## Implementação realizada na branch (07/12/2026)

A correção foi implementada na branch de desenvolvimento, sem aplicar alterações ao banco hospedado:

- Migration gerada pelo Supabase CLI: `20261207163113_at3_block_likes_and_follow_cleanup.sql`.
- INSERT de curtidas em posts, comentários e mangás agora valida o autor do conteúdo com `private.can_interact_with_user`.
- SELECT das curtidas agora oculta relações quando o usuário atual está bloqueado com o autor ou com quem curtiu.
- Ao bloquear, um trigger remove follows nas duas direções, sem gerar notificação.
- Um segundo trigger impede novos follows entre contas bloqueadas. Os dois triggers usam lock transacional por par para reduzir a possibilidade de corrida entre bloquear e seguir.
- A rotina de bloqueio do cliente ganhou confirmação acessível, estados de carregamento, feedback e atualização da página após bloquear.
- O perfil público agora carrega o controle de bloqueio; o botão fica escondido no próprio perfil e aparece ao visitar outra conta.
- Os controles ganharam CSS próprio, com tema claro/escuro, foco visível, estados desabilitados e diálogo de confirmação.

## Validação executada

- `node --check guard.js`: aprovado.
- `node --check build.js`: aprovado.
- `npm run build`: aprovado.
- Verificação dos arquivos gerados em `dist/`: CSS e integração do perfil público presentes.
- Migration executada em fixture PostgreSQL isolada via PGlite: aprovada para os cenários de bloqueio de curtida em post/comentário/mangá, ocultação de curtidas de conta bloqueada, remoção dos follows em ambas as direções, bloqueio de novo follow e ausência de restauração do follow após desbloqueio.
- O teste isolado usa schema mínimo com colunas e funções compatíveis com o schema remoto consultado. **Não substitui o teste de integração com Supabase local.**

## O que ainda impede declarar a etapa concluída

- O ambiente de execução não tem Docker instalado; por isso, não foi possível iniciar a stack Supabase local nem rodar `supabase db lint --local` / testes com Auth e PostgREST reais.
- A migration ainda não foi aplicada ao projeto Supabase hospedado — deliberadamente, para não alterar produção antes da validação completa.
- A etapa só poderá ser aprovada após executar os testes de API com contas fictícias no Supabase local e validar o comportamento visual no preview.

**Estado:** implementação de código e migration preparada; build e testes isolados aprovados; integração Supabase e aprovação final ainda pendentes.


## Validação adicional em nuvem — PostgreSQL descartável (07/12/2026)

Como o projeto está sendo conduzido apenas pelo celular, foi criado um fluxo de teste no GitHub Actions com um serviço PostgreSQL 16 temporário. O banco é criado do zero para cada execução e destruído ao final; nenhum segredo ou endpoint do Supabase hospedado é usado.

**Execução:** [GitHub Actions — AT3 phase 01 database security tests](https://github.com/tayan-Kingslay/LinkStory/actions/runs/47894410836)

**Resultado:** aprovado. O workflow confirmou:
- fixture isolada criada;
- migration da etapa 01 aplicada com sucesso no PostgreSQL descartável;
- RLS negando curtidas de B no post, comentário e mangá de A quando A bloqueia B;
- curtidas legítimas de C continuam permitidas;
- curtidas antigas de B ficam ocultas para A;
- follows A→B e B→A são removidos ao bloquear;
- novo follow entre contas bloqueadas é recusado;
- desbloquear não restaura os follows apagados.

**Limite importante:** isso valida a migration e as regras SQL/RLS em PostgreSQL real, mas não é uma stack Supabase completa com Auth e PostgREST. A validação ponta a ponta pela API Supabase e pela interface continua pendente. A migration permanece sem aplicação no projeto hospedado/produção.
