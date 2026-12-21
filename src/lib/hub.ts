export type HubModule = {
  key: string;
  title: string;
  subtitle: string;
  icon: string;
  tone: "blue" | "red" | "purple" | "green";
  tool?: string;
  items: Array<{ label: string; href?: string; kind?: string; tool?: string; note?: string }>;
};

export const HUB_MODULES: HubModule[] = [
  {
    key: "cadastro", title: "Cadastro", subtitle: "Clientes, produtos e parceiros", icon: "users", tone: "blue",
    items: [
      { label: "Clientes", href: "/clientes" },
      { label: "Produtos", href: "/produtos" },
      { label: "Fornecedores", kind: "supplier" },
      { label: "Transportadoras", kind: "carrier" },
      { label: "Representantes", kind: "representative" },
      { label: "Localidades", kind: "location" },
      { label: "Plano de Vendas", kind: "salesplan" },
    ],
  },
  {
    key: "faturamento", title: "Faturamento", subtitle: "Pedidos, orçamentos e notas", icon: "receipt", tone: "blue",
    items: [
      { label: "Pedidos", kind: "order" },
      { label: "Orçamentos", kind: "budget" },
      { label: "Notas Fiscais", href: "/notas" },
      { label: "Nova nota por foto", href: "/notas/nova" },
    ],
  },
  {
    key: "licitacoes", title: "Licitações", subtitle: "Editais, empenhos e pregões", icon: "gavel", tone: "blue",
    items: [
      { label: "Painel de controle", href: "/central/licitacoes" },
      { label: "Cadastro de licitações", kind: "tender-registry" },
      { label: "Editais", kind: "edital" },
      { label: "Empenhos", kind: "empenho" },
      { label: "Pré-pedidos", kind: "prepedido" },
      { label: "Grupos de produtos", kind: "product-group" },
    ],
  },
  {
    key: "relatorios", title: "Relatórios", subtitle: "Clientes, produtos e gerenciais", icon: "chart", tone: "blue",
    items: [
      { label: "Clientes", href: "/relatorios?tipo=clientes" },
      { label: "Produtos", href: "/relatorios?tipo=produtos" },
      { label: "Fornecedores", href: "/relatorios?tipo=fornecedores" },
      { label: "Gerenciais", href: "/relatorios?tipo=gerenciais" },
      { label: "Análises", href: "/relatorios?tipo=analises" },
    ],
  },
  {
    key: "financas", title: "Finanças", subtitle: "Contas, banco e crédito", icon: "wallet", tone: "blue",
    items: [
      { label: "Contas a pagar", kind: "payable" },
      { label: "Contas a receber", kind: "receivable" },
      { label: "Controle bancário", kind: "bank" },
      { label: "Devolução de mercadorias", kind: "return" },
      { label: "Crédito/débito", kind: "credit" },
      { label: "Fiados", href: "/fiados" },
    ],
  },
  {
    key: "sistema", title: "Sistema", subtitle: "Parâmetros e segurança", icon: "settings", tone: "blue",
    items: [
      { label: "Dados da empresa", href: "/configuracoes" },
      { label: "Numerações", kind: "numbering" },
      { label: "Parâmetros", kind: "parameter" },
      { label: "Feriados", kind: "holiday" },
      { label: "E-mail", href: "/configuracoes?aba=alertas" },
      { label: "Backup", href: "/configuracoes?aba=exportar" },
      { label: "Equipe", href: "/equipe" },
    ],
  },
  {
    key: "estatisticas", title: "Estatísticas", subtitle: "Vendas, compras e crescimento", icon: "bars", tone: "blue",
    items: [
      { label: "Vendas", href: "/estatisticas?tipo=vendas" },
      { label: "Compras", href: "/estatisticas?tipo=compras" },
      { label: "Comparativo", href: "/estatisticas?tipo=comparativo" },
      { label: "Crescimento", href: "/estatisticas?tipo=crescimento" },
    ],
  },
  {
    key: "fisco", title: "Fisco", subtitle: "Entradas, saídas e livros", icon: "file", tone: "blue",
    items: [
      { label: "Entradas", href: "/movimentacoes?tipo=entrada" },
      { label: "Saídas", href: "/movimentacoes?tipo=saida" },
      { label: "Livros fiscais", kind: "fiscal-book" },
      { label: "CFOP", kind: "cfop" },
      { label: "Parâmetros NF", kind: "nf-parameter" },
    ],
  },
  {
    key: "ia", title: "IA", subtitle: "Leitura de notas e fotos", icon: "brain", tone: "purple",
    items: [
      { label: "Ler nota fiscal", href: "/notas/nova" },
      { label: "Cadastrar produto", href: "/produtos/novo" },
      { label: "Assistente de estoque", tool: "assistant" },
    ],
  },
  {
    key: "sobre", title: "Sobre o Estoqueia", subtitle: "Versão e ajuda", icon: "info", tone: "green",
    items: [
      { label: "Ajuda", href: "/ajuda" },
      { label: "Privacidade", href: "/privacidade" },
      { label: "Termos", href: "/termos" },
    ],
  },
  {
    key: "descontos", title: "Calcular Descontos", subtitle: "6 descontos em cascata", icon: "tag", tone: "red", tool: "discounts",
    items: [{ label: "Calcular", tool: "discounts" }],
  },
  {
    key: "precos", title: "Consulta de Preços", subtitle: "Busque e simule valores", icon: "search", tone: "red", tool: "prices",
    items: [{ label: "Consultar", tool: "prices" }],
  },
  {
    key: "calculadora", title: "Calculadora", subtitle: "Contas rápidas", icon: "calculator", tone: "red", tool: "calculator",
    items: [{ label: "Abrir", tool: "calculator" }],
  },
  {
    key: "lembretes", title: "Lembretes", subtitle: "Anotações e tarefas", icon: "bell", tone: "red", tool: "reminders",
    items: [{ label: "Abrir", tool: "reminders" }],
  },
  {
    key: "calendario", title: "Calendário", subtitle: "Compromissos e vencimentos", icon: "calendar", tone: "red", tool: "calendar",
    items: [{ label: "Abrir", tool: "calendar" }],
  },
];
