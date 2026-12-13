import http from 'k6/http';
import exec from 'k6/execution';

const baseUrl = __ENV.BASE_URL || 'http://localhost:3000';

export function postProducts(token, produto) {
  const categoryId = Number(produto.categoryId.replace('cat-', ''));

  return http.post(
    `${baseUrl}/products`,
    JSON.stringify({
      name: `${produto.name}_${exec.vu.idInTest}_${exec.vu.iterationInInstance}_${Date.now()}`,
      description: produto.description,
      categoryId,
      price: Number(produto.price),
      stock: Number(produto.stock)
    }),
    {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    }
  );
}
