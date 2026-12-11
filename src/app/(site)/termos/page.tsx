import type { Metadata } from "next";
import Link from "next/link";
import { FileCheck2, Scale } from "lucide-react";

export const metadata: Metadata = {
  title: "Termos de Uso",
  description: "Condições de uso do Estoqueia: conta, responsabilidades, dados, propriedade e encerramento.",
  alternates: { canonical: "/termos" },
};

const UPDATED = "11 de dezembro de 2026";

export default function TermsPage() {
  return (
    <article className="animate-fade-up">
      <div className="rounded-2xl border border-line bg-white px-5 py-4">
        <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.12em] text-brand-600">
          <Scale className="size-3.5" /> Condições de uso
        </p>
        <h1 className="mt-1.5 text-3xl font-extrabold leading-tight tracking-[-0.04em] text-ink sm:text-[2.4rem]">
          Termos de Uso
        </h1>
        <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
          Ao criar uma conta ou usar o Estoqueia, você concorda com estas condições. Leia com atenção —
          elas definem responsabilidades da empresa contratante e de cada usuário.
        </p>
        <p className="mt-2 text-[10.5px] font-semibold text-muted-foreground">Última atualização: {UPDATED}</p>
      </div>

      <div className="mt-8 space-y-7 text-[13.5px] leading-relaxed text-[#47554d]">
        <section>
          <h2 className="text-lg font-extrabold tracking-tight text-ink">1. O serviço</h2>
          <p className="mt-2">
            O Estoqueia é um software como serviço (SaaS) para gestão de estoque multiempresa. Ele permite
            cadastrar produtos, registrar movimentações, importar planilhas, ler notas fiscais com apoio de
            inteligência artificial e acompanhar indicadores pelo navegador ou como aplicativo instalável
            (PWA).
          </p>
          <p className="mt-2">
            Recursos de IA são auxiliares: toda leitura de nota passa por uma tela de revisão e só altera o
            estoque após confirmação humana.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-extrabold tracking-tight text-ink">2. Conta e equipe</h2>
          <ul className="mt-2 space-y-2">
            {[
              "A conta pertence à empresa contratante. Quem cria a conta entra como Administrador.",
              "Administradores podem convidar pessoas por e-mail, alterar papéis e remover acessos.",
              "Cada usuário é responsável por manter a senha em sigilo e por avisar sobre uso indevido.",
              "É proibido compartilhar login entre pessoas. Operadores têm acesso restrito às funções do seu papel.",
              "A empresa contratante deve manter ao menos um Administrador ativo.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-brand-600" />
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-extrabold tracking-tight text-ink">3. Uso aceitável</h2>
          <p className="mt-2">Você concorda em não:</p>
          <ul className="mt-2 space-y-2">
            {[
              "Usar o serviço para fins ilícitos, fraude ou violação de direitos de terceiros.",
              "Tentar acessar dados de outra empresa, contornar o isolamento por RLS ou sondar vulnerabilidades sem autorização.",
              "Enviar arquivos maliciosos, conteúdo ilegal ou dados sensíveis sem base legal.",
              "Sobrecarregar a infraestrutura, automatizar acessos de forma abusiva ou revender o serviço sem contrato.",
              "Usar a leitura por IA para processar documentos que você não tem direito de tratar.",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-brand-600" />
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="text-lg font-extrabold tracking-tight text-ink">4. Dados e privacidade</h2>
          <p className="mt-2">
            O tratamento de dados pessoais segue a{" "}
            <Link href="/privacidade" className="font-semibold text-brand-700 hover:underline">
              Política de Privacidade
            </Link>
            , parte integrante destes termos. A empresa contratante é controladora dos dados operacionais que
            insere; o Estoqueia atua como operador.
          </p>
          <p className="mt-2">
            A empresa pode exportar os dados a qualquer momento em CSV, PDF e JSON. A exclusão de conta está
            disponível no painel e observa os prazos legais de retenção.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-extrabold tracking-tight text-ink">5. Conteúdo e propriedade intelectual</h2>
          <p className="mt-2">
            Os dados inseridos pela empresa (produtos, notas, imagens) continuam pertencendo a ela. O
            Estoqueia detém os direitos sobre o software, a marca, o layout e a documentação. É vedado copiar,
            modificar ou distribuir o código sem autorização escrita.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-extrabold tracking-tight text-ink">6. Disponibilidade e suporte</h2>
          <p className="mt-2">
            Trabalhamos para manter o serviço disponível, mas ele pode passar por manutenções programadas ou
            interrupções de fornecedores de infraestrutura. Não há garantia de operação ininterrupta ou de
            prazo de resposta além do que estiver definido no contrato da empresa.
          </p>
          <p className="mt-2">
            O suporte é prestado pelos canais informados na contratação. A central de ajuda reúne os
            procedimentos de uso.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-extrabold tracking-tight text-ink">7. Planos e condições comerciais</h2>
          <p className="mt-2">
            Eventuais valores, limites de uso, prazos e condições comerciais são os informados na proposta ou
            no contrato da empresa contratante. Estes termos não estabelecem preço, garantia comercial ou
            nível de serviço por si só.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-extrabold tracking-tight text-ink">8. Encerramento</h2>
          <p className="mt-2">
            A conta pode ser encerrada a pedido da empresa ou em caso de violação destes termos. Antes do
            encerramento, recomendamos exportar os dados. O Estoqueia pode suspender o acesso para investigar
            uso indevido, fraude ou risco de segurança, comunicando a empresa sempre que possível.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-extrabold tracking-tight text-ink">9. Limitação de responsabilidade</h2>
          <p className="mt-2">
            O Estoqueia não responde por decisões de negócio tomadas a partir dos dados, por erros de
            digitação, por informações incorretas em notas fiscais ou por indisponibilidades fora do seu
            controle. A empresa contratante é responsável pela conferência dos saldos e pela guarda dos
            documentos fiscais originais.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-extrabold tracking-tight text-ink">10. Alterações e foro</h2>
          <p className="mt-2">
            Estes termos podem ser atualizados para refletir mudanças no serviço ou na lei. A versão vigente
            fica sempre nesta página, com a data de atualização. Aplicam-se as leis brasileiras; eventuais
            controvérsias serão resolvidas no foro definido no contrato da empresa contratante.
          </p>
        </section>

        <section className="rounded-xl border border-line bg-white p-4">
          <h2 className="flex items-center gap-2 text-[15px] font-extrabold tracking-tight text-ink">
            <FileCheck2 className="size-4 text-brand-600" /> Dúvidas sobre os termos
          </h2>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
            Escreva para{" "}
            <a href="mailto:contato@estoqueia.com.br" className="font-semibold text-brand-700 hover:underline">
              contato@estoqueia.com.br
            </a>
            . Para assuntos de privacidade, use{" "}
            <a href="mailto:privacidade@estoqueia.com.br" className="font-semibold text-brand-700 hover:underline">
              privacidade@estoqueia.com.br
            </a>
            .
          </p>
        </section>
      </div>

      <div className="mt-10 flex flex-wrap gap-2 border-t border-line pt-6">
        <Link href="/privacidade" className="text-[12px] font-semibold text-brand-700 hover:underline">
          Política de Privacidade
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
