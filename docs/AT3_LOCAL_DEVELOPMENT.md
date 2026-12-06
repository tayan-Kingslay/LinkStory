# AT3 — preparação do ambiente local

Este documento prepara o desenvolvimento sem criar uma branch paga no Supabase e sem tocar no banco de produção.

## Estado atual

- Branch de trabalho: `at3-local-dev-setup`.
- Supabase remoto: projeto LinkStory, região `sa-east-1`.
- Não há branches de desenvolvimento no Supabase.
- O repositório contém migrações em `supabase/migrations/`, mas o histórico remoto contém versões que não estão representadas com os mesmos identificadores/arquivos no inventário do repositório.
- O banco remoto contém diferenças de schema/políticas em relação às migrações consultadas. **Não execute `supabase db reset`, `supabase db push`, `supabase migration repair` ou aplique migrações remotas como tentativa de corrigir isso.**

## Requisitos para o computador de desenvolvimento

No Windows:
1. Windows 10/11 atualizado.
2. Node.js 20 ou superior.
3. Docker Desktop instalado e em execução (WSL 2 habilitado, se solicitado).
4. Pelo menos 7 GB de RAM disponíveis para a stack local completa.
5. Git instalado.

O Supabase local usa containers e não consome a cota do projeto hospedado. O Docker precisa estar instalado no computador onde o ambiente será executado.

## Inicialização — somente depois da reconciliação das migrações

No terminal, na raiz do repositório:

```powershell
node --version
docker --version
docker info
npx supabase --version
```

Se o CLI ainda não estiver instalado no projeto, primeiro confirme a versão estável compatível nas notas oficiais. Depois fixe exatamente essa versão e registre o lockfile:

```powershell
npm install --save-dev --save-exact supabase@<versão-confirmada>
```

Não deixe uma faixa de versão aberta nem instale o CLI globalmente para esta preparação. O repositório ainda não tem lockfile; o arquivo gerado deverá ser revisado e versionado junto com a alteração.

O comando oficial de inicialização cria a configuração local:

```powershell
npx supabase init
```

Revise o arquivo de configuração gerado e preserve o diretório de migrações já existente. Não use `--force`.

## Bloqueio de segurança antes de iniciar o banco local

O histórico remoto contém versões de migração que não correspondem diretamente ao inventário de arquivos atualmente presente no repositório. Portanto, antes de executar `npx supabase start`, é necessário:

1. Obter uma cópia somente leitura do schema remoto (sem dados pessoais).
2. Mapear cada versão registrada em `supabase_migrations.schema_migrations` para seu arquivo correspondente.
3. Recuperar do histórico Git os arquivos ausentes, quando existirem.
4. Comparar a estrutura e as políticas reais com o estado esperado pelas migrações.
5. Resolver divergências em uma revisão separada e aprovada.
6. Criar dados fictícios de seed; não copiar dados reais de usuários para o ambiente local.

Somente depois disso, iniciar a stack local:

```powershell
npx supabase start
npx supabase status
```

A stack local é isolada do projeto hospedado. Nunca exponha suas portas à internet.

## Regras para a AT3

- Desenvolver em branch Git separada.
- Usar somente dados fictícios no ambiente local.
- Não colocar chaves `service_role`, secret keys, senhas ou tokens no frontend, Git ou arquivos de exemplo.
- Não aplicar migrações ao projeto hospedado durante esta etapa.
- Validar RLS com usuários fictícios distintos (anônimo, dono, seguidor aprovado, não seguidor e conta bloqueada).
- Revisar funções `SECURITY DEFINER`, grants e políticas permissivas antes de considerar a segurança concluída.
- Fazer preview e pedir aprovação explícita antes de produção.

## Referências oficiais

- https://supabase.com/docs/guides/local-development
- https://supabase.com/docs/guides/local-development/cli/getting-started
- https://supabase.com/docs/guides/local-development/cli-workflows

## Resultado desta etapa

A branch de preparação e este guia não alteram o banco remoto. A inicialização efetiva do Docker depende do computador de desenvolvimento e fica bloqueada até a reconciliação do histórico de migrações.
