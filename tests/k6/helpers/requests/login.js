import http from 'k6/http';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

// Credenciais padrão podem ser sobrescritas por variáveis de ambiente:
// k6 run -e ADMIN_EMAIL=... -e ADMIN_PASSWORD=... <script>
export function login(
  email = __ENV.ADMIN_EMAIL || 'admin@ecommerce.local',
  password = __ENV.ADMIN_PASSWORD || '123456'
) {
  const res = http.post(
    `${baseUrl}/auth/login`,
    JSON.stringify({ email, password }),
    {
      headers: {
        'Content-Type': 'application/json'
      }
    }
  );

  return res.json('token');
}
