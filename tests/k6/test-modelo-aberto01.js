import { check } from 'k6';
import { SharedArray } from 'k6/data';
import { login } from './helpers/requests/login.js';
import { postProducts } from './helpers/requests/postProducts.js';
import { registerUser } from './helpers/requests/registerUser.js';
import { gerarUsuario } from './helpers/data/generators.js';

const produtos = new SharedArray('produtos', function () {
  return JSON.parse(open('../../fixtures/massa-dados-produtos.json'));
});

export const options = {
  scenarios: {
    const_arrival_rate: {
      executor: 'constant-arrival-rate',
      duration: '10s',
      rate: 10,
      timeUnit: '1s',
      preAllocatedVUs: 2,
      maxVUs: 10,
    },
    ramping_arrival: {
      executor: 'ramping-arrival-rate',
      startRate: 2,
      timeUnit: '1s',
      preAllocatedVUs: 15,
      maxVUs: 20,
      stages: [
        { target: 10, duration: '5s' },
        { target: 10, duration: '10s' },
        { target: 1, duration: '5s' },
      ],
    },
  },
};

export function setup() {
  const token = login();
  if (!token) {
    throw new Error('Falha ao obter token de autenticação');
  }

  return { token };
}

export default function (data) {
  const usuario = gerarUsuario();
  const resRegister = registerUser(usuario);

  check(resRegister, {
    'cadastro de usuário status é 201': (r) => r.status === 201,
  });

  const produto = produtos[Math.floor(Math.random() * produtos.length)];

  const resPostProducts = postProducts(data.token, produto);

  check(resPostProducts, {
    'status é 201': (r) => r.status === 201,
  });
}
