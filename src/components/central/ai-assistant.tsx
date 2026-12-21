"use client";

import { useMemo, useState } from "react";
import { Copy, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppData } from "@/components/providers/app-provider";

const SUGGESTIONS = [
  "O que está com estoque baixo?",
  "Quais produtos tiveram mais saídas?",
  "Quem está devendo e quanto?",
  "Quanto tenho em estoque?",
  "Quais notas foram registradas?",
];

export function AiAssistant({ onClose }: { onClose: () => void }) {
  const data = useAppData();
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const snapshot = useMemo(() => ({
    company: data.company.name,
    products: data.products.slice(0, 40).map((product) => ({
      name: product.name,
      sku: product.sku,
      stock: product.stock,
      minStock: product.minStock,
      price: product.price,
      cost: product.cost,
      expiryDate: product.expiryDate,
    })),
    movements: data.movements.slice(0, 60).map((movement) => ({
      type: movement.type,
      productName: movement.productName,
      quantity: movement.quantity,
      createdAt: movement.createdAt.slice(0, 10),
      customerName: movement.customerName,
    })),
    invoices: data.invoices.slice(0, 30).map((invoice) => ({
      number: invoice.number,
      supplierName: invoice.supplierName,
      total: invoice.total,
      issueDate: invoice.issueDate,
    })),
    customers: data.customers.slice(0, 40).map((customer) => customer.name),
    debts: data.debts.slice(0, 30).map((debt) => ({
      customerName: debt.customerName,
      description: debt.description,
      amount: debt.amount,
      dueDate: debt.dueDate,
      status: debt.status,
    })),
  }), [data]);

  const ask = async (text: string) => {
    const value = text.trim();
    if (value.length < 3) {
      toast.error("Escreva uma pergunta com pelo menos 3 caracteres.");
      return;
    }
    setQuestion(value);
    setAnswer("");
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: value, snapshot }),
      });
      const json = (await response.json()) as { answer?: string; error?: string };
      if (!response.ok) throw new Error(json.error ?? "Não foi possível responder.");
      setAnswer(json.answer ?? "");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível responder.");
    } finally {
      setLoading(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(answer);
      toast.success("Resposta copiada.");
    } catch {
      toast.error("Não foi possível copiar a resposta.");
    }
  };

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-ink/45 p-3 backdrop-blur-[3px]" onClick={onClose}>
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-pop" onClick={(event) => event.stopPropagation()}>
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-brand-600" />
            <h2 className="text-base font-extrabold text-ink">Assistente de estoque</h2>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>Fechar</Button>
        </div>
        <div className="max-h-[75dvh] space-y-3 overflow-y-auto p-5">
          <p className="text-[11.5px] leading-relaxed text-muted-foreground">
            Pergunte sobre produtos, movimentações, notas, clientes e fiados. As respostas usam somente os dados da sua empresa.
          </p>

          <div className="flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => void ask(suggestion)}
                disabled={loading}
                className="rounded-full border border-line bg-white px-2.5 py-1 text-[10.5px] font-semibold text-[#4d5b54] transition hover:border-brand-200 hover:bg-brand-50/40 disabled:opacity-50"
              >
                {suggestion}
              </button>
            ))}
          </div>

          <form onSubmit={(event) => { event.preventDefault(); void ask(question); }} className="flex gap-2">
            <Input
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ex.: quais produtos estão acabando?"
              aria-label="Pergunta para a IA"
              className="min-w-0 flex-1"
            />
            <Button type="submit" loading={loading} aria-label="Enviar pergunta"><Send className="size-4" /></Button>
          </form>

          {error ? (
            <div className="rounded-xl border border-[#e8b7a8] bg-[#fdf3ef] p-3 text-[12px] font-semibold text-[#8d3524]">{error}</div>
          ) : null}

          {answer ? (
            <div className="rounded-xl bg-brand-50 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-extrabold uppercase tracking-wide text-brand-700">Resposta</p>
                <Button variant="ghost" size="sm" onClick={() => void copy()}><Copy className="size-3.5" /> Copiar</Button>
              </div>
              <p className="mt-2 whitespace-pre-line text-[12.5px] leading-relaxed text-ink">{answer}</p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
