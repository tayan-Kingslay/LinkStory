# LinkStory AT4 — redesign por páginas

## Regra principal
AT4 será trabalhada página por página. Em cada página, o escopo é modernizar o design e acrescentar novas funções aprovadas, sem alterar, remover ou quebrar funcionalidades existentes.

## Direção visual
- Nome da linguagem visual: **Glass Native Experience (GNX)**.
- Página 01: Página Inicial.
- Objetivo: manter o vidro sofisticado da AT3, com navegação, superfícies e hierarquia mais próximas de um aplicativo mobile nativo.
- A camada GNX da Página Inicial fica isolada em `at4-home-gnx.css`; não altera handlers, rotas, consultas, autenticação ou contratos existentes.

## Página 02 — DFX (Discovery Flow Experience)
- Nome da etapa: **DFX — Discovery Flow Experience**.
- Página: **Pra você** (`fy.html`).
- DFX é a segunda etapa visual dentro da direção geral GNX; não é uma identidade copiada de outro aplicativo.
- Objetivo: reorganizar tabs, compositor, publicações, ações e superfícies com proporções equilibradas, alinhamento consistente e espaçamento confortável.
- Implementação exclusivamente visual em `at4-dfx-feed.css`; preservar integralmente scripts, eventos, consultas, publicação, curtidas, comentários, vídeos e navegação já existentes.
- Manter tema claro/escuro, safe areas e responsividade, com prioridade para iPhone 8 Plus.

## O que pode mudar
- Design visual, layout, tipografia, espaçamentos, ícones, animações e responsividade.
- Adaptação mobile-first para iPhone 8 Plus e outros celulares.
- Novas funções claramente aditivas, sem substituir comportamentos existentes.
- Melhorias de acessibilidade e experiência de toque.

## O que não pode mudar sem autorização explícita
- Lógica existente, autenticação, regras de conta e permissões.
- Fluxos de publicação, curtidas, comentários, mensagens, seguidores e leitura.
- Integrações, banco de dados, APIs, contratos e estrutura de dados.
- Comportamentos já funcionais ou conteúdo dos usuários.

## Processo obrigatório por página
1. Auditar a página atual e mapear os comportamentos que precisam ser preservados.
2. Definir e implementar somente o redesign e as novas funções aprovadas.
3. Comparar antes/depois e revisar visualmente em telas móveis e desktop.
4. Testar regressões para confirmar que as funções existentes continuam iguais.
5. Entregar a página para aprovação antes de avançar para a próxima.

## Adaptação de aplicativo
- Respeitar as áreas seguras do iOS: barra de status, bordas e indicador inferior.
- Não desenhar uma barra falsa para horário, sinal, Wi-Fi ou bateria; essas informações são do sistema.
- Manter navegação inferior e modais fora da área do indicador de início.
- Evitar zoom automático do Safari nos campos de formulário.
- Preservar a versão web e a instalação pela tela inicial.

## Ordem de trabalho
A ordem das páginas será definida com o proprietário. Não iniciar a próxima página antes da aprovação da anterior.

## Lançamento
- Desenvolvimento isolado em `at4-mobile-first-2026-12`.
- Nenhuma alteração na produção ou no Supabase sem autorização e plano de validação.
- Link de teste só será compartilhado quando a versão estiver pronta para avaliação.
- Publicação oficial somente depois da aprovação explícita do proprietário.

## Princípio obrigatório de distribuição visual
- Usar como referência de qualidade a organização de interfaces mobile bem resolvidas, nunca copiar a identidade visual de outro aplicativo.
- Distribuir cada elemento com proporção adequada: nada excessivamente grande, minúsculo, espremido ou solto sem propósito.
- Manter alinhamentos consistentes entre títulos, ícones, campos, cards, listas e navegação.
- Criar espaçamento e áreas de respiro previsíveis entre seções, respeitando a hierarquia do conteúdo.
- Centralizar e equilibrar os conjuntos visuais na largura disponível, com margens coerentes e adaptação por tamanho de tela.
- Tratar safe areas e áreas de toque como parte do layout, sem sobreposição com a interface do sistema.
- Aplicar esse princípio em todas as páginas da AT4, não apenas na página inicial.
- Preservar a identidade própria do LinkStory; referências externas servem somente para avaliar distribuição, proporção e clareza.
