# Magi RPG — Plataforma de Administração e Fichas

Plataforma responsiva em tons de azul (desktop, tablet e mobile) para gerenciar fichas do RPG de **Magi: The Labyrinth of Magic** no sistema Storyteller adaptado, com **Painel do ADM (Mestre)** e **Painel Individual do Jogador** em tempo real.

## Como executar localmente

1. Instale as dependências (caso ainda não tenha rodado):
   ```powershell
   npm.cmd install
   ```
2. Inicie o servidor local:
   ```powershell
   npm.cmd run dev
   ```
3. Acesse `http://localhost:3000`.

### Acesso ADM no modo local
- **E-mail:** `mestre@magi.local`
- **Senha:** `mestre-magi`
*(Configurável por `ADMIN_EMAIL` e `ADMIN_PASSWORD` no `.env.local`.)*

## Conectar ao Firebase (nuvem sem pausa gratuita)
1. Copie `.env.example` para `.env.local` e preencha as variáveis `NEXT_PUBLIC_FIREBASE_*` do seu projeto Firebase.
2. No Console do Firebase, ative **Authentication (E-mail/Senha)** (sem exigir verificação por e-mail) e **Cloud Firestore**.
3. Publique as regras de segurança de `firestore.rules`.
4. Para promover sua conta ao papel de ADM no Firestore, crie/altere o campo `role: "admin"` no documento `users/{seu_uid}`.

## Artes PNG temáticas
Adicione seus arquivos PNG em `public/assets/` para que substituam automaticamente os emblemas padrão:
- `public/assets/logo-magi.png`
- `public/assets/dungeon-bg.png`
- `public/assets/characters/sinbad.png` (usado também no pop-up HQ ao concluir a ficha)
- `public/assets/characters/alibaba.png`
- `public/assets/characters/aladdin.png`
- `public/assets/characters/morgiana.png`
