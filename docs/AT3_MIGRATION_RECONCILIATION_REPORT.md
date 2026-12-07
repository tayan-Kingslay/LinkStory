# AT3 — relatório de reconciliação de migrations

**Data da auditoria:** 06/12/2026  
**Repositório:** `tayan-Kingslay/LinkStory`  
**Branch de trabalho:** `at3-local-dev-setup`  
**Projeto Supabase consultado:** LinkStory (`sa-east-1`)

## 1. Resumo executivo

A reconciliação **ainda não está concluída**. O inventário atual do GitHub não representa integralmente o histórico de migrations registrado no banco remoto.

| Verificação | Resultado |
|---|---:|
| Arquivos SQL em `supabase/migrations/` na branch | 29 |
| Migrations registradas no Supabase remoto | 51 |
| Correspondências por nome de migration | 16 |
| Correspondências com versão/timestamp idêntico | 7 |
| Migrations remotas sem arquivo de mesmo nome no repositório | 35 |
| Arquivos do repositório sem registro remoto de mesmo nome | 13 |

Dos 16 nomes que coincidem, 9 usam identificadores de versão diferentes entre o arquivo e o histórico remoto. Portanto, **não é seguro executar as migrations do diretório em sequência nem marcar versões como aplicadas para “alinhar” os históricos**.

Esses números representam correspondência literal de nomes e versões, não provam que uma alteração SQL nunca foi aplicada. Algumas alterações podem ter sido executadas manualmente, incorporadas em outra migration ou registradas com outro nome. Cada caso precisa de comparação de schema, funções, grants e políticas.

## 2. Migrations remotas sem arquivo correspondente por nome

As 35 entradas abaixo estão no histórico remoto, mas não há arquivo com o mesmo nome no diretório atual:

```text
20260828212213 create_linkstory_core_schema
20260829224935 add_kx_account_settings
20260829225134 add_manga_genres
20260829225203 enforce_unique_kx_username
20260829234821 linkstory_media_and_manga_chapters_v2
20260830004758 fix_story_post_constraints
20260830042033 enforce_creator_role_for_manga
20260830042042 enforce_creator_role_all_manga_actions
20260831183313 fix_messages_member_policies
20260914072143 temporarily_allow_anonymous_manga_publish
20260914185834 allow_temporary_test_manga_edit
20260918042215 add_library_and_reading_progress
20260922043833 add_kx_account_identity_and_signup_trigger
20260922044934 remove_duplicate_linkstory_auth_trigger
20261004161658 create_inspex_content_workflow
20261106184119 create_kx_mail_internal_mailbox
20261106212710 linkstory_safety_settings
20261106213758 linkstory_k_code_people_search
20261106233005 restore_private_linkstory_profile_rpc
20261106233039 restore_linkstory_account_role_rpc
20261106233110 restrict_friend_rpc_execution_to_authenticated
20261106233132 keep_linkstory_account_preferences_private
20261107003605 linkstory_activity_notifications
20261107071228 fy_social_interactions_and_reports
20261108050441 linkstory_verification_badges_and_applications
20261108233112 creator_applications_and_role_approval_guard
20261108233256 block_unapproved_creator_role_on_profile_insert
20261108233336 secure_influencer_verification_request
20261108233402 activate_creator_and_influencer_badges_on_admin_approval
20261108233426 require_verified_influencer_request_rpc
20261109044602 harden_linkstory_security_definer_rpc_grants
20261109044620 pin_search_path_for_linkstory_utility_functions
20261109055524 remove_anon_storage_test_policies
20261127183319 linkstory_index_hardening
20261202085916 add_post_archive_timestamp
```

A migration mais recente registrada no banco é `20261202085916 add_post_archive_timestamp`. Não existe arquivo com esse nome no inventário atual. A coluna `posts.archived_at` está presente no schema remoto, então a alteração existe no banco, mas seu arquivo de migration precisa ser recuperado ou reconstruído com evidências antes de qualquer uso local.

## 3. Arquivos do repositório sem registro remoto de mesmo nome

Os 13 arquivos abaixo não possuem uma entrada com o mesmo nome no histórico remoto:

```text
202611030001_linkstory_guard.sql
202611030002_linkstory_moderation.sql
202611030003_linkstory_profile_privacy.sql
202611030004_linkstory_table_privileges.sql
202611030005_linkstory_inspex_moderation.sql
202611030006_linkstory_block_enforcement.sql
202611060002_linkstory_k_code_directory.sql
202611070001_direct_message_actions.sql
202611070002_harden_direct_message_policies.sql
202611070003_fix_delete_message_body_check.sql
20261109022000_comments_author_edit_policy.sql
20261109023000_mangaka_identity_and_activation.sql
20261109162000_lock_down_report_and_creator_application_grants.sql
```

**Atenção:** ausência no histórico não prova que o SQL nunca foi executado. Antes de classificar qualquer arquivo como pendente, é necessário compará-lo com o estado real do banco.

## 4. Correspondências com versões diferentes

Há 16 nomes coincidentes. Exemplos importantes:

| Arquivo no GitHub | Versão registrada no Supabase |
|---|---|
| `202611060001_friends_and_direct_chat.sql` | `20261106212508` |
| `202611080001_fix_conversation_inbox_member_visibility.sql` | `20261109024325` |
| `20261109160000_linkstory_query_indexes_and_rls_initplan_optimization.sql` | `20261109045546` |
| `20261109161000_remove_anonymous_public_test_writes.sql` | `20261109045612` |
| `20261109170000_remove_inspex_from_linkstory.sql` | `20261109060354` |
| `20261109180000_manga_collaborators_and_credits.sql` | `20261109221159` |
| `20261116001600_manga_publication_modes_and_pairing.sql` | `20261116031649` |
| `202611170001_experience_author_approval.sql` | `20261118084049` |
| `202611180001_experience_character_voice_cast.sql` | `20261118085403` |

A lista completa pode ser reproduzida comparando o sufixo do nome do arquivo com o campo `name` do histórico remoto. Não renomear arquivos nem alterar registros de histórico antes de recuperar a origem de cada diferença.

## 5. Divergências de schema confirmadas

### 5.1 Denúncias e moderação

A tabela remota `public.content_reports` contém atualmente:

- `id`, `reporter_id`, `target_type`, `target_id`, `reason`, `details`, `created_at`.

Não foram encontradas as colunas `status`, `reviewed_at` e `resolution`, que são referenciadas pelo arquivo `202611030002_linkstory_moderation.sql`. O SQL desse arquivo também utiliza `private.moderation_actions`.

A migration de moderação não aparece no histórico remoto com o mesmo nome. **Não aplicar esse arquivo no estado atual**: ele depende de estruturas que ainda precisam ser reconciliadas e verificadas. A fila de denúncias e a revisão administrativa não devem ser consideradas comprovadamente funcionais só porque existem arquivos de SQL no GitHub.

### 5.2 Privacidade de perfis

A política remota `profiles_public_read` usa condição `true`, mas os privilégios de coluna restringem o que clientes anônimos e autenticados podem ler.

Colunas atualmente concedidas para leitura pública/autenticada:
`id`, `username`, `display_name`, `role`, `bio`, `avatar_url`, `created_at`, `updated_at`, `k_code`, `verification_type`.

As colunas `recovery_email` e `preferences` não estão concedidas para leitura pública nem autenticada. Isso é uma proteção efetiva observada no catálogo de privilégios, apesar da política ampla. Os campos `k_code` e `verification_type` estão expostos e precisam de confirmação funcional: verificar se essa exposição é intencional para busca/identificação e para a interface pública.

A migration `202611030003_linkstory_profile_privacy.sql` não tem correspondência no histórico por nome. Não substituir a política antes de testar a aplicação, porque a leitura pública atual depende também dos grants por coluna.

### 5.3 Bloqueios e interações

O banco contém `public.user_blocks` com RLS habilitado e uma política de gerenciamento do próprio bloqueador. Também existem políticas de leitura/interação que consultam `private.can_interact_with_user`. A migration `20261109021636_linkstory_user_blocks_and_enforce_interaction.sql` tem correspondência exata no histórico remoto.

Isso confirma a presença de parte da infraestrutura de bloqueio no banco, mas não comprova todos os comportamentos de produto solicitados (por exemplo, remoção recíproca de follows, restrição de mensagens e experiência de desbloqueio). Esses fluxos ainda precisam de testes funcionais com contas fictícias distintas.

## 6. Segurança — pontos para validação

- As tabelas públicas retornadas pelo inventário estão com RLS habilitado.
- `content_reports` não concede leitura direta a `anon` nem a `authenticated`; a leitura administrativa deve ocorrer por caminho privilegiado e controlado.
- Foram identificadas funções `SECURITY DEFINER` com configurações de `search_path` diferentes. É necessário revisar permissões EXECUTE e caminho de busca função por função; a presença de `SECURITY DEFINER`, isoladamente, não prova vulnerabilidade.
- Confirmar se `k_code` e `verification_type` devem permanecer legíveis por qualquer visitante.
- Verificar a configuração de proteção contra senhas vazadas no Auth antes da liberação.
- Validar privacidade de perfis e bloqueios usando usuários de teste: visitante anônimo, dono, seguidor aprovado, não seguidor e conta bloqueada.

## 7. Plano seguro de reconciliação

1. Recuperar do histórico Git e de branches anteriores os arquivos ausentes, sem presumir que o arquivo atual é a versão aplicada.
2. Comparar os SQLs recuperados com as estruturas reais do banco, incluindo tabelas, colunas, índices, constraints, triggers, funções, grants, políticas RLS e storage.
3. Marcar cada migration em uma matriz: **correspondência confirmada**, **mesmo efeito com outro nome**, **executada manualmente**, **não aplicada** ou **indeterminada**.
4. Reconstruir uma baseline local fiel ao schema remoto, sem copiar dados pessoais ou de usuários.
5. Iniciar o Supabase local somente depois da baseline e da sequência de migrations serem verificadas.
6. Implementar e testar a AT3 em branch Git e preview isolados.
7. Entregar o preview para testes do proprietário do projeto. Só depois da aprovação explícita, preparar publicação oficial.

## 8. Limites desta auditoria

Esta etapa foi somente leitura no Supabase. Não foram aplicadas migrations, alteradas políticas, modificadas tabelas, copiadas informações pessoais, criadas branches pagas ou feitas alterações no banco de produção. O relatório e os arquivos de preparação foram gravados apenas na branch Git `at3-local-dev-setup`.

**Status:** reconciliação em andamento — ambiente local ainda bloqueado até a recuperação e validação da baseline.


## 9. Segunda passada — verificação direta de objetos e políticas (06/12/2026)

Foi feita uma nova leitura do catálogo PostgreSQL, verificando colunas, políticas RLS e permissões de RPC. Os resultados abaixo são do estado atual consultado, não inferências baseadas apenas nos arquivos SQL.

### 9.1 Moderação: estruturas esperadas não estão presentes

No schema remoto:

- `public.content_reports` possui apenas `id`, `reporter_id`, `target_type`, `target_id`, `reason`, `details` e `created_at`.
- Não foram encontradas as colunas `status`, `reviewed_at` ou `resolution`.
- Não foi encontrada a tabela `private.moderation_actions`.
- Não foi encontrada a função RPC `public.linkstory_moderation_queue(text)` nem `public.linkstory_review_report(uuid,text,text)`.
- Existe `private.linkstory_moderators`, mas ela possui também a coluna `is_admin`; isso difere da definição mínima do arquivo de preparação, que prevê `user_id`, `active` e `created_at`.
- A função `private.is_linkstory_moderator()` existe, mas a consulta de privilégios indicou que não está executável diretamente por `authenticated`. Isso pode ser intencional para uma função interna, mas precisa ser conferido junto às RPCs administrativas.

**Conclusão:** o fluxo de revisão de denúncias previsto nos arquivos não está comprovado como instalado no banco. A migration `202611030002_linkstory_moderation.sql` não deve ser aplicada isoladamente.

### 9.2 Configurações privadas de segurança

Correção após busca ampliada em todos os schemas: a tabela `private.user_safety_settings` não existe, mas existe a tabela `public.linkstory_safety_settings`, que é a tabela realmente referenciada pelas RPCs atuais `public.set_linkstory_safety_settings(...)` e `public.get_linkstory_safety_settings()`. Ela possui RLS habilitado e políticas de leitura/inserção/atualização restritas ao próprio `user_id`. O privilégio de SELECT existe para `anon`, mas não há política de leitura anônima; portanto, a política RLS bloqueia a leitura de linhas por visitantes. A divergência em relação ao arquivo de preparação é de schema/localização e deve ser refletida na baseline, não corrigida criando uma segunda tabela redundante.

### 9.3 Classificação etária dos mangás

As políticas RLS remotas consultadas ainda incluem:

- `mangas_public_read`: permite leitura a `anon` e `authenticated` quando `status = 'published'`;
- `manga_chapters_public_read`: permite leitura pública de capítulos publicados quando o mangá está publicado;
- `manga_pages_public_read`: permite leitura pública de páginas publicadas quando capítulo e mangá estão publicados.

Essas expressões não chamam `private.can_view_manga` nem `private.can_view_manga_record`. Portanto, o bloqueio por idade descrito nos arquivos `202611030001_linkstory_guard.sql` e `202611030002_linkstory_moderation.sql` não está refletido nessas políticas remotas. Também não foi localizada a tabela `private.user_safety_settings`, necessária para a verificação de idade prevista.

**Risco funcional:** não considerar a classificação etária protegida apenas porque existe um campo `age_rating` na tabela `mangas`. O caminho público de leitura precisa ser testado e corrigido em ambiente isolado. A existência de um bucket público também pode permitir acesso direto a arquivos por URL; a própria migration alerta que o gate RLS não protege URLs públicas já distribuídas.

### 9.4 Bloqueios e interações — confirmação parcial

Foram confirmadas no banco políticas que consultam `private.can_interact_with_user` para posts, comentários, follows, amizades e conversas. A política de mensagens também verifica participantes bloqueados. Isso confirma parte da proteção em nível de banco.

Ainda assim, a leitura das políticas não comprova todos os comportamentos de interface e de ciclo de vida solicitados, como desfazer automaticamente relações dos dois lados, limpar follows existentes, ocultar resultados de busca, impedir todos os caminhos de DM e garantir a experiência de desbloqueio. Esses cenários exigem testes de integração com contas fictícias.

### 9.5 Resultado da segunda passada

A segunda passada elevou a classificação de alguns itens de "precisa investigar" para **divergência confirmada**:

| Área | Resultado observado |
|---|---|
| Denúncias / revisão | Estrutura de status e RPCs de moderação ausentes |
| Ações de moderação | Tabela de auditoria ausente |
| Configurações de segurança | Tabela pública `linkstory_safety_settings` existe com RLS e políticas próprias; diverge do desenho privado do arquivo |
| Idade de mangás | Políticas públicas observadas sem chamada ao gate etário |
| Bloqueios / interações | Proteções parciais confirmadas; fluxos completos não comprovados |
| Perfil público | Grants de leitura limitados por coluna; campos públicos ainda precisam de validação de produto |

Nenhuma correção foi aplicada. Não criar colunas ou tabelas diretamente no banco remoto para fazer os arquivos antigos "passarem": primeiro reconstruir a sequência e provar a compatibilidade em ambiente local.


## 10. Validação da branch e preparação do ambiente (06/12/2026)

- O build de preview da branch `at3-local-dev-setup` foi concluído na Vercel com estado `READY`.
- O endereço de preview respondeu HTTP 200.
- O deploy é do alvo `preview`, associado ao commit `95fa9649a9d2364f593e1440cfd34fd67bb52a59`; não é produção e não recebeu alias de produção nesta etapa.
- O build executou o comando estático do projeto e publicou a versão atual da branch. **Como ainda não houve implementação funcional da AT3 nesta branch, esse preview serve apenas para confirmar que a branch atual compila/publica em preview; não é o preview final de aprovação da AT3.**
- O repositório não possui atualmente `supabase/config.toml` nem `supabase/config.jsonc`, e não foi encontrado `package-lock.json`. O `package.json` contém somente o script `build`; o CLI Supabase ainda não está fixado como dependência.
- A documentação local foi ajustada para exigir versão do CLI confirmada e fixada exatamente, com lockfile, antes da instalação. A inicialização do Supabase local permanece bloqueada até a baseline e o histórico serem reconciliados.

Preview de preparação: https://linkstorysite-4g7aus5qq-kairox-studio.vercel.app


### 9.6 Correção de precisão da auditoria

A primeira consulta procurou a tabela de configurações apenas no schema `private`. Uma consulta ampliada encontrou a tabela equivalente `public.linkstory_safety_settings`. Portanto, a afirmação anterior de que a estrutura de configurações de segurança estava ausente foi corrigida: **o que está ausente é a tabela privada proposta pelo arquivo; o banco já usa uma tabela pública protegida por RLS e políticas de proprietário**. Essa distinção evita criar uma tabela duplicada e quebrar as RPCs atuais.


### 9.7 Privacidade de perfis — divergência crítica confirmada

Uma consulta adicional verificou que a função `private.can_view_profile(uuid)` não existe no banco remoto. Ela é declarada no arquivo `202611030003_linkstory_profile_privacy.sql`, mas depende de `private.user_safety_settings`, enquanto o banco atual usa `public.linkstory_safety_settings`.

As políticas remotas consultadas também não aplicam `profile_visibility` nas leituras de conteúdo:

- `profiles_public_read` usa `true`;
- `posts_public_read` verifica bloqueio por `private.can_interact_with_user`, mas não verifica visibilidade privada do autor;
- `comments_public_read` verifica bloqueios e acesso ao post, mas não a visibilidade privada do perfil;
- `follows_public_read` verifica bloqueios, mas não a visibilidade privada;
- as políticas públicas de mangás/capítulos/páginas verificam publicação, mas não a privacidade do perfil do criador.

Os grants por coluna atualmente impedem leitura de `recovery_email` e `preferences` por clientes comuns, mas permitem leitura de campos como `k_code` e `verification_type`, além dos campos de apresentação.

**Conclusão:** a configuração `profile_visibility = 'private'` pode estar salva, mas não está sendo aplicada de forma consistente pelo RLS observado. Esconder posts apenas na interface não é proteção suficiente: chamadas diretas à API precisam respeitar a mesma regra. Isso deve ser tratado como prioridade alta antes de considerar a AT3 segura.

A correção precisa preservar o comportamento esperado de perfis públicos e privados, seguidores aprovados e contas bloqueadas. Não aplicar a migration antiga diretamente: primeiro adaptar a lógica à tabela real `public.linkstory_safety_settings`, revisar grants e políticas em ambiente isolado e testar com contas fictícias.


### 9.8 Storage público e proteção de mídia

A consulta ao catálogo de Storage confirmou:

- `linkstory-media` está configurado como bucket público (`public = true`) e possui política `linkstory_media_public_read` para leitura pública de objetos desse bucket.
- `linkstory-drafts` está privado (`public = false`) e possui políticas de acesso do criador.

Com o bucket `linkstory-media` público, URLs diretas de arquivos não passam pelo RLS das tabelas de mangás/perfis. Portanto, mesmo que a leitura de registros seja corrigida para respeitar classificação etária e perfil privado, isso **não restringe automaticamente imagens e vídeos já acessíveis por URL pública**.

Antes de afirmar que obras privadas ou conteúdo com restrição etária estão protegidos, será necessário definir uma estratégia de entrega privada (por exemplo, bucket privado e URLs assinadas), mapear quais arquivos devem permanecer públicos, planejar a migração sem quebrar links existentes e testar o acesso com usuários autorizados e não autorizados. Nenhuma mudança de bucket foi feita.


### 9.9 Categorias e alvos de denúncia atualmente aceitos

A leitura das constraints de `public.content_reports` confirmou que o banco aceita atualmente:

- `target_type`: somente `post` e `comment`;
- `reason`: `spam`, `harassment`, `hate`, `sexual_content`, `minor_safety`, `violence`, `self_harm`, `copyright`, `privacy` e `other`;
- existe unicidade por `(reporter_id, target_type, target_id)`.

Isso não cobre diretamente denúncias de perfil, mangá, capítulo, página ou mensagem previstas no arquivo `202611030001_linkstory_guard.sql`, nem todo o conjunto de categorias definido no escopo de produto (por exemplo, ameaça, fraude/golpe e falsidade de identidade). Como também faltam os campos de status e as RPCs de revisão, o fluxo atual deve ser tratado como submissão básica de denúncias, não como sistema completo de moderação.


### 9.10 Bloqueios — caminhos que ainda não respeitam integralmente a regra

A consulta das políticas de curtidas encontrou:

- `post_likes_own_insert`: verifica apenas se `user_id = auth.uid()`;
- `comment_likes_own_insert`: verifica apenas se `user_id = auth.uid()`;
- `manga_likes_own_insert`: verifica apenas se `user_id = auth.uid()`.

Essas políticas não chamam `private.can_interact_with_user` nem verificam o autor/criador do conteúdo. Assim, a proteção de bloqueio observada em posts, comentários, follows e mensagens não está aplicada da mesma forma às três rotas de curtida.

Também não foi encontrada nas migrations de bloqueio examinadas uma rotina que remova os follows existentes dos dois lados quando um bloqueio é criado. A política de leitura de `follows` oculta relações entre contas bloqueadas, mas ocultar a relação não é o mesmo que apagá-la; os registros podem continuar armazenados e voltar a aparecer após desbloqueio.

**Prioridade:** incluir as políticas de curtidas e o ciclo de vida dos follows na matriz de testes e na correção do bloqueio. O resultado esperado deve ser consistente em UI e API: sem curtidas, comentários, follows ou mensagens entre contas bloqueadas, e com a regra de remoção recíproca definida explicitamente.


### 10.1 Preview mais recente da branch de auditoria

A revisão mais recente do relatório está no commit `48f0dce6191e57f18fc196ed3238366c2c3b41db`. O preview Vercel correspondente foi confirmado como `READY` e respondeu HTTP 200:

https://linkstorysite-ba219rvv7-kairox-studio.vercel.app

Esse endereço continua sendo **preview de auditoria/documentação**, não uma entrega funcional da AT3. A comparação GitHub confirma que os únicos arquivos alterados em relação à branch-base são o workflow de validação e os dois documentos em `docs/`; nenhum arquivo de interface ou lógica de aplicação foi modificado nesta etapa.


### 9.11 Integração da proteção nas telas atuais

A inspeção do código cliente encontrou estes pontos:

- `guard.js` oferece submissão de denúncias para os alvos `profile`, `post`, `photo`, `manga`, `chapter`, `page`, `comment` e `message`.
- `manga.html` usa o botão de denúncia para `target_type = 'manga'` e bloqueio do criador; o banco aceita somente `post` e `comment`, então a denúncia de mangá não passa pela constraint atual.
- `reader.html` chama a denúncia com `target_type = 'chapter'`, também incompatível com a constraint atual. Denúncias de comentários usam `comment`, que é um dos dois tipos aceitos.
- `settings.html` carrega `guard.js` para as configurações de segurança.
- `public-profile.html` e `profile.html` não carregam `guard.js` nem montam os controles de denúncia/bloqueio; `fy.html` carrega o script, mas não foi encontrada chamada a `mountReportButton` ou `mountBlockButton` no arquivo consultado.

**Conclusão:** a camada cliente de proteção está parcialmente distribuída e os alvos de denúncia do cliente excedem o que o banco permite. A denúncia de perfil e post e o bloqueio a partir da tela de perfil ainda não estão conectados de forma global. Isso precisa ser padronizado sem duplicar lógica por página e validado junto às políticas de banco.


### 10.2 Validação automatizada do commit de auditoria mais recente

No commit `b27c5bf7943fb6bf4ceff654798b0eaf64cd83b3`, o workflow `Validate LinkStory changes` concluiu com sucesso:

- sintaxe JavaScript: sucesso;
- validação dos scripts inline das páginas: sucesso;
- build estático: sucesso.

O preview Vercel do mesmo commit também ficou `READY` e respondeu HTTP 200:

https://linkstorysite-3gktnf3bi-kairox-studio.vercel.app

Esses testes validam que a branch de auditoria continua compilando. Eles não substituem testes funcionais de autenticação, privacidade, bloqueios, denúncias, Storage ou fluxos AT3.


## 11. Recuperação de migrations entre branches (07/12/2026)

Foi feita a leitura das árvores Git das branches históricas para procurar migrations que não estivessem na branch de trabalho.

| Branch consultada | Arquivos SQL em `supabase/migrations` | Observação |
|---|---:|---|
| `feature/linkstory-guard` | 6 | Pacote inicial de guard/moderação/privacidade/bloqueio |
| `design-refresh-2026-11` | 24 | Pacote inicial mais migrations de chat, segurança e mangá |
| `feature/experience-approval-workflow` | 28 | Inclui workflow de aprovação de experiência |
| `studio-control-center-2026-11` | 29 | Inclui também as migrations posteriores de mangá |
| `at3-local-dev-setup` | 29 | Mesmo conjunto de 29 da branch-base |
| `main` | 0 | Nenhum arquivo encontrado nesse caminho |
| `backup-before-fy-v8` | 0 | Nenhum arquivo encontrado nesse caminho |

A comparação confirma que as 29 migrations presentes na branch de trabalho já correspondem ao conjunto mais completo encontrado entre as branches consultadas. As branches antigas não recuperam, por si só, as 35 entradas remotas que ainda não têm arquivo de mesmo nome.

Também foi feita busca no histórico de commits por `add_post_archive_timestamp` e variações de "archive timestamp posts"; não foi encontrado commit correspondente no repositório acessível. A migration remota de arquivamento continua precisando ser reconstruída a partir do estado real do schema e de evidência histórica, sem inventar SQL nem alterar o histórico remoto.

**Decisão:** não copiar migrations de branches antigas para a branch de trabalho, pois elas já estão presentes; não criar migration substituta apenas para preencher contagem; continuar a reconciliação usando schema, funções, constraints, triggers, grants e políticas como fonte de evidência.
