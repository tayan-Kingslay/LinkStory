# AT3 — Segurança, etapa 01: bloqueios e curtidas

**Branch:** `at3-local-dev-setup`  
**Base de evidência:** catálogo PostgreSQL remoto consultado em 07/12/2026, somente leitura.  
**Status:** diagnóstico técnico concluído; correção SQL ainda não aplicada nem aprovada para produção.

## Escopo desta etapa

Isolar o primeiro subproblema de segurança: garantir que contas que se bloquearam não consigam manter ou criar interações sociais por caminhos alternativos de API. Esta etapa não altera privacidade de perfis, denúncias, Storage ou interface.

## Estado confirmado no banco

### Bloqueios existentes

- `public.user_blocks` existe, tem chave primária `(blocker_id, blocked_id)`, impede auto bloqueio e possui RLS com política de gerenciamento do próprio `blocker_id`.
- `private.can_interact_with_user(uuid)` existe como SQL `STABLE SECURITY DEFINER`, com `search_path = ''`. A função retorna falso quando existe bloqueio em qualquer direção entre o usuário atual e o outro usuário.
- Políticas de leitura/interação de posts, comentários, follows e outras áreas já consultam essa função em parte dos fluxos.

### Lacunas confirmadas

As políticas atuais de inserção de curtidas são insuficientes:

| Tabela | Política de INSERT | Verificação atual |
|---|---|---|
| `post_likes` | `likes_own_insert` | Apenas `user_id = auth.uid()` |
| `comment_likes` | `comment_likes_own_insert` | Apenas `user_id = auth.uid()` |
| `manga_likes` | `manga_likes_own_insert` | Apenas `user_id = auth.uid()` |

As políticas de leitura das três tabelas permitem leitura pública com expressão `true`. Isso significa que a proteção de bloqueio usada em posts/comentários não é refletida de forma equivalente nas curtidas.

Também foi confirmado que:

- `follows` tem políticas de leitura que filtram bloqueios e INSERT que verifica `private.can_interact_with_user(following_id)`.
- Não foi encontrado trigger em `user_blocks` para remover follows existentes dos dois lados.
- Os triggers existentes em `follows`, `post_likes` e `manga_likes` são de notificação; não há trigger de limpeza de relações no bloqueio.

## Correção proposta para esta etapa

1. Atualizar as políticas de INSERT das três tabelas de curtidas:
   - post: validar `private.can_interact_with_user(posts.author_id)`;
   - comentário: validar o autor do comentário e o autor do post associado;
   - mangá: validar `private.can_interact_with_user(mangas.creator_id)`;
   - manter a validação de propriedade `user_id = (select auth.uid())`.
2. Atualizar as políticas de SELECT das curtidas para não expor curtidas entre contas bloqueadas, usando o mesmo autor do conteúdo e `private.can_interact_with_user`.
3. Criar uma rotina de banco, invocada exclusivamente por trigger após inserção de bloqueio, que remova follows nas duas direções. A rotina privilegiada deve ter `search_path` fixo, validação estrita de contexto e EXECUTE revogado para clientes; não deve virar RPC pública.
4. Preservar as notificações existentes e verificar se a limpeza de follows deve gerar ou não notificações (o comportamento esperado é silencioso).
5. Não apagar curtidas antigas automaticamente nesta etapa sem decidir explicitamente o comportamento de produto; a primeira correção impede novas interações e oculta relações incompatíveis. A limpeza histórica deve ser avaliada separadamente.

## Testes obrigatórios antes de marcar como concluído

Usar duas contas fictícias A e B, sem dados pessoais reais:

- A bloqueia B; B tenta curtir post, comentário e mangá de A por API direta — deve ser negado.
- B bloqueia A; repetir os três testes na direção inversa — deve ser negado.
- Um terceiro usuário C não bloqueado continua curtindo conteúdo de A e B normalmente.
- Curtidas existentes entre A e B deixam de ser visíveis conforme a regra definida.
- Criar follows A→B e B→A, bloquear em qualquer direção e confirmar remoção de ambos os registros.
- Confirmar que o bloqueio não dispara notificações de follow nem permite que as relações reapareçam após desbloqueio.
- Confirmar que usuários ainda podem curtir conteúdo próprio se esse comportamento já for permitido pelo produto; não alterar essa regra incidentalmente.
- Verificar INSERT, SELECT e DELETE por REST/API, não apenas pela interface.

## Por que a migration ainda não foi criada/aplicada

A branch atual não tem `supabase/config.toml`, o CLI Supabase não está instalado no ambiente de trabalho e ainda não existe baseline local reconciliada. A instrução do projeto exige criar migrations pelo comando oficial `supabase migration new` e testar localmente. Inventar o nome/arquivo SQL ou aplicar DDL diretamente no banco remoto contornaria essa proteção e poderia registrar um estado incompatível.

**Nenhuma alteração foi feita no banco remoto.** O próximo passo técnico é preparar a baseline local e criar/testar a migration desta etapa. Só depois dela passar nos testes de integração, a etapa de privacidade de perfis poderá avançar separadamente.
