# Especificação funcional — Resenha: servidores, cargos e experiência

**Data:** 18/12/2026
**Situação:** especificação para orientar implementação e validação. O estado de cada item está indicado abaixo; este documento não significa que as funções estão prontas.

## 1. Visão do produto

O Resenha reúne pessoas em servidores com canais de texto e voz. Esta atualização melhora a experiência de conversar, identificar quem está na sala, administrar o servidor e personalizar perfis. A referência de organização é o Discord, mantendo identidade visual e recursos próprios do Resenha.

A atualização cobre a interface interna do aplicativo: servidores, canais, chat, perfis, call e configurações do servidor. Páginas externas não fazem parte. A inspiração no Nitro é exclusivamente visual: assinatura, pagamentos, limites maiores de arquivo, emojis premium e qualidade extra de transmissão não fazem parte desta entrega.

## 2. Pessoas e conceitos

| Pessoa | O que pode fazer |
|---|---|
| Dono | Criador do servidor; recebe automaticamente a propriedade e acesso completo às funções daquele servidor. |
| Administrador completo | Membro com cargo que concede acesso completo, como um cargo chamado Imperador. Tem os mesmos poderes do dono, inclusive ações críticas. |
| Gerente de cargos | Pessoa com permissão específica para gerenciar cargos comuns. Atua apenas sobre cargos e membros abaixo da sua posição na hierarquia. |
| Moderador autorizado | Pessoa cujo cargo concede uma ou mais permissões de moderação de conteúdo, membros ou voz. |
| Membro | Participa do servidor e usa as funções permitidas pelo seu cargo. |

Um **servidor** é o espaço da comunidade, atualmente chamado também de sala na interface. Um **cargo** é criado dentro de um servidor e agrupa identidade visual e permissões. Exemplos de nomes: Imperador, Gerente, Subgerente e Funcionário; são exemplos configuráveis, não cargos obrigatórios ou globais. Uma **call** é uma conexão a um canal de voz. Os efeitos especiais são escolhas visuais aplicadas no contexto do servidor.

## 3. Fluxos principais

### 3.1 Abrir configurações do servidor

1. No computador, a pessoa clica com o botão direito no ícone de um servidor na barra lateral.
2. O aplicativo abre diretamente a mesma tela acessada pelo nome do servidor → Configurações da sala, referente ao servidor clicado, mesmo que outro estivesse aberto.
3. A pessoa vê as seções a que tem acesso; permissões continuam sendo conferidas no servidor.
4. No celular, o acesso equivalente deve ser encontrável por toque prolongado ou opção visível de configurações.

**Estados:** carregando servidor e permissões; tela aberta; acesso indisponível se a pessoa perdeu a participação; falha de carregamento com possibilidade de tentar novamente. Abrir as configurações não deve conectar ou desconectar de uma call.

**Estado atual:** atalho de botão direito implementado localmente; sem validação visual autenticada. A alternativa para celular ainda precisa ser implementada e testada.

### 3.2 Criar um cargo

1. Dono, administrador completo ou pessoa com permissão para gerenciar cargos abre Configurações → Cargos.
2. Seleciona **Criar cargo** e informa nome, cor, ícone e posição na hierarquia.
3. Escolhe as permissões que o cargo receberá. A opção de administração completa precisa explicar que concede todos os poderes, inclusive ações críticas.
4. Confere um resumo visual e salva. O cargo aparece na lista, ainda sem membros, até ser atribuído.

**Estados:** formulário novo, alterações não salvas, salvando, salvo, erro e campos inválidos. Uma falha não deve descartar o que foi preenchido.

**Regras:** quem não tem administração completa só gerencia cargos abaixo do próprio e não concede permissões que não possui. O acesso completo não depende do nome “Imperador”; depende da permissão atribuída. As regras precisam ser verificadas pelo servidor e banco, inclusive em chamadas diretas.

### 3.3 Atribuir, editar e remover cargo

1. Em Configurações → Membros ou no menu de uma pessoa, alguém autorizado escolhe o cargo que deseja atribuir.
2. A tela mostra o cargo e confirma a alteração após o servidor aceitá-la. O nome, ícone e cor passam a aparecer onde aplicável.
3. Ao editar um cargo, alterações de permissões passam a valer para quem o possui. Ao remover um cargo de alguém, cessam os poderes que dependiam dele.
4. Ao excluir um cargo, pedir confirmação e informar quantas pessoas o possuem; seus membros permanecem no servidor.

**Estados:** lista vazia, carregando, alteração em andamento, sucesso, sem permissão, conflito por hierarquia e falha. A interface deve atualizar os dados após mudanças de outro administrador, sem mostrar permissões antigas como garantidas.

**Limite atual:** a estrutura existente já usa `role_id` no membro; ampliar para múltiplos cargos por pessoa não foi solicitado nem está previsto nesta etapa. A implementação deve preservar os cargos já existentes.

### 3.4 Conversar e mencionar

1. A pessoa abre um chat e vê mensagens próprias e de outras pessoas alinhadas à esquerda. As próprias possuem fundo discreto diferente; autor, horário, anexos e ações continuam legíveis.
2. Ao digitar `@`, aparece uma lista compacta junto ao campo, limitada à área disponível. A pessoa filtra digitando, navega pelas setas e seleciona com Enter, Tab ou clique; Escape fecha a lista.
3. Ao enviar, a menção identifica a pessoa escolhida e mantém os avisos existentes. Menção recebida preserva destaque próprio e não se confunde com a cor das mensagens enviadas.

**Estados:** nenhum resultado; lista com seleção; texto em edição; envio; falha de envio preservando o rascunho; mensagem recebida; mensagem mencionando a pessoa. O seletor não pode ocupar a largura ou a altura do chat de forma indevida.

**Estado atual:** separação de estilos do seletor e destaque de mensagem própria implementados localmente; faltam testes visuais autenticados em desktop e celular.

### 3.5 Entrar e participar da call

1. A pessoa clica no canal de voz e entra imediatamente, sem uma tela intermediária de confirmação para entrar.
2. A lista do canal e a call mostram participantes, nome legível, identidade do cargo quando aplicável e estados de microfone, câmera e transmissão.
3. Controles e quadros são reorganizados visualmente, preservando os layouts existentes. O destaque de quem está falando permanece claro mesmo com efeitos visuais ativos.
4. Ao trocar de canal, preservar o comportamento de confirmação existente quando configurado pelo usuário.

**Estados:** conectando, conectado, microfone desligado, câmera ligada/desligada, compartilhando, desconectado, falha e tentativa de reconexão. Nenhum estado deve indicar sucesso antes da confirmação real.

### 3.6 Moderar participantes na call

1. Pessoa autorizada abre as ações de um participante na lista de voz ou call.
2. Conforme as permissões, pode silenciar o microfone, silenciar o áudio, mover para outro canal ou desconectar. Cada ação possui autorização separada.
3. O participante e o moderador veem o resultado. Erros devem explicar que a operação não foi concluída; não fingir que alguém foi movido ou silenciado.
4. Ao aplicar silêncio administrativo ao microfone, a pessoa silenciada não pode remover o bloqueio por conta própria. Pessoa autorizada libera o bloqueio; só então o participante decide ativar seu microfone.

**Estados:** ação disponível/indisponível, em andamento, aplicada, liberada, participante saiu, permissão revogada e falha de infraestrutura. As mesmas restrições precisam valer ao reconectar, enquanto o bloqueio permanecer ativo.

**Limitação conhecida:** `moveParticipant` na LiveKit própria já respondeu 503 em teste anterior. Investigar a causa e validar com pessoas reais antes de considerar a movimentação entregue. O comportamento técnico de silenciar áudio e garantir bloqueio em reconexões também exige validação de viabilidade antes de ser dado como pronto.

### 3.7 Escolher efeitos especiais

1. Dono ou membro com permissão específica abre a personalização no contexto do servidor.
2. A pessoa escolhe um efeito, vê uma prévia, combina opções compatíveis e salva. Pode remover um efeito e retornar à aparência sem efeito.
3. Outras pessoas veem as escolhas nos locais correspondentes: avatar, nome, perfil e quadro da call.
4. Se perder a permissão, a interface deve informar que o acesso à personalização foi removido; a regra de manutenção ou retirada automática dos efeitos já salvos ainda precisa ser definida antes da implementação.

**Estados:** disponível, sem permissão, prévia, alterações não salvas, salvando, salvo, falha e efeito desativado. Respeitar movimento reduzido do aparelho e permitir aparência sem animação.

## 4. Telas e módulos

### Servidor e navegação

A barra de servidores identifica o servidor ativo e mantém indicadores de mensagens e call. O botão direito abre as configurações do servidor clicado. O cabeçalho continua oferecendo acesso às configurações pelo caminho existente. Listas e menus devem funcionar em telas pequenas, sem cortar ações ou nomes.

### Configurações do servidor

Organizar a navegação em **Visão geral, Canais, Cargos, Membros, Convites e Banidos**, exibindo as seções e ações conforme as permissões. O dono e administradores completos acessam toda a administração. Formulários mostram alterações não salvas, resultado do salvamento e erros. Ações destrutivas exigem confirmação clara.

A visão geral reúne identidade e informações da sala e ações administrativas existentes. Canais mostra canais e ações autorizadas. Cargos concentra criação, ordem, aparência e permissões. Membros permite procurar uma pessoa e acessar ações de cargo e moderação. Convites e banidos preservam suas funções atuais, com revisão visual e de acesso.

### Editor de cargo

O editor deve conter nome, cor, ícone, posição na hierarquia, permissões agrupadas e prévia. Agrupar permissões em servidor e canais; membros e cargos; mensagens; voz; e personalização. A permissão de administração completa deve ser visualmente destacada e explicar seu alcance. A cor escolhida não pode tornar nomes ilegíveis; ajustar a apresentação conforme o tema sem alterar o valor escolhido silenciosamente.

### Perfil e identificação

O perfil apresenta nome, avatar, cargo e efeitos aplicáveis ao servidor. O dono deve ser percebido com destaque que vá além de um pequeno ícone: tratamento próprio no nome e no perfil, além de detalhes nas listas e na call. O cargo de administrador completo mantém sua identificação configurável. Usar prévia para permitir avaliar a aparência antes de salvar.

### Chat e call

O chat preserva histórico, anexos, reações, respostas, busca e notificações existentes. A call preserva entrada imediata, controles atuais e layouts de vídeo, com organização visual mais clara. Menus de pessoas apresentam ações válidas para o contexto e as permissões.

## 5. Catálogo inicial de efeitos

Os efeitos são originais, com escolha de nenhum efeito e prévia. A combinação entre categorias deve manter o nome, o avatar e os indicadores de fala legíveis.

| Efeito | Onde aparece | Comportamento |
|---|---|---|
| Pulsação | Borda do avatar | Anel com expansão suave. |
| Órbita | Borda do avatar | Pequenos pontos giram ao redor. |
| Chama | Borda do avatar | Brilho com movimento de chama estilizada. |
| Elétrico | Borda do avatar | Traços de energia intermitentes. |
| Partículas | Borda do avatar | Pontos sutis surgem ao redor da foto. |
| Brilho de entrada | Perfil | Luz breve ao abrir o perfil. |
| Faíscas | Perfil | Partículas curtas ao exibir o cartão. |
| Ondas | Perfil | Ondas suaves na abertura do perfil. |
| Gradiente | Nome | Transição animada de cores legíveis. |
| Contorno da call | Quadro de participante | Contorno animado que não substitui o indicador de fala. |

A quantidade de efeitos simultâneos e o tratamento exato de cada tema deverão ser verificados em protótipo funcional para evitar sobreposição e perda de desempenho. Animações de interface também devem abranger menus, painéis, mensagens e transições, com opção de movimento reduzido.

## 6. Regras de autorização e dados

- Propriedade, cargos, permissões, hierarquia, efeitos e moderação pertencem ao contexto de cada servidor. Um cargo em um servidor não concede acesso a outro.
- O dono é definido quando o servidor é criado. Administração completa concede os mesmos poderes, inclusive ações críticas; a interface deve alertar antes de atribuí-la.
- Para cargos comuns, gerenciar cargos autoriza agir apenas abaixo da própria posição. A implementação deve impedir também ações diretas que tentem contornar essa regra.
- Cada poder de voz é independente. Uma ação só pode ser aplicada se o responsável continua autorizado no momento da operação.
- Alterações no banco existente devem ser aditivas e preservar servidores, membros e cargos. O banco é de produção; revisar e testar migrações antes de aplicá-las.
- Não apresentar uma função como pronta quando houver uma limitação técnica sem solução verificada.

## 7. Critérios de aceite

1. O seletor de menções fica próximo ao campo, permite mouse e teclado e não ocupa o chat indevidamente em desktop ou celular.
2. Mensagens próprias são identificáveis por cor, permanecem alinhadas à esquerda e preservam a leitura de menções e anexos em temas claro e escuro.
3. Botão direito em servidor selecionado ou diferente abre as configurações do servidor correto; acesso e ações respeitam permissões.
4. Um dono consegue criar cargos, definir ordem, identidade e permissões, atribuí-los e removê-los. Um administrador completo consegue executar os mesmos poderes, inclusive ações críticas.
5. Um gerente comum não consegue administrar cargos ou membros acima da própria posição, inclusive por chamadas diretas. Um membro sem permissão não consegue executar ações administrativas.
6. Os poderes de voz funcionam de forma independente e são comprovados com contas reais; silêncio administrativo não pode ser removido pela pessoa afetada.
7. O acesso aos efeitos depende da permissão no servidor, com prévia, salvamento e opção sem efeitos. Ao menos dez opções funcionam nos locais previstos e respeitam movimento reduzido.
8. Servidor, chat, perfil, call e configurações são conferidos em desktop e celular. Testes automatizados relevantes e build passam; falhas e limitações remanescentes ficam registradas.
9. Antes de publicar, adicionar a entrada apropriada em `public/atualizacoes.json` no mesmo commit, conforme as regras do repositório.

## 8. Estado e decisões em aberto

**Feito localmente:** ajustes iniciais de menções, distinção visual de mensagens próprias e atalho de configurações; 43 testes e build passaram. Ainda falta validação visual autenticada. Não houve commit, push ou deploy dessas alterações.

**Pendente:** hierarquia real de cargos, administração completa, permissões de voz, configurações ampliadas, efeitos, revisão visual ampla, experiência equivalente no celular e testes de ponta a ponta.

**Andamento em 19/12:** hierarquia, ícone, administrador completo e controles de autorização implementados localmente na interface e na migração `20261220000514_hierarquia_cargos.sql`, ainda não aplicada em produção. Em Supabase isolado com schema real, contas autenticadas confirmaram criação e atribuição de cargo pelo dono, restrição hierárquica do gerente e ausência da tela para membro comum. Moderadores antigos mantêm acesso. Faltam aplicação da migração em produção, publicação e ações de voz. A LiveKit v1.14.0 instalada oferece revogação configurável: teste em instância isolada confirmou recusa do token antigo após remoção com corte explícito e entrada com token sem microfone. A opção ainda não foi ativada em produção. O método `MoveParticipant` nativo retornou `not implemented` com participante conectado; a versão própria exige reconexão pelo aplicativo.

**Decisões para fechar antes das partes correspondentes:** o que acontece com efeitos já salvos quando a permissão é removida; detalhes visuais finais após prévia; comportamento recuperável de operações de voz em caso de desconexão. Não presumir que a referência do Notion foi lida: o link mostrado na captura não abriu durante a pesquisa.

## 9. Atalhos de configuração pelo botão direito — ajuste de 18/12/2026

O botão direito deve oferecer acesso direto às configurações do elemento clicado em toda a interface interna, sempre que aquele elemento tiver configurações. O comportamento deve funcionar no Resenha aberto pelo navegador ou como aplicativo instalado. O clique esquerdo continua executando a ação principal de cada elemento; o atalho de configurações é pelo **botão direito**, conforme o exemplo e a confirmação do pedido.

### Comportamentos

- **Servidor:** botão direito no ícone abre diretamente as configurações daquele servidor, inclusive quando outro está selecionado.
- **Canal:** botão direito abre diretamente as configurações do canal clicado. A tela deve permitir configurar a privacidade e definir quem pode acessá-lo, conforme as capacidades e permissões disponíveis. A atualização dessas regras precisa ser validada no banco, não somente na interface.
- **Outros elementos configuráveis:** aplicar o mesmo atalho às suas configurações específicas. Fazer um levantamento das telas e elementos existentes durante a implementação para identificar todos os pontos; não abrir as configurações genéricas do servidor quando houver uma tela específica para o item.
- **Pessoa ou foto de perfil:** preservar as ações de perfil e moderação já existentes. Caso haja configuração específica acessível ao usuário naquele contexto, disponibilizá-la sem eliminar essas ações.
- **Sem configuração ou sem acesso:** não interceptar o botão direito em elementos sem configuração aplicável. Se houver configuração, mas a pessoa não tiver acesso, não permitir a alteração e comunicar a restrição quando apropriado.
- **Celular:** oferecer acesso equivalente e descobrível por toque prolongado ou botão de opções, sem depender exclusivamente de mouse.

### Estados e aceite

O alvo deve ser sempre o elemento clicado, inclusive se pertencer a outro servidor; mostrar carregamento, falta de acesso e falha quando necessário. Conferir servidor, canais públicos e privados, perfil e demais elementos configuráveis em desktop, navegador e celular. Confirmar que ações não autorizadas continuam bloqueadas no servidor e que o menu nativo do navegador permanece disponível em áreas sem atalho aplicável.

### Efeitos

Welison vai enviar um artefato criado no Claude com referências e ideias para os efeitos visuais do Resenha. A lista de dez efeitos da seção 5 é uma proposta inicial, não um catálogo fechado. Após receber o artefato, analisar seu conteúdo e atualizar esta especificação com as opções escolhidas, seus estados, regras, limitações e locais de exibição antes de implementar o catálogo.
