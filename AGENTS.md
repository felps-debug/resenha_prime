# Regras do projeto Resenha (para Codex, Claude e qualquer agente)

## Toda versão nova vai pro canal de atualizações (obrigatório)

O canal **atualizações** aparece em todo servidor e lê `public/atualizacoes.json`. Quem entra no Resenha depois
de sair versão nova vê um pop-up com as novidades (o app compara a versão mais recente com
`localStorage['resenha:versao-vista']`).

Por isso, **toda mudança que chega no usuário (deploy na Vercel ou push que o Render publica) leva uma entrada nova
no topo de `public/atualizacoes.json`, no mesmo commit**. Sem entrada, ninguém fica sabendo da atualização.

Formato (a mais nova sempre em primeiro):

```json
{
  "versao": "3.3",
  "data": "AAAA-MM-DD",
  "titulo": "Resumo curto do que mudou",
  "itens": [
    "Uma frase por novidade, do jeito que a galera fala, dizendo o que a pessoa ganha",
    "Sem nome de arquivo, função, biblioteca ou termo técnico"
  ]
}
```

- Suba a versão a cada deploy: correção ou ajuste pequeno sobe o decimal (3.2 → 3.3); mudança grande sobe o inteiro (3.x → 4.0).
- Se vários commits entram no mesmo deploy, junte tudo numa entrada só.
- Mudança que o usuário não percebe (teste, refatoração, documentação) não precisa de entrada.
- Confira que o JSON continua válido: `node -e "JSON.parse(require('fs').readFileSync('public/atualizacoes.json','utf8'))"`.

## Notificações são chamativas

Quando alguém é marcado (@) ou recebe DM, o aviso tem que chamar atenção: cartão grande no canto da tela,
contador vermelho pulsando no canal e no servidor, aba piscando quando está em segundo plano, som e aviso do sistema
(se a pessoa permitiu). Não troque isso por um aviso discreto.

## Outros

- Build: `npm run build` (esbuild gera `public/dist`, fora do git). Testes: `npm test`.
- Banco é produção (Supabase Resenha.SouthAmerica): migrações só aditivas.
