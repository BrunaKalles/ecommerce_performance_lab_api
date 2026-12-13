import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { login } from './helpers/requests/login.js';
import { postProducts } from './helpers/requests/postProducts.js';
import { registerUser } from './helpers/requests/registerUser.js';
import { gerarUsuario } from './helpers/data/generators.js';

const produtos = new SharedArray('produtos', function () {
  return JSON.parse(open('../../fixtures/massa-dados-produtos.json'));
});

// Teste de Ramp-up e Ramp-down usando stages:
// a carga sobe gradualmente, se mantém estável (platô) e depois desce até zero.
export const options = {
  stages: [
    { duration: '10s', target: 5 },  // ramp-up: 0 -> 5 VUs
    { duration: '10s', target: 10 }, // ramp-up: 5 -> 10 VUs
    { duration: '20s', target: 10 }, // platô: mantém 10 VUs
    { duration: '10s', target: 5 },  // ramp-down: 10 -> 5 VUs
    { duration: '10s', target: 0 },  // ramp-down: 5 -> 0 VUs
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
};

export function setup() {
  const token = login();
  if (!token) {
    throw new Error('Falha ao obter token de autenticação');
  }

  return token;
}

export default function (token) {
  const usuario = gerarUsuario();
  const resRegister = registerUser(usuario);

  check(resRegister, {
    'cadastro de usuário status é 201': (r) => r.status === 201,
  });

  const produto = produtos[Math.floor(Math.random() * produtos.length)];

  const resPostProducts = postProducts(token, produto);

  check(resPostProducts, {
    'status é 201': (r) => r.status === 201,
  });

  sleep(1);
}
