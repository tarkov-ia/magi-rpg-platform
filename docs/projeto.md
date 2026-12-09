# Magi RPG — Plataforma de Administração e Fichas

## 1. Identificação e estado
- **Projeto:** Magi RPG — Plataforma de Fichas (`magi-rpg-platform`)
- **Raiz:** `C:\Users\admin\.gemini\antigravity\scratch\magi-rpg-platform`
- **Revisão / Data:** `v1.0` — `2026-12-07`
- **Etapa atual:** Bushido 2 → Bushido 3 (Construção da V1 local utilizável)
- **Modo e autorização:** Fluxo completo até **V1 local utilizável** (`localhost`), sem publicação externa, sem serviços pagos e **sem qualquer registro no Obsidian/grafo** (restrição explícita do usuário).
- **Resumo para retomada:** Plataforma web responsiva em tons de azul para gerenciar fichas de *Magi: The Labyrinth of Magic* (era do Sinbad jovem) no sistema Storyteller adaptado, com painel do Mestre (ADM) e painel individual do Jogador em tempo real.

## 2. Objetivo e entrega
- **Problema:** O Mestre precisa controlar e acompanhar todas as fichas dos jogadores durante a campanha em tempo real, e cada jogador precisa criar sua conta rapidamente, preencher sua ficha no celular/tablet/PC e consultá-la na mesa sem risco de vazar senhas reais.
- **Beneficiário:** O Mestre (ADM) e os jogadores da campanha de *Magi*.
- **Alvo da entrega:** Aplicação web moderna em Next.js + Tailwind CSS + Framer Motion executável localmente (`npm.cmd run dev` / `npm.cmd start`) em desktop, tablet e mobile, pronta para conectar ao **Firebase** (Auth + Firestore Realtime) via `.env.local` e já funcional localmente com persistência em arquivo (`data/db.json`) + SSE em tempo real + cookies HTTP persistentes.

## 3. Escopo da V1
### Essencial (incluído na V1)
- **Cadastro e Login simplificados:** e-mail + senha sem confirmação por e-mail; aviso em destaque orientando o jogador a usar **e-mail sem importância e senha fictícia**; sessão salva em **cookie** persistente.
- **Pop-up pós-cadastro (Backup no Discord):** exibe login e senha criados com **um botão "Copiar login e senha"**, confirmação visual **"Copiado!"**, e instrução pedindo para colar a mensagem no **PV do Mestre no Discord** (`https://discord.com/channels/@me/640335968502546439`, sem botão extra de redirecionamento além da instrução/cópia).
- **Ficha completa de Magi (criação e edição):** todas as regras fechadas com o usuário:
  - Cabeçalho: `Jogador`, `Personagem`, `Nação` (seletor alfabético com 21 nações/localidades sem *Alma Torran* + digitação livre), `Personalidade`, `Objetivo`, `Caminho` (`Feiticeiro`, `Aventureiro`, `Marcial`) e `Subcaminho` (menu dinâmico por caminho, incluindo *Espadachim/Feiticeiro de Heliohapt* + digitação livre).
  - `Atributos` (9, 1–5, bônus `+N`) e `Habilidades` (33: 11 Talentos, 11 Perícias, 11 Conhecimentos com tooltip interativo em hover no desktop e toque/clique no mobile).
  - `Vantagens — Poderes do Caminho`:
    - *Feiticeiro:* 8 Esferas principais + `Borg` (`Barreira`) centralizado na base; Magias Aberrantes exigem ao menos `3` pontos nas 8 principais.
    - *Aventureiro:* 4 slots de Djinns; tag única acima das bolinhas (`Despertar`, `Arma`, `Meio-Corpo`, `Completo`, `Magia Extrema`, oculta no `0`).
    - *Marcial:* `Técnica` 1–6, Nv. 6 travado por `Graça de um Magi`, linhas de texto desbloqueadas somente até o nível marcado nas bolinhas.
  - `Antecedentes`: 6 linhas vazias com seta (`▾`) para escolher entre as 8 opções (`Riqueza`, `Aliados`, `Domínios`, `Ferramentas Mágicas`, `Tripulação / Seguidores`, `Mestre`, `Fama`, `Relíquia`) ou digitar livremente, mais botão `+` para novas linhas.
  - `Barras de Controle` (sem Experiência e sem Virtudes): `Rukh` (`0–10` Depravação↔Pureza, padrão 5), `Determinação` (`10` permanentes padrão 5 + `10` caixas temporárias), `Magoi` (`32` caixas 4×8 com padrões 8/5/2, ajuste de Máx `1–32` e `Magoi / Turno`) e `Vitalidade` (`Físico` `/` = 1, `Mágico` `X` = 2 físicos, `Curar` limpa a caixa atual e regride à anterior, `Zerar` limpa tudo, mais 7 níveis e caixa de estado).
- **Celebração do Sinbad (HQ) e Consulta Completa:** ao clicar em **Concluir Ficha**, exibe pop-up animado com espaço PNG do **Sinbad** e balão de HQ parabenizando o jogador, com botão que leva diretamente para a aba **Consultar Ficha**.
- **Painel ADM (Mestre):** listagem de todos os personagens com busca/filtros, cards de status (Vitalidade, Magoi, Rukh, Determinação), edição completa em tempo real e ações rápidas de mesa sincronizadas ao vivo com a tela do jogador.
- **Identidade visual azul + animações:** paleta em degradês de azul escuro a azul claro, destaques dourados de *Magi*, responsiva para celular/tablet/monitor e animações suaves com Framer Motion.

### Condicional
- **Firebase remoto (Auth + Firestore Realtime):** arquitetura, cliente (`src/lib/firebase-client.ts`) e `firestore.rules` entregues prontos; ativação automática quando o usuário preencher `.env.local` com as credenciais do seu projeto Firebase.
- **Artes PNG (Logo, Dungeon e personagens Sinbad, Alibaba, Aladdin, Morgiana):** slots de imagem preparados em `public/assets/` com fallback SVG elegante; geração de imagens ocorrerá **uma por vez** somente após aprovação explícita do usuário.

### Excluído da V1
- Publicação em produção / hospedagem externa paga.
- Verificação de e-mail por link/código.
- Sistema de Experiência e Virtudes.

## 4. Atores e fronteiras
- **Jogador (`role: "player"`):**
  - Cria conta sem confirmação (cookie persistente).
  - Lê e edita **somente a própria ficha** (`ownerId === session.userId`).
  - Recebe `403 Forbidden` ao tentar listar todas as fichas (`GET /api/sheets`) ou acessar/alterar a ficha de outro jogador (`GET/PATCH /api/sheets/[otherId]`).
  - Recebe atualizações em tempo real apenas da própria ficha via SSE (`/api/sheets/stream`) ou Firestore `onSnapshot`.
- **Mestre / ADM (`role: "admin"`):**
  - Acessa todas as fichas (`GET /api/sheets`), filtra por caminho/nação/nome, visualiza status e edita qualquer ficha (`PATCH /api/sheets/[ownerId]`), refletindo imediatamente para o jogador conectado.

## 5. Fluxos e domínio
1. **Fluxo de Cadastro + Backup:** Jogador lê o aviso de dados fictícios → cria conta com e-mail/senha → recebe cookie de sessão persistente → vê pop-up com botão único **Copiar** → ao clicar, exibe confirmação **"Copiado!"** e pede para colar no PV do Discord do Mestre → segue para criação da ficha.
2. **Fluxo da Ficha e Celebração:** Jogador preenche sua ficha (salvamento automático sincronizado) → clica em **Concluir Ficha** → abre modal com PNG do Sinbad em balão HQ → clica em **Consultar Ficha Completa** → navega para a aba de consulta (com resumo visual + controles rápidos de sessão).
3. **Fluxo ADM em Tempo Real:** Mestre entra como ADM → vê todos os jogadores em cards → abre um jogador → altera Vitalidade, Magoi, Rukh ou libera `Graça de um Magi` → alteração persiste no servidor e atualiza automaticamente a tela do jogador aberto.

## 6. Aceitação e incrementos
- **Inc 1 — Base, Regras e Persistência + Auth/RBAC:**
  - Cadastro sem confirmação retorna `201` + `Set-Cookie` persistente; reload autentica via `/api/auth/me`.
  - Jogador A não acessa `GET /api/sheets` (`403`) nem `GET/PATCH /api/sheets/[playerB]` (`403`).
  - ADM acessa `GET /api/sheets`, edita ficha do Jogador A e Jogador A lê os novos dados.
- **Inc 2 — Ficha Completa, Consulta, ADM e Fluxos UX:**
  - Regras de domínio (21 nações sem Alma Torran, Heliohapt no Marcial/Feiticeiro, 33 tooltips, Aberrantes ≥ 3, Borg centralizado, 4 Djinns com tag dinâmica, Marcial travado por nível, Antecedentes 6 linhas vazias com seta, Magoi 32 caixas 4×8, Vitalidade `Físico / Mágico / Curar / Zerar`).
  - Pop-up pós-cadastro com botão Copiar + confirmação **"Copiado!"** e modal Sinbad HQ redirecionando à aba **Consultar**.
  - Build Next.js (`next build`), typecheck (`tsc --noEmit`) e verificação HTTP end-to-end em execução real.

## 7. Decisões e pendências
- **Decisões tomadas:**
  - *Firebase* escolhido pelo usuário para nuvem por não pausar projetos gratuitos inativos.
  - *Modo local híbrido (JSON atomic store + SSE + cookies HttpOnly)* incluído para que a V1 local funcione imediatamente com segurança e tempo real mesmo antes de configurar o `.env.local` do Firebase.
- **Pendências externas (não bloqueiam a V1 local):**
  - Preencher `.env.local` com as chaves do projeto Firebase do usuário para ativar o modo nuvem.
  - Gerar a **Logo de Magi** e artes temáticas (uma imagem por vez mediante aprovação do usuário) ou colocar os PNGs oficiais em `public/assets/`.

## 8. Construção e evidências
- **Arquitetura entregue:** Next.js 15 (App Router + TypeScript) + Tailwind CSS (degradês azul escuro a azul claro) + Framer Motion (`MotionConfig reducedMotion="user"`).
  - **Camada de domínio:** [src/lib/magi-data.ts](file:///C:/Users/admin/.gemini/antigravity/scratch/magi-rpg-platform/src/lib/magi-data.ts) (constantes, regras de Vitalidade, Rukh, Magoi 32 caixas, Marcial 1–6, Djinns, Aberrantes ≥ 3, 21 nações sem Alma Torran, Heliohapt).
  - **Persistência e Tempo Real:**
    - *Modo Local (ativo por padrão):* [src/lib/local-store.ts](file:///C:/Users/admin/.gemini/antigravity/scratch/magi-rpg-platform/src/lib/local-store.ts) (`data/db.json` com escrita atômica, `scrypt` + HMAC cookie `HttpOnly`, SSE via `/api/sheets/stream` com isolamento por papel).
    - *Modo Firebase (pronto para ativar):* [src/lib/firebase-client.ts](file:///C:/Users/admin/.gemini/antigravity/scratch/magi-rpg-platform/src/lib/firebase-client.ts) + [firestore.rules](file:///C:/Users/admin/.gemini/antigravity/scratch/magi-rpg-platform/firestore.rules).
  - **Interface:** [AuthView.tsx](file:///C:/Users/admin/.gemini/antigravity/scratch/magi-rpg-platform/src/components/AuthView.tsx) (aviso de dados fictícios + modal com botão único de copiar e instrução para PV do Discord), [SheetEditor.tsx](file:///C:/Users/admin/.gemini/antigravity/scratch/magi-rpg-platform/src/components/SheetEditor.tsx), [SinbadCelebrationModal.tsx](file:///C:/Users/admin/.gemini/antigravity/scratch/magi-rpg-platform/src/components/SinbadCelebrationModal.tsx), [SheetConsultView.tsx](file:///C:/Users/admin/.gemini/antigravity/scratch/magi-rpg-platform/src/components/SheetConsultView.tsx) e [AdminDashboard.tsx](file:///C:/Users/admin/.gemini/antigravity/scratch/magi-rpg-platform/src/components/AdminDashboard.tsx).
- **Critérios verificados:**
  - `npm.cmd run typecheck` (`tsc --noEmit`): **verificado** (`exit 0`, sem erros de tipo).
  - `npm.cmd run build` (`next build`): **verificado** (`exit 0`, 9 rotas compiladas com validação de lint e tipos).
  - `node scripts/verify-v1.mjs` (servidor `next start -p 3199` em execução real): **verificado** (`V1_FULL_HTTP_VERIFICATION_PASSED=true`, cobrindo cadastro sem confirmação com `Set-Cookie` persistente `HttpOnly`, reload autenticado em `/api/auth/me`, isolamento cruzado `403` em `/api/sheets` e `/api/sheets/[otherId]`, salvamento de ficha e push SSE em tempo real do ADM para o jogador conectado).
- **Limitações / Pendentes externos:**
  - *Firebase remoto:* código e regras prontos (`pendente` apenas preencher `.env.local` com as chaves do seu projeto Firebase para sair do modo local).
  - *Inspeção visual em navegador real (desktop/tablet/mobile):* layout responsivo construído com breakpoints Tailwind e compilado, porém ainda **não inspecionado visualmente em navegador**.
  - *Artes PNG:* slots prontos com fallback SVG em `public/assets/`; geração de imagens aguarda sua aprovação explícita (uma imagem por vez).
