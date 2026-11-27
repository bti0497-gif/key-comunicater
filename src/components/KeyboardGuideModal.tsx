import React from 'react';
import { BookOpen, X, Sparkles, Layers, ArrowRight, Lightbulb } from 'lucide-react';

interface KeyboardGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const KeyboardGuideModal: React.FC<KeyboardGuideModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      id="modal-keyboard-guide"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-3xl max-h-[85vh] bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-850 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-md">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                모바일 자판 동작 원리 및 입력 팁 가이드
              </h2>
              <p className="text-xs text-slate-400">
                한국어 천지인(Cheonjiin) 및 일본어 12키 플릭(Japanese Flick) 완벽 정복
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6 text-slate-300 text-xs">
          {/* Section 1: 천지인 */}
          <div className="p-5 rounded-2xl bg-slate-850 border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-sky-400 flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              1. 한국어 천지인 (Cheonjiin) 자판 원리
            </h3>
            <p className="leading-relaxed">
              천지인은 훈민정음의 철학인 <strong>‘천(ㆍ), 지(ㅡ), 인(ㅣ)’</strong> 3개 기호로 모든 모음을 조합하고, 7개의 자음 버튼으로 모든 자음을 순환 입력하는 대한민국의 표준 모바일 10키 자판입니다.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                <span className="font-bold text-slate-200 block mb-1">모음 조합 규칙:</span>
                <ul className="space-y-1 text-slate-400">
                  <li>• <strong className="text-sky-300">ㅣ + ㆍ</strong> = ㅏ / <strong className="text-sky-300">ㅏ + ㆍ</strong> = ㅑ</li>
                  <li>• <strong className="text-sky-300">ㆍ + ㅣ</strong> = ㅓ / <strong className="text-sky-300">ㆍ + ㆍ + ㅣ</strong> = ㅕ</li>
                  <li>• <strong className="text-sky-300">ㅡ + ㆍ</strong> = ㅗ / <strong className="text-sky-300">ㆍ + ㅡ</strong> = ㅜ</li>
                  <li>• <strong className="text-sky-300">ㅏ + ㅣ</strong> = ㅐ / <strong className="text-sky-300">ㅓ + ㅣ</strong> = ㅔ</li>
                </ul>
              </div>

              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                <span className="font-bold text-slate-200 block mb-1">자음 순환(Cycle) 규칙:</span>
                <ul className="space-y-1 text-slate-400">
                  <li>• <strong className="text-amber-300">[ㄱㅋ]</strong>: 1회=ㄱ, 2회=ㅋ, 3회=ㄲ</li>
                  <li>• <strong className="text-amber-300">[ㄴㄹ]</strong>: 1회=ㄴ, 2회=ㄹ</li>
                  <li>• <strong className="text-amber-300">[ㄷㅌ]</strong>: 1회=ㄷ, 2회=ㅌ, 3회=ㄸ</li>
                  <li>• <strong className="text-amber-300">[ㅂㅍ]</strong>: 1회=ㅂ, 2회=ㅍ, 3회=ㅃ</li>
                  <li>• <strong className="text-amber-300">[ㅅㅎ]</strong>: 1회=ㅅ, 2회=ㅎ, 3회=ㅆ</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Section 2: 일본어 플릭 */}
          <div className="p-5 rounded-2xl bg-slate-850 border border-slate-800 space-y-3">
            <h3 className="text-sm font-bold text-amber-400 flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              2. 일본어 12키 플릭 (Japanese 12-key Flick) 자판 원리
            </h3>
            <p className="leading-relaxed">
              일본어 스마트폰 자판의 압도적 표준인 12키 플릭은 <strong>중앙 탭 및 4방향 드래그(좌/상/우/하)</strong>를 통해 50음도의 각 모음(あ, い, う, え, お)에 즉시 도달합니다.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                <span className="font-bold text-slate-200 block mb-1">4방향 플릭 방향:</span>
                <ul className="space-y-1 text-slate-400">
                  <li>• <strong className="text-sky-300">중앙 탭</strong>: A단 (あ, か, さ, た, な...)</li>
                  <li>• <strong className="text-sky-300">← 좌측 플릭</strong>: I단 (い, き, し, ち, に...)</li>
                  <li>• <strong className="text-sky-300">↑ 상측 플릭</strong>: U단 (う, く, す, つ, ぬ...)</li>
                  <li>• <strong className="text-sky-300">→ 우측 플릭</strong>: E단 (え, け, せ, て, ね...)</li>
                  <li>• <strong className="text-sky-300">↓ 하측 플릭</strong>: O단 (お, こ, そ, と, の...)</li>
                </ul>
              </div>

              <div className="p-3 bg-slate-900 rounded-xl border border-slate-800">
                <span className="font-bold text-slate-200 block mb-1">탁점/촉음 및 변환바:</span>
                <ul className="space-y-1 text-slate-400">
                  <li>• <strong className="text-amber-300">゛゜小 키</strong>: 탁점(か→が), 반탁점(は→ぱ), 촉음(つ→っ) 변환</li>
                  <li>• <strong className="text-amber-300">예측 변환(予測変換)</strong>: 상단 스트립에서 한자/카타카나 후보를 선택하여 단번에 단어 확정</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Section 3: KSPC 효율성 지표란? */}
          <div className="p-4 rounded-2xl bg-sky-950/40 border border-sky-800/60 flex items-start gap-3">
            <Lightbulb className="w-5 h-5 text-sky-400 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-sky-300 mb-1">KSPC(Keystrokes Per Character) 지표란?</h4>
              <p className="text-slate-300 leading-relaxed">
                완성된 1글자를 만들기 위해 사용자가 화면을 물리적으로 몇 번 터치했는지를 나타내는 인체공학적 지표입니다. KSPC 수치가 낮을수록 손가락 피로도가 적고 입력 효율성이 높음을 의미합니다.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-850 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs shadow-sm"
          >
            확인했습니다
          </button>
        </div>
      </div>
    </div>
  );
};
