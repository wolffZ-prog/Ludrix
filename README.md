<p align="center">
  <img src="docs/img/ludrix-256.png" width="128" alt="LudrixHub">
</p>

<h1 align="center">LudrixHub</h1>

<p align="center">
  Launcher de jogos portátil para Windows.<br>
  Biblioteca, emuladores e Store num lugar só — sem conta, sem instalador, sem nada rodando escondido.
</p>

<p align="center">
  <a href="https://github.com/wolffZ-prog/Ludrix/releases/latest"><img alt="Versão" src="https://img.shields.io/github/v/release/wolffZ-prog/Ludrix?label=vers%C3%A3o&color=5c6b82"></a>
  <a href="https://github.com/wolffZ-prog/Ludrix/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/wolffZ-prog/Ludrix/total?color=5c6b82"></a>
  <img alt="Windows 10/11" src="https://img.shields.io/badge/Windows-10%20%7C%2011%20x64-5c6b82">
  <img alt="Electron" src="https://img.shields.io/badge/Electron-44-5c6b82">
  <a href="LICENSE"><img alt="Licença" src="https://img.shields.io/github/license/wolffZ-prog/Ludrix?color=5c6b82"></a>
</p>

<p align="center">
  <a href="#download">Download</a> ·
  <a href="#o-que-o-ludrix-faz">O que faz</a> ·
  <a href="#aparência-e-estúdio">Aparência</a> ·
  <a href="#capturas">Capturas</a> ·
  <a href="#fontes-de-jogos">Fontes</a> ·
  <a href="#compilar">Compilar</a> ·
  <a href="docs/">Documentação</a> ·
  <a href="README.en.md">English</a>
</p>

<p align="center">
  <img src="docs/img/capturas/biblioteca.jpg" width="900" alt="Biblioteca do LudrixHub">
</p>

---

## Download

| Arquivo | Para quem |
|---|---|
| **`LudrixHub-Setup-<versão>-x64.exe`** | Instalador simples para Windows 64 bits: escolhe a pasta (padrão `C:\Users\<você>\Ludrix`), cria atalhos, sem pedir administrador. Jogos ficam dentro da pasta escolhida; ajustes, biblioteca e backups em `%APPDATA%\.ludrixdata`. |
| **`Ludrix-<versão>.zip`** | Portátil. Extrai em qualquer pasta e abre `Ludrix.exe`. Nada é instalado no sistema. Para pendrive/HD externo, crie um `portable.txt` vazio ao lado do exe e tudo fica dentro da pasta. |
| `ludrix-<versão>-patch.lxup` | Atualização. O Ludrix baixa e aplica sozinho em **Ajustes → Sistema → Checar atualizações**; também pode ser arrastado para a janela. |
| `ludrix-<versão>-full.lxup` | Atualização completa (programa + runtime). Só aparece quando o runtime muda. |
| `LudrixHub-<versão>-x86_64.AppImage` | Linux (experimental). Dados em `~/.local/share/Ludrix`. |

Última versão: **[Releases](https://github.com/wolffZ-prog/Ludrix/releases/latest)**. Histórico completo em [CHANGELOG.md](CHANGELOG.md). Só as duas releases mais recentes ficam publicadas; versões antigas são removidas.

Requisitos: Windows 10 ou 11, 64 bits. Sem conta, login, WebView2 ou instalação — o runtime vem dentro da pasta.

## O que o Ludrix faz

- **Uma biblioteca só.** Jogos de PC, ROMs e jogos rápidos (Flash/HTML5) aparecem juntos, em grade alfabética com divisórias por letra, capas, categorias e filtros combináveis. Abas no alto (Biblioteca, Store, Emuladores…), busca ao lado e cada capa com sistema, ano e última vez jogada. Um clique na capa abre o painel lateral com Jogar, tempo, pasta e gêneros; duplo clique abre os detalhes.
- **Store alimentada por fontes.** Nenhum catálogo vem embutido. A Store só mostra o que as listas `.json`, páginas, coleções do archive.org, repositórios do GitHub ou pastas locais adicionadas pelo usuário oferecem. Download direto, hospedeiros e torrent (sem DHT, UPnP ou NAT-PMP).
- **Emuladores prontos.** Sistemas e emuladores catalogados, instalados do site oficial com um clique e guardados dentro da pasta do Ludrix. As ROMs entram na Biblioteca com capa e são abertas pelo emulador escolhido para aquele sistema.
- **Sessão de jogo confiável.** "Jogando agora" aparece enquanto o jogo roda e some quando ele fecha. Serviços e ferramentas de outros programas na pasta do jogo não prendem a sessão.
- **Movimento com controle.** Telas, botões e cartões têm transições curtas. Em **Aparência › Efeitos** você escolhe Completas, Leves ou Desligadas; "Reduzir movimento" desliga tudo.
- **Perfis locais.** Cada pessoa com seu tema, aparência e preferências; a biblioteca, capas, saves e downloads são os mesmos para todos. Sem senha: ao abrir, o Ludrix pergunta quem vai jogar (opcional) e a troca fica no avatar da barra.
- **Barra de navegação a gosto.** No alto (padrão), lateral só ícones, lateral com nomes, embaixo, ou **solta**: separada do conteúdo, com cantos arredondados.
- **Ajustes em tela cheia.** Ao abrir Ajustes, o menu lateral recolhe e a página ocupa a moldura inteira. Seta no canto superior esquerdo (ou Esc) volta para a tela de onde você entrou.
- **Rápido em HDD.** A biblioteca abre de um cache frio enquanto o disco acorda; a verificação de integridade roda depois, sem segurar a tela. Um script opcional (`Ludrix-HDD.ps1`) ajusta o Windows para HDs mecânicos sem tocar nos dados.
- **Previsível.** Jogos, emuladores e downloads ficam na pasta do programa; ajustes, biblioteca, saves copiados, temas e backups ficam em `%APPDATA%\.ludrixdata` (ou em `data/` dentro da pasta, se existir um `portable.txt` — pendrive, HD externo). Nada no registro, nada roda depois de Sair. **Backup em um clique**: Ajustes › Sistema › Backup gera um zip com tudo que é seu e restaura de volta.
- **Em português do Brasil e inglês**, com tudo que é adicionado chegando nos dois idiomas ao mesmo tempo.

**Biblioteca, em detalhe**
- Importa de Playnite, Steam, Epic, GOG, Ubisoft Connect, EA app, Battle.net, Amazon Games, itch.io, Heroic, ES-DE, LaunchBox, Pegasus e atalhos do Windows. Nomes digitados pelo usuário nunca são alterados.
- Capas, arte de fundo, descrição, ano, desenvolvedora, screenshots e requisitos buscados automaticamente (Steam, GOG, Wikipedia, Wikidata — sem chave de API), com lista de candidatos para escolher o jogo certo. Tudo editável.
- Status (planejo, jogando, zerado, 100 %, em espera, abandonado), nota de 1 a 10, favoritos, etiquetas (`tag:` na busca), coleções e grupos. Busca com prefixos: `dev:`, `ano:`, `gen:`, `sis:`, `origem:`, `tag:`.
- Botão direito em qualquer jogo: jogar, abrir pasta, trocar capa, mods, saves, atalho na área de trabalho, verificar arquivos, mover pasta do jogo, Requisitos × PC.
- Duplicatas detectadas e nunca mostradas duas vezes. Backup automático de saves. Exportar/importar a biblioteca inteira em um arquivo; exportar para a Steam.
- Navegação por controle (modo sofá), dado para sortear um jogo, slideshow de capas, atalhos de teclado configuráveis, Discord Rich Presence opcional.

**Store por fontes**
- Fontes aceitas em **Store → Fontes**: lista `.json` (`ludrix-pack/1`), página de site, coleção ou item do archive.org, repositório do GitHub, pasta local, listas no formato Hydra.
- Downloads em etapas, pausa, agendamento, fila com histórico. Extrai `.zip`/`.7z`/`.rar`, roda instaladores, monta imagens de disco e pergunta antes de criar atalhos.

**Central**
- Dependências que quase todo jogo exige (Visual C++, DirectX, .NET, PhysX…): detecta o que falta e instala em lote. Minecraft: detecta o launcher oficial e as alternativas. Espaço em disco por pasta.

**Modo Console**
- Executável separado (`LudrixConsole.exe`) para TV e controle: capas grandes, navegação por analógico/D-pad, mesmas abas do launcher.

**Sistema**
- Bandeja do sistema, iniciar com o Windows (opcional), instância única por pasta, memória do tamanho e posição da janela, zip de diagnóstico.
- Atualizações assinadas (Ed25519). Pacote sem assinatura válida não é aplicado. Se uma atualização não abrir duas vezes seguidas, o Ludrix volta sozinho para a versão anterior.

## Aparência e Estúdio

Tudo que muda o visual fica no **Estúdio de Aparência** (Ajustes › Aparência › Abrir estúdio). Ele tem quatro seções, e nada é salvo até você confirmar em **Aplicar ao perfil** — exceto as cores de fundo, que salvam na hora.

- **Presets:** oito combinações prontas, cada uma com face, modo, vidro, movimento e leitura. A prévia mostra o resultado antes de aplicar.
- **Faces e fundo:** oito faces embutidas, todas sobre a mesma moldura do Ludrix (menu lateral, cabeçalho e cartões). Cada face tem paleta, fundo e peças próprias. Abaixo, as **cores de fundo**: degradês atrás da moldura, com opção de duas cores próprias.
- **Temas:** os temas instalados e importados (`.lxtheme`), com importação e **Apagar todos**.
- **Destaque:** cor da capa em foco, intensidade, contraste, arte no topo dos detalhes, alto contraste e reduzir movimento.

As oito faces embutidas:

| Face | Ideia |
|---|---|
| **Padrão** | Editorial: fundo iridescente desfocado, linhas finas e vidro. |
| **Grafite** | Cinza sólido, sem brilho. |
| **Azulejo** | Parede de azulejo português, com rosetas e rejunte. |
| **Carimbo Postal** | Papel de carta, cartões em forma de selo e carimbo no canto. |
| **Caderno de Campo** | Papel quadriculado, margem vermelha e cartões com fita adesiva. |
| **Fita Dupla** | Caixa de cassete, etiquetas de papel e parafusos nos cantos. |
| **Pixel Vitrine** | Tramas de pixel e cartões com cantos em degraus. |
| **Planetário** | Céu noturno, uma órbita fina atrás da tela e cartões que brilham. |

<p align="center">
  <img src="docs/img/capturas/faces-escuro.jpg" width="900" alt="As oito faces no escuro">
</p>

## Capturas

<p align="center">
  <img src="docs/img/capturas/estudio-presets.jpg" width="900" alt="Estúdio de Aparência, seção Presets">
</p>

<table>
  <tr>
    <td><img src="docs/img/capturas/estudio-faces-fundo.jpg" alt="Estúdio, faces e cores de fundo"><br><sub>Estúdio: faces e cores de fundo, salvas na hora</sub></td>
    <td><img src="docs/img/capturas/ajustes.jpg" alt="Ajustes em tela cheia"><br><sub>Ajustes em tela cheia, com a seta para voltar no canto</sub></td>
  </tr>
  <tr>
    <td><img src="docs/img/capturas/faces-claro.jpg" alt="As oito faces no claro"><br><sub>As oito faces no claro</sub></td>
    <td><img src="docs/img/capturas/biblioteca.jpg" alt="Biblioteca"><br><sub>Biblioteca, com capas e filtros em uma linha</sub></td>
  </tr>
</table>

## Fontes de jogos

A Store só mostra o que as fontes trazem. Tipos aceitos em **Store → Fontes**:

| Tipo | Exemplo |
|---|---|
| Lista `.json` (`ludrix-pack/1`) | arquivo local ou link; formato em [docs/FONTES.md](docs/FONTES.md) |
| Página de site | o Ludrix lê a página e lista os jogos que encontrar |
| Coleção ou item do archive.org | link da coleção |
| Repositório do GitHub | releases com build Windows |
| Pasta local | jogos que já existem em outro disco |
| Listas no formato Hydra | compatível |

Pacotes prontos acompanham as releases: `Colecoes.zip` com **PC Collections**, **ROMs Collection** e **Recomps** (recompilações/ports com build Windows, baseado no [Recompendium](https://github.com/Nio03/unricopie)).

## Temas importados

Além das oito faces, o Ludrix aceita temas de terceiros em dois formatos:

- **Pacote de cara** (`.lxtheme` com `theme.json` + `face.css` + `dark.css` + `light.css` + `preview.png`): um front end completo, com a própria disposição, escuro e claro.
- **Tema de cores** (`theme.json` com `vars`, destaque, layout da barra, ícones e, se quiser, `extra.css`, papéis de parede e fontes): o formato clássico, por cima da Padrão. Formato completo em [docs/TEMAS.md](docs/TEMAS.md).

Importa-se em **Estúdio de Aparência › Temas** (ou soltando o arquivo na janela).

## Compilar

```bat
git clone https://github.com/wolffZ-prog/Ludrix.git
cd Ludrix
build.bat                     :: instala o Node se faltar, baixa as dependências e gera release\<versão>\Ludrix\
node tools\build.js all       :: pasta + zip + patch + full + src + feed (assinados, se a chave existir)
```

Precisa de Windows e Node.js 20+ (`build.bat` instala pelo winget se não tiver). `node tools\check.js` roda tsc, confere sintaxe do renderer, JSONs, tradução, rotas e chaves de configuração — é o portão antes de qualquer release. `npm run test:unit` roda os testes (RetroArch, operações e sessões de jogo). Detalhes em [docs/COMPILAR.md](docs/COMPILAR.md).

Estrutura:

```
src/main/        processo principal (TypeScript): servidor local, biblioteca, Store, emuladores, atualizador, bandeja
src/main/assets/ catálogos (emuladores, dependências, categorias), ícones, executáveis nativos
src/renderer/    interface (HTML/CSS/JS), aparências (themes/), modo console, traduções
tools/build.js   build, empacotamento, assinatura, feed de atualização, publicação
tools/check.js   verificações de integridade do código
tools/test/      testes unitários
tools/native/    Ludrix.exe, LudrixConsole.exe e ludrix-gamepad.exe (C, mingw)
docs/            documentação e imagens
```

## Atualizações

O Ludrix consulta este repositório (`releases/latest/download/ludrix-updates.json`). Quando sai versão nova, avisa; aceita-se, ele baixa, confere a assinatura, aplica e reabre. Correções rápidas (`-hfN`) chegam pelo mesmo caminho e trocam só os arquivos alterados. Também é possível apontar um endereço `https` próprio ou aplicar um `.lxup` manualmente. Mais em [docs/ATUALIZACOES.md](docs/ATUALIZACOES.md).

## Segurança

- Servidor local só em `127.0.0.1`, porta estável por pasta, token por sessão, checagem de origem, lista de caminhos permitidos e CSP; renderer em sandbox.
- Pacotes de atualização assinados com Ed25519; a chave privada nunca está no código.
- Torrent sem DHT, UPnP, NAT-PMP ou descoberta local.
- Sem telemetria, sem conta, sem anúncios, sem plugins, sem IA.

Achou um problema? Veja [SECURITY.md](SECURITY.md).

## Contribuir

Issues e pull requests são bem-vindos — leia [CONTRIBUTING.md](CONTRIBUTING.md) antes. Regras curtas: código sem comentários nem docstrings, interface direta e sem narração, tudo em pt-BR e inglês ao mesmo tempo, nada roda em segundo plano sem o usuário ligar.

## Créditos

**WOLFFZ — criador e idealizador do projeto.**

Bibliotecas: [Electron](https://www.electronjs.org/), [TypeScript](https://www.typescriptlang.org/), [webtorrent](https://webtorrent.io/), [adm-zip](https://github.com/cthackers/adm-zip), [electron-log](https://github.com/megahertz/electron-log). Ícones baseados em [Tabler Icons](https://tabler.io/icons). Fonte [Rubik](https://fonts.google.com/specimen/Rubik).

Licença [MIT](LICENSE). Os jogos, capas e marcas pertencem aos seus donos; o Ludrix não distribui jogos.
