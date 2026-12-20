export const items = [
  [
    'A fome',
    'Passe o mouse sobre a foto e clique para morder.',
    'Núcleo e duas poças|Fios sensíveis|Invasão lateral|Membranas rasgáveis|Caça pelos dois lados',
  ],
  [
    'Degelo',
    'Fale por três segundos para derreter a neve. Toque para soltar um pedaço.',
    'Geada|Neve macia|Pingentes|Cristais internos|Aurora polar',
  ],
  [
    'Muralha viva',
    'Mire com o cursor e arranque uma placa.',
    'Alicerce|Ameias laterais|Arco superior|Contrafortes|Estrutura de cobre',
  ],
  [
    'Travessia',
    'Mire na borda e toque para lançar os dois ganchos.',
    'Engate|Carretel duplo|Desvio superior|Guias laterais|Retorno oculto',
  ],
  [
    'Eco de rua',
    'Fale em pulsos e toque para congelar a sombra.',
    'Impressão|Perfil em contraste|Punho elevado|Rastro reticulado|Sequência de poses',
  ],
  [
    'Página de impacto',
    'Arraste a quina ou toque para virar a página.',
    'Quina|Vinco duplo|Quadro de tinta|Contracampo|Tira completa',
  ],
  [
    'Distância impossível',
    'Afaste a poeira com o cursor e toque para dobrar a luz.',
    'Lente|Prisma oposto|Plano inclinado|Refração dupla|Profundidade',
  ],
  [
    'Jardim invertido',
    'Segure por 600 ms ou use Testar ação para abrir por dois segundos.',
    'Piso suspenso|Colunas|Céu invertido|Espelho de água|Portal',
  ],
  [
    'Trama de resgate',
    'Toque em dois pontos para prender um fio entre eles.',
    'Ancoragem|Leque|Nós móveis|Trama cruzada|Malha elástica',
  ],
  [
    'Oficina orbital',
    'Fale sem parar para abrir as placas. Toque para encaixá-las.',
    'Chassi|Dobradiças|Escudos|Travas|Carenagem',
  ],
  [
    'Fuga de nanomáquinas',
    'Afaste as escamas e toque para iniciar o reparo.',
    'Trilho|Flanco|Espinha|Encaixe transversal|Reparo conjunto',
  ],
  [
    'Contra-ataque',
    'Fale no ritmo e toque quando o golpe chegar à borda.',
    'Guarda|Desvio|Corte duplo|Rebote|Explosão de tinta',
  ],
  [
    'Guardião de bolso',
    'Aproxime o cursor e toque para trocar de lado.',
    'Casulo|Eclosão|Orelhas|Asas|Dragão adulto',
  ],
  [
    'Linha de fuga',
    'Fale para acelerar e toque para derrapar na outra pista.',
    'Curva|Pista dupla|Zigue-zague|Túnel|Chegada',
  ],
  [
    'Recife noturno',
    'Guie os peixes com a luz e toque para soltar bolhas.',
    'Anêmona|Galhos|Leque marinho|Algas|Recife florido',
  ],
  [
    'Exu',
    'Fale para acender o brilho vermelho. Toque para movimentar a capa.',
    'Capa vermelha|Cartola|Tridente|Corrente dourada|Brilho de presença',
  ],
].map(([title, hint, steps], id) => ({ title, hint, steps: steps.split('|'), id }));
export const names = [
  'Homem-Aranha',
  'Cinnamoroll',
  'Hello Kitty',
  'Asas da guarda',
  'Corvos da lua',
  'Corte de gelo',
  'Fênix',
  'Santuário',
  'Simbionte',
  'Dragão de jade',
  'Coroa astral',
  'Kitsune',
  'Mar profundo',
  'Serafim',
  'Eclipse',
  'Sem moldura',
];

export const NONE = 15;
export const milestones = [0, 5, 15, 30, 60];
export function frameId(value) {
  if (typeof value === 'string' && /^(0|[1-9][0-9]?)$/.test(value)) value = Number(value);
  return Number.isInteger(value) && value >= 0 && value < names.length + items.length ? value : NONE;
}
export const title = (k) => names[k] ?? items[k - 16]?.title ?? names[NONE];
export function stageAt(seconds) {
  return milestones.reduce((level, min, i) => (seconds >= min * 60 ? i : level), 0);
}
