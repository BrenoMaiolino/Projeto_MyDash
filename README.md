# MyDash

Extensão do Chrome que substitui a nova aba por um dashboard personalizável para videomaker.

## Instalar
1. `chrome://extensions` → ativar **Modo do desenvolvedor**
2. **Carregar sem compactação** → escolher esta pasta
3. Ao atualizar o código, clicar em ↻ no card da extensão

## Estrutura
- `manifest.json` — permissões e nome
- `newtab.html` / `style.css` — página e estilos
- `js/core.js` — utilidades, armazenamento (`chrome.storage.local`), registro de widgets (`T(...)`)
- `js/widgets-dia.js` — saudação, relógio, clima, busca, jornada (anel), tempo restante, arco do sol, bateria, prazo, frase, pomodoro, calendário
- `js/widgets-trabalho.js` — tarefas, notas, atalhos (manuais + automáticos), referências de vídeo, favoritos do Chrome, kanban
- `js/widgets-noticias.js` — notícias RSS do Brasil com foto de capa
- `js/widgets-claude.js` — chat com o Claude (chave da API guardada só localmente)
- `js/paginas.js` — abas de páginas no topo (arrastar, renomear, fechar), modelos prontos e troca de página
- `js/lousa.js` — página Brainstorm: fundo pontilhado, caneta, marca-texto, borracha, texto e post-its
- `js/layout.js` — montar, arrastar com ímã e redimensionar widgets
- `js/fundo.js` — fotos de fundo (Wikimedia, Unsplash, uploads, favoritas) e filtros
- `js/painel.js` — barra lateral de personalização, tema e backup
- `js/bomdia.js` — popup diário de bom dia (projetos, consumo, tarefas, notícias; sem IA por padrão)
- `js/main.js` — inicialização

## Criar um widget novo
Em qualquer `js/widgets-*.js`: `T('meu-tipo', 'Nome', { box:{x,y,w}, opts:{...}, fields:[...], render(body, w){...} })`.
O resto (arrastar, opções, cores, salvamento) vem pronto.

- Notas livres: botão ＋📝 no topo; cada nota é um widget que se empilha, com cores em destaque.

- `js/clima-fundo.js` — wallpaper vivo: chuva com gotas, tempestade com raios, sol forte e neve, seguindo o clima real (Fundo → Wallpaper vivo).

- Widget **Trânsito até em casa**: mapa do Google + tempo de carro/ônibus (sem chave: carro estimado via OSRM; com chave da Routes API: trânsito ao vivo e ônibus).

- `js/temas.js` — temas de Natal/Páscoa (neve com cartões reagindo, Papai Noel, presentes, pisca-pisca / coelho e ovos) e aviso de feriados.
- `js/relogios.js` — relógios (digital, empilhado, por extenso, 6 analógicos, lunar) e complicações redondas estilo Apple Watch (temperatura, tempo, jornada, tarefas, bateria, anéis, data, lua, sol).
- Fontes: cada widget tem seletor de fonte (23 opções + nome livre) e espessura; o tema define a fonte geral.
- Complicações novas: chance de chuva, vento, UV, qualidade do ar, horário de trabalho, horas trabalhadas. Cartão do sol (suntile) estilo Apple com fundo que muda durante o dia.

## Privacidade, Brave e desempenho (v4.1)
- Funciona em Chrome e Brave (Chromium, Manifest V3). No Brave: `brave://extensions` → modo desenvolvedor → Carregar sem compactação.
- Sem servidor próprio, sem analytics, sem conta, sem sincronização (só `chrome.storage.local`).
- Permissões de rede só para as APIs usadas (clima, trânsito, notícias, Claude, fotos). Outras fontes de notícias: Geral → Privacidade → "Liberar fontes".
- CSP: só scripts da própria extensão; sem eval; sem código remoto.
- Toda requisição: só https, sem cookies, sem referer. "Modo offline" bloqueia tudo.
- Ícones de atalhos vêm do próprio navegador (não vão ao Google).
- Geral → Desempenho: PC fraco / médio / normal.

### AccuWeather (opcional)
`js/accuweather.js`: com a chave do usuário (Geral → Fonte do clima) usa AccuWeather no widget de clima e no efeito de fundo, com cache de 40 min (plano grátis ≈ 50 chamadas/dia) e volta ao Open-Meteo se falhar. O acesso a `dataservice.accuweather.com` é pedido ao navegador no botão "Autorizar e testar" (permissão opcional).
