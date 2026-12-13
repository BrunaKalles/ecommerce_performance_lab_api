import { sleep, check, group } from 'k6';
import { SharedArray } from 'k6/data';
import { Trend, Counter, Rate, Gauge } from 'k6/metrics';
import { login } from './helpers/requests/login.js';
import { postProducts } from './helpers/requests/postProducts.js';
import { registerUser } from './helpers/requests/registerUser.js';
import { gerarUsuario } from './helpers/data/generators.js';


//metricas customizadas
const postProductsDuration = new Trend('post_products_duration', true);
const postProductsRequests = new Counter('post_products_requests');
const postProductsFailures = new Rate('post_products_failures');
const postProductLastBodyLenght = new Gauge('post_products_last_body_length');


const produtos = new SharedArray('produtos', function() {
  return JSON.parse(open('../../fixtures/massa-dados-produtos.json'));
});


export const options = {
  vus: 3,
  duration: '30s',
};

export function setup() {
  const token = login();
  if (!token) throw new Error('Falha ao obter token de autenticação');
  return token;
}

export default function(token) {
  group('Cadastro de usuário', function () {
    const usuario = gerarUsuario();
    const resRegister = registerUser(usuario);

    check(resRegister, {
      'cadastro de usuário status é 201': (r) => r.status === 201
    });
  });

  group('Cadastro de produto', function () {
    const produto = produtos[Math.floor(Math.random() * produtos.length)];

    const resPostProducts = postProducts(token, produto);

    check(resPostProducts, {
      'status é 201': (r) => r.status === 201
    });

    postProductsDuration.add(resPostProducts.timings.duration);
    postProductsRequests.add(1);
    postProductsFailures.add(resPostProducts.status < 200 || resPostProducts.status >= 400);
    postProductLastBodyLenght.add(resPostProducts.body.length);
  });

  sleep(1);
}
