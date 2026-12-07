# Atualizações

## Instalador (4.6.0 em diante)
Com o Ludrix instalado pelo `LudrixHub-Setup-<versão>-x64.exe`, o feed (`ludrix-updates.json`) traz também o bloco `setup`: endereço https, sha256, tamanho e assinatura Ed25519 sobre a mensagem `ludrix-setup|<versão>|<sha256>`. O Ludrix só oferece o instalador se a assinatura confere com a chave pública embutida. Ao aplicar: o Ludrix fecha, um script `instalar-ludrix.cmd` espera o processo sair, roda o instalador com `/S` (sem administrador, mesma pasta, dados preservados) e reabre o Ludrix na versão nova. O resultado aparece na caixa de atualização.

Cópias portáteis (sem registro do instalador) continuam usando o `.lxup` do feed, como ponte. Quem está na 4.5.x também recebe pelo `.lxup` e instala o setup uma vez.

## Automático
O Ludrix consulta `https://github.com/wolffZ-prog/Ludrix/releases/latest/download/ludrix-updates.json` 8 s depois de abrir, a cada 30 min, quando a janela volta ao foco (se a última checagem tem mais de 10 min) e ao abrir Ajustes › Sistema (mais de 5 min). O pedido leva um carimbo de minuto na URL para furar o cache do CDN do GitHub. Quando há versão nova compatível, avisa. Você aceita → ele baixa o `.lxup`, confere tamanho, SHA-256 e assinatura Ed25519, fecha, aplica, reabre.

- Só `https`. Limite de 600 MB.
- Um `.lxup` sem assinatura válida não é aplicado.
- Cada pasta listada no pacote (`app/`, `runtime/`) é apagada e gravada de novo: nada da versão anterior sobra. `games/`, `emulation/`, `downloads/` e os dados (`%APPDATA%\.ludrixdata` ou `data/`) nunca são tocados.
- Depois de atualizar, se o Ludrix não conseguir abrir duas vezes seguidas, ele volta sozinho pra versão anterior.
- O changelog completo aparece na caixa de atualização.

Em **Ajustes → Sistema** dá pra checar na hora, apontar um endereço `https` próprio (feed no mesmo formato) ou aplicar um `.lxup` baixado manualmente (também arrastando pra janela).

## Tipos de pacote
| Pacote | Troca |
|---|---|
| `ludrix-<v>-patch.lxup` | só `app/` (código, interface, catálogos). Pequeno. Exige `min_version` 4.0.0. |
| `ludrix-<v>-full.lxup` | `app/` + `runtime/` + executáveis. Quando o Electron muda — e na passagem do 3.0.x para o 4.0.0. |

## Release completa e correção rápida
`version.json` traz `"release": "full"` ou `"hotfix"`. A completa publica tudo (`Ludrix-<v>.zip` portátil, `LudrixHub-Setup-<v>-x64.exe`, patch, full, feed, AppImage). A correção rápida publica só `ludrix-<v>-patch.lxup` e o feed: quem já usa o Ludrix recebe pelo atualizador; quem vai instalar do zero baixa o zip da última release completa (a nota da release aponta) e atualiza por dentro. O feed herda os pacotes anteriores, então um `full` antigo continua disponível para quem precisa dele antes do patch. Para o desenvolvimento, uma correção chega como `Ludrix-<v>-hotfix.zip` (só os arquivos que mudaram, gerado por `build.js hotfix <base>`), que o Ludrix-Dev aplica sobre o código já importado. O Ludrix-Dev nunca apaga a última release completa ao podar, e promove uma correção a completa se a versão do Electron no `package-lock.json` mudou desde a última completa publicada.

## Do 3.0.x para o 4.0.0
O 3.0.x lê o mesmo feed, vê o `ludrix-4.0.0-full.lxup` e aplica com o atualizador antigo: remove `app/` e `runtime/` (Python), grava os novos, troca `Ludrix.exe` e `LudrixConsole.exe`. Na primeira abertura o 4.0.0 apaga `updater.exe` e os restos do Python; quando abre bem, apaga também o backup do motor antigo em `data/updates/backup/`. Versões seguintes chegam como patch normal.

## Formato do feed
```json
{
  "latest": {"version": "4.0.0", "kind": "patch", "url": "https://…/ludrix-4.0.0-patch.lxup",
             "sha256": "…", "size": 11200000, "min_version": "4.0.0", "title": "Patch 4.0.0",
             "changelog": "…", "date": "2026-10-21"},
  "all": [ … ]
}
```
