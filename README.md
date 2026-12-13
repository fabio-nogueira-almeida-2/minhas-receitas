# Caderno de Receitas — Bebidas & Comidas (PWA)

Site responsivo (mobile-first + desktop) e instalável como aplicativo no celular (**PWA**) para consultar, preparar e descobrir receitas de bebidas e comidas, mantendo sua pasta **Receitas** do Apple Notes ([abrir pasta original](https://www.icloud.com/notes/0b0gbmq7WPiv1X6_Y3_APDFXA)) como fonte oficial.

## Funcionalidades

- **Mobile-first & PWA Offline:** Funciona super bem com uma mão só na cozinha ou no bar e pode ser adicionado à Tela de Início no iPhone (Safari → Compartilhar → *Adicionar à Tela de Início*) e Android.
- **Fotos de Referência + Ilustrações de Drinks:** Alterne livremente entre fotos editoriais e ilustrações vetoriais de coquetelaria geradas dinamicamente (taça Coupe, copo Rocks, taça Balão, caneca de cobre, Highball, Martini).
- **Modo Bar & Cozinha Interativo:** Checklist clicável de ingredientes, multiplicador automático de doses (`½x`, `1x`, `2x`, `3x`, `4x`), modo passo a passo, timers integrados e opção **Manter Tela Acesa**.
- **Tenho em Casa:** Selecione ingredientes disponíveis e veja na hora quais das suas receitas podem ser preparadas.
- **Descobrir Parecidas Fora da Lista (IA em Português):** Busca bebidas e comidas parecidas **excluindo automaticamente tudo o que já está na sua lista**, combinando motor inteligente PT-BR, TheCocktailDB e suporte opcional a **Google Gemini 2.5 Flash** em português.
- **Integração com Apple Notes:** Botão direto para sua pasta do iCloud, importador inteligente de notas coladas (detecta automaticamente Bebida vs. Comida, quantidades e copo), guia do **Atalho iOS/Mac (1 toque)** e exportação/publicação direta do `data/recipes.json` no GitHub Pages.

## Como publicar no GitHub Pages

Este projeto é 100% estático (zero passo de build necessário):

1. Suba esta pasta para o repositório `minhas-receitas` no seu GitHub.
2. No GitHub, acesse **Settings → Pages**.
3. Em **Build and deployment → Source**, selecione **Deploy from a branch**, escolha a branch `main` e a pasta `/ (root)` e clique em **Save**.
4. Em ~30 segundos seu site estará no ar em `https://fabio-nogueira-almeida-2.github.io/minhas-receitas/`.

## Como ativar a IA Generativa em Português (Gemini)

1. Abra o site e clique em **Pesquisar parecidas fora da lista**.
2. Toque no ícone de engrenagem no canto superior direito.
3. Cole sua chave gratuita do [Google AI Studio](https://aistudio.google.com/apikey). A chave fica salva **apenas no seu navegador (`localStorage`)** e nunca é enviada para o repositório público.
