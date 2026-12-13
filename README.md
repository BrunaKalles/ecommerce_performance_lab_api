# E-commerce Performance Lab API

API REST local para aulas de testes de performance com k6 e JMeter. A aplicação usa Node.js, Express e armazenamento exclusivamente em memória; não depende de banco de dados nem de serviços externos. Os dados iniciais são criados novamente a cada inicialização.

## Requisitos e instalação

- Node.js 18 ou superior e npm.

Na pasta do projeto:

```bash
npm install
npm start
```

O serviço inicia em `http://localhost:3000`. Para desenvolvimento com reinício automático: `npm run dev`.

## Usuário de demonstração e autenticação

Credenciais: `admin@ecommerce.local` / `123456`.

```bash
curl -X POST http://localhost:3000/auth/login -H "Content-Type: application/json" -d '{"email":"admin@ecommerce.local","password":"123456"}'
```

A resposta inclui `token` e `user`. Envie o token nas rotas protegidas usando `Authorization: Bearer <token>`. Também é possível criar uma conta com `POST /auth/register`.

## Endpoints

| Método | Rota | Acesso |
|---|---|---|
| GET | `/status` | Público |
| POST | `/auth/register` | Público |
| POST | `/auth/login` | Público |
| GET | `/auth/me` | JWT |
| GET, POST | `/categories` | POST exige JWT |
| GET | `/categories/:id` | Público |
| GET, POST | `/products` | POST exige JWT |
| GET, PATCH, DELETE | `/products/:id` | PATCH/DELETE exigem JWT |
| GET | `/products/:id/stock` | Público |
| GET | `/search/products` | Público |
| GET, DELETE | `/cart` | JWT |
| POST | `/cart/items` | JWT |
| PATCH, DELETE | `/cart/items/:productId` | JWT |
| GET, POST | `/orders` | JWT |
| GET | `/orders/:id` | JWT |
| PATCH | `/orders/:id/status` | JWT |
| GET, PATCH | `/users/me` | JWT |

As listas de produtos aceitam `category`, `minPrice`, `maxPrice`, `search`, `page` e `limit`. A busca aceita `q`, `category`, `minPrice`, `maxPrice`, `page` e `limit`. `GET /orders` aceita filtro `status`.

## Exemplos

```bash
curl 'http://localhost:3000/products?category=Computers&minPrice=500&maxPrice=5000&page=1&limit=10'
curl 'http://localhost:3000/search/products?q=notebook&category=Computers&minPrice=1000&maxPrice=5000'
curl http://localhost:3000/status
curl http://localhost:3000/cart -H 'Authorization: Bearer SEU_TOKEN'
curl -X POST http://localhost:3000/cart/items -H 'Authorization: Bearer SEU_TOKEN' -H 'Content-Type: application/json' -d '{"productId":10,"quantity":2}'
curl -X POST http://localhost:3000/orders -H 'Authorization: Bearer SEU_TOKEN'
```

Exemplo de resposta paginada: `{"items":[{"id":1,"name":"Notebook Pro 15 1","categoryId":1,"price":49.9,"stock":20,"createdAt":"..."}],"page":1,"limit":10,"total":100,"totalPages":10}`. Um pedido contém `id`, `userId`, `items`, `total`, `status` e `createdAt`.

## Swagger / OpenAPI

Abra [http://localhost:3000/api-docs](http://localhost:3000/api-docs). A especificação JSON fica em `/api-docs/openapi.json`. No Swagger UI, use **Authorize** e informe o JWT para explorar rotas protegidas.

## Testes automatizados

```bash
npm test
```

Os testes usam Jest e Supertest e executam localmente sem serviços externos.

## Testes de performance com k6

Pré-requisitos: [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) instalado e no PATH, e a API rodando (`npm start`). Execute os comandos a partir da raiz do projeto.

| Script | Comando | Objetivo |
|---|---|---|
| [tests/k6/test.js](tests/k6/test.js) | `npm run perf:basico` | Teste básico: cadastro de usuário e de produto, com métricas customizadas e groups |
| [tests/k6/test-modelo-aberto01.js](tests/k6/test-modelo-aberto01.js) | `npm run perf:aberto` | Modelo aberto (taxa de chegada constante e progressiva) |
| [tests/k6/test-modelo-fechado.js](tests/k6/test-modelo-fechado.js) | `npm run perf:fechado` | Modelo fechado (executores baseados em VUs e iterações) |
| [tests/k6/test-rampup-rampdown.js](tests/k6/test-rampup-rampdown.js) | `npm run perf:rampup` | Ramp-up, platô e ramp-down com `stages` |
| [tests/k6/test-bonus-slo.js](tests/k6/test-bonus-slo.js) | `npm run perf:bonus` | Bônus: encontra os endpoints fora do SLO e gera o web dashboard em [reports/web-dashboard-bonus.html](reports/web-dashboard-bonus.html) |
| Todos | `npm run perf:all` | Executa todos os testes acima em sequência |

A URL da API e as credenciais do admin podem ser alteradas por variáveis de ambiente, por exemplo: `k6 run -e BASE_URL=http://localhost:3000 -e ADMIN_EMAIL=admin@ecommerce.local -e ADMIN_PASSWORD=123456 tests/k6/test.js`.

Para gerar o web dashboard do k6 em HTML de qualquer script: `k6 run --out web-dashboard=export=reports/k6/dashboard.html tests/k6/<script>.js`. Durante a execução, o dashboard também pode ser acompanhado ao vivo em `http://127.0.0.1:5665`.

### Execução no CI (GitHub Actions)

Não é preciso instalar nada para ver os testes rodando: o workflow [.github/workflows/performance.yml](.github/workflows/performance.yml) executa a cada push na `main` e em pull requests. Ele instala as dependências, roda os testes Jest, sobe a API, instala o k6 e executa todos os scripts de performance.

Para ver o resultado, abra a aba **Actions** do repositório e selecione a última execução de **Testes de performance (k6)**:

- o **Summary** mostra os thresholds e as métricas de cada script;
- o artefato **relatorios-k6** traz o web dashboard HTML e a saída do terminal de cada teste.

O passo do teste bônus aparece com aviso porque **falha de propósito**: ele ultrapassa os thresholds para identificar os endpoints fora do SLO. Quem tem permissão de escrita no repositório também pode disparar o workflow manualmente pelo botão **Run workflow**.

### Estrutura dos testes de performance

```
fixtures/
  massa-dados-produtos.json      → massa de dados de produtos (Data Driven Test)
reports/
  web-dashboard-bonus.html       → web dashboard gerado pelo teste bônus
  saida-terminal-bonus.txt       → saída do terminal do teste bônus
tests/k6/
  test.js                        → teste básico (groups, checks, métricas customizadas)
  test-modelo-aberto01.js        → modelo aberto (taxa de chegada)
  test-modelo-fechado.js         → modelo fechado (quantidade de VUs) + thresholds
  test-rampup-rampdown.js        → ramp-up / platô / ramp-down com stages + thresholds
  test-bonus-slo.js              → bônus: endpoints fora do SLO
  helpers/
    data/generators.js           → geração de dados dinâmicos e únicos
    requests/login.js            → POST /auth/login (retorna o token)
    requests/registerUser.js     → POST /auth/register
    requests/postProducts.js     → POST /products (com token)
```

## Onde cada conceito foi aplicado

Resumo (os links apontam para as linhas exatas do código):

| # | Conceito | Arquivos principais |
|---|---|---|
| 1 | Ramp-up e Ramp-down (stages) | [test-rampup-rampdown.js](tests/k6/test-rampup-rampdown.js#L15-L21), [test-modelo-fechado.js](tests/k6/test-modelo-fechado.js#L36-L43) |
| 2 | Think Time (sleep) | [test.js](tests/k6/test.js#L58), [test-modelo-fechado.js](tests/k6/test-modelo-fechado.js#L72), [test-rampup-rampdown.js](tests/k6/test-rampup-rampdown.js#L54) |
| 3 | Checks | todos os scripts (ex.: [test.js](tests/k6/test.js#L38-L50)) |
| 4 | Thresholds | [test-modelo-fechado.js](tests/k6/test-modelo-fechado.js#L13-L17), [test-rampup-rampdown.js](tests/k6/test-rampup-rampdown.js#L22-L26), [test-bonus-slo.js](tests/k6/test-bonus-slo.js#L38-L42) |
| 5 | Geração dinâmica de dados únicos | [generators.js](tests/k6/helpers/data/generators.js#L8-L23), [postProducts.js](tests/k6/helpers/requests/postProducts.js#L12) |
| 6 | Reaproveitamento de dados de outra request | [login.js](tests/k6/helpers/requests/login.js#L21) → [postProducts.js](tests/k6/helpers/requests/postProducts.js#L21) |
| 7 | Variáveis de ambiente | [login.js](tests/k6/helpers/requests/login.js#L3-L9), [registerUser.js](tests/k6/helpers/requests/registerUser.js#L3), [postProducts.js](tests/k6/helpers/requests/postProducts.js#L4), [test-bonus-slo.js](tests/k6/test-bonus-slo.js#L23) |
| 8 | Massa de dados com SharedArray (Data Driven Test) | [massa-dados-produtos.json](fixtures/massa-dados-produtos.json), [test.js](tests/k6/test.js#L17-L19) |
| 9 | Função setup | todos os scripts (ex.: [test.js](tests/k6/test.js#L27-L31)) |
| 10 | Métricas customizadas | [test.js](tests/k6/test.js#L11-L14) |
| 11 | Modelo fechado (quantidade de VUs) | [test-modelo-fechado.js](tests/k6/test-modelo-fechado.js#L18-L44) |
| 12 | Modelo aberto (throughput) | [test-modelo-aberto01.js](tests/k6/test-modelo-aberto01.js#L13-L34), [test-bonus-slo.js](tests/k6/test-bonus-slo.js#L49-L56) |
| 13 | Modularização de testes | [tests/k6/helpers/](tests/k6/helpers/) |

Abaixo, o detalhe de cada conceito.

### 1. Ramp-up e Ramp-down (stages)

**Onde:** [test-rampup-rampdown.js, linhas 15-21](tests/k6/test-rampup-rampdown.js#L15-L21) e no cenário `ramp_vu` de [test-modelo-fechado.js, linhas 36-43](tests/k6/test-modelo-fechado.js#L36-L43).

**Como:** em `options.stages` a quantidade de VUs varia ao longo do tempo. Em `test-rampup-rampdown.js` a carga sobe de 0 para 5 e depois para 10 VUs (ramp-up), fica 20s em 10 VUs (platô) e desce para 5 e depois para 0 (ramp-down):

```js
stages: [
  { duration: '10s', target: 5 },  // ramp-up: 0 -> 5 VUs
  { duration: '10s', target: 10 }, // ramp-up: 5 -> 10 VUs
  { duration: '20s', target: 10 }, // platô: mantém 10 VUs
  { duration: '10s', target: 5 },  // ramp-down: 10 -> 5 VUs
  { duration: '10s', target: 0 },  // ramp-down: 5 -> 0 VUs
],
```

### 2. Think Time (sleep)

**Onde:** [test.js, linha 58](tests/k6/test.js#L58), [test-modelo-fechado.js, linha 72](tests/k6/test-modelo-fechado.js#L72) e [test-rampup-rampdown.js, linha 54](tests/k6/test-rampup-rampdown.js#L54).

**Como:** `sleep(1)` no final de cada iteração simula a pausa de um usuário real entre uma ação e outra. Os testes de modelo aberto (`test-modelo-aberto01.js` e `test-bonus-slo.js`) **não** usam `sleep` de propósito: neles o ritmo é definido pela taxa de chegada (`rate`), e uma pausa só prenderia VUs sem mudar o throughput.

### 3. Checks

**Onde:** [test.js, linhas 38-40 e 48-50](tests/k6/test.js#L38-L50), [test-modelo-aberto01.js, linhas 50-60](tests/k6/test-modelo-aberto01.js#L50-L60), [test-modelo-fechado.js, linhas 60-70](tests/k6/test-modelo-fechado.js#L60-L70), [test-rampup-rampdown.js, linhas 42-52](tests/k6/test-rampup-rampdown.js#L42-L52) e [test-bonus-slo.js, linhas 87-89](tests/k6/test-bonus-slo.js#L87-L89).

**Como:** `check()` valida a resposta de cada requisição. Nos testes de cadastro, ele verifica o status `201` em `POST /auth/register` e `POST /products`; no bônus, verifica se cada endpoint respondeu com status 2xx.

```js
check(resRegister, {
  'cadastro de usuário status é 201': (r) => r.status === 201,
});
```

### 4. Thresholds

**Onde:** [test-modelo-fechado.js, linhas 13-17](tests/k6/test-modelo-fechado.js#L13-L17), [test-rampup-rampdown.js, linhas 22-26](tests/k6/test-rampup-rampdown.js#L22-L26) e [test-bonus-slo.js, linhas 38-42](tests/k6/test-bonus-slo.js#L38-L42).

**Como:** os thresholds definem os critérios de aprovação do teste. Se algum for violado, o k6 termina com código 99.

```js
thresholds: {
  http_req_duration: ['p(95)<500'], // 95% das requisições abaixo de 500 ms
  http_req_failed: ['rate<0.01'],   // menos de 1% de falhas
  checks: ['rate>0.99'],            // mais de 99% dos checks aprovados
},
```

No bônus, um threshold é criado **por endpoint** (filtrando pela tag `endpoint`) para medir o SLO de cada um: `avg<=400` e `rate<=0.01`.

### 5. Geração dinâmica de dados únicos

**Onde:** [helpers/data/generators.js, linhas 8-23](tests/k6/helpers/data/generators.js#L8-L23) e [helpers/requests/postProducts.js, linha 12](tests/k6/helpers/requests/postProducts.js#L12).

**Como:** `gerarUsuario()` é chamada dentro da função default, então cria um nome e um e-mail novos a cada iteração. O sufixo junta o id do VU (`exec.vu.idInTest`), o número da iteração (`exec.vu.iterationInInstance`), `Date.now()` e um trecho aleatório. Assim `POST /auth/register` não recebe e-mail repetido, nem em execuções seguidas. O nome do produto enviado em `POST /products` também recebe um sufixo único.

```js
export function uniqueSuffix() {
  const random = Math.random().toString(36).substring(2, 6);
  return `${exec.vu.idInTest}_${exec.vu.iterationInInstance}_${Date.now()}_${random}`;
}
```

### 6. Reaproveitamento de dados de outra request

**Onde:** extração do token em [helpers/requests/login.js, linha 21](tests/k6/helpers/requests/login.js#L21). O token chega aos VUs pelo `setup` ([test.js, linhas 27-31](tests/k6/test.js#L27-L31)) e é usado em [helpers/requests/postProducts.js, linha 21](tests/k6/helpers/requests/postProducts.js#L21).

**Como:** o `token` é extraído da resposta de `POST /auth/login` com `res.json('token')` e reaproveitado no cabeçalho `Authorization: Bearer <token>` de `POST /products`, que exige autenticação. No bônus, os tokens dos clientes são reaproveitados da mesma forma em `POST /cart/items`, `POST /orders` e `GET /orders` ([test-bonus-slo.js, linha 83](tests/k6/test-bonus-slo.js#L83)).

```js
// login.js
return res.json('token');

// postProducts.js
headers: { 'Authorization': `Bearer ${token}` }
```

### 7. Variáveis de ambiente

**Onde:** [helpers/requests/login.js, linhas 3-9](tests/k6/helpers/requests/login.js#L3-L9), [registerUser.js, linha 3](tests/k6/helpers/requests/registerUser.js#L3), [postProducts.js, linha 4](tests/k6/helpers/requests/postProducts.js#L4) e [test-bonus-slo.js, linha 23](tests/k6/test-bonus-slo.js#L23).

**Como:** `__ENV.BASE_URL` define a URL da API (padrão `http://localhost:3000`). `__ENV.ADMIN_EMAIL` e `__ENV.ADMIN_PASSWORD` definem as credenciais do login. Os valores são passados com `-e` na linha de comando:

```bash
k6 run -e BASE_URL=http://localhost:3000 -e ADMIN_EMAIL=admin@ecommerce.local -e ADMIN_PASSWORD=123456 tests/k6/test.js
```

### 8. Leitura de massa de dados com SharedArray (Data Driven Test)

**Onde:** massa em [fixtures/massa-dados-produtos.json](fixtures/massa-dados-produtos.json), carregada em [test.js, linhas 17-19](tests/k6/test.js#L17-L19) e nas linhas 8-10 de [test-modelo-aberto01.js](tests/k6/test-modelo-aberto01.js#L8-L10), [test-modelo-fechado.js](tests/k6/test-modelo-fechado.js#L8-L10) e [test-rampup-rampdown.js](tests/k6/test-rampup-rampdown.js#L8-L10). O produto é sorteado em [test.js, linha 44](tests/k6/test.js#L44).

**Como:** o `SharedArray` lê o arquivo JSON uma única vez, no init context, e compartilha os dados entre todos os VUs sem duplicar memória. A cada iteração, um produto aleatório da massa é enviado em `POST /products`.

```js
const produtos = new SharedArray('produtos', function () {
  return JSON.parse(open('../../fixtures/massa-dados-produtos.json'));
});
// ...
const produto = produtos[Math.floor(Math.random() * produtos.length)];
```

### 9. Uso da função setup

**Onde:** [test.js, linhas 27-31](tests/k6/test.js#L27-L31), [test-modelo-aberto01.js, linhas 37-44](tests/k6/test-modelo-aberto01.js#L37-L44), [test-modelo-fechado.js, linhas 47-54](tests/k6/test-modelo-fechado.js#L47-L54), [test-rampup-rampdown.js, linhas 29-36](tests/k6/test-rampup-rampdown.js#L29-L36) e [test-bonus-slo.js, linhas 63-75](tests/k6/test-bonus-slo.js#L63-L75).

**Como:** `setup()` roda uma única vez, antes da carga começar. Ele faz o login do admin e retorna o token, que o k6 passa como parâmetro para a função default de todos os VUs. Se o login falhar, o teste é interrompido com `throw new Error(...)`. No bônus, o `setup` faz login com os 99 clientes e retorna a lista de tokens.

```js
export function setup() {
  const token = login();
  if (!token) {
    throw new Error('Falha ao obter token de autenticação');
  }
  return token;
}

export default function (token) { /* usa o token */ }
```

### 10. Métricas customizadas

**Onde:** criadas em [test.js, linhas 11-14](tests/k6/test.js#L11-L14) e alimentadas em [test.js, linhas 52-55](tests/k6/test.js#L52-L55).

**Como:** foram usados os quatro tipos de métrica customizada do k6 para acompanhar `POST /products`:

| Métrica | Tipo | O que mede |
|---|---|---|
| `post_products_duration` | `Trend` | tempo de resposta de `POST /products` |
| `post_products_requests` | `Counter` | quantidade de requisições enviadas |
| `post_products_failures` | `Rate` | taxa de respostas com erro (status < 200 ou >= 400) |
| `post_products_last_body_length` | `Gauge` | tamanho do corpo da última resposta |

Elas aparecem no resumo final do k6 junto com as métricas padrão.

### 11. Carga com modelo fechado (quantidade de VUs)

**Onde:** [test-modelo-fechado.js, linhas 18-44](tests/k6/test-modelo-fechado.js#L18-L44). O [test-rampup-rampdown.js](tests/k6/test-rampup-rampdown.js#L15-L21) também usa modelo fechado.

**Como:** a carga é definida pela quantidade de usuários virtuais, e cada VU só começa uma nova iteração quando termina a anterior. Foram usados quatro executores:

| Cenário | Executor | Configuração |
|---|---|---|
| `shared_iter` | `shared-iterations` | 10 VUs dividem 200 iterações |
| `per_vu` | `per-vu-iterations` | 8 VUs, 20 iterações cada |
| `cont_vu` | `constant-vus` | 8 VUs durante 30s |
| `ramp_vu` | `ramping-vus` | 0 → 10 VUs em 5s, mantém 10s, desce a 0 em 5s |

### 12. Carga com modelo aberto (throughput)

**Onde:** [test-modelo-aberto01.js, linhas 13-34](tests/k6/test-modelo-aberto01.js#L13-L34) e [test-bonus-slo.js, linhas 49-56](tests/k6/test-bonus-slo.js#L49-L56).

**Como:** a carga é definida pela taxa de chegada de iterações, independente do tempo de resposta da API. O k6 aloca VUs (`preAllocatedVUs` / `maxVUs`) conforme precisar para manter essa taxa.

| Cenário | Executor | Configuração |
|---|---|---|
| `const_arrival_rate` | `constant-arrival-rate` | 10 iterações/s durante 10s |
| `ramping_arrival` | `ramping-arrival-rate` | sobe de 2 para 10 iterações/s, mantém e reduz para 1/s |
| `carga_bonus` (bônus) | `constant-arrival-rate` | 15 iterações/s (≈ 100 req/s) durante 1 minuto |

### 13. Modularização de testes

**Onde:** pasta [tests/k6/helpers/](tests/k6/helpers/).

**Como:** cada requisição fica em seu próprio módulo, e os scripts de teste só importam o que precisam. Assim, uma mudança em um endpoint é feita em um só lugar.

| Módulo | Responsabilidade | Usado por |
|---|---|---|
| [requests/login.js](tests/k6/helpers/requests/login.js) | `POST /auth/login` e retorno do token | todos os scripts |
| [requests/registerUser.js](tests/k6/helpers/requests/registerUser.js) | `POST /auth/register` | test, aberto, fechado, rampup |
| [requests/postProducts.js](tests/k6/helpers/requests/postProducts.js) | `POST /products` autenticado | test, aberto, fechado, rampup |
| [data/generators.js](tests/k6/helpers/data/generators.js) | geração de usuários com dados únicos | test, aberto, fechado, rampup |

```js
import { login } from './helpers/requests/login.js';
import { postProducts } from './helpers/requests/postProducts.js';
import { registerUser } from './helpers/requests/registerUser.js';
import { gerarUsuario } from './helpers/data/generators.js';
```

### Outros recursos usados

| Recurso | Onde | Como |
|---|---|---|
| **Groups** | [test.js, linhas 34-56](tests/k6/test.js#L34-L56) | `group('Cadastro de usuário')` e `group('Cadastro de produto')` separam as etapas da iteração, e o k6 gera `group_duration` para cada uma. |
| **Tags** | [test-bonus-slo.js, linha 81](tests/k6/test-bonus-slo.js#L81) | Cada requisição recebe a tag `endpoint`, usada para criar um threshold separado para cada endpoint. |
| **Web dashboard** | [package.json](package.json) (`perf:bonus`) | `--out web-dashboard=export=...` gera o relatório HTML em [reports/web-dashboard-bonus.html](reports/web-dashboard-bonus.html). |

## Bônus: endpoints fora do SLO

**SLO esperado para todos os endpoints:** duração média de até **400 ms** e no máximo **1% de erros**.

### Como foi testado

O script [tests/k6/test-bonus-slo.js](tests/k6/test-bonus-slo.js) funciona assim:

1. **Carga:** envia cerca de 100 requisições por segundo durante 1 minuto (modelo aberto, `constant-arrival-rate`). Com pouca carga a API responde bem; os problemas só aparecem com muitas requisições por segundo.
2. **Usuários:** no `setup`, faz login com os 99 clientes que já existem na API, para que cada usuário virtual tenha o seu próprio carrinho.
3. **Fluxo de cada iteração:** consulta categorias, um produto, a lista de produtos e a busca; adiciona um produto ao carrinho, fecha o pedido e consulta os pedidos.
4. **Etiqueta por endpoint:** cada requisição recebe uma etiqueta (`tag`) com o nome do endpoint.
5. **Um threshold por endpoint:** cada endpoint tem um threshold com o SLO (`avg<=400` e `rate<=0.01`). No final, o k6 marca com ✗ os endpoints que ficaram fora do SLO.

Todas as requisições enviadas são válidas (usuário autenticado, produto existente, carrinho com item). Por isso, os erros encontrados são **erros da própria aplicação** (`503 - Falha temporária ao processar a solicitação`), e não erros causados pelo teste.

Para executar (com a API rodando em outro terminal):

```bash
npm run perf:bonus
```

Como alguns thresholds são violados, o k6 termina com código 99 e o npm mostra um erro no final. Isso é esperado: é justamente o resultado que o bônus pede.

### Resultado

| Endpoint | Duração média | Taxa de erros | Dentro do SLO? |
|---|---|---|---|
| `GET /categories` | 0,6 ms | 0% | ✓ Sim |
| `GET /products/{id}` | 1,1 ms | 0% | ✓ Sim |
| `POST /cart/items` | 1,3 ms | 0% | ✓ Sim |
| **`GET /products`** | **1,63 s** | 0% | ✗ **Não** (lentidão) |
| **`GET /search/products`** | **1,96 s** | 0% | ✗ **Não** (lentidão) |
| **`POST /orders`** | 52,2 ms | **90,6%** | ✗ **Não** (erros) |
| **`GET /orders`** | 52,4 ms | **53,6%** | ✗ **Não** (erros) |

Foram encontrados **4 endpoints fora do SLO**:

- **Lentidão (média acima de 400 ms):** `GET /products` e `GET /search/products`
- **Erros (acima de 1%):** `POST /orders` e `GET /orders`

O web dashboard dessa execução (entregável 2) está em [reports/web-dashboard-bonus.html](reports/web-dashboard-bonus.html). Basta abrir o arquivo no navegador.

### Arquivos gerados pela execução

| Arquivo | Conteúdo |
|---|---|
| [reports/web-dashboard-bonus.html](reports/web-dashboard-bonus.html) | Web dashboard do k6 (HTML) |
| [reports/saida-terminal-bonus.txt](reports/saida-terminal-bonus.txt) | Saída completa do terminal da execução |
