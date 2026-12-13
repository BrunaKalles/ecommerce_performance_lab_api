// =============================================================================
// BÔNUS - Encontrar endpoints fora do SLO
//
// SLO esperado para TODOS os endpoints:
//   - duração média de até 400 ms
//   - no máximo 1% de erros
//
// Como funciona:
//   1. Cada requisição recebe uma etiqueta (tag) com o nome do endpoint.
//   2. Para cada endpoint existe um threshold com o SLO.
//   3. No final, o k6 mostra:
//        ✓ = endpoint dentro do SLO
//        ✗ = endpoint FORA do SLO (é isso que o bônus pede)
//
// Executar (com a API rodando):
//   npm run perf:bonus
// =============================================================================

import http from 'k6/http';
import { check } from 'k6';
import { login } from './helpers/requests/login.js';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

// Lista dos endpoints testados (o nome é usado como etiqueta e nos thresholds)
const ENDPOINTS = [
  'GET /categories',
  'GET /products/{id}',
  'GET /products',
  'GET /search/products',
  'POST /cart/items',
  'POST /orders',
  'GET /orders',
];

// Monta automaticamente o SLO de cada endpoint:
// duração média <= 400 ms e taxa de erros <= 1%
const thresholds = {};
for (const endpoint of ENDPOINTS) {
  thresholds[`http_req_duration{endpoint:${endpoint}}`] = ['avg<=400'];
  thresholds[`http_req_failed{endpoint:${endpoint}}`] = ['rate<=0.01'];
}

export const options = {
  scenarios: {
    // Modelo aberto: 15 iterações por segundo durante 1 minuto.
    // Cada iteração faz 7 requisições, ou seja, cerca de 100 requisições por segundo,
    // carga suficiente para os problemas da API aparecerem.
    carga_bonus: {
      executor: 'constant-arrival-rate',
      rate: 15,
      timeUnit: '1s',
      duration: '1m',
      preAllocatedVUs: 60,
      maxVUs: 99,
    },
  },
  thresholds,
};

// setup: faz login com os 99 clientes que já existem na API (cliente1 ... cliente99).
// Assim cada usuário virtual usa o seu próprio carrinho.
export function setup() {
  const tokens = [];
  for (let i = 1; i <= 99; i++) {
    const token = login(`cliente${i}@ecommerce.local`, '123456');
    if (token) tokens.push(token);
  }

  if (tokens.length === 0) {
    throw new Error('Não foi possível fazer login com os clientes');
  }

  return { tokens };
}

// Envia a requisição já com a etiqueta do endpoint
function requisicao(metodo, endpoint, url, token, body) {
  const params = {
    headers: { 'Content-Type': 'application/json' },
    tags: { endpoint },
  };
  if (token) params.headers.Authorization = `Bearer ${token}`;

  const res = http.request(metodo, `${baseUrl}${url}`, body ? JSON.stringify(body) : null, params);

  check(res, {
    [`${endpoint} respondeu com sucesso`]: (r) => r.status >= 200 && r.status < 300,
  });

  return res;
}

export default function (data) {
  // Cada usuário virtual (VU) usa o token de um cliente diferente
  const token = data.tokens[(__VU - 1) % data.tokens.length];
  const produtoId = Math.floor(Math.random() * 5000) + 1;

  // Catálogo
  requisicao('GET', 'GET /categories', '/categories');
  requisicao('GET', 'GET /products/{id}', `/products/${produtoId}`);
  requisicao('GET', 'GET /products', '/products?page=1&limit=20');
  requisicao('GET', 'GET /search/products', '/search/products?q=Notebook');

  // Compra: adiciona um produto ao carrinho e fecha o pedido
  requisicao('POST', 'POST /cart/items', '/cart/items', token, { productId: produtoId, quantity: 1 });
  requisicao('POST', 'POST /orders', '/orders', token, {});

  // Consulta os pedidos do cliente
  requisicao('GET', 'GET /orders', '/orders', token);

}
