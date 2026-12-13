import exec from 'k6/execution';

// Sufixo único no teste inteiro:
// - vu.idInTest é único por VU em todo o teste
// - vu.iterationInInstance é incremental por VU (inclusive entre cenários)
// - Date.now() + aleatório evitam colisão entre execuções diferentes
//   (a API guarda dados em memória até o servidor reiniciar)
export function uniqueSuffix() {
  const random = Math.random().toString(36).substring(2, 6);
  return `${exec.vu.idInTest}_${exec.vu.iterationInInstance}_${Date.now()}_${random}`;
}

// Deve ser chamada dentro da default function (fase VU),
// e não no init ou no setup, para gerar dados novos a cada iteração.
export function gerarUsuario() {
  const suffix = uniqueSuffix();

  return {
    name: `Usuario Teste ${suffix}`,
    email: `user_${suffix}@teste.local`,
    password: '123456',
  };
}
