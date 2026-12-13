import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { login } from './helpers/requests/login.js';
import { postProducts } from './helpers/requests/postProducts.js';
import { registerUser } from './helpers/requests/registerUser.js';
import { gerarUsuario } from './helpers/data/generators.js';

const produtos = new SharedArray('produtos', function () {
  return JSON.parse(open('../../fixtures/massa-dados-produtos.json'));
});

export const options = {
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate>0.99'],
  },
  scenarios: {
    shared_iter: {
      executor: 'shared-iterations',
      vus: 10,
      iterations: 200,
    },
    per_vu: {
      executor: 'per-vu-iterations',
      vus: 8,
      iterations: 20,
      startTime: '5s',
      gracefulStop: '10s',
    },
    cont_vu: {
      executor: 'constant-vus',
      vus: 8,
      duration: '30s',
    },
    ramp_vu: {
      executor: 'ramping-vus',
      stages: [
        { duration: '5s', target: 10 },
        { duration: '10s', target: 10 },
        { duration: '5s', target: 0 },
      ],
    },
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

  const response = postProducts(token, produto);

  check(response, {
    'status é 201': (result) => result.status === 201,
  });

  sleep(1);
}
