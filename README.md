# mapas-artur

Módulo de clima para projectos **React**: sala crítica, mapa das 18 províncias de Angola, tempo por província, alertas (chuva, cheias, seca, calor, vento) e um cartão "Chuva Hoje" para o dashboard.

Os dados vêm do [Open-Meteo](https://open-meteo.com/) no momento em que a página abre. O pacote contém o código e os contornos das províncias, não os dados do clima.

## Requisitos

- React 18 ou 19
- react-router-dom 6.20 ou superior, com a aplicação dentro de um router

Não é preciso ter Tailwind nem configurar o React Query.

## Instalar

Do repositório Git privado, fixando uma versão (precisa de acesso ao repositório por chave SSH):

```bash
npm i git+ssh://git@github.com/DeusiSantos/mapas-artur.git#v0.1.0
```

O npm 12 recusa dependências de Git por omissão. Nesse caso:

```bash
npm i --allow-git=all git+ssh://git@github.com/DeusiSantos/mapas-artur.git#v0.1.0
```

Para não repetir a opção, junte `allow-git=all` ao ficheiro `.npmrc` do projecto.

Em servidores de integração ou de publicação, é preciso dar-lhes uma chave com acesso de leitura (por exemplo, uma *deploy key* do GitHub).

Sem acesso ao Git, também se pode instalar um ficheiro gerado com `npm pack`:

```bash
npm i /caminho/para/mapas-artur-0.1.0.tgz
```

Se o projecto ainda não tiver o router: `npm i react-router-dom@6`.

## Usar

```tsx
import { ClimaRoutes, ChuvaHoje, climaMenu } from 'mapas-artur';
import 'mapas-artur/styles.css';

// 1. Rotas (o "/*" é obrigatório)
<Route path="/clima/*" element={<ClimaRoutes basePath="/clima" />} />

// 2. Menu: devolve { label, href, icon, children: [{ label, href }] }
const clima = climaMenu('/clima');

// 3. Opcional: cartão resumido no dashboard
<ChuvaHoje basePath="/clima" />
```

Isto cria as rotas:

| Rota | Ecrã |
|---|---|
| `/clima` | Sala Crítica |
| `/clima/provincia?p=Luanda` | Tempo por Província |
| `/clima/alertas` | Alertas Climáticos |

O `npm i` não cria menus nem rotas sozinho: são as linhas acima. A protecção por login também fica a cargo do seu projecto, à volta da rota.

## Peças disponíveis

| Exportação | Para quê |
|---|---|
| `ClimaRoutes` | Todas as rotas |
| `SalaCritica`, `TempoPorProvincia`, `AlertasClimaticos` | Um ecrã de cada vez |
| `MapaClima` | Só o mapa |
| `ChuvaHoje` | Cartão do dashboard |
| `ClimaProvider` | Configuração comum a vários componentes |
| `climaMenu(basePath)` | Entrada de menu |
| `useClimateOverview()` | Os dados, para construir ecrãs próprios |
| `PROVINCE_COORDS`, `WEATHER_THRESHOLDS` | Coordenadas e limiares |

## Configurar

Todos os componentes aceitam estas propriedades, que também se podem definir uma vez em `ClimaProvider`:

| Propriedade | Predefinição |
|---|---|
| `basePath` | `/clima` |
| `forecastUrl` | `https://api.open-meteo.com/v1/forecast` |
| `floodUrl` | `https://flood-api.open-meteo.com/v1/flood` |
| `apiKey` | nenhuma |

Plano pago do Open-Meteo:

```tsx
<ClimaRoutes forecastUrl="https://customer-api.open-meteo.com/v1/forecast"
             floodUrl="https://customer-flood-api.open-meteo.com/v1/flood"
             apiKey={chave} />
```

Uma chave usada no browser fica visível a quem usa o site. Para a esconder, aponte os URLs para um proxy do seu servidor.

`forecastUrl` e `floodUrl` têm de responder no mesmo formato do Open-Meteo. Uma API com outro formato (por exemplo, do INAMET) precisa de um adaptador.

## Cores

Redefina as variáveis no seu CSS (valores HSL sem `hsl()`):

```css
.ma-root {
  --ma-primary: 220 70% 40%;
  --ma-accent: 38 92% 50%;
  --ma-radius: 0.25rem;
}
```

Com a classe `dark` num elemento acima, usa o tema escuro.

## Publicar uma nova versão

A pasta `dist/` fica guardada no Git, para a instalação não precisar de compilar. Compile sempre antes de marcar a versão:

```bash
npm install                      # só na primeira vez
npm run release                  # tipos, testes e build
git add -A && git commit -m "descrição da alteração"
npm version patch                # 0.1.0 -> 0.1.1, cria o commit e a tag
git push --follow-tags
```

Nos projectos que usam o pacote, instale a nova tag (`...mapas-artur.git#v0.1.1`).

O `package.json` tem `"private": true` para impedir uma publicação acidental no npm público.

## Limites e avisos

- Apenas as 18 províncias de Angola, com um ponto de consulta por província.
- São previsões de modelo, não medições de estação. Os limiares de alerta são indicativos e não substituem avisos oficiais.
- O plano gratuito do Open-Meteo é só para uso não comercial; os dados exigem atribuição (CC BY 4.0).
- Confirme a origem e a licença dos contornos das províncias (`src/data/angolaProvinces.json`) antes de distribuir.
