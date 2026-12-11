/** Foto local de fallback quando não há provedor de busca configurado. */
const LOCAL_IMAGES: Array<{ test: RegExp; url: string }> = [
  { test: /caf|grão|graos|graos/i, url: "/produtos/cafe.svg" },
  { test: /água|agua|garrafa|mineral/i, url: "/produtos/agua.svg" },
  { test: /papel|resma|folha|bloco|anota/i, url: "/produtos/papel.svg" },
  { test: /detergente|limpeza|álcool|alcool|sabão|sabao|cloro|limpa|luva/i, url: "/produtos/limpeza.svg" },
  { test: /fone|mouse|teclado|cabo|hdmi|notebook|computador|eletrôn|eletron/i, url: "/produtos/tech.svg" },
  { test: /caneta|grampeador|clips|escritório|escritorio|lápis|lapis/i, url: "/produtos/escritorio.svg" },
];

export function localProductImage(description: string): string {
  const term = description.trim();
  return LOCAL_IMAGES.find((entry) => entry.test.test(term))?.url ?? "/produtos/produto.svg";
}
