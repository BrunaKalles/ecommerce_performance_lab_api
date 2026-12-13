import http from 'k6/http';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

export function registerUser(usuario) {
  return http.post(
    `${baseUrl}/auth/register`,
    JSON.stringify({
      name: usuario.name,
      email: usuario.email,
      password: usuario.password,
    }),
    {
      headers: {
        'Content-Type': 'application/json',
      },
    }
  );
}
