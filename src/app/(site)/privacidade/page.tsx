import type { Metadata } from "next";
import Link from "next/link";
import {
  Database,
  Fingerprint,
  LockKeyhole,
  Mail,
  Share2,
  ShieldCheck,
  Timer,
  UserCheck,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description:
    "Como o Estoqueia trata dados pessoais, com base na LGPD: finalidades, compartilhamento, retenção, segurança e direitos do titular.",
  alternates: { canonical: "/privacidade" },
};

const UPDATED = "11 de dezembro de 2026";

const SECTIONS = [
  { id: "controlador", label: "Quem trata os dados" },
  { id: "dados", label: "Dados coletados" },
  { id: "finalidades", label: "Finalidades e bases legais" },
  { id: "compartilhamento", label: "Compartilhamento" },
  { id: "retencao", label: "Retenção e exclusão" },
  { id: "seguranca", label: "Segurança" },
  { id: "lgpd", label: "Seus direitos (LGPD)" },
  { id: "cookies", label: "Cookies e armazenamento local" },
  { id: "contato", label: "Contato" },
];

export default function PrivacyPage() {
  return (
    <article className="animate-fade-up">
      <div className="rounded-2xl border border-[#d9e5cf] bg-[#f5faec] px-5 py-4">
        <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-brand-800">
          <ShieldCheck className="size-3.5" /> LGPD · Lei 13.709/2018
        </p>
        <h1 className="mt-1.5 text-3xl font-extrabold leading-tight tracking-[-0.04em] text-ink sm:text-[2.4rem]">
          Política de Privacidade
        </h1>
        <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-[#4f5f48]">
          Esta política explica, em linguagem direta, quais dados o Estoqueia trata, por quê, com quem
          compartilha e como você pode exercer seus direitos.
        </p>
        <p className="mt-2 text-[10.5px] font-semibold text-muted-ink">Última atualização: {UPDATED}</p>
      </div>

      <nav aria-label="Seções da política" className="mt-6 flex flex-wrap gap-1.5">
        {SECTIONS.map((section) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            className="rounded-full border border-line bg-white px-2.5 py-1 text-[10.5px] font-semibold text-[#4c5a53] transition hover:border-brand-200 hover:text-brand-700"
          >
            {section.label}
          </a>
        ))}
      </nav>

      <div className="mt-8 space-y-8">
        <section id="controlador" className="scroll-mt-24">
          <h2 className="text-lg font-extrabold tracking-tight text-ink">1. Quem trata os dados</h2>
          <div className="mt-2 space-y-2 text-[13.5px] leading-relaxed text-[#47554d]">
            <p>
              O <strong className="font-semibold text-ink">Estoqueia</strong> é o serviço de gestão de
              estoque usado pela empresa contratante. A empresa que cria a conta é a{" "}
              <strong className="font-semibold text-ink">controladora</strong> dos dados dos seus
              produtos, notas e equipe; o Estoqueia atua como{" "}
              <strong className="font-semibold text-ink">operador</strong>, tratando esses dados conforme
              as instruções da empresa.
            </p>
            <p>
              Dados de navegação e de conta necessários para operar o serviço são tratados pelo Estoqueia
              na qualidade de controlador.
            </p>
          </div>
        </section>

        <section id="dados" className="scroll-mt-24">
          <h2 className="text-lg font-extrabold tracking-tight text-ink">2. Dados coletados</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {[
              {
                icon: Fingerprint,
                title: "Cadastro e acesso",
                text: "Nome, e-mail, senha (armazenada cifrada pelo provedor de autenticação), empresa, papel e data de aceite dos termos.",
              },
              {
                icon: Database,
                title: "Operação do estoque",
                text: "Produtos, saldos, custos, preços, categorias, depósitos, movimentações, notas fiscais, itens e fotos enviadas.",
              },
              {
                icon: Share2,
                title: "Arquivos e imagens",
                text: "Fotos de produtos e notas fiscais, incluindo PDFs. No modo produção, ficam em armazenamento privado com URL assinada.",
              },
              {
                icon: Timer,
                title: "Registros técnicos",
                text: "Data e hora das ações, identificador do usuário responsável, endereço IP e logs de erro necessários para segurança.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-line bg-white p-4">
                <span className="grid size-8 place-items-center rounded-lg bg-brand-50 text-brand-700">
                  <item.icon className="size-4" />
                </span>
                <p className="mt-2 text-[12.5px] font-bold text-ink">{item.title}</p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{item.text}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[12.5px] leading-relaxed text-[#47554d]">
            Não solicitamos dados sensíveis (origem racial, convicção religiosa, saúde, biometria) nem
            dados de crianças e adolescentes. Se uma nota fiscal contiver dados pessoais de terceiros, a
            empresa contratante é responsável por ter base legal para tratá-los.
          </p>
        </section>

        <section id="finalidades" className="scroll-mt-24">
          <h2 className="text-lg font-extrabold tracking-tight text-ink">3. Finalidades e bases legais</h2>
          <div className="mt-3 overflow-hidden rounded-xl border border-line">
            <table className="w-full text-left text-[12px]">
              <thead>
                <tr className="bg-[#fafbf7]">
                  <th className="px-3 py-2 text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">Finalidade</th>
                  <th className="px-3 py-2 text-[9.5px] font-bold uppercase tracking-wide text-muted-foreground">Base legal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[
                  ["Criar e autenticar a conta, isolar empresas e operar o estoque", "Execução de contrato (art. 7º, V)"],
                  ["Enviar convites de equipe e avisos operacionais", "Execução de contrato e legítimo interesse (art. 7º, V e IX)"],
                  ["Ler notas fiscais com IA para sugerir itens", "Execução de contrato, com revisão humana antes de qualquer alteração"],
                  ["Prevenir fraude, abuso e incidentes de segurança", "Legítimo interesse (art. 7º, IX)"],
                  ["Cumprir obrigações legais e responder a autoridades", "Obrigação legal (art. 7º, II)"],
                  ["Comunicações de marketing, quando houver", "Consentimento (art. 7º, I), revogável a qualquer momento"],
                ].map(([purpose, basis]) => (
                  <tr key={purpose} className="bg-white">
                    <td className="px-3 py-2.5 leading-relaxed text-[#47554d]">{purpose}</td>
                    <td className="px-3 py-2.5 leading-relaxed text-[#47554d]">{basis}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section id="compartilhamento" className="scroll-mt-24">
          <h2 className="text-lg font-extrabold tracking-tight text-ink">4. Compartilhamento</h2>
          <div className="mt-2 space-y-2 text-[13.5px] leading-relaxed text-[#47554d]">
            <p>Não vendemos dados pessoais. Compartilhamos apenas o necessário com operadores de serviço:</p>
            <ul className="space-y-2">
              {[
                "Supabase — banco de dados, autenticação e armazenamento de arquivos.",
                "Vercel — hospedagem da aplicação e execução das rotas de servidor.",
                "Google Gemini — leitura de fotos e PDFs de notas fiscais, somente no servidor, sem expor chaves ao navegador.",
                "Provedor de e-mail transacional — envio de confirmação de conta, recuperação de senha e convites.",
                "Provedores de busca de imagens — quando a empresa usa a busca de fotos de produto.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 size-1 shrink-0 rounded-full bg-brand-600" />
                  {item}
                </li>
              ))}
            </ul>
            <p>
              Alguns desses provedores podem processar dados fora do Brasil. Nesses casos, a transferência
              internacional observa os arts. 33 a 36 da LGPD e as cláusulas contratuais dos fornecedores.
            </p>
            <p>
              Dados também podem ser acessados por pessoas autorizadas da própria empresa contratante,
              conforme o papel (Administrador ou Operador).
            </p>
          </div>
        </section>

        <section id="retencao" className="scroll-mt-24">
          <h2 className="text-lg font-extrabold tracking-tight text-ink">5. Retenção e exclusão</h2>
          <div className="mt-2 space-y-2 text-[13.5px] leading-relaxed text-[#47554d]">
            <p>
              Mantemos os dados enquanto a conta estiver ativa e pelo prazo necessário para cumprir
              obrigações legais, resolver disputas e manter a segurança do serviço.
            </p>
            <p>
              O usuário pode excluir a própria conta no painel, em{" "}
              <strong className="font-semibold text-ink">Configurações → Conta → Excluir minha conta</strong>.
              A exclusão remove o perfil e o vínculo com a empresa. Movimentações e notas fiscais que
              registram a operação da empresa podem permanecer, sem o vínculo pessoal, para preservar o
              histórico contábil e fiscal.
            </p>
            <p>
              A empresa contratante pode solicitar a exclusão definitiva de todos os dados da conta pelo
              canal de contato. A exportação completa em JSON está disponível em{" "}
              <strong className="font-semibold text-ink">Configurações → Exportar</strong>.
            </p>
          </div>
        </section>

        <section id="seguranca" className="scroll-mt-24">
          <h2 className="text-lg font-extrabold tracking-tight text-ink">6. Segurança</h2>
          <div className="mt-2 space-y-2 text-[13.5px] leading-relaxed text-[#47554d]">
            <p>Adotamos medidas técnicas e administrativas para proteger os dados, incluindo:</p>
            <ul className="space-y-2">
              {[
                "Row Level Security no PostgreSQL em todas as tabelas, com validação de vínculo por empresa.",
                "Políticas de acesso por papel (Administrador e Operador) e funções atômicas para operações críticas.",
                "Bucket privado para notas fiscais, com URLs assinadas e expiração.",
                "Chaves de IA e de serviço mantidas apenas no servidor, nunca no navegador.",
                "HTTPS obrigatório, cabeçalhos de segurança e validação de dados com Zod.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <LockKeyhole className="mt-0.5 size-3.5 shrink-0 text-brand-600" />
                  {item}
                </li>
              ))}
            </ul>
            <p>
              Nenhum sistema é totalmente imune. Em caso de incidente de segurança relevante, a empresa
              contratante e os titulares afetados serão comunicados conforme a LGPD.
            </p>
          </div>
        </section>

        <section id="lgpd" className="scroll-mt-24">
          <h2 className="text-lg font-extrabold tracking-tight text-ink">7. Seus direitos (LGPD)</h2>
          <div className="mt-2 text-[13.5px] leading-relaxed text-[#47554d]">
            <p>Você pode solicitar, a qualquer momento:</p>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {[
                "Confirmação de que tratamos seus dados",
                "Acesso aos dados e cópia em formato legível",
                "Correção de dados incompletos ou desatualizados",
                "Anonimização, bloqueio ou eliminação de dados desnecessários",
                "Portabilidade dos dados a outro fornecedor",
                "Eliminação dos dados tratados com consentimento",
                "Informação sobre compartilhamentos",
                "Revogação do consentimento",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <UserCheck className="mt-0.5 size-3.5 shrink-0 text-brand-600" />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-3">
              Para exercer um direito, use o canal de contato abaixo. Responderemos nos prazos da LGPD. Se
              você for membro de uma equipe, parte dos dados pertence à empresa contratante e o pedido pode
              ser direcionado a ela.
            </p>
          </div>
        </section>

        <section id="cookies" className="scroll-mt-24">
          <h2 className="text-lg font-extrabold tracking-tight text-ink">8. Cookies e armazenamento local</h2>
          <div className="mt-2 space-y-2 text-[13.5px] leading-relaxed text-[#47554d]">
            <p>
              Usamos cookies estritamente necessários para manter a sessão autenticada e proteger o acesso.
              Não usamos cookies de publicidade.
            </p>
            <p>
              No <strong className="font-semibold text-ink">modo demonstração</strong>, os dados fictícios
              ficam apenas no <code className="rounded bg-[#eef1ea] px-1 py-0.5 font-mono text-[11px]">localStorage</code>{" "}
              do seu navegador e não são enviados para servidores. Você pode apagá-los limpando os dados do
              site.
            </p>
          </div>
        </section>

        <section id="contato" className="scroll-mt-24">
          <h2 className="text-lg font-extrabold tracking-tight text-ink">9. Contato</h2>
          <div className="mt-2 rounded-xl border border-line bg-white p-4">
            <p className="flex items-center gap-2 text-[13px] font-bold text-ink">
              <Mail className="size-4 text-brand-600" /> Encarregado de proteção de dados (DPO)
            </p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[#47554d]">
              Para dúvidas, solicitações ou incidentes envolvendo dados pessoais, escreva para{" "}
              <a href="mailto:privacidade@estoqueia.com.br" className="font-semibold text-brand-700 hover:underline">
                privacidade@estoqueia.com.br
              </a>
              . Responderemos em até 15 dias, prorrogáveis mediante justificativa.
            </p>
          </div>
        </section>
      </div>

      <div className="mt-10 flex flex-wrap gap-2 border-t border-line pt-6">
        <Link href="/termos" className="text-[12px] font-semibold text-brand-700 hover:underline">
          Termos de Uso
        </Link>
        <span className="text-[12px] text-muted-foreground">·</span>
        <Link href="/ajuda" className="text-[12px] font-semibold text-brand-700 hover:underline">
          Central de ajuda
        </Link>
        <span className="text-[12px] text-muted-foreground">·</span>
        <Link href="/" className="text-[12px] font-semibold text-brand-700 hover:underline">
          Voltar ao site
        </Link>
      </div>
    </article>
  );
}
