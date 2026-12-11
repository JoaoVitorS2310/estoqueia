import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  CircleHelp,
  FileSpreadsheet,
  Keyboard,
  LifeBuoy,
  Package,
  ScanBarcode,
  Settings,
  ShieldCheck,
  Smartphone,
  Users,
  Warehouse,
} from "lucide-react";
import { StartDemoButton } from "@/components/app/start-demo-button";

export const metadata: Metadata = {
  title: "Central de ajuda",
  description: "Passo a passo para importar estoque, fotografar notas, movimentar produtos e configurar a equipe.",
  alternates: { canonical: "/ajuda" },
};

const TOPICS = [
  { id: "primeiros-passos", label: "Primeiros passos", icon: LifeBuoy },
  { id: "importar", label: "Importar estoque", icon: FileSpreadsheet },
  { id: "notas", label: "Nota por foto", icon: Camera },
  { id: "produtos", label: "Produtos", icon: Package },
  { id: "movimentacoes", label: "Movimentações", icon: ScanBarcode },
  { id: "equipe", label: "Equipe e papéis", icon: Users },
  { id: "configuracoes", label: "Configurações", icon: Settings },
  { id: "lgpd", label: "Privacidade e LGPD", icon: ShieldCheck },
];

const FAQ = [
  {
    section: "primeiros-passos",
    question: "Por onde começo?",
    answer:
      "Crie a conta da empresa, que já nasce como Administrador. Depois escolha um caminho: importar a planilha do sistema antigo, cadastrar produtos manualmente ou fotografar a primeira nota fiscal. O dashboard mostra o que falta.",
  },
  {
    section: "primeiros-passos",
    question: "Preciso instalar algo?",
    answer:
      "Não. O Estoqueia abre no navegador. No celular, use “Adicionar à tela inicial” para instalar como aplicativo (PWA) e acessar mais rápido. A câmera funciona em HTTPS.",
  },
  {
    section: "primeiros-passos",
    question: "O modo demonstração usa dados reais?",
    answer:
      "Não. Quando o ambiente não tem Supabase configurado, o app abre com a empresa fictícia Casa Verde Suprimentos e guarda tudo no localStorage do navegador. Você pode zerar os dados limpando os dados do site.",
  },
  {
    section: "importar",
    question: "Quais formatos de arquivo posso importar?",
    answer:
      "CSV, XLSX, XLS e JSON. Também é possível apontar para uma planilha do Google Sheets compartilhada como “qualquer pessoa com o link” (leitor).",
  },
  {
    section: "importar",
    question: "Como preparar a planilha?",
    answer:
      "Coloque os títulos na primeira linha (nome, sku, código de barras, quantidade, custo, preço, categoria, unidade, estoque mínimo, validade) e uma linha por produto. Baixe o modelo CSV na tela de importação para começar certo.",
  },
  {
    section: "importar",
    question: "O que acontece com produtos duplicados?",
    answer:
      "Antes de confirmar, você escolhe: atualizar cadastro e saldo, somar ao saldo existente ou ignorar duplicados. A checagem usa código de barras, SKU e nome, tanto no catálogo quanto dentro do próprio arquivo.",
  },
  {
    section: "importar",
    question: "Linhas com erro impedem a importação?",
    answer:
      "Não. Cada linha é validada individualmente. As linhas válidas entram e as com erro ficam de fora, com o motivo exibido na tela e a opção de baixar um relatório para corrigir.",
  },
  {
    section: "notas",
    question: "Como funciona a leitura da nota fiscal?",
    answer:
      "A foto ou o PDF é enviado para a rota de IA no servidor, que devolve fornecedor, CNPJ, número, data e itens em JSON. Nada entra no estoque antes de você revisar e confirmar. Se a IA não estiver configurada, é possível digitar ou colar os itens e usar a foto como comprovante.",
  },
  {
    section: "notas",
    question: "Posso fotografar um cupom fiscal?",
    answer:
      "Sim. O prompt da IA cobre DANFE, NFC-e, NF-e e cupons fiscais. Fotos escuras, cortadas ou tortas reduzem a precisão — enquadre a nota inteira e evite sombras.",
  },
  {
    section: "notas",
    question: "Produto da nota que ainda não existe no catálogo?",
    answer:
      "Ele é criado automaticamente na confirmação, com código de barras, unidade, custo e a quantidade da nota. Você pode ajustar categoria, preço de venda, estoque mínimo e foto na própria revisão.",
  },
  {
    section: "notas",
    question: "Onde fica o arquivo da nota?",
    answer:
      "No modo produção, em bucket privado do Supabase, acessível por URL assinada que expira. No modo demonstração, apenas como prévia comprimida no navegador.",
  },
  {
    section: "produtos",
    question: "Como altero o saldo de um produto?",
    answer:
      "O saldo muda apenas por movimentações: entrada, saída, ajuste de inventário, perda ou devolução. Na tela do produto, use “Movimentar”. Para corrigir o saldo, escolha “Ajuste” e informe a quantidade contada.",
  },
  {
    section: "produtos",
    question: "Excluir produto apaga o histórico?",
    answer:
      "Não. A exclusão é lógica: o produto sai do catálogo, mas movimentações e notas fiscais continuam guardadas. Apenas Administradores podem excluir.",
  },
  {
    section: "produtos",
    question: "A IA pode sugerir nome e categoria?",
    answer:
      "Sim. Na foto principal do produto, use “Sugerir nome e categoria com IA”. A sugestão aparece para você aplicar ou descartar; a IA não grava nada sozinha.",
  },
  {
    section: "movimentacoes",
    question: "Como usar o scanner de código de barras?",
    answer:
      "Toque no botão central da navegação ou em “Escanear”. A leitura acontece no aparelho (BarcodeDetector, com fallback para ZXing). Se a câmera não abrir, digite o código manualmente — o campo aceita EAN e SKU.",
  },
  {
    section: "movimentacoes",
    question: "Preciso informar motivo?",
    answer:
      "Perda e devolução exigem descrição. Entrada, saída e ajuste aceitam motivo opcional, mas preencher ajuda na auditoria. Todo registro guarda responsável, data, saldo anterior e saldo novo.",
  },
  {
    section: "movimentacoes",
    question: "Consigo exportar o histórico?",
    answer:
      "Sim. Na tela de movimentações, exporte a seleção filtrada em CSV ou PDF. Em Configurações → Exportar há também o catálogo em CSV, o inventário em PDF e todos os dados em JSON.",
  },
  {
    section: "equipe",
    question: "Qual a diferença entre Administrador e Operador?",
    answer:
      "Administrador gerencia produtos, configurações, depósitos, categorias, equipe e pode excluir produtos. Operador consulta o catálogo, registra movimentações, importa estoque e confirma notas, mas não gerencia a empresa.",
  },
  {
    section: "equipe",
    question: "Como convido uma pessoa?",
    answer:
      "Em Equipe, informe o e-mail e o papel. Com o envio de e-mail configurado, a pessoa recebe o link; sem isso, copie o link do convite e envie manualmente. O convite expira em 7 dias.",
  },
  {
    section: "equipe",
    question: "Uma pessoa pode participar de mais de uma empresa?",
    answer:
      "O modelo do banco permite vínculo por empresa, mas a interface atual trabalha com o vínculo ativo. Para trocar de empresa, use o login correspondente ao convite.",
  },
  {
    section: "configuracoes",
    question: "Como funcionam os alertas de estoque baixo?",
    answer:
      "Você define e-mail e WhatsApp e liga os canais. O alerta considera produtos com saldo igual ou abaixo do mínimo. O envio real depende do serviço de e-mail transacional configurado no servidor.",
  },
  {
    section: "configuracoes",
    question: "Preciso usar mais de um depósito?",
    answer:
      "Não. O recurso é opcional. Com um único depósito, ele é o principal e o destino padrão das notas e importações. Para separar loja e depósito, crie quantos precisar e escolha o destino em cada movimentação.",
  },
  {
    section: "lgpd",
    question: "Como exporto ou excluo meus dados?",
    answer:
      "Em Configurações → Exportar, baixe CSV, PDF e JSON. Em Configurações → Conta, exclua a conta digitando EXCLUIR. A exclusão remove perfil e vínculo; o histórico operacional da empresa pode permanecer sem vínculo pessoal.",
  },
  {
    section: "lgpd",
    question: "Onde leio a política de privacidade?",
    answer:
      "A Política de Privacidade detalha dados, finalidades, compartilhamento, retenção, segurança e direitos do titular. Há também os Termos de Uso. Ambos ficam disponíveis no rodapé do site e no menu da conta.",
  },
  {
    section: "lgpd",
    question: "As chaves da IA ficam expostas?",
    answer:
      "Não. As chamadas ao Gemini acontecem apenas em rotas de servidor. O navegador nunca recebe a chave. A rota valida a sessão e aplica limite de uso.",
  },
];

export default function HelpPage() {
  return (
    <div className="animate-fade-up">
      <div className="relative overflow-hidden rounded-2xl bg-ink px-5 py-8 text-white sm:px-8">
        <div className="pointer-events-none absolute inset-0 hero-grid opacity-50" />
        <div className="pointer-events-none absolute -right-16 -top-20 size-64 rounded-full bg-lime/15 blur-3xl" />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-lime">
            <CircleHelp className="size-3" /> Central de ajuda
          </span>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight tracking-[-0.04em] sm:text-[2.4rem]">
            Do zero ao estoque girando.
          </h1>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-white/65">
            Respostas curtas para as dúvidas que aparecem no balcão, no depósito e na hora de fechar o mês.
          </p>
          <div className="mt-4">
            <StartDemoButton variant="lime" size="default" label="Abrir demonstração" />
          </div>
        </div>
      </div>

      <nav aria-label="Tópicos de ajuda" className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TOPICS.map((topic) => (
          <a
            key={topic.id}
            href={`#${topic.id}`}
            className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-[11.5px] font-semibold text-[#4c5a53] transition hover:border-brand-200 hover:text-brand-700"
          >
            <topic.icon className="size-3.5 text-brand-600" />
            {topic.label}
          </a>
        ))}
      </nav>

      <div className="mt-8 space-y-8">
        {TOPICS.map((topic) => {
          const items = FAQ.filter((item) => item.section === topic.id);
          if (!items.length) return null;
          return (
            <section key={topic.id} id={topic.id} className="scroll-mt-24">
              <h2 className="flex items-center gap-2 text-[17px] font-extrabold tracking-tight text-ink">
                <span className="grid size-7 place-items-center rounded-lg bg-brand-50 text-brand-700">
                  <topic.icon className="size-3.5" />
                </span>
                {topic.label}
              </h2>
              <div className="mt-3 divide-y divide-line rounded-xl border border-line bg-white px-4">
                {items.map((item) => (
                  <details key={item.question} className="group py-3.5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[13px] font-bold text-ink">
                      {item.question}
                      <span className="grid size-5 shrink-0 place-items-center rounded-full border border-line text-muted-foreground transition group-open:rotate-45">
                        +
                      </span>
                    </summary>
                    <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-muted-foreground">{item.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          );
        })}

        <section id="atalhos" className="scroll-mt-24">
          <h2 className="text-[17px] font-extrabold tracking-tight text-ink">Atalhos úteis</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {[
              { href: "/importar", icon: FileSpreadsheet, title: "Importar estoque", text: "CSV, Excel, JSON ou Google Sheets" },
              { href: "/notas/nova", icon: Camera, title: "Nova nota por foto", text: "IA lê os itens e você revisa" },
              { href: "/movimentacoes?scanner=1", icon: ScanBarcode, title: "Scanner de saída", text: "Código de barras pela câmera" },
              { href: "/produtos/novo", icon: Package, title: "Cadastrar produto", text: "Com foto e sugestão por IA" },
              { href: "/equipe", icon: Users, title: "Equipe", text: "Convites e papéis (admin)" },
              { href: "/configuracoes", icon: Warehouse, title: "Configurações", text: "Alertas, depósitos e exportação" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group flex items-center gap-3 rounded-xl border border-line bg-white p-3.5 transition hover:border-brand-200 hover:bg-[#fbfcf8]"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">
                  <link.icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[12.5px] font-bold text-ink">{link.title}</span>
                  <span className="block text-[10.5px] text-muted-foreground">{link.text}</span>
                </span>
                <ArrowRight className="size-3.5 text-muted-foreground" />
              </Link>
            ))}
          </div>
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line bg-white p-4">
            <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-ink">
              <Smartphone className="size-3.5 text-brand-700" /> Câmera não abre no celular
            </p>
            <ul className="mt-1.5 space-y-1 text-[11.5px] leading-relaxed text-muted-foreground">
              <li>• Confirme que o site está em HTTPS e que a permissão de câmera foi liberada no navegador.</li>
              <li>• No iPhone, use Safari atualizado; o app instalado na tela inicial também acessa a câmera.</li>
              <li>• Se o código de barras não for lido, digite manualmente — o campo aceita EAN e SKU.</li>
            </ul>
          </div>
          <div className="rounded-xl border border-line bg-white p-4">
            <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-ink">
              <Keyboard className="size-3.5 text-brand-700" /> Leitura da nota falhou
            </p>
            <ul className="mt-1.5 space-y-1 text-[11.5px] leading-relaxed text-muted-foreground">
              <li>• Envie uma foto mais nítida, com a nota inteira e sem sombra.</li>
              <li>• PDFs do fornecedor costumam ser mais precisos que fotos.</li>
              <li>• Sem IA configurada, digite ou cole os itens — o fluxo de entrada é o mesmo.</li>
            </ul>
          </div>
        </section>

        <section className="rounded-xl border border-[#d9e5cf] bg-[#f5faec] p-4">
          <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-ink">
            <LifeBuoy className="size-3.5 text-brand-700" /> Não encontrou a resposta?
          </p>
          <p className="mt-1 max-w-xl text-[11.5px] leading-relaxed text-[#5b6a54]">
            Fale com o administrador da sua empresa ou use o canal de contato informado na contratação. Para
            assuntos de privacidade, escreva para{" "}
            <a href="mailto:privacidade@estoqueia.com.br" className="font-semibold text-brand-700 hover:underline">
              privacidade@estoqueia.com.br
            </a>
            .
          </p>
          <div className="mt-2.5 flex flex-wrap gap-3">
            <Link href="/privacidade" className="text-[11.5px] font-semibold text-brand-700 hover:underline">
              Política de Privacidade
            </Link>
            <Link href="/termos" className="text-[11.5px] font-semibold text-brand-700 hover:underline">
              Termos de Uso
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
