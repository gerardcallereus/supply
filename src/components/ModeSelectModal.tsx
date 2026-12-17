import React, { useState } from 'react';
import { GameDifficulty } from '../types';
import { GraduationCap, ShieldAlert, Zap, Award, CheckCircle2, Users, Radio } from 'lucide-react';

interface ModeSelectModalProps {
  isOpen: boolean;
  onSelectMode: (mode: GameDifficulty) => void;
  onJoinClassroom: (playerName: string, roomCode: string) => void;
  onOpenTeacherSetup: () => void;
  isJoiningClassroom?: boolean;
  joinError?: string | null;
}

export const ModeSelectModal: React.FC<ModeSelectModalProps> = ({
  isOpen,
  onSelectMode,
  onJoinClassroom,
  onOpenTeacherSetup,
  isJoiningClassroom = false,
  joinError = null,
}) => {
  const [showJoinPanel, setShowJoinPanel] = useState(false);
  const [studentName, setStudentName] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');

  if (!isOpen) return null;

  const canSubmitJoin =
    studentName.trim().length >= 2 &&
    roomCodeInput.trim().length >= 3 &&
    !isJoiningClassroom;

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitJoin) return;
    onJoinClassroom(studentName.trim(), roomCodeInput.trim().toUpperCase());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in select-none">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl text-slate-800 dark:text-slate-100 max-h-[94vh] overflow-y-auto">
        {/* Capçalera */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center justify-center w-13 h-13 rounded-2xl bg-amber-500/15 text-amber-500 mb-2.5 shadow-sm">
            <Zap className="w-7 h-7 fill-amber-500" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-snug">
            Benvingut a Supply
          </h2>
          <p className="text-slate-600 dark:text-slate-300 text-sm max-w-2xl mx-auto mt-1.5 leading-relaxed">
            Selecciona el teu perfil de simulació individual o entra en una{' '}
            <strong>Sala d'Aula en Temps Real</strong> amb el codi del teu professor/a.
          </p>
        </div>

        {/* SECCIÓ AULA WEBRTC (PROFESSOR + ALUMNES) */}
        <div className="mb-6 rounded-2xl border-2 border-teal-500/35 bg-gradient-to-r from-teal-500/10 via-emerald-500/5 to-indigo-500/10 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
                <Radio className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-teal-600 text-white">
                    Aula Sincronitzada WebRTC
                  </span>
                  <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-300 hidden sm:inline">
                    Llavor compartida · Seguiment d'objectius i nivells en viu
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  Sessió d'Aula amb Docent i Alumnat
                </h3>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setShowJoinPanel((v) => !v)}
                className={`flex-1 sm:flex-initial py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold border-2 transition cursor-pointer flex items-center justify-center gap-2 ${
                  showJoinPanel
                    ? 'border-teal-600 bg-teal-600 text-white shadow-md'
                    : 'border-teal-600/40 bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 hover:border-teal-500'
                }`}
              >
                <span>🎓</span>
                <span>Unir-se a una Aula (Alumne)</span>
              </button>

              <button
                type="button"
                onClick={onOpenTeacherSetup}
                className="flex-1 sm:flex-initial py-2.5 px-4 rounded-xl text-xs sm:text-sm font-extrabold border border-slate-700 bg-slate-900 hover:bg-slate-800 text-white transition cursor-pointer flex items-center justify-center gap-2 shadow-sm"
              >
                <Users className="w-4 h-4 text-teal-400" />
                <span>Crear Sala d'Aula (Professor)</span>
              </button>
            </div>
          </div>

          {/* Panell Desplegable per a l'Alumne */}
          {showJoinPanel && (
            <form
              onSubmit={handleJoinSubmit}
              className="mt-4 pt-4 border-t border-teal-500/25 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-extrabold uppercase text-slate-600 dark:text-slate-300 mb-1">
                    El teu Nom i Cognom
                  </label>
                  <input
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Ex: Marta Vila"
                    maxLength={36}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    required
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-extrabold uppercase text-teal-700 dark:text-teal-300 mb-1">
                    Codi d'Aula del Professor/a
                  </label>
                  <input
                    type="text"
                    value={roomCodeInput}
                    onChange={(e) =>
                      setRoomCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))
                    }
                    placeholder="Ex: SUP-4821"
                    maxLength={14}
                    className="w-full px-3.5 py-2.5 rounded-xl border-2 border-teal-600 bg-white dark:bg-slate-800 text-sm font-mono font-black tracking-wider text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                    required
                  />
                </div>

                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={!canSubmitJoin}
                    className="w-full py-2.5 px-4 rounded-xl font-extrabold text-sm bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:text-slate-500 text-white shadow-md transition cursor-pointer"
                  >
                    {isJoiningClassroom ? '⏳ Connectant...' : 'Connectar i Jugar →'}
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                🎲 Rebràs automàticament les regles, nivells objectiu i la mateixa seqüència meteorològica que tota la teva classe.
              </p>

              {joinError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-bold text-rose-700 dark:text-rose-300">
                  ⚠️ {joinError}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Targetes de Selecció en Solitari */}
        <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
          O jugar en partida individual (sense sala):
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
          {/* Opció 1: Mode Aula */}
          <div className="flex flex-col justify-between p-5 rounded-2xl border-2 border-indigo-500/30 bg-gradient-to-b from-indigo-500/5 to-transparent hover:border-indigo-500 transition-all hover:shadow-xl group">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-11 h-11 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-md">
                    Recomanat per a Instituts
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Mode Aula (Individual)
                  </h3>
                </div>
              </div>

              <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm leading-relaxed mb-3">
                Dissenyat per a l'aprenentatge guiat a secundària, batxillerat i cicles formatius.
              </p>

              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>Sense Game Over sobtat per CO₂:</strong> Superar emissions aplica taxes climàtiques sense tallar la partida.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>Protecció de Sobrefreqüència:</strong> Relés automàtics redueixen generació si puja de 50.45 Hz.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>Temps de reacció ampli:</strong> Marge estès per equilibrar demandes urbanes.
                  </span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onSelectMode('AULA')}
              className="mt-5 w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/25 transition-all transform group-hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer"
            >
              <GraduationCap className="w-4 h-4" />
              Jugar Mode Aula
            </button>
          </div>

          {/* Opció 2: Mode Operador */}
          <div className="flex flex-col justify-between p-5 rounded-2xl border-2 border-rose-500/30 bg-gradient-to-b from-rose-500/5 to-transparent hover:border-rose-500 transition-all hover:shadow-xl group">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-11 h-11 rounded-xl bg-rose-600 text-white flex items-center justify-center shadow-md">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded-md">
                    Repte Professional
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    Operador de Xarxa (Individual)
                  </h3>
                </div>
              </div>

              <p className="text-slate-600 dark:text-slate-300 text-xs sm:text-sm leading-relaxed mb-3">
                Simulació estricta inspirada en els centres de control del transport elèctric (REE).
              </p>

              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>Condicions reals de Blackout:</strong> Una fallada desatesa a un consumidor atura la xarxa.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>Sensibilitat dels 50.00 Hz:</strong> Desviacions sostingudes disparen les proteccions generals.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <span>
                    <strong>Protocol de Descontaminació:</strong> 45 segons per reduir emissions si se supera el sostre de CO₂.
                  </span>
                </li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onSelectMode('OPERADOR')}
              className="mt-5 w-full py-2.5 px-4 rounded-xl font-bold text-sm bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/25 transition-all transform group-hover:scale-[1.01] flex items-center justify-center gap-2 cursor-pointer"
            >
              <Award className="w-4 h-4" />
              Jugar Operador de Xarxa
            </button>
          </div>
        </div>

        {/* Peu informatiu */}
        <div className="bg-slate-100 dark:bg-slate-800/60 rounded-xl p-3 text-center text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-sans">
          💡 La simulació començarà en <strong>Mode Disseny (Pausa)</strong> amb les centrals apagades a 0 MW perquè puguis traçar les primeres línies MAT i Distribució abans d'iniciar el flux d'electrons.
        </div>
      </div>
    </div>
  );
};
