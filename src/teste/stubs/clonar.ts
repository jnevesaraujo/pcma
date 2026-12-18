/**
 * Cópia profunda que preserva o protótipo das classes. Os stubs de repositório
 * devolvem e guardam cópias, como faria uma base de dados: alterar um objecto
 * obtido não altera o que está "persistido" enquanto não se chamar actualizar().
 */
export function clonar<T>(valor: T): T {
  return clonarInterno(valor, new Map()) as T;
}

function clonarInterno(valor: unknown, vistos: Map<object, unknown>): unknown {
  if (valor === null || typeof valor !== "object") {
    return valor;
  }
  if (valor instanceof Date) {
    return new Date(valor.getTime());
  }
  if (vistos.has(valor)) {
    return vistos.get(valor);
  }
  if (Array.isArray(valor)) {
    const copia: unknown[] = [];
    vistos.set(valor, copia);
    for (const elemento of valor) {
      copia.push(clonarInterno(elemento, vistos));
    }
    return copia;
  }
  const copia = Object.create(Object.getPrototypeOf(valor)) as Record<string, unknown>;
  vistos.set(valor, copia);
  for (const chave of Object.keys(valor)) {
    copia[chave] = clonarInterno((valor as Record<string, unknown>)[chave], vistos);
  }
  return copia;
}
