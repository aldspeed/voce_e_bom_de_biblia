import { Pause, Sparkles, X } from 'lucide-react';
import { CATEGORY_LIST, DIFFICULTY_LIST, TOTAL_BEADS } from '../data/categories';

interface RulesModalProps {
  onClose: () => void;
}

export function RulesModal({ onClose }: RulesModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F172A]/55 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
    >
      <div className="w-full max-w-2xl bg-white border-2 border-[#D9E2EC] rounded-3xl shadow-xl max-h-[90vh] overflow-y-auto p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
          <div>
            <h2 id="rules-modal-title" className="text-2xl font-bold text-[#1E293B]">
              Como Jogar Jornada Bíblica
            </h2>
            <p className="text-sm text-[#64748B] mt-1">
              Corrida divertida do Início até o Céu pelas {TOTAL_BEADS} bolinhas do tabuleiro.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar regras"
            className="p-2 rounded-lg text-[#475569] hover:bg-[#F1F5F9] hover:text-[#1E293B] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-6 text-sm text-[#334155] leading-relaxed">
          <section className="space-y-2">
            <h3 className="text-base font-semibold text-[#1E293B]">1. Dinâmica do Tabuleiro</h3>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Cada participante começa no ponto <strong>Início</strong> e o personagem avança casa por casa conforme o número do dado (1 a 6).</li>
              <li>Ao parar em uma bolinha colorida de categoria, você responde a uma pergunta bíblica do seu nível.</li>
              <li><strong>Acertou:</strong> o personagem permanece na nova bolinha. <strong>Errou:</strong> volta para a posição anterior.</li>
              <li><strong>3 Casas Pretas:</strong> quem parar em uma casa preta fica 1 rodada descansando.</li>
              <li><strong>8 Casas Brancas:</strong> quem parar em uma casa branca tira uma Carta Surpresa que faz avançar ou voltar casinhas.</li>
              <li><strong>Céu:</strong> ao alcançar a casa final (Céu), acerte a pergunta decisiva para vencer a corrida.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-semibold text-[#1E293B]">2. Cores, Categorias e Casas Especiais</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {CATEGORY_LIST.map((cat) => (
                <div key={cat.id} className="flex items-start gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <span
                    className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[11px] font-bold border-2 border-white shadow-sm"
                    style={{ backgroundColor: cat.colorHex, color: cat.textColorHex }}
                  >
                    {cat.beadLetter}
                  </span>
                  <div>
                    <p className="font-semibold text-[#1E293B] text-xs sm:text-sm">{cat.name}</p>
                    <p className="text-xs text-[#64748B] mt-0.5">{cat.description}</p>
                  </div>
                </div>
              ))}

              <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center bg-[#1E293B] text-white border-2 border-white shadow-sm">
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold text-[#1E293B] text-xs sm:text-sm">3 Casas Pretas</p>
                  <p className="text-xs text-[#64748B] mt-0.5">Fica 1 rodada sem jogar.</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                <span className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center bg-white text-[#2563EB] border-2 border-[#1E293B] shadow-sm">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-semibold text-[#1E293B] text-xs sm:text-sm">8 Casas Brancas</p>
                  <p className="text-xs text-[#64748B] mt-0.5">Cartas surpresa de incentivo ou conselho.</p>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="text-base font-semibold text-[#1E293B]">3. Níveis de Dificuldade e IA</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {DIFFICULTY_LIST.map((diff) => (
                <div key={diff.id} className="p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
                  <p className="font-semibold text-[#1E293B]">{diff.name}</p>
                  <p className="text-xs text-[#64748B] mt-1">{diff.description}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="mt-6 pt-4 border-t border-[#E2E8F0] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}
