<p align="center">
  <img src="docs/img/ludrix-256.png" width="128" alt="Ludrix">
</p>

<h1 align="center">Ludrix</h1>

<p align="center">
  <b>Sua biblioteca de jogos, numa tela só.</b><br>
  Jogos de PC, emuladores e jogos rápidos juntos. Portátil, sem conta, sem nada rodando escondido.
</p>

<p align="center">
  <a href="https://github.com/wolffZ-prog/Ludrix/releases/latest"><img alt="Versão" src="https://img.shields.io/github/v/release/wolffZ-prog/Ludrix?label=vers%C3%A3o&color=7c4dff"></a>
  <a href="https://github.com/wolffZ-prog/Ludrix/releases"><img alt="Downloads" src="https://img.shields.io/github/downloads/wolffZ-prog/Ludrix/total?color=7c4dff"></a>
  <img alt="Windows 10/11 x64" src="https://img.shields.io/badge/Windows-10%20%7C%2011%20x64-7c4dff">
  <img alt="Electron" src="https://img.shields.io/badge/Electron-44-7c4dff">
  <a href="LICENSE"><img alt="Licença" src="https://img.shields.io/github/license/wolffZ-prog/Ludrix?color=7c4dff"></a>
</p>

<p align="center">
  <a href="#download">Download</a> ·
  <a href="#o-que-tem">O que tem</a> ·
  <a href="#aparência">Aparência</a> ·
  <a href="#fontes-de-jogos">Fontes</a> ·
  <a href="#modo-console">Modo Console</a> ·
  <a href="#compilar">Compilar</a> ·
  <a href="docs/">Documentação</a> ·
  <a href="README.en.md">English</a>
</p>

<p align="center">
  <img src="docs/img/capturas/biblioteca.png" width="960" alt="Biblioteca do Ludrix">
</p>

---

## Download

| Arquivo | Para quem |
|---|---|
| **`LudrixHub-Setup-<versão>-x64.exe`** | Instalador para Windows 64 bits. Escolhe a pasta (padrão `C:\Users\<você>\Ludrix`), cria atalhos e não pede administrador. Os jogos ficam na pasta escolhida; ajustes, biblioteca e backups ficam em `%APPDATA%\.ludrixdata`. |
| **`Ludrix-<versão>.zip`** | Portátil. Extraia em qualquer pasta e abra `Ludrix.exe`. Nada é instalado no sistema. Para pendrive ou HD externo, crie um `portable.txt` vazio ao lado do exe e tudo fica dentro da pasta. |
| `ludrix-<versão>-patch.lxup` | Atualização. O Ludrix baixa e aplica sozinho em **Ajustes → Sistema → Checar atualizações**, ou você pode arrastar o arquivo para a janela. |
| `ludrix-<versão>-full.lxup` | Atualização completa (programa e runtime). Aparece só quando o runtime muda. |
| `LudrixHub-<versão>-x86_64.AppImage` | Linux (experimental). Dados em `~/.local/share/Ludrix`. |

Última versão: **[Releases](https://github.com/wolffZ-prog/Ludrix/releases/latest)**. Histórico completo em [CHANGELOG.md](CHANGELOG.md). Só as duas releases mais recentes ficam publicadas; as antigas são removidas.

**Requisitos:** Windows 10 ou 11, 64 bits. Sem conta, sem login, sem WebView2 e sem instalação extra: o runtime vem dentro da pasta.

## O que tem

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>Uma biblioteca só</h3>
      Jogos de PC, ROMs e jogos rápidos (Flash e HTML5) juntos, numa grade com capas, categorias e filtros. Busca por sistema, ano e última vez jogada.
    </td>
    <td width="50%" valign="top">
      <h3>Store por fontes</h3>
      Nenhum catálogo vem embutido. A Store mostra o que as suas listas <code>.json</code>, páginas, coleções do archive.org, repositórios do GitHub ou pastas locais oferecem.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Emuladores prontos</h3>
      Sistemas e emuladores instalados do site oficial com um clique, guardados dentro da pasta do Ludrix. As ROMs entram na biblioteca com capa.
    </td>
    <td width="50%" valign="top">
      <h3>Metadados automáticos</h3>
      Capas, arte de fundo, descrição, ano, desenvolvedora e requisitos, com lista de candidatos para escolher o jogo certo. Tudo editável.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Modo Console</h3>
      Navegação por controle, capas grandes e um executável separado, <code>LudrixConsole.exe</code>, para TV.
    </td>
    <td width="50%" valign="top">
      <h3>Aparência sua</h3>
      Oito faces, presets, temas <code>.lxtheme</code> e um Estúdio de Aparência em que cada controle diz o que muda.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>Previsível</h3>
      Jogos e emuladores ficam na pasta do programa. Ajustes, biblioteca, saves e backups ficam em <code>%APPDATA%\.ludrixdata</code>, ou dentro da pasta com <code>portable.txt</code>. Nada no registro.
    </td>
    <td width="50%" valign="top">
      <h3>Rápido em HDD</h3>
      A biblioteca abre de um cache frio enquanto o disco acorda. A verificação de integridade roda depois, sem segurar a tela. Dados só são regravados quando mudam.
    </td>
  </tr>
</table>

<details>
<summary><b>Lista completa</b></summary>

- **Biblioteca:** importa de Playnite, Steam, Epic, GOG, Ubisoft Connect, EA app, Battle.net, Amazon Games, itch.io, Heroic, ES-DE, LaunchBox, Pegasus e atalhos do Windows. Nomes digitados por você nunca são alterados.
- **Metadados:** capas, arte de fundo, descrição, ano, desenvolvedora, screenshots e requisitos buscados automaticamente (Steam, GOG, Wikipedia, Wikidata, sem chave de API). Tudo editável.
- **Organização:** status (planejo, jogando, zerado, 100 %, em espera, abandonado), nota de 1 a 10, favoritos, etiquetas, coleções e grupos. Busca com prefixos `dev:`, `ano:`, `gen:`, `sis:`, `origem:` e `tag:`.
- **Botão direito num jogo:** jogar, abrir pasta, trocar capa, mods, saves, atalho na área de trabalho, verificar arquivos, mover a pasta do jogo e Requisitos × PC.
- **Dados:** duplicatas detectadas e nunca mostradas duas vezes. Backup automático de saves. Exporta e importa a biblioteca inteira em um arquivo, e exporta para a Steam.
- **Dependências:** detecta o que falta (Visual C++, DirectX, .NET, PhysX e outros) e instala em lote. Minecraft: detecta o launcher oficial e as alternativas.
- **Sessão de jogo:** "Jogando agora" aparece enquanto o jogo roda e some quando ele fecha. Serviços de outros programas na pasta do jogo não prendem a sessão.
- **Movimento:** telas, botões e cartões têm transições curtas. "Reduzir movimento" desliga tudo.
- **Perfis locais:** cada pessoa com seu tema, aparência e preferências. Sem senha. Biblioteca, capas, saves e downloads são os mesmos para todos.
- **Barra de navegação:** no alto (padrão), lateral só com ícones, lateral com nomes, embaixo, ou solta, separada do conteúdo.
- **Ajustes em tela cheia:** ao abrir Ajustes, o menu recolhe e a página ocupa a moldura inteira. A seta no canto (ou Esc) volta para a tela de origem.
- **Sistema:** bandeja, iniciar com o Windows (opcional), instância única por pasta, memória do tamanho e da posição da janela, zip de diagnóstico.
- **Atualizações assinadas (Ed25519):** pacote sem assinatura válida não é aplicado. Se uma atualização não abrir duas vezes seguidas, o Ludrix volta sozinho para a versão anterior.
- **Português do Brasil e inglês**, com tudo que é adicionado chegando nos dois idiomas ao mesmo tempo.

</details>

## Aparência

Tudo que muda o visual fica no **Estúdio de Aparência** (Ajustes › Aparência › Abrir estúdio). Ele tem cinco abas. O modo (Sistema, Escuro ou Claro) fica sempre no topo. Nada é salvo até você confirmar em **Aplicar ao perfil**; as cores de fundo são a exceção e salvam na hora. Cada controle mostra o que muda.

<table>
  <tr>
    <td width="50%"><img src="docs/img/capturas/estudio-presets.png" alt="Estúdio, Presets"><br><sub><b>Presets.</b> Ponto de partida. Cada cartão diz o que muda: base, modo, animações, cor da capa, vidro e leitura.</sub></td>
    <td width="50%"><img src="docs/img/capturas/estudio-faces.png" alt="Estúdio, Base"><br><sub><b>Base.</b> Uma face embutida ou um tema importado por vez. Trocar de base mantém o modo e a cor de destaque.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/img/capturas/estudio-accent.png" alt="Estúdio, Cores"><br><sub><b>Cores.</b> Cor de destaque (automática, do Windows ou sua), cor da capa do jogo em foco e as cores de fundo atrás da moldura.</sub></td>
    <td width="50%"><img src="docs/img/capturas/estudio-effects.png" alt="Estúdio, Efeitos"><br><sub><b>Efeitos.</b> Animações (Completas, Leves ou Desligadas), reduzir movimento, arte no topo dos detalhes e alto contraste.</sub></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/img/capturas/estudio-themes.png" alt="Estúdio, Temas"><br><sub><b>Temas.</b> Importe <code>.lxtheme</code>, salve a aparência atual como tema, edite nome, autor e modo, exporte, apague um ou apague todos.</sub></td>
  </tr>
</table>

As oito faces embutidas ficam sobre a mesma moldura do Ludrix (menu, cabeçalho e cartões). Cada face tem paleta, fundo e peças próprias.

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

Pacotes prontos acompanham as releases: `Colecoes.zip` com **PC Collections**, **ROMs Collection** e **Recomps** (recompilações e ports com build Windows, baseado no [Recompendium](https://github.com/Nio03/unricopie)).

## Temas importados

Além das oito faces, o Ludrix aceita temas de terceiros em dois formatos:

- **Pacote de cara** (`.lxtheme` com `theme.json`, `face.css`, `dark.css`, `light.css` e `preview.png`): um front-end completo, com a própria disposição, escuro e claro.
- **Tema de cores** (`theme.json` com `vars`, destaque, layout da barra, ícones e, se quiser, `extra.css`, papéis de parede e fontes): o formato clássico, por cima da Padrão. Formato completo em [docs/TEMAS.md](docs/TEMAS.md).

Importe em **Estúdio de Aparência › Temas**, ou solte o arquivo na janela.

## Modo Console

`LudrixConsole.exe` é o modo para TV e controle: capas grandes, navegação por analógico e D-pad, e as mesmas abas do launcher. Ele só consulta o controle com a janela em foco. Usa o ícone branco, para diferenciar do launcher.

## Compilar

```bat
git clone https://github.com/wolffZ-prog/Ludrix.git
cd Ludrix
build.bat                     :: instala o Node se faltar, baixa as dependências e gera release\<versão>\Ludrix\
node tools\build.js all       :: pasta + zip + patch + full + src + feed (assinados, se a chave existir)
```

Precisa de Windows e Node.js 20 ou mais novo (`build.bat` instala pelo winget se não tiver). `node tools\check.js` roda tsc, confere sintaxe do renderer, JSONs, traduções, rotas e chaves de configuração: é o portão antes de qualquer release. `npm run test:unit` roda os testes (RetroArch, operações e sessões de jogo). Detalhes em [docs/COMPILAR.md](docs/COMPILAR.md).

Estrutura:

```
src/main/        processo principal (TypeScript): servidor local, biblioteca, Store, emuladores, atualizador, bandeja
src/main/assets/ catálogos (emuladores, dependências, categorias), ícones e executáveis nativos
src/renderer/    interface (HTML, CSS e JS), aparências (themes/), modo console, traduções
tools/build.js   build, empacotamento, assinatura, feed de atualização, publicação
tools/check.js   verificações de integridade do código
tools/test/      testes unitários
tools/native/    Ludrix.exe, LudrixConsole.exe e ludrix-procs.exe (C, mingw)
docs/            documentação e imagens
```

## Atualizações

O Ludrix consulta este repositório (`releases/latest/download/ludrix-updates.json`). Quando sai versão nova, ele avisa; se você aceitar, baixa, confere a assinatura, aplica e reabre. Correções rápidas (`-hfN`) chegam pelo mesmo caminho e trocam só os arquivos alterados. Também é possível apontar um endereço `https` próprio ou aplicar um `.lxup` manualmente. Mais detalhes em [docs/ATUALIZACOES.md](docs/ATUALIZACOES.md).

## Segurança

- Servidor local só em `127.0.0.1`, porta estável por pasta, token por sessão, checagem de origem, lista de caminhos permitidos e CSP. O renderer roda em sandbox.
- Pacotes de atualização assinados com Ed25519. A chave privada nunca está no código.
- Torrent sem DHT, UPnP, NAT-PMP ou descoberta local.
- Sem telemetria, sem conta, sem anúncios, sem plugins, sem IA.

Encontrou um problema? Veja [SECURITY.md](SECURITY.md).

## Contribuir

Issues e pull requests são bem-vindos. Leia [CONTRIBUTING.md](CONTRIBUTING.md) antes. Regras curtas: código sem comentários nem docstrings, interface direta e sem narração, tudo em pt-BR e inglês ao mesmo tempo, e nada roda em segundo plano sem o usuário ligar.

## Créditos

**WOLFFZ**: criador e idealizador do projeto.

Bibliotecas: [Electron](https://www.electronjs.org/), [TypeScript](https://www.typescriptlang.org/), [webtorrent](https://webtorrent.io/), [adm-zip](https://github.com/cthackers/adm-zip) e [electron-log](https://github.com/megahertz/electron-log). Ícones baseados em [Tabler Icons](https://tabler.io/icons). Fonte [Rubik](https://fonts.google.com/specimen/Rubik).

Licença [MIT](LICENSE). Os jogos, capas e marcas pertencem aos seus donos; o Ludrix não distribui jogos.
