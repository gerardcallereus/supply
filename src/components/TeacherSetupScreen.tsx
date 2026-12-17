import React, { useState } from 'react';
import {
  ClassroomConfig,
  ClassroomPresetId,
  GameDifficulty,
  SupplyCustomRules,
} from '../types';
import { CLASSROOM_PRESETS, GAME_LEVELS } from '../engine/CoreSim';
import { generateRoomCode, generateSeed } from '../services/classroomService';

interface TeacherSetupScreenProps {
  onBack: () => void;
  onCreateRoom: (config: ClassroomConfig) => void;
  isCreating: boolean;
  errorMsg: string | null;
}

const SliderCard: React.FC<{
  label: string;
  valueDisplay: string;
  description: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
}> = ({ label, valueDisplay, description, min, max, step, value, onChange }) => (
  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
    <div className="flex items-center justify-between mb-1.5 gap-2">
      <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">{label}</span>
      <span className="text-sm font-black font-mono text-teal-700 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-md shrink-0">
        {valueDisplay}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full accent-teal-600 cursor-pointer my-1.5"
    />
    <p className="text-[11px] text-slate-500 leading-snug">{description}</p>
  </div>
);

const ToggleCard: React.FC<{
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ label, description, checked, onChange }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    className={`text-left p-4 rounded-xl border-2 transition-all flex items-start justify-between gap-3 cursor-pointer ${
      checked
        ? 'border-teal-600 bg-teal-50/50'
        : 'border-slate-200 bg-white hover:border-slate-300'
    }`}
  >
    <div>
      <div className="text-sm font-bold text-slate-800">{label}</div>
      <div className="text-xs text-slate-500 mt-0.5 leading-snug">{description}</div>
    </div>
    <div
      className={`w-11 h-6 rounded-full shrink-0 p-0.5 transition-colors ${
        checked ? 'bg-teal-600' : 'bg-slate-300'
      }`}
    >
      <div
        className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </div>
  </button>
);

export const TeacherSetupScreen: React.FC<TeacherSetupScreenProps> = ({
  onBack,
  onCreateRoom,
  isCreating,
  errorMsg,
}) => {
  const [teacherName, setTeacherName] = useState('Docent');
  const [roomCode, setRoomCode] = useState(() => generateRoomCode());
  const [seed, setSeed] = useState(() => generateSeed());
  const [presetId, setPresetId] = useState<ClassroomPresetId>('AULA_GUIAT');
  const [rules, setRules] = useState<SupplyCustomRules>(() => ({
    ...CLASSROOM_PRESETS.AULA_GUIAT.rules,
  }));
  const [activeTab, setActiveTab] = useState<'ECONOMY' | 'GRID' | 'CLIMATE' | 'PROFILE'>('GRID');

  const handleSelectPreset = (id: ClassroomPresetId) => {
    setPresetId(id);
    setRules({ ...CLASSROOM_PRESETS[id].rules });
  };

  const updateRule = <K extends keyof SupplyCustomRules>(key: K, value: SupplyCustomRules[K]) => {
    setRules((prev) => {
      const next = { ...prev, [key]: value };
      if (key === 'startLevel' && typeof value === 'number' && next.targetLevel < value) {
        next.targetLevel = value;
      }
      if (key === 'targetLevel' && typeof value === 'number' && value < next.startLevel) {
        next.startLevel = value;
      }
      return next;
    });
  };

  const totalSessionObjectives = Math.max(1, (rules.targetLevel - rules.startLevel + 1) * 5);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = roomCode.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (cleanCode.length < 3) return;
    onCreateRoom({
      roomCode: cleanCode,
      teacherName: teacherName.trim() || 'Docent',
      seed: seed.trim() || generateSeed(),
      presetId,
      customRules: rules,
      createdAt: Date.now(),
    });
  };

  return (
    <div className="min-h-screen w-screen overflow-y-auto bg-slate-100 text-slate-900 font-sans pb-16">
      {/* Capçalera Superior */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition cursor-pointer"
            >
              ← Tornar a l'Inici
            </button>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-teal-400">
                Supply · Mode Aula WebRTC en Temps Real (Fins a 100 Alumnes)
              </div>
              <h1 className="text-lg md:text-xl font-extrabold tracking-tight">
                Configurador de la Sala del Professor
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-300">
            <span className="hidden sm:inline bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
              🎲 Mateixa llavor meteorològica i d'esdeveniments per a tota la classe
            </span>
          </div>
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        className="max-w-7xl mx-auto px-4 md:px-8 pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        {/* Columna Esquerra: Identitat de la Sala, Llavor i Escenari Base */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
            <h2 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-2">
              1. Dades de la Sala i Llavor Compartida
            </h2>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Nom del Docent / Assignatura
              </label>
              <input
                type="text"
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                placeholder="Ex: Prof. Tecnologia 4t ESO"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-teal-600"
                maxLength={40}
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Codi d'Aula (El que introduiran els alumnes)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={roomCode}
                  onChange={(e) =>
                    setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))
                  }
                  className="flex-1 px-3.5 py-2.5 rounded-lg border-2 border-teal-600 bg-teal-50/40 text-base font-black font-mono tracking-wider text-slate-900 focus:outline-none"
                  maxLength={14}
                  required
                />
                <button
                  type="button"
                  onClick={() => setRoomCode(generateRoomCode())}
                  className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-bold text-slate-700 transition cursor-pointer"
                  title="Generar un altre codi"
                >
                  🎲 Nou
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                Llavor Determinista Compartida (Seed)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={seed}
                  onChange={(e) => setSeed(e.target.value.toUpperCase())}
                  className="flex-1 px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
                  maxLength={24}
                  required
                />
                <button
                  type="button"
                  onClick={() => setSeed(generateSeed())}
                  className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-300 text-xs font-bold text-slate-700 transition cursor-pointer"
                >
                  🎲
                </button>
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5 leading-snug">
                Garanteix que tots els alumnes tinguin exactament les mateixes ratxes de vent, onades de calor, temporals de Tramuntana i recàrregues nuclears.
              </p>
            </div>
          </div>

          {/* Plantilla Base */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-3">
            <h2 className="text-base font-extrabold text-slate-900 border-b border-slate-100 pb-2">
              2. Plantilla Pedagògica Base
            </h2>
            <p className="text-xs text-slate-500">
              Selecciona un punt de partida i ajusta'n qualsevol paràmetre a la dreta:
            </p>
            <div className="space-y-2.5">
              {(['AULA_GUIAT', 'OPERADOR_ESTANDARD', 'CRISI_EXTREMA'] as ClassroomPresetId[]).map(
                (id) => {
                  const preset = CLASSROOM_PRESETS[id];
                  const isSelected = presetId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSelectPreset(id)}
                      className={`w-full text-left p-3.5 rounded-xl border-2 transition-all cursor-pointer ${
                        isSelected
                          ? 'border-teal-600 bg-teal-50/60 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-slate-900">{preset.title}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            isSelected
                              ? 'bg-teal-700 text-white'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {preset.badge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-snug">{preset.subtitle}</p>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {/* Resum ràpid de l'abast de la sessió */}
          <div className="bg-slate-900 text-white rounded-2xl shadow-sm p-5 space-y-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-teal-400">
              Resum de la Sessió Programada
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-300">Recorregut de nivells:</span>
              <span className="font-mono font-extrabold text-amber-400">
                Nivell {rules.startLevel} → Nivell {rules.targetLevel}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-300">Objectius a superar:</span>
              <span className="font-mono font-extrabold text-teal-300">
                {totalSessionObjectives} missions
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-300">Perfil de proteccions:</span>
              <span className="font-bold text-xs px-2 py-0.5 rounded bg-slate-800 border border-slate-700">
                {rules.simulationProfile === 'AULA' ? '🎓 Mode Aula (Sense tall sobtat)' : '⚡ Operador REE (Estricte)'}
              </span>
            </div>
          </div>

          {errorMsg && (
            <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded-lg text-xs text-red-800 font-medium">
              ⚠️ {errorMsg}
            </div>
          )}
        </div>

        {/* Columna Dreta: Personalització Detallada */}
        <div className="lg:col-span-8 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
          <div className="border-b border-slate-200 bg-slate-50 px-6 pt-5">
            <h2 className="text-base font-extrabold text-slate-900 mb-3">
              3. Paràmetres de Simulació, Nivells i Objectius
            </h2>
            <div className="flex flex-wrap gap-2 border-b border-slate-200 -mb-px">
              {[
                { id: 'GRID', label: '🎯 Nivells, Xarxa i Ritme' },
                { id: 'ECONOMY', label: '💰 Economia i Cables Inicials' },
                { id: 'CLIMATE', label: '🌤️ Clima, Avaries i CO₂' },
                { id: 'PROFILE', label: '🛡️ Perfil Didàctic i Mercat' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-4 py-2.5 text-xs font-bold rounded-t-lg border-b-2 transition cursor-pointer ${
                    activeTab === tab.id
                      ? 'border-teal-600 text-teal-700 bg-white'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-6 flex-1 space-y-5">
            {activeTab === 'GRID' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
                      Nivell d'Inici de la Partida
                    </label>
                    <select
                      value={rules.startLevel}
                      onChange={(e) => updateRule('startLevel', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    >
                      {GAME_LEVELS.map((lvl) => (
                        <option key={lvl.level} value={lvl.level}>
                          {lvl.name}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-500 mt-2 leading-snug">
                      Si comenceu en un nivell superior al 1, els nodes i km de cable d'expansió previs es desbloquegen automàticament.
                    </p>
                  </div>

                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide mb-2">
                      Nivell Objectiu Final (Victòria d'Aula)
                    </label>
                    <select
                      value={rules.targetLevel}
                      onChange={(e) => updateRule('targetLevel', Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-600"
                    >
                      {GAME_LEVELS.map((lvl) => (
                        <option
                          key={lvl.level}
                          value={lvl.level}
                          disabled={lvl.level < rules.startLevel}
                        >
                          {lvl.name} ({(lvl.level - rules.startLevel + 1) * 5} objectius)
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-500 mt-2 leading-snug">
                      Ideal per a classes de 50 minuts (ex: Nivell 1 → Nivell 2 o 3) o projectes complets (Nivell 1 → Nivell 5 PROENCAT 2030).
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <SliderCard
                    label="Multiplicador de Demanda Elèctrica"
                    valueDisplay={`${Math.round(rules.demandMultiplier * 100)}%`}
                    description="Escala el consum en MW de totes les ciutats, hospitals i polígons industrials."
                    min={0.6}
                    max={1.5}
                    step={0.05}
                    value={rules.demandMultiplier}
                    onChange={(v) => updateRule('demandMultiplier', v)}
                  />
                  <SliderCard
                    label="Pèrdues per Efecte Joule (P = I²·R)"
                    valueDisplay={`${Math.round(rules.jouleLossMultiplier * 100)}%`}
                    description="Intensitat de dissipació tèrmica als cables llargs de Distribució (25 kV) vs MAT (400 kV)."
                    min={0}
                    max={2.0}
                    step={0.1}
                    value={rules.jouleLossMultiplier}
                    onChange={(v) => updateRule('jouleLossMultiplier', v)}
                  />
                  <SliderCard
                    label="Durada d'un Dia de Simulació"
                    valueDisplay={`${rules.secondsPerDay} segons`}
                    description="45s és el ritme estàndard. Augmenta-ho a 60-75s perquè l'alumnat tingui més calma per analitzar la corba diària."
                    min={25}
                    max={90}
                    step={5}
                    value={rules.secondsPerDay}
                    onChange={(v) => updateRule('secondsPerDay', v)}
                  />
                  <ToggleCard
                    label="Permetre Velocitat Turbo (4x)"
                    description="Si es desactiva, els alumnes només podran avançar a velocitat 1x o 2x per evitar precipitacions."
                    checked={rules.allowSpeed4x}
                    onChange={(c) => updateRule('allowSpeed4x', c)}
                  />
                </div>
              </div>
            )}

            {activeTab === 'ECONOMY' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <SliderCard
                  label="Pressupost Inicial"
                  valueDisplay={`${rules.initialBudgetEuros} k€`}
                  description="Fons públics inicials per traçar les primeres línies i instal·lar millores als nodes."
                  min={80}
                  max={400}
                  step={10}
                  value={rules.initialBudgetEuros}
                  onChange={(v) => updateRule('initialBudgetEuros', v)}
                />
                <SliderCard
                  label="Reserva Inicial Cable MAT 400 kV"
                  valueDisplay={`${rules.startingMatKm} km`}
                  description="Quilòmetres inicials d'alta tensió per connectar centrals i subestacions."
                  min={60}
                  max={350}
                  step={10}
                  value={rules.startingMatKm}
                  onChange={(v) => updateRule('startingMatKm', v)}
                />
                <SliderCard
                  label="Reserva Inicial Distribució 25 kV"
                  valueDisplay={`${rules.startingDistKm} km`}
                  description="Quilòmetres inicials de mitjana tensió per abastir ciutats, hospitals i indústries."
                  min={60}
                  max={300}
                  step={10}
                  value={rules.startingDistKm}
                  onChange={(v) => updateRule('startingDistKm', v)}
                />
                <SliderCard
                  label="Bateries BESS Inicials a l'Inventari"
                  valueDisplay={`${rules.startingBatteries} mòduls`}
                  description="Mòduls d'emmagatzematge de liti gratuïts disponibles des del primer minut."
                  min={0}
                  max={6}
                  step={1}
                  value={rules.startingBatteries}
                  onChange={(v) => updateRule('startingBatteries', v)}
                />
                <SliderCard
                  label="Retribució per Energia Entregada"
                  valueDisplay={`${Math.round(rules.tariffRevenueMultiplier * 100)}%`}
                  description="Multiplica els ingressos en k€ que rep l'alumne per cada paquet de 50 MWh consumit."
                  min={0.5}
                  max={2.0}
                  step={0.05}
                  value={rules.tariffRevenueMultiplier}
                  onChange={(v) => updateRule('tariffRevenueMultiplier', v)}
                />
                <SliderCard
                  label="Cost d'Obra Civil i Millores"
                  valueDisplay={`${Math.round(rules.upgradeCostMultiplier * 100)}%`}
                  description="Escala el preu en k€ d'estendre cables, comprar BESS i instal·lar tecnologies Smart Grid."
                  min={0.5}
                  max={1.5}
                  step={0.05}
                  value={rules.upgradeCostMultiplier}
                  onChange={(v) => updateRule('upgradeCostMultiplier', v)}
                />
              </div>
            )}

            {activeTab === 'CLIMATE' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <SliderCard
                    label="Marge del Sostre de CO₂"
                    valueDisplay={`${Math.round(rules.co2LimitMultiplier * 100)}%`}
                    description="100% és el límit climàtic estàndard. Redueix-lo (60-80%) per forçar una descarbonització ràpida."
                    min={0.5}
                    max={2.5}
                    step={0.1}
                    value={rules.co2LimitMultiplier}
                    onChange={(v) => updateRule('co2LimitMultiplier', v)}
                  />
                  <SliderCard
                    label="Freqüència d'Esdeveniments Dinàmics"
                    valueDisplay={`${Math.round(rules.eventFrequencyMultiplier * 100)}%`}
                    description="Ritme d'aparició d'onades de calor, puntes industrials, calmes eòliques i temporals."
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={rules.eventFrequencyMultiplier}
                    onChange={(v) => updateRule('eventFrequencyMultiplier', v)}
                  />
                  <SliderCard
                    label="Rendiment Solar Fotovoltaic"
                    valueDisplay={`${Math.round(rules.solarOutputMultiplier * 100)}%`}
                    description="Escala la producció dels parcs solars del Baix Llobregat, Ponent i Garrigues."
                    min={0.6}
                    max={1.5}
                    step={0.05}
                    value={rules.solarOutputMultiplier}
                    onChange={(v) => updateRule('solarOutputMultiplier', v)}
                  />
                  <SliderCard
                    label="Rendiment Eòlic Terrestre i Marí"
                    valueDisplay={`${Math.round(rules.windOutputMultiplier * 100)}%`}
                    description="Escala la potència generada pels aerogeneradors de Terra Alta, Tallat, Albera i Golf de Roses."
                    min={0.6}
                    max={1.5}
                    step={0.05}
                    value={rules.windOutputMultiplier}
                    onChange={(v) => updateRule('windOutputMultiplier', v)}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <ToggleCard
                    label="Esdeveniments Meteorològics Extrems"
                    description="Onades de calor (+55% A/C), Calmes anticiclòniques i Temporals de Tramuntana."
                    checked={rules.enableClimateEvents}
                    onChange={(c) => updateRule('enableClimateEvents', c)}
                  />
                  <ToggleCard
                    label="Aturades de Recàrrega Nuclear"
                    description="Manteniment programat de 22s a Ascó o Vandellòs a partir del Nivell 2."
                    checked={rules.enableNuclearOutages}
                    onChange={(c) => updateRule('enableNuclearOutages', c)}
                  />
                </div>
              </div>
            )}

            {activeTab === 'PROFILE' && (
              <div className="space-y-5">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500 mb-2">
                    Perfil de Rigor i Proteccions de la Simulació
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(
                      [
                        {
                          id: 'AULA' as GameDifficulty,
                          icon: '🎓',
                          title: 'Mode Aula (Proteccions Didàctiques)',
                          desc: 'Sense Game Over sobtat: els dèficits apliquen multes de 40 k€ i els relés redueixen generació si puja de 50.45 Hz. Permet que tots els alumnes continuïn treballant tota l’hora.',
                        },
                        {
                          id: 'OPERADOR' as GameDifficulty,
                          icon: '⚡',
                          title: 'Operador de Xarxa (Física Estricta REE)',
                          desc: 'Condicions reals de centre de control: un node desatès provoca Blackout, >50.45 Hz sostinguts disparen la xarxa i excedir el CO₂ activa el compte enrere de 45s.',
                        },
                      ] as const
                    ).map((opt) => {
                      const active = rules.simulationProfile === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateRule('simulationProfile', opt.id)}
                          className={`text-left p-4 rounded-xl border-2 transition-all cursor-pointer ${
                            active
                              ? 'border-teal-600 bg-teal-50/60 shadow-xs'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                            <span>{opt.icon}</span>
                            <span>{opt.title}</span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">{opt.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                  <SliderCard
                    label="Temps de Reacció abans d'Apagada"
                    valueDisplay={`${Math.round(rules.overloadGraceMultiplier * 100)}%`}
                    description="Marge de segons que aguanta una ciutat o hospital amb les ranures plenes abans de patir tall."
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    value={rules.overloadGraceMultiplier}
                    onChange={(v) => updateRule('overloadGraceMultiplier', v)}
                  />
                  <ToggleCard
                    label="Mercat Internacional MAT amb França"
                    description="Permet exportar o importar 300 MW per la línia MAT de Santa Llogaia (Nivell 4+)."
                    checked={rules.enableInternationalMarket}
                    onChange={(c) => updateRule('enableInternationalMarket', c)}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Barra Inferior d'Acció */}
          <div className="bg-slate-50 border-t border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setRules({ ...CLASSROOM_PRESETS[presetId].rules })}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 underline cursor-pointer"
            >
              Restablir valors de la plantilla seleccionada
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="px-7 py-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:bg-slate-400 text-white font-extrabold text-sm tracking-wide shadow-md transition flex items-center gap-2 cursor-pointer"
            >
              {isCreating ? (
                <>⏳ Obrint Sala d'Aula WebRTC...</>
              ) : (
                <>Obrir Sala d'Aula i Monitoritzar Alumnat →</>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
