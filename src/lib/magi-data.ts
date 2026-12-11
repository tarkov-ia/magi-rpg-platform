export type MagiPath = "feiticeiro" | "aventureiro" | "marcial";
export type UserRole = "player" | "admin";
export type SheetStatus = "draft" | "submitted" | "edit_requested";
export type AttributeGroupId = "fisicos" | "sociais" | "mentais";

export interface UserProfile {
  id: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface SheetIdentity {
  jogador: string;
  personagem: string;
  caminho: MagiPath;
  subcaminho: string;
  personalidade: string;
  objetivo: string;
  nacao: string;
  avatarUrl?: string;
}

export interface DjinnEntry {
  title: string;
  dots: number;
}

export interface MarcialPowers {
  style: string;
  dots: number;
  graceUnlocked: boolean;
  techniques: string[];
}

export interface BackgroundEntry {
  name: string;
  dots: number;
  custom: boolean;
}

export interface BondEntry {
  name: string;
  dots: number;
}

export interface SheetUpgradeNotice {
  id: string;
  summary: string;
  at: string;
}

export interface MagiSheet {
  identity: SheetIdentity;
  attributes: Record<string, number>;
  abilities: Record<string, number>;
  powers: {
    spheres: Record<string, number>;
    djinns: DjinnEntry[];
    marcial: MarcialPowers;
  };
  backgrounds: BackgroundEntry[];
  bonds: BondEntry[];
  rukh: number;
  willpowerPerm: number;
  willpowerTemp: boolean[];
  magoi: {
    max: number;
    maxOverridden: boolean;
    boxes: boolean[];
    perTurn: number;
  };
  healthDamage: number;
  completed: boolean;
  status: SheetStatus;
  editRequestedAt: string | null;
  inventory: string;
  upgrades: {
    attrMax: 4 | 5 | 6;
    abilMax: 4 | 5 | 6;
  };
  lastUpgrade: SheetUpgradeNotice | null;
}

export interface SheetRecord {
  ownerId: string;
  ownerEmail: string;
  updatedAt: string;
  updatedBy: string;
  sheet: MagiSheet;
}

export const DISCORD_DM_URL =
  process.env.NEXT_PUBLIC_DISCORD_DM_URL ||
  "https://discord.com/channels/@me/640335968502546439";

export const PATH_LABELS: Record<MagiPath, string> = {
  feiticeiro: "Feiticeiro",
  aventureiro: "Aventureiro",
  marcial: "Marcial",
};

export const PATH_DEFAULTS: Record<MagiPath, number> = {
  feiticeiro: 8,
  aventureiro: 5,
  marcial: 2,
};

export const MAGOI_BOX_COUNT = 32;
export const DEFAULT_BACKGROUND_COUNT = 6;
export const MAX_HEALTH_DAMAGE = 14;
export const ABERRANT_MIN_SPHERES = 3;

export const ATTR_FREE_POOL = 12;
export const ATTR_BONUS_POOL = 1;
export const ATTR_PLAYER_MAX = 4;
export const ABIL_FREE_POOL = 20;
export const ABIL_PLAYER_MAX = 4;

export const NACAO_OPTIONS: string[] = [
  "Actia",
  "Artemyra",
  "Balbadd",
  "Continente Negro",
  "Heliohapt",
  "Império Kou",
  "Império Parthevia",
  "Império Reim",
  "Imuchakk",
  "Kina",
  "Kouga (Clã / Planalto)",
  "Magnostadt",
  "Musta'sim (Antigo Reino)",
  "Qishan",
  "Sasan",
  "Sham-Lash",
  "Sindria",
  "Tenzan (Planalto)",
  "Tison (Vila)",
  "Torran (Terras / Ilhas)",
  "Yambala",
];

export interface NationInfo {
  emblem: string;
  inspiration: string;
  geography: string;
  geopolitics: string;
  culture: string;
  history: string;
}

export const NACAO_DETAILS: Record<string, NationInfo> = {
  Actia: {
    emblem: "/assets/nations/actia.png",
    inspiration: "Cidades-Estado Mercantis do Mediterrâneo / Norte da África",
    geography: "Reino costeiro estratégico entre rotas marítimas e desérticas.",
    geopolitics: "Forte presença comercial ligada ao eixo oeste e influenciada por potências vizinhas como Reim e Sindria.",
    culture: "Povo pragmático de mercadores, navegadores e artesãos habituados ao intercâmbio marítimo.",
    history: "Ponto de passagem antigo de caravanas e frotas que disputam acesso às rotas do mar ocidental.",
  },
  Artemyra: {
    emblem: "/assets/nations/artemyra.png",
    inspiration: "Amazonas da Mitologia Grega / Reinos Montanhosos da Anatólia",
    geography: "Reino isolado no topo de grandes montanhas e desfiladeiros, protegido por correntes de ar.",
    geopolitics: "Soberania orgulhosa e difícil de invadir; mantém alianças seletivas (como com Sindria).",
    culture: "Sociedade matriarcal guerreira, com domínio da montaria aérea em grandes aves e forte senso de honra.",
    history: "Governado por rainhas guerreiras que preservaram sua independência diante da expansão dos impérios.",
  },
  Balbadd: {
    emblem: "/assets/nations/balbadd.png",
    inspiration: "Bagdá Medieval / Mundo Árabe das Mil e Uma Noites",
    geography: "Grande porto comercial no cruzamento marítimo entre o oeste e o leste.",
    geopolitics: "Cobiçada por impérios (especialmente Kou); alternou entre monarquia endividada e república.",
    culture: "Cosmopolita, marcada por mercadores, guildas, bairros nobres contrastando com favelas e trupe de ladrões.",
    history: "Antigo centro próspero que sofreu crises econômicas, revoltas populares (Neblina) e intervenção imperial.",
  },
  "Continente Negro": {
    emblem: "/assets/nations/continente-negro.png",
    inspiration: "África Subsaariana / Terras Ancestrais Inexploradas",
    geography: "Vasto continente ao sul com savanas, selvas densas, grandes rios e regiões extremas.",
    geopolitics: "Mosaico de tribos e povos independentes, frequentemente alvo de caçadores de escravos dos impérios.",
    culture: "Tradições ancestrais de guerreiros, caçadores e forte vínculo espiritual com a natureza e a força física.",
    history: "Berço de linhagens lendárias (como os Fanalis) e de terras pouco mapeadas pelo resto do mundo.",
  },
  Heliohapt: {
    emblem: "/assets/nations/heliohapt.png",
    inspiration: "Egito Antigo (Faraós, Nilo e Cultos Solares)",
    geography: "Reino desértico fértil ao longo de grandes rios ao sul, cercado por areias e ruínas antigas.",
    geopolitics: "Potência regional ligada à Aliança dos Sete Mares e próxima às rotas do Continente Negro.",
    culture: "Hierarquia faraônica, arquitetura monumental, culto ao sol/morte e rituais ligados a Djinns e magia.",
    history: "Civilização milenar que guarda segredos antigos das Dungeons e linhagens reais ligadas a conquistas.",
  },
  "Império Kou": {
    emblem: "/assets/nations/imperio-kou.png",
    inspiration: "China Imperial (Dinastias Han/Tang/Ming)",
    geography: "Imenso território continental no extremo leste, com planícies férteis, rios e fronteiras montanhosas.",
    geopolitics: "Superpotência expansionista com múltiplos Conquistadores de Dungeons na família imperial.",
    culture: "Burocracia imperial, etiqueta rígida da corte, artes marciais, estratégia militar e culto à linhagem.",
    history: "Unificou reinos vizinhos pela força militar e diplomacia, expandindo influência até Balbadd e o oeste.",
  },
  "Império Parthevia": {
    emblem: "/assets/nations/imperio-parthevia.png",
    inspiration: "Império Parta / Pérsia Antiga",
    geography: "Território extenso a oeste, com regiões áridas, costas portuárias e cidades fortificadas.",
    geopolitics: "Império militarista rival de Reim, em declínio interno devido à corrupção e guerras constantes.",
    culture: "Sociedade estratificada entre nobreza militar, cidadãos comuns e forte recrutamento para o exército.",
    history: "Terra natal de Sinbad; travou guerras sangrentas contra Reim e viu heróis surgirem nas primeiras Dungeons.",
  },
  "Império Reim": {
    emblem: "/assets/nations/imperio-reim.png",
    inspiration: "Império Romano (República/Império, Senado, Legiões e Coliseu)",
    geography: "Vasto império ocidental com clima mediterrâneo, estradas pavimentadas e portos estratégicos.",
    geopolitics: "Maior potência do oeste, sustentada por legiões disciplinadas, comércio e diplomacia pragmática.",
    culture: "Senado, arenas de gladiadores, leis civis, valorização de cidadãos e forte tradição militar.",
    history: "Ergueu-se como potência hegemônica do oeste, guiado por séculos pelo Magi Scheherazade em paz armada com Kou.",
  },
  Imuchakk: {
    emblem: "/assets/nations/imuchakk.png",
    inspiration: "Povos Nórdicos / Vikings e Culturas Inuítes do Ártico",
    geography: "Arquipélago e terras geladas ao extremo norte, cercadas por mares congelados e monstros marinhos.",
    geopolitics: "Confederação de tribos guerreiras aliada à Aliança dos Sete Mares.",
    culture: "Guerreiros de estatura colossal, ritos de passagem caçando bestas árticas e navegação em águas gélidas.",
    history: "Povo orgulhoso que sobreviveu ao frio extremo e forjou alianças estratégicas com navegadores do sul.",
  },
  Kina: {
    emblem: "/assets/nations/kina.png",
    inspiration: "Japão Antigo / Feudal (Período Asuka/Nara e Xintoísmo)",
    geography: "Reino insular e montanhoso no extremo oriente, cercado por mares tempestuosos.",
    geopolitics: "Nação isolada por barreiras naturais e tradições próprias, distante dos conflitos do oeste.",
    culture: "Espiritualidade xintoísta, espadas tradicionais, vestes clássicas e forte respeito a ritos ancestrais.",
    history: "Manteve identidade cultural própria por séculos diante das ondas de expansão do continente vizinho.",
  },
  "Kouga (Clã / Planalto)": {
    emblem: "/assets/nations/kouga.png",
    inspiration: "Povos Nômades das Estepes da Ásia Central / Mongóis",
    geography: "Planalto e estepes áridas ao norte do Império Kou, de clima severo e grandes pastagens.",
    geopolitics: "Antigo clã de cavaleiros subjugado e absorvido pelas campanhas expansionistas do Império Kou.",
    culture: "Vida nômade, cavalaria ágil, laços tribais profundos e tradição de sobrevivência nas estepes.",
    history: "Resistiu à anexação imperial por gerações antes de ter seu povo disperso e submetido.",
  },
  Magnostadt: {
    emblem: "/assets/nations/magnostadt.png",
    inspiration: "Cidades Universitárias Europeias / Renascimento & Tecnocracia",
    geography: "Cidade-estado fortificada e cercada por barreiras mágicas, dividida em distritos concêntricos.",
    geopolitics: "Potência mágica independente que rejeita submissão aos impérios militares vizinhos.",
    culture: "Meritocracia arcana dividida em níveis de poder mágico; foco absoluto em pesquisa e ferramentas mágicas.",
    history: "Nascida da queda de Musta'sim após a revolta dos magos, tornou-se a maior academia de magia do mundo.",
  },
  "Musta'sim (Antigo Reino)": {
    emblem: "/assets/nations/mustasim.png",
    inspiration: "Reinos Absolutistas Pré-Revolucionários / Impérios Antigos",
    geography: "Antigo território central onde hoje se ergue Magnostadt, com terras férteis e grandes fortalezas.",
    geopolitics: "Reino extinto cuja queda redesenhou o equilíbrio de poder mágico e político da região.",
    culture: "Antiga aristocracia não-mágica que explorava magos como mão de obra e arma de guerra.",
    history: "Derrubado por uma revolução liderada por magos (incluindo Matal Mogamett), dando origem a Magnostadt.",
  },
  Qishan: {
    emblem: "/assets/nations/qishan.png",
    inspiration: "Estados Combatentes / Reinos Regionais da China Antiga",
    geography: "Pequeno reino continental localizado na esfera de influência do leste asiático.",
    geopolitics: "Estado menor pressionado entre a diplomacia e a expansão militar do Império Kou.",
    culture: "Tradições orientais clássicas de corte, comércio terrestre e guarnições locais.",
    history: "Um dos reinos locais envolvidos nas disputas territoriais que antecederam a hegemonia de Kou.",
  },
  Sasan: {
    emblem: "/assets/nations/sasan.png",
    inspiration: "Europa Medieval / Ordens de Cavalaria Cristã e Feudalismo",
    geography: "Reino fechado ao noroeste, cercado por vales, florestas e muralhas de pedra.",
    geopolitics: "Estado teocrático-cavalheiresco rigoroso; mantém laços cautelosos com a Aliança dos Sete Mares.",
    culture: "Ordem dos Cavaleiros de Sasan, código estrito de pureza, disciplina marcial e armaduras pesadas.",
    history: "Preservou sua fé e ordem militar por gerações, isolando-se de influências externas.",
  },
  "Sham-Lash": {
    emblem: "/assets/nations/sham-lash.png",
    inspiration: "Cidades-Oásis do Oriente Médio / Rotas da Seda",
    geography: "Região árida e montanhosa cortada por rotas de caravanas comerciais.",
    geopolitics: "Território fronteiriço cobiçado por traficantes, mercenários e potências vizinhas.",
    culture: "Comércio de caravanas, sobrevivência no deserto e mistura de viajantes e nômades.",
    history: "Palco de conflitos locais e ponto de passagem estratégico entre o centro e o oeste.",
  },
  Sindria: {
    emblem: "/assets/nations/sindria.png",
    inspiration: "Reinos Insulares Comerciais / Era das Grandes Navegações & Índias",
    geography: "Ilha tropical exuberante nos mares do sul, rica em especiarias, portos e recursos naturais.",
    geopolitics: "Centro da Aliança dos Sete Mares e polo diplomático criado por Sinbad para conter impérios.",
    culture: "Alegre, multicultural, aberta a povos de todas as nações; forte foco em comércio marítimo e festivais.",
    history: "Fundada pelo jovem Sinbad após conquistar múltiplas Dungeons e unir aliados de vários continentes.",
  },
  "Tenzan (Planalto)": {
    emblem: "/assets/nations/tenzan.png",
    inspiration: "Planalto Tibetano / Cordilheiras da Ásia Central",
    geography: "Região montanhosa de altitudes extremas entre o leste e o centro do continente.",
    geopolitics: "Fronteira natural difícil de controlar, abrigo para viajantes, eremitas e clãs isolados.",
    culture: "Vida austera de montanha, resistência ao frio e forte contato com tradições místicas.",
    history: "Corredor histórico perigoso que separa grandes impérios e guarda passagens antigas.",
  },
  "Tison (Vila)": {
    emblem: "/assets/nations/tison.png",
    inspiration: "Aldeias Costeiras Mediterrâneas / Vilarejos Rurais da Antiguidade",
    geography: "Pequena vila costeira situada dentro do território do Império Parthevia.",
    geopolitics: "Comunidade humilde diretamente afetada pelos impostos e recrutamentos das guerras de Parthevia.",
    culture: "Pescadores, camponeses e famílias unidas pela vida simples à beira-mar.",
    history: "Conhecida como o vilarejo natal de Sinbad, marcado pelas perdas da guerra entre Parthevia e Reim.",
  },
  "Torran (Terras / Ilhas)": {
    emblem: "/assets/nations/torran.png",
    inspiration: "Povos Polinésios / Tribos Insulares Tropicais",
    geography: "Terras e ilhas tropicais isoladas no extremo sul, cercadas por recifes e selvas.",
    geopolitics: "Região remota e autônoma, fora do alcance direto dos impérios do norte.",
    culture: "Língua própria, navegação em canoas, rituais tribais e forte conexão espiritual com os Rukh.",
    history: "Preservou costumes e idioma ancestrais praticamente intactos por séculos de isolamento.",
  },
  Yambala: {
    emblem: "/assets/nations/yambala.png",
    inspiration: "Povos Nômades do Saara / Mestres Guerreiros do Magoi",
    geography: "Região desértica e árida remota, marcada por dunas e planícies escaldantes.",
    geopolitics: "Clã independente e respeitado por guerreiros de todo o mundo que buscam domínio do Magoi.",
    culture: "Gladiadores e guerreiros especialistas em manipulação pura de Magoi e combate corpo a corpo.",
    history: "Seus mestres treinaram combatentes lendários e mantiveram viva a arte ancestral do Magoi.",
  },
};

export const SUBCAMINHO_PLACEHOLDERS: Record<MagiPath, string> = {
  feiticeiro: "Ex: Mago de Magnostadt, Feiticeiro Yambala...",
  aventureiro: "Ex: Assassino, Ex-soldado de Reim, Desertor de Kou...",
  marcial: "Ex: Fanalis, Gladiador Yambala, Espadachim de Heliohapt...",
};

export const SUBCAMINHO_OPTIONS: Record<MagiPath, string[]> = {
  feiticeiro: [
    "Mago de Magnostadt",
    "Feiticeiro Yambala",
    "Feiticeiro de Heliohapt",
    "Ermitão / Autodidata",
    "Mago da Corte",
    "Alquimista Errante",
    "Herege / Al-Thamen",
  ],
  aventureiro: [
    "Conquistador Errante",
    "Ex-Soldado de Império",
    "Assassino / Mercenário",
    "Mercador / Navegador",
    "Nobre Caído / Exilado",
    "Corsário dos Mares",
  ],
  marcial: [
    "Fanalis",
    "Gladiador Yambala",
    "Guerreiro Imuchakk",
    "Espadachim de Heliohapt",
    "Feiticeiro de Heliohapt",
    "Cavaleiro de Sasan",
    "Artista Marcial de Kou",
    "Guarda Real / Mestre de Armas",
  ],
};

export const ATTRIBUTE_GROUPS = [
  {
    id: "fisicos",
    label: "Físicos",
    items: [
      { id: "forca", label: "Força" },
      { id: "destreza", label: "Destreza" },
      { id: "vigor", label: "Vigor" },
    ],
  },
  {
    id: "sociais",
    label: "Sociais",
    items: [
      { id: "carisma", label: "Carisma" },
      { id: "manipulacao", label: "Manipulação" },
      { id: "aparencia", label: "Aparência" },
    ],
  },
  {
    id: "mentais",
    label: "Mentais",
    items: [
      { id: "percepcao", label: "Percepção" },
      { id: "inteligencia", label: "Inteligência" },
      { id: "raciocinio", label: "Raciocínio" },
    ],
  },
] as const;

export const ABILITY_GROUPS = [
  {
    id: "talentos",
    label: "Talentos",
    items: [
      {
        id: "prontidao",
        label: "Prontidão",
        tip: "Perceber emboscadas, perigos e mudanças sutis ao redor.",
      },
      {
        id: "esportes",
        label: "Esportes",
        tip: "Correr, saltar, escalar, nadar e manobras acrobáticas.",
      },
      {
        id: "intuicao",
        label: "Intuição / Sensorial",
        tip: "Sentir Magoi e Rukh, lembrar detalhes e resistir a enganação.",
      },
      {
        id: "luta",
        label: "Luta",
        tip: "Combate corpo a corpo desarmado, agarrões e golpes marciais.",
      },
      {
        id: "esquiva",
        label: "Esquiva",
        tip: "Evitar ataques, flechas, armadilhas e áreas de impacto.",
      },
      {
        id: "empatia",
        label: "Empatia",
        tip: "Ler emoções, intenções ocultas e o estado do Rukh de alguém.",
      },
      {
        id: "performance",
        label: "Performance",
        tip: "Atuação, música, oratória, dança e cativar multidões.",
      },
      {
        id: "intimidacao",
        label: "Intimidação",
        tip: "Coagir, impor medo e dobrar a vontade pelo terror ou presença.",
      },
      {
        id: "lideranca",
        label: "Liderança",
        tip: "Inspirar aliados, comandar tropas, tripulações e seguidores.",
      },
      {
        id: "manha",
        label: "Manha",
        tip: "Navegar submundos, guildas criminosas, boatos e mercados negros.",
      },
      {
        id: "labia",
        label: "Lábia",
        tip: "Mentir, blefar, seduzir e convencer com argumentos ágeis.",
      },
    ],
  },
  {
    id: "pericias",
    label: "Perícias",
    items: [
      {
        id: "armas_brancas",
        label: "Armas Brancas",
        tip: "Combate com espadas, lanças, adagas, machados e armas de haste.",
      },
      {
        id: "arquearia",
        label: "Arquearia",
        tip: "Uso de arcos, bestas, fundas e armas de arremesso.",
      },
      {
        id: "conducao",
        label: "Condução",
        tip: "Cavalgar montarias e conduzir carroças, carruagens e barcos.",
      },
      {
        id: "meditacao",
        label: "Meditação",
        tip: "Concentração profunda, controle emocional e recuperação de Magoi.",
      },
      {
        id: "oficios",
        label: "Ofícios",
        tip: "Habilidades práticas de profissão: ferreiro, carpinteiro, alfaiate, etc.",
      },
      {
        id: "etiqueta",
        label: "Etiqueta",
        tip: "Boas maneiras, protocolos reais, nobreza e trato diplomático.",
      },
      {
        id: "ladinagem",
        label: "Ladinagem",
        tip: "Inclui Furtividade: esconder-se, arrombar, furtar e desarmar armadilhas.",
      },
      {
        id: "sobrevivencia",
        label: "Sobrevivência",
        tip: "Rastrear, caçar, acampar e orientar-se em desertos, mares ou ermos.",
      },
      {
        id: "navegacao",
        label: "Navegação",
        tip: "Guiar navios, ler mapas estelares, prever marés e rotas marítimas.",
      },
      {
        id: "vessels",
        label: "Vessels",
        tip: "Quão bem o personagem sabe manusear e canalizar itens mágicos.",
      },
      {
        id: "disfarce",
        label: "Disfarce",
        tip: "Alterar aparência, voz e trejeitos para assumir outra identidade.",
      },
    ],
  },
  {
    id: "conhecimentos",
    label: "Conhecimentos",
    items: [
      {
        id: "historia",
        label: "História / Religião",
        tip: "Inclui Geografia: reinos, impérios antigos, mitos e crenças locais.",
      },
      {
        id: "arcanismo",
        label: "Arcanismo",
        tip: "Estudo teórico e prático de como funcionam a magia, fórmulas e Magoi.",
      },
      {
        id: "ocultismo",
        label: "Ocultismo",
        tip: "Djinns, lendas, Rukh Negro, Magis, Dungeons e segredos de Alma Torran.",
      },
      {
        id: "enigmas",
        label: "Enigmas",
        tip: "Decifrar charadas, mecanismos antigos e provas de Dungeons.",
      },
      {
        id: "comercio",
        label: "Comércio",
        tip: "Avaliar mercadorias e tesouros, negociar contratos e rotas lucrativas.",
      },
      {
        id: "politica",
        label: "Política / Leis",
        tip: "Alianças entre nações, leis locais, burocracia e jogos de corte.",
      },
      {
        id: "investigacao",
        label: "Investigação",
        tip: "Analisar pistas, cenas, documentos e interrogar suspeitos.",
      },
      {
        id: "curandaria",
        label: "Curandaria",
        tip: "Tratar feridas, doenças, venenos e aplicar ervas e medicina medieval.",
      },
      {
        id: "idiomas",
        label: "Idiomas",
        tip: "Falar, ler e traduzir línguas estrangeiras e dialetos antigos.",
      },
      {
        id: "alquimia",
        label: "Alquimia",
        tip: "Simbologia arcana, preparo de poções, elixires, venenos e astrologia.",
      },
      {
        id: "guerra",
        label: "Guerra",
        tip: "Táticas de batalha, estratégia militar, cerco e logística de exércitos.",
      },
    ],
  },
] as const;

export const SPHERES = [
  { id: "fogo", label: "Fogo", main: true },
  { id: "agua", label: "Água", main: true },
  { id: "luz", label: "Luz", main: true },
  { id: "raio", label: "Raio", main: true },
  { id: "ar", label: "Ar", main: true },
  { id: "som", label: "Som", main: true },
  { id: "forca", label: "Força", main: true },
  { id: "vida", label: "Vida", main: true },
  { id: "borg", label: "Borg", main: false, badge: "Barreira" },
] as const;

export const DJINN_TIERS: Record<number, string> = {
  1: "Despertar",
  2: "Arma",
  3: "Meio-Corpo",
  4: "Completo",
  5: "Magia Extrema",
};

export const MARCIAL_PLACEHOLDERS = [
  "Ex: Pulso de Magoi / Impulso Fanalis",
  "Ex: Golpe Sísmico / Absorção Yambala",
  "Ex: Ruptura de Defesa / Passo Relâmpago",
  "Ex: Corpo Temperado / Onda de Choque",
  "Ex: Rugido da Linhagem / Fluxo Interno",
  "Ex: Técnica Suprema (desbloqueada com Graça de um Magi)",
];

export const BACKGROUND_OPTIONS: string[] = [
  "Riqueza",
  "Aliados",
  "Domínios",
  "Ferramentas Mágicas",
  "Tripulação / Seguidores",
  "Mestre",
  "Fama",
  "Relíquia",
];

export const HEALTH_LEVELS = [
  { name: "Escoriado", penalty: "" },
  { name: "Machucado", penalty: "-1" },
  { name: "Ferido", penalty: "-1" },
  { name: "Ferido Gravemente", penalty: "-2" },
  { name: "Espancado", penalty: "-2" },
  { name: "Aleijado", penalty: "-5" },
  { name: "Incapacitado", penalty: "" },
] as const;

export const HEALTH_SYMBOLS = ["", "/", "X"] as const;

export function createDefaultSheet(jogadorName = ""): MagiSheet {
  const attributes: Record<string, number> = {};
  for (const g of ATTRIBUTE_GROUPS) {
    for (const item of g.items) {
      attributes[item.id] = 1;
    }
  }

  const abilities: Record<string, number> = {};
  for (const g of ABILITY_GROUPS) {
    for (const item of g.items) {
      abilities[item.id] = 0;
    }
  }

  const spheres: Record<string, number> = {};
  for (const s of SPHERES) {
    spheres[s.id] = 0;
  }

  const backgrounds: BackgroundEntry[] = [];
  for (let i = 0; i < DEFAULT_BACKGROUND_COUNT; i++) {
    backgrounds.push({ name: "", dots: 0, custom: false });
  }

  return {
    identity: {
      jogador: jogadorName,
      personagem: "",
      caminho: "feiticeiro",
      subcaminho: "",
      personalidade: "",
      objetivo: "",
      nacao: "",
      avatarUrl: "",
    },
    attributes,
    abilities,
    powers: {
      spheres,
      djinns: [
        { title: "", dots: 0 },
        { title: "", dots: 0 },
        { title: "", dots: 0 },
        { title: "", dots: 0 },
      ],
      marcial: {
        style: "",
        dots: 0,
        graceUnlocked: false,
        techniques: ["", "", "", "", "", ""],
      },
    },
    backgrounds,
    bonds: [{ name: "", dots: 0 }],
    rukh: 5,
    willpowerPerm: 5,
    willpowerTemp: [true, true, true, true, true, false, false, false, false, false],
    magoi: {
      max: PATH_DEFAULTS.feiticeiro,
      maxOverridden: false,
      boxes: Array.from({ length: MAGOI_BOX_COUNT }, () => true),
      perTurn: 1,
    },
    healthDamage: 0,
    completed: false,
    status: "draft",
    editRequestedAt: null,
    inventory: "",
    upgrades: {
      attrMax: 4,
      abilMax: 4,
    },
    lastUpgrade: null,
  };
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function sanitizeSheet(raw: unknown): MagiSheet {
  const fallback = createDefaultSheet();
  if (!raw || typeof raw !== "object") return fallback;
  const src = raw as Record<string, unknown>;

  if (src.identity && typeof src.identity === "object") {
    const idSrc = src.identity as Record<string, unknown>;
    const caminho = idSrc.caminho;
    fallback.identity = {
      jogador: typeof idSrc.jogador === "string" ? idSrc.jogador.slice(0, 120) : "",
      personagem: typeof idSrc.personagem === "string" ? idSrc.personagem.slice(0, 120) : "",
      caminho:
        caminho === "feiticeiro" || caminho === "aventureiro" || caminho === "marcial"
          ? caminho
          : "feiticeiro",
      subcaminho:
        typeof idSrc.subcaminho === "string" ? idSrc.subcaminho.slice(0, 140) : "",
      personalidade:
        typeof idSrc.personalidade === "string" ? idSrc.personalidade.slice(0, 160) : "",
      objetivo: typeof idSrc.objetivo === "string" ? idSrc.objetivo.slice(0, 200) : "",
      nacao: typeof idSrc.nacao === "string" ? idSrc.nacao.slice(0, 120) : "",
      avatarUrl:
        typeof idSrc.avatarUrl === "string" && idSrc.avatarUrl.startsWith("data:image/")
          ? idSrc.avatarUrl.slice(0, 250000)
          : "",
    };
  }

  if (src.attributes && typeof src.attributes === "object") {
    const attrSrc = src.attributes as Record<string, unknown>;
    for (const k of Object.keys(fallback.attributes)) {
      fallback.attributes[k] = clampInt(attrSrc[k], 1, 6, 1);
    }
  }

  if (src.abilities && typeof src.abilities === "object") {
    const abSrc = src.abilities as Record<string, unknown>;
    for (const k of Object.keys(fallback.abilities)) {
      fallback.abilities[k] = clampInt(abSrc[k], 0, 6, 0);
    }
  }

  if (src.powers && typeof src.powers === "object") {
    const powSrc = src.powers as Record<string, unknown>;
    if (powSrc.spheres && typeof powSrc.spheres === "object") {
      const sphSrc = powSrc.spheres as Record<string, unknown>;
      for (const k of Object.keys(fallback.powers.spheres)) {
        fallback.powers.spheres[k] = clampInt(sphSrc[k], 0, 5, 0);
      }
    }

    if (Array.isArray(powSrc.djinns)) {
      for (let i = 0; i < 4; i++) {
        const d = powSrc.djinns[i] as Record<string, unknown> | undefined;
        if (d && typeof d === "object") {
          fallback.powers.djinns[i] = {
            title: typeof d.title === "string" ? d.title.slice(0, 160) : "",
            dots: clampInt(d.dots, 0, 5, 0),
          };
        }
      }
    }

    if (powSrc.marcial && typeof powSrc.marcial === "object") {
      const m = powSrc.marcial as Record<string, unknown>;
      const grace = Boolean(m.graceUnlocked);
      const maxDots = grace ? 6 : 5;
      fallback.powers.marcial = {
        style: typeof m.style === "string" ? m.style.slice(0, 120) : "",
        graceUnlocked: grace,
        dots: clampInt(m.dots, 0, maxDots, 0),
        techniques: Array.from({ length: 6 }, (_, idx) => {
          const val = Array.isArray(m.techniques) ? m.techniques[idx] : "";
          return typeof val === "string" ? val.slice(0, 200) : "";
        }),
      };
    }
  }

  if (Array.isArray(src.backgrounds) && src.backgrounds.length > 0) {
    fallback.backgrounds = src.backgrounds.slice(0, 20).map((b, idx) => {
      const item = (b || {}) as Record<string, unknown>;
      return {
        name: typeof item.name === "string" ? item.name.slice(0, 120) : "",
        dots: clampInt(item.dots, 0, 5, 0),
        custom: idx >= DEFAULT_BACKGROUND_COUNT ? true : Boolean(item.custom),
      };
    });
  }

  if (Array.isArray(src.bonds)) {
    fallback.bonds = src.bonds.slice(0, 30).map((b) => {
      const item = (b || {}) as Record<string, unknown>;
      return {
        name: typeof item.name === "string" ? item.name.slice(0, 120) : "",
        dots: clampInt(item.dots, 0, 5, 0),
      };
    });
  }

  fallback.rukh = clampInt(src.rukh, 0, 10, 5);
  fallback.willpowerPerm = clampInt(src.willpowerPerm, 0, 10, 5);
  if (Array.isArray(src.willpowerTemp) && src.willpowerTemp.length === 10) {
    fallback.willpowerTemp = src.willpowerTemp.map((v, idx) =>
      idx < fallback.willpowerPerm ? Boolean(v) : false
    );
  } else {
    fallback.willpowerTemp = Array.from(
      { length: 10 },
      (_, idx) => idx < fallback.willpowerPerm
    );
  }

  if (src.magoi && typeof src.magoi === "object") {
    const mg = src.magoi as Record<string, unknown>;
    const defMax = PATH_DEFAULTS[fallback.identity.caminho];
    fallback.magoi = {
      max: clampInt(mg.max, 1, MAGOI_BOX_COUNT, defMax),
      maxOverridden: Boolean(mg.maxOverridden),
      boxes: Array.from({ length: MAGOI_BOX_COUNT }, (_, idx) =>
        Array.isArray(mg.boxes) && idx < mg.boxes.length ? Boolean(mg.boxes[idx]) : true
      ),
      perTurn: clampInt(mg.perTurn, 0, 99, 1),
    };
  }

  fallback.healthDamage = clampInt(src.healthDamage, 0, MAX_HEALTH_DAMAGE, 0);
  fallback.status =
    src.status === "submitted" || src.status === "edit_requested"
      ? src.status
      : src.completed
        ? "submitted"
        : "draft";
  fallback.completed = fallback.status !== "draft" || Boolean(src.completed);
  fallback.editRequestedAt =
    typeof src.editRequestedAt === "string" ? src.editRequestedAt.slice(0, 64) : null;
  fallback.inventory =
    typeof src.inventory === "string" ? src.inventory.slice(0, 20000) : "";
  if (src.upgrades && typeof src.upgrades === "object") {
    const up = src.upgrades as Record<string, unknown>;
    fallback.upgrades = {
      attrMax: up.attrMax === 5 || up.attrMax === 6 ? up.attrMax : 4,
      abilMax: up.abilMax === 5 || up.abilMax === 6 ? up.abilMax : 4,
    };
  }
  if (src.lastUpgrade && typeof src.lastUpgrade === "object") {
    const lu = src.lastUpgrade as Record<string, unknown>;
    if (typeof lu.id === "string" && typeof lu.summary === "string" && lu.summary.trim()) {
      fallback.lastUpgrade = {
        id: lu.id.slice(0, 80),
        summary: lu.summary.slice(0, 320),
        at: typeof lu.at === "string" ? lu.at.slice(0, 64) : new Date().toISOString(),
      };
    }
  }
  return fallback;
}

export function getHealthStatus(dmg: number): {
  label: string;
  levelIndex: number;
  wounded: boolean;
} {
  if (dmg <= 0) {
    return { label: "Saudável", levelIndex: -1, wounded: false };
  }
  const levelIndex = Math.min(6, Math.floor((dmg - 1) / 2));
  const lvl = HEALTH_LEVELS[levelIndex];
  const label = lvl.name + (lvl.penalty ? ` (${lvl.penalty})` : "");
  return { label, levelIndex, wounded: true };
}

export function applyPhysicalDamage(dmg: number): number {
  return clampInt(dmg + 1, 0, MAX_HEALTH_DAMAGE, 0);
}

export function applyMagicDamage(dmg: number): number {
  return clampInt(dmg + 2, 0, MAX_HEALTH_DAMAGE, 0);
}

export function healCurrentBox(dmg: number): number {
  if (dmg <= 0) return 0;
  return Math.floor((dmg - 1) / 2) * 2;
}

export function getRukhInfo(val: number): {
  label: string;
  tone: "dark" | "mid" | "gold";
} {
  if (val <= 3) return { label: "Depravação", tone: "dark" };
  if (val <= 6) return { label: "Equilíbrio", tone: "mid" };
  return { label: "Pureza", tone: "gold" };
}

export function getMainSpheresSum(spheres: Record<string, number>): number {
  return SPHERES.reduce((acc, s) => (s.main ? acc + (spheres[s.id] || 0) : acc), 0);
}

export function isMarcialLevelUnlocked(marcial: MarcialPowers, level: number): boolean {
  const isGraceLocked = level === 6 && !marcial.graceUnlocked;
  return marcial.dots >= level && !isGraceLocked;
}

export function getSheetCounters(sheet: MagiSheet) {
  const attrBonus = Object.values(sheet.attributes).reduce(
    (acc, v) => acc + Math.max(0, v - 1),
    0
  );
  const abilTotal = Object.values(sheet.abilities).reduce((acc, v) => acc + v, 0);
  const powersTotal =
    sheet.identity.caminho === "feiticeiro"
      ? SPHERES.reduce((acc, s) => acc + (sheet.powers.spheres[s.id] || 0), 0)
      : sheet.identity.caminho === "aventureiro"
        ? sheet.powers.djinns.reduce((acc, d) => acc + d.dots, 0)
        : sheet.powers.marcial.dots;
  const bgTotal = sheet.backgrounds.reduce((acc, b) => acc + b.dots, 0);
  const magoiAvail = sheet.magoi.boxes
    .slice(0, sheet.magoi.max)
    .filter(Boolean).length;
  const tempWillpower = sheet.willpowerTemp
    .slice(0, sheet.willpowerPerm)
    .filter(Boolean).length;

  return { attrBonus, abilTotal, powersTotal, bgTotal, magoiAvail, tempWillpower };
}

export function getAttributeBonusGroup(caminho: MagiPath): AttributeGroupId {
  if (caminho === "marcial") return "fisicos";
  if (caminho === "feiticeiro") return "mentais";
  return "sociais";
}

export function getAttributeBudget(
  attributes: Record<string, number>,
  caminho: MagiPath
) {
  const bonusGroup = getAttributeBonusGroup(caminho);
  const groupObj = ATTRIBUTE_GROUPS.find((g) => g.id === bonusGroup);
  const bonusIds = new Set<string>(groupObj ? groupObj.items.map((i) => i.id) : []);

  let extraTotal = 0;
  let bonusGroupExtra = 0;
  for (const [id, val] of Object.entries(attributes)) {
    const spent = Math.max(0, (val || 1) - 1);
    extraTotal += spent;
    if (bonusIds.has(id)) {
      bonusGroupExtra += spent;
    }
  }

  const bonusUsed = Math.min(ATTR_BONUS_POOL, bonusGroupExtra);
  const freeUsed = extraTotal - bonusUsed;

  return {
    bonusGroup,
    bonusGroupLabel: groupObj?.label ?? "Físicos",
    freePool: ATTR_FREE_POOL,
    bonusPool: ATTR_BONUS_POOL,
    freeUsed,
    bonusUsed,
    freeRemaining: Math.max(0, ATTR_FREE_POOL - freeUsed),
    bonusRemaining: Math.max(0, ATTR_BONUS_POOL - bonusUsed),
    totalUsed: extraTotal,
    totalRemaining: Math.max(0, ATTR_FREE_POOL + ATTR_BONUS_POOL - extraTotal),
  };
}

export function canSetPlayerAttribute(
  attributes: Record<string, number>,
  caminho: MagiPath,
  attrId: string,
  nextVal: number,
  attrMax: number = ATTR_PLAYER_MAX
): boolean {
  const current = attributes[attrId] ?? 1;
  if (nextVal < 1 || nextVal > attrMax) return false;
  if (nextVal <= current) return true;
  const nextBudget = getAttributeBudget({ ...attributes, [attrId]: nextVal }, caminho);
  return nextBudget.freeUsed <= ATTR_FREE_POOL;
}

export function getAbilityBudget(abilities: Record<string, number>) {
  const used = Object.values(abilities).reduce((acc, v) => acc + Math.max(0, v || 0), 0);
  return {
    pool: ABIL_FREE_POOL,
    used,
    remaining: Math.max(0, ABIL_FREE_POOL - used),
  };
}

export function canSetPlayerAbility(
  abilities: Record<string, number>,
  abilityId: string,
  nextVal: number,
  abilMax: number = ABIL_PLAYER_MAX
): boolean {
  const current = abilities[abilityId] ?? 0;
  if (nextVal < 0 || nextVal > abilMax) return false;
  if (nextVal <= current) return true;
  const nextBudget = getAbilityBudget({ ...abilities, [abilityId]: nextVal });
  return nextBudget.used <= ABIL_FREE_POOL;
}
