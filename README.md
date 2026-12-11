# mapas-artur

Módulo de **clima de Angola para projectos React**. Instala-se e fica com:

- **Meteorologia Climática** (antes Sala Crítica): indicadores, mapa das 18 províncias (temperatura, chuva, probabilidade, humidade, vento e alertas), lista de alertas e tabela do tempo actual
- **Tempo por Província**: tempo actual, histórico e previsão de 24 horas, 7 dias e gráficos
- **Alertas Climáticos**: chuva, cheias, seca, calor e vento, em três níveis (leve, aviso e crítico)
- **Chuva Hoje**: cartão resumido para o dashboard, com animação quando está a chover

Os dados vêm do [Open-Meteo](https://open-meteo.com/) quando a página abre. Para uso não comercial, não é preciso chave nem servidor próprio.

> Projecto em fase de teste. Os alertas são calculados a partir de previsões de modelo, com limiares indicativos. **Não substituem avisos oficiais.** Está prevista a integração com o INAMET.

## Requisitos

- React 18 (React 19 ainda não foi testado)
- react-router-dom 6.20 ou superior, com a aplicação dentro de um router

Não precisa de Tailwind nem de configurar o React Query.

## Instalar

```bash
npm i react-router-dom@6
npm i --allow-git=all git+https://github.com/DeusiSantos/mapas-artur.git#v0.1.0
```

O `--allow-git=all` é exigido pelo npm 12, que recusa pacotes de Git por omissão. Para não o repetir, junte esta linha ao ficheiro `.npmrc` do seu projecto:

```ini
allow-git=all
```

Em versões anteriores do npm a opção não é necessária.

## Começar num projecto novo

```bash
npm create vite@latest o-meu-projecto -- --template react-ts
cd o-meu-projecto
npm install
npm i react@18 react-dom@18 react-router-dom@6
npm i -D @types/react@18 @types/react-dom@18
npm i --allow-git=all git+https://github.com/DeusiSantos/mapas-artur.git#v0.1.0
```

Substitua o conteúdo de `src/main.tsx` por:

```tsx
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { ChuvaHoje, ClimaRoutes, climaMenu } from 'mapas-artur';
import 'mapas-artur/styles.css';

const clima = climaMenu('/clima');

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <div style={{ display: 'flex', gap: 24, padding: 16, fontFamily: 'system-ui' }}>
      <nav style={{ width: 200 }}>
        <p><Link to="/">Início</Link></p>
        <strong>{clima.label}</strong>
        {clima.children.map((item) => (
          <p key={item.href}><Link to={item.href}>{item.label}</Link></p>
        ))}
      </nav>

      <main style={{ flex: 1, minWidth: 0 }}>
        <Routes>
          <Route path="/" element={<div style={{ maxWidth: 380 }}><ChuvaHoje basePath="/clima" /></div>} />
          <Route path="/clima/*" element={<ClimaRoutes basePath="/clima" />} />
        </Routes>
      </main>
    </div>
  </BrowserRouter>,
);
```

Depois corra `npm run dev` e abra o endereço indicado.

## Juntar a um projecto existente

São três passos. O `npm i` instala o código, mas **não cria menus nem rotas sozinho**.

**1. Importar o CSS**, uma única vez, no ficheiro de entrada:

```tsx
import 'mapas-artur/styles.css';
```

**2. Registar as rotas.** O `/*` no fim é obrigatório, e o `basePath` tem de ser igual ao caminho:

```tsx
import { ClimaRoutes } from 'mapas-artur';

<Route path="/clima/*" element={<ClimaRoutes basePath="/clima" />} />
```

**3. Juntar ao menu:**

```tsx
import { climaMenu } from 'mapas-artur';

const menu = [...oSeuMenu, climaMenu('/clima')];
```

`climaMenu` devolve `{ label, href, icon, children: [{ label, href }] }`. O `icon` é um componente do [lucide-react](https://lucide.dev/).

Se as rotas precisarem de login, proteja-as no seu projecto:

```tsx
<Route path="/clima/*" element={<RotaProtegida><ClimaRoutes basePath="/clima" /></RotaProtegida>} />
```

## Rotas criadas

| Rota | Ecrã |
|---|---|
| `/clima` | Meteorologia Climática |
| `/clima/provincia?p=Luanda` | Tempo por Província |
| `/clima/alertas` | Alertas Climáticos |

Pode usar outro caminho, por exemplo `/tempo`, desde que o mesmo valor vá no `path`, no `basePath` e no `climaMenu`.

## Componentes

| Exportação | Para quê |
|---|---|
| `ClimaRoutes` | Todas as rotas |
| `SalaCritica` | Só a Meteorologia Climática |
| `TempoPorProvincia` | Só o tempo por província |
| `AlertasClimaticos` | Só os alertas |
| `MapaClima` | Só o mapa |
| `ChuvaHoje` | Cartão para o dashboard |
| `ClimaProvider` | Configuração comum a vários componentes |
| `climaMenu(basePath)` | Entrada de menu |

Todos os componentes têm de estar dentro de um router. Os ecrãs soltos e os cartões têm ligações para as rotas do clima, por isso registe também o `ClimaRoutes`.

## Usar os dados nos seus ecrãs

```tsx
import { useClimateOverview } from 'mapas-artur';

function Temperaturas() {
  const { data, isLoading, isError } = useClimateOverview();

  if (isLoading) return <p>A carregar…</p>;
  if (isError || !data) return <p>Sem dados.</p>;

  return (
    <ul>
      {data.provinces.map((p) => (
        <li key={p.name}>
          {p.name}: {p.current?.temperature_2m ?? '—'} °C, {p.alerts.length} alertas
        </li>
      ))}
    </ul>
  );
}
```

| Campo | Conteúdo |
|---|---|
| `data.provinces` | Por província: `name`, `coords`, `current`, `daily`, `flood`, `alerts`, `level` |
| `data.alerts` | Todos os alertas, do mais grave para o menos grave |
| `data.fetchedAt` | Hora da consulta, em milissegundos |

Os dados são actualizados a cada 15 minutos. Também são exportados `useProvinceHourly(nome)`, `PROVINCE_COORDS` e `WEATHER_THRESHOLDS`.

## Alertas

| Fenómeno | Leve | Aviso | Crítico |
|---|---|---|---|
| Chuva em 24 h | ≥ 20 mm | ≥ 50 mm | ≥ 100 mm |
| Cheias (subida do caudal do rio) | ≥ 1,25× | ≥ 1,5× | ≥ 2,5× |
| Seca (chuva nos últimos 14 dias e nos próximos 7) | < 20 mm e < 20 mm | < 10 mm e < 10 mm | < 2 mm e < 5 mm |
| Calor (máxima) | ≥ 35 °C | ≥ 38 °C | ≥ 42 °C |
| Vento (rajadas) | ≥ 45 km/h | ≥ 60 km/h | ≥ 90 km/h |

As cheias só consideram rios com caudal de pico de pelo menos 50 m³/s. A seca só é avaliada de Novembro a Abril e não inclui o Namibe.

## Configurar

Estas propriedades podem ir em qualquer componente ou, uma única vez, no `ClimaProvider`:

| Propriedade | Predefinição |
|---|---|
| `basePath` | `/clima` |
| `forecastUrl` | `https://api.open-meteo.com/v1/forecast` |
| `floodUrl` | `https://flood-api.open-meteo.com/v1/flood` |
| `apiKey` | nenhuma |

```tsx
import { ClimaProvider } from 'mapas-artur';

<ClimaProvider basePath="/tempo">
  <App />
</ClimaProvider>
```

Plano pago do Open-Meteo:

```tsx
<ClimaRoutes
  forecastUrl="https://customer-api.open-meteo.com/v1/forecast"
  floodUrl="https://customer-flood-api.open-meteo.com/v1/flood"
  apiKey={chave}
/>
```

Uma chave usada no browser fica visível a quem visita o site. Para a esconder, aponte os endereços para um proxy no seu servidor.

`forecastUrl` e `floodUrl` têm de responder no mesmo formato do Open-Meteo. Uma API com outro formato precisa de um adaptador.

## Cores

Redefina as variáveis no seu CSS. Os valores são HSL, sem `hsl()`:

```css
.ma-root {
  --ma-primary: 220 70% 40%;
  --ma-accent: 38 92% 50%;
  --ma-radius: 0.25rem;
}
```

Há um tema escuro, activado pela classe `dark` num elemento acima (ainda não testado). O CSS do módulo foi escrito para se aplicar só dentro dos componentes do clima (além do CSS do mapa Leaflet).

## Problemas comuns

| Sintoma | Solução |
|---|---|
| `EALLOWGIT` ao instalar | Use `--allow-git=all` |
| Ecrãs sem estilo | Importe `mapas-artur/styles.css` |
| Só a primeira rota funciona | O caminho tem de terminar em `/*` |
| Ligações vão para o sítio errado | O `basePath` é diferente do `path` da rota |
| Erro sobre `useNavigate` ou `<Router>` | Coloque a aplicação dentro de um `BrowserRouter` |
| "Não foi possível obter os dados do clima" | Verifique a Internet e os limites do Open-Meteo |

## Fontes de dados e licenças

- **Clima:** [Open-Meteo](https://open-meteo.com/), dados sob CC BY 4.0. A API gratuita é **só para uso não comercial** e tem limites de pedidos; consulte os [termos](https://open-meteo.com/en/terms). A atribuição aparece nos ecrãs e deve ser mantida.
- **Contornos das províncias:** [geoBoundaries](https://www.geoboundaries.org/) (AGO ADM1, 2021), a partir de dados do U.S. Census Bureau, em domínio público.
- **Código:** a licença ainda não está definida.

## Limites

- Apenas as 18 províncias presentes nos contornos usados, com um ponto de consulta por província.
- São estimativas e previsões de modelo, não medições de estações.

## Para quem mantém o pacote

A pasta `dist/` fica guardada no Git, para a instalação não precisar de compilar. Compile sempre antes de marcar uma versão:

```bash
npm install                      # só na primeira vez
npm run release                  # tipos, testes e build
git add -A && git commit -m "descrição da alteração"
npm version patch                # 0.1.0 -> 0.1.1, cria o commit e a tag
git push --follow-tags
```

O `package.json` tem `"private": true` para impedir uma publicação acidental no registo npm.
