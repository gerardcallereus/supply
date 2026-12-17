import React, { useMemo, useState } from 'react';
import { ClassroomConfig, StudentProgressUpdate } from '../types';
import { GAME_LEVELS } from '../engine/CoreSim';

interface TeacherDashboardScreenProps {
  config: ClassroomConfig;
  students: Record<string, StudentProgressUpdate>;
  onCloseRoom: () => void;
}

const LOSS_REASON_LABELS: Record<string, string> = {
  BLACKOUT: 'Apagada per dèficit',
  OVERFREQUENCY: 'Col·lapse >50.45 Hz',
  CLIMATE_EMERGENCY: 'Emergència CO₂',
  OVERLOAD_COLLAPSE: 'Sobrecàrrega xarxa',
  VICTORY: 'Completat',
};

const LEVEL_BADGE_STYLES: Record<number, string> = {
  1: 'bg-sky-100 text-sky-800 border-sky-300',
  2: 'bg-indigo-100 text-indigo-800 border-indigo-300',
  3: 'bg-amber-100 text-amber-900 border-amber-300',
  4: 'bg-purple-100 text-purple-800 border-purple-300',
  5: 'bg-emerald-100 text-emerald-800 border-emerald-300',
};

export const TeacherDashboardScreen: React.FC<TeacherDashboardScreenProps> = ({
  config,
  students,
  onCloseRoom,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'WON' | 'LOST' | 'OFFLINE'>('ALL');
  const [levelFilter, setLevelFilter] = useState<number | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'PROGRESS' | 'SCORE' | 'NAME' | 'MWH' | 'RENEWABLE' | 'BUDGET'>('PROGRESS');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const studentList = useMemo(() => Object.values(students), [students]);

  const sessionLevels = useMemo(() => {
    const start = config.customRules.startLevel || 1;
    const end = Math.max(start, config.customRules.targetLevel || 5);
    const arr: number[] = [];
    for (let lv = start; lv <= end; lv++) arr.push(lv);
    return arr;
  }, [config.customRules.startLevel, config.customRules.targetLevel]);

  const filteredStudents = useMemo(() => {
    return studentList
      .filter((s) => {
        if (search.trim() && !s.playerName.toLowerCase().includes(search.trim().toLowerCase())) {
          return false;
        }
        if (statusFilter === 'ACTIVE' && (s.gameStatus === 'WON' || s.gameStatus === 'LOST')) return false;
        if (statusFilter === 'WON' && s.gameStatus !== 'WON') return false;
        if (statusFilter === 'LOST' && s.gameStatus !== 'LOST') return false;
        if (statusFilter === 'OFFLINE' && s.connected) return false;
        if (levelFilter !== 'ALL' && s.currentLevel !== levelFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'PROGRESS') {
          if (b.totalMissionsCompleted !== a.totalMissionsCompleted) {
            return b.totalMissionsCompleted - a.totalMissionsCompleted;
          }
          if (b.currentLevel !== a.currentLevel) {
            return b.currentLevel - a.currentLevel;
          }
          return b.scoreMWhDelivered - a.scoreMWhDelivered;
        }
        if (sortBy === 'SCORE') return b.currentScore - a.currentScore;
        if (sortBy === 'MWH') return b.scoreMWhDelivered - a.scoreMWhDelivered;
        if (sortBy === 'RENEWABLE') return b.renewablePercentage - a.renewablePercentage;
        if (sortBy === 'BUDGET') return b.budgetEuros - a.budgetEuros;
        return a.playerName.localeCompare(b.playerName, 'ca');
      });
  }, [studentList, search, statusFilter, levelFilter, sortBy]);

  const stats = useMemo(() => {
    const total = studentList.length;
    const online = studentList.filter((s) => s.connected).length;
    const won = studentList.filter((s) => s.gameStatus === 'WON').length;
    const lost = studentList.filter((s) => s.gameStatus === 'LOST').length;

    const avgScore =
      total > 0
        ? (studentList.reduce((acc, s) => acc + s.currentScore, 0) / total).toFixed(1)
        : '—';

    const avgMissions =
      total > 0
        ? (studentList.reduce((acc, s) => acc + s.totalMissionsCompleted, 0) / total).toFixed(1)
        : '0.0';

    const targetMissionsCount =
      studentList[0]?.totalTargetMissions || sessionLevels.length * 5;

    const avgMissionPct =
      total > 0 && targetMissionsCount > 0
        ? Math.round(
            (studentList.reduce((acc, s) => acc + s.totalMissionsCompleted, 0) /
              (total * targetMissionsCount)) *
              100
          )
        : 0;

    const generatingStudents = studentList.filter((s) => s.totalGenerationMW > 0 || s.scoreMWhDelivered > 0);
    const avgRenewable =
      generatingStudents.length > 0
        ? Math.round(
            generatingStudents.reduce((acc, s) => acc + s.renewablePercentage, 0) /
              generatingStudents.length
          )
        : 0;
    const avgLowCarbon =
      generatingStudents.length > 0
        ? Math.round(
            generatingStudents.reduce((acc, s) => acc + s.lowCarbonPercentage, 0) /
              generatingStudents.length
          )
        : 0;

    const byLevel: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const s of studentList) {
      if (s.gameStatus !== 'WON') {
        byLevel[s.currentLevel] = (byLevel[s.currentLevel] || 0) + 1;
      }
    }

    return {
      total,
      online,
      won,
      lost,
      avgScore,
      avgMissions,
      targetMissionsCount,
      avgMissionPct,
      avgRenewable,
      avgLowCarbon,
      byLevel,
    };
  }, [studentList, sessionLevels.length]);

  const selectedStudent = selectedStudentId ? students[selectedStudentId] : null;

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(config.roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportCSV = () => {
    const levelHeaders = sessionLevels.map((lv) => `Objectius_Nivell_${lv}`);
    const headers = [
      'Nom_Alumne',
      'Connectat',
      'Estat_Partida',
      'Motiu_Incidencia',
      'Nivell_Actual',
      'Nivell_Objectiu',
      'Objectius_Totals_Superats',
      'Objectius_Totals_Sessio',
      'Percentatge_Objectius',
      ...levelHeaders,
      'Nota_Orientativa_Sobre_10',
      'Energia_Entregada_MWh',
      'Vessament_Curtailment_MWh',
      'Freq_Hz',
      'Generacio_MW',
      'Demanda_MW',
      'Renovable_Pct',
      'Lliure_CO2_Pct',
      'CO2_Acumulat_Tones',
      'Sostre_CO2_Pct',
      'Pressupost_kEUR',
      'Linies_Construides',
      'Bateries_BESS',
      'Millores_Nodes',
      'Incidencies_Talls',
      'Dia_Simulacio',
      'Ultima_Accio',
      'Objectius_Completats_Llista',
    ];

    const rows = studentList.map((s) => {
      const pctObj =
        s.totalTargetMissions > 0
          ? Math.round((s.totalMissionsCompleted / s.totalTargetMissions) * 100)
          : 0;
      const perLevelCols = sessionLevels.map((lv) => {
        const entry = s.missionsByLevel?.[lv];
        return entry ? `${entry.completed}/${entry.total}` : '0/5';
      });
      const completedTitles = (s.missionsDetail || [])
        .filter((m) => m.completed)
        .map((m) => `[N${m.level}] ${m.title}`)
        .join(' | ');

      return [
        `"${s.playerName.replace(/"/g, '""')}"`,
        s.connected ? 'SI' : 'NO',
        s.gameStatus,
        `"${s.lossReason ? LOSS_REASON_LABELS[s.lossReason] || s.lossReason : ''}"`,
        s.currentLevel,
        s.targetLevel,
        s.totalMissionsCompleted,
        s.totalTargetMissions,
        `${pctObj}%`,
        ...perLevelCols,
        s.currentScore.toFixed(1).replace('.', ','),
        s.scoreMWhDelivered,
        s.curtailedEnergyMWh,
        s.gridFrequency.toFixed(2).replace('.', ','),
        s.totalGenerationMW,
        s.totalDemandMW,
        `${s.renewablePercentage}%`,
        `${s.lowCarbonPercentage}%`,
        s.co2EmissionsTons.toFixed(1).replace('.', ','),
        `${s.co2Pct}%`,
        s.budgetEuros,
        s.linesCount,
        s.batteriesInstalled,
        s.upgradesInstalledCount,
        s.incidentsCount,
        s.dayCount,
        `"${(s.lastActionSummary || '').replace(/"/g, '""')}"`,
        `"${completedTitles.replace(/"/g, '""')}"`,
      ].join(';');
    });

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `resultats-supply-aula-${config.roomCode}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      classroomConfig: config,
      summary: stats,
      students: studentList,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `informe-complet-supply-${config.roomCode}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderStatusBadge = (s: StudentProgressUpdate) => {
    if (s.gameStatus === 'WON') {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300 whitespace-nowrap">
          🏆 Objectiu Completat
        </span>
      );
    }
    if (s.gameStatus === 'LOST') {
      const reasonTxt = s.lossReason ? LOSS_REASON_LABELS[s.lossReason] || s.lossReason : 'Col·lapse';
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-rose-100 text-rose-800 border border-rose-300 whitespace-nowrap">
          💥 {reasonTxt}
        </span>
      );
    }
    if (s.gameStatus === 'PAUSED') {
      return (
        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 whitespace-nowrap">
          📐 Disseny / Pausa
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-sky-100 text-sky-800 border border-sky-200 whitespace-nowrap">
        ⚡ Operant Xarxa
      </span>
    );
  };

  return (
    <div className="min-h-screen w-screen overflow-y-auto bg-slate-100 text-slate-900 font-sans pb-16">
      {/* Barra Superior del Docent */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-30 shadow-lg">
        <div className="max-w-[1600px] mx-auto px-4 md:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="bg-teal-950 border-2 border-teal-500 rounded-xl px-4 py-2 flex items-center gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-teal-300">
                  Codi d'Aula Supply
                </div>
                <div className="text-xl md:text-2xl font-black font-mono tracking-wider text-white">
                  {config.roomCode}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="px-2.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-600 text-xs font-bold text-white transition cursor-pointer"
              >
                {copied ? '✓ Copiat' : '📋 Copiar'}
              </button>
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-900/60 text-emerald-300 border border-emerald-700">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Sala Activa · WebRTC
                </span>
                <span className="text-xs text-slate-400 font-mono">Llavor: {config.seed}</span>
              </div>
              <h1 className="text-base md:text-lg font-extrabold text-white mt-0.5">
                Tauler del Docent ({config.teacherName}) · Nivell {config.customRules.startLevel} →{' '}
                {config.customRules.targetLevel} ·{' '}
                {config.customRules.simulationProfile === 'AULA' ? '🎓 Mode Aula' : '⚡ Mode Operador'}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={studentList.length === 0}
              className="px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-400 text-white text-xs font-bold transition shadow-xs cursor-pointer"
            >
              ⬇ Descarregar CSV (Excel)
            </button>
            <button
              type="button"
              onClick={handleExportJSON}
              disabled={studentList.length === 0}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 border border-slate-700 text-xs font-bold transition cursor-pointer"
            >
              ⬇ Descarregar JSON
            </button>
            <button
              type="button"
              onClick={() => {
                if (
                  studentList.length === 0 ||
                  window.confirm(
                    " segur que vols tancar la sala d'aula? Es desconnectarà el panell de seguiment en temps real."
                  )
                ) {
                  onCloseRoom();
                }
              }}
              className="px-3.5 py-2 rounded-lg bg-rose-900/80 hover:bg-rose-800 text-rose-100 border border-rose-700 text-xs font-bold transition cursor-pointer"
            >
              Tancar Sala
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto px-4 md:px-8 pt-6 space-y-6">
        {/* Targetes KPI Globals de l'Aula */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <div className="text-[11px] font-bold uppercase text-slate-400">Alumnes Connectats</div>
            <div className="text-2xl font-black text-slate-900 mt-1">
              {stats.online}{' '}
              <span className="text-sm font-semibold text-slate-400">/ {stats.total}</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-1">En línia ara / registrats</div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <div className="text-[11px] font-bold uppercase text-slate-400">
              Distribució per Nivells
            </div>
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              {sessionLevels.map((lv) => (
                <span
                  key={lv}
                  className={`px-2 py-0.5 rounded-md text-xs font-extrabold font-mono border ${
                    LEVEL_BADGE_STYLES[lv] || 'bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                  title={`Alumnes treballant actualment al Nivell ${lv}`}
                >
                  N{lv}: {stats.byLevel[lv] || 0}
                </span>
              ))}
              <span
                className="px-2 py-0.5 rounded-md text-xs font-extrabold font-mono bg-emerald-600 text-white"
                title="Alumnes que han completat tots els nivells programats"
              >
                🏆 {stats.won}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 mt-1.5">Progrés pel territori català</div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <div className="text-[11px] font-bold uppercase text-slate-400">
              Objectius Assolits (Mitjana)
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <div className="text-2xl font-black text-teal-700">
                {stats.avgMissions}{' '}
                <span className="text-sm font-semibold text-slate-400">
                  / {stats.targetMissionsCount}
                </span>
              </div>
              <span className="text-xs font-extrabold font-mono text-teal-700">
                {stats.avgMissionPct}%
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-teal-600 transition-all duration-300"
                style={{ width: `${stats.avgMissionPct}%` }}
              />
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <div className="text-[11px] font-bold uppercase text-slate-400">
              Mix Mitjà de la Classe
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono font-black text-sm">
                {stats.avgRenewable}% Ren.
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-mono font-black text-sm">
                {stats.avgLowCarbon}% 0-CO₂
              </span>
            </div>
            <div className="text-[11px] text-slate-500 mt-1.5">Renovable pura vs Lliure de CO₂</div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <div className="text-[11px] font-bold uppercase text-slate-400">
              Nota Mitjana i Resultats
            </div>
            <div className="flex items-baseline justify-between mt-1">
              <div className="text-2xl font-black text-indigo-700">
                {stats.avgScore}{' '}
                <span className="text-sm font-semibold text-slate-400">/ 10</span>
              </div>
              <div className="text-xs font-bold">
                <span className="text-emerald-700 mr-2">🏆 {stats.won}</span>
                <span className="text-rose-700">💥 {stats.lost}</span>
              </div>
            </div>
            <div className="text-[11px] text-slate-500 mt-1">6,5p objectius + 3,5p operació</div>
          </div>
        </div>

        {/* Barra de Filtres i Cerca */}
        <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="🔍 Cercar alumne per nom..."
              className="px-3.5 py-2 rounded-lg border border-slate-300 text-sm w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 bg-white"
            >
              <option value="ALL">Tots els estats ({studentList.length})</option>
              <option value="ACTIVE">⚡ En partida activa</option>
              <option value="WON">🏆 Sessió completada</option>
              <option value="LOST">💥 Apagada / Derrota</option>
              <option value="OFFLINE">🔌 Desconnectats</option>
            </select>

            <select
              value={levelFilter}
              onChange={(e) =>
                setLevelFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
              }
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 bg-white"
            >
              <option value="ALL">Tots els nivells</option>
              {sessionLevels.map((lv) => (
                <option key={lv} value={lv}>
                  Nivell {lv} ({stats.byLevel[lv] || 0})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">Ordenar per:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 bg-white"
            >
              <option value="PROGRESS">Progrés (Objectius i Nivell)</option>
              <option value="SCORE">Nota (Més alta primer)</option>
              <option value="NAME">Nom d'Alumne (A-Z)</option>
              <option value="MWH">Energia Entregada (MWh)</option>
              <option value="RENEWABLE">% Energia Renovable</option>
              <option value="BUDGET">Pressupost (k€)</option>
            </select>
          </div>
        </div>

        {/* Taula en Temps Real o Pantalla d'Espera per Projectar */}
        {studentList.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-dashed border-slate-300 p-12 text-center space-y-4">
            <div className="text-4xl">📡</div>
            <h2 className="text-xl font-extrabold text-slate-800">
              Esperant que els alumnes s'uneixin a l'aula...
            </h2>
            <p className="text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
              Projecta aquesta pantalla a la pissarra digital. Els alumnes han d'obrir{' '}
              <strong>Supply</strong>, clicar{' '}
              <span className="font-bold text-teal-700">"🎓 Unir-se a una Aula (Alumne)"</span> i
              escriure el codi:
            </p>
            <div className="inline-block bg-slate-900 text-teal-300 font-mono text-3xl md:text-4xl font-black tracking-widest px-8 py-4 rounded-2xl shadow-md border-2 border-teal-500">
              {config.roomCode}
            </div>
            <div className="text-xs text-slate-500 pt-1">
              Recorregut configurat: <strong>Nivell {config.customRules.startLevel}</strong> fins a{' '}
              <strong>Nivell {config.customRules.targetLevel}</strong> ({sessionLevels.length * 5}{' '}
              objectius)
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-4">Alumne</th>
                    <th className="py-3.5 px-3">Estat</th>
                    <th className="py-3.5 px-3">Nivell</th>
                    <th className="py-3.5 px-3 min-w-[230px]">Progrés d'Objectius per Nivell</th>
                    <th className="py-3.5 px-3">Freq. i Balanç</th>
                    <th className="py-3.5 px-3">Mix i CO₂</th>
                    <th className="py-3.5 px-3">Economia / MWh</th>
                    <th className="py-3.5 px-3">Última Fita / Acció</th>
                    <th className="py-3.5 px-4 text-right">Nota</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredStudents.map((s) => {
                    const objPct =
                      s.totalTargetMissions > 0
                        ? Math.round((s.totalMissionsCompleted / s.totalTargetMissions) * 100)
                        : 0;
                    const freqDiff = Math.abs(s.gridFrequency - 50.0);
                    const freqCls =
                      freqDiff <= 0.15
                        ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                        : freqDiff <= 0.38
                          ? 'text-amber-700 bg-amber-50 border-amber-200'
                          : 'text-rose-700 bg-rose-50 border-rose-300 font-black';

                    return (
                      <tr
                        key={s.studentId}
                        onClick={() => setSelectedStudentId(s.studentId)}
                        className="hover:bg-teal-50/40 transition cursor-pointer"
                      >
                        {/* Alumne */}
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                s.connected ? 'bg-emerald-500' : 'bg-slate-300'
                              }`}
                              title={s.connected ? 'Connectat en viu' : 'Desconnectat'}
                            />
                            <span className="truncate max-w-[165px]">{s.playerName}</span>
                          </div>
                          <div className="text-[11px] font-normal text-slate-400 pl-4">
                            Dia {s.dayCount} · {Math.floor(s.dayTimeHours)}:00h
                            {s.incidentsCount > 0 && (
                              <span className="ml-1.5 text-rose-600 font-semibold">
                                · ⚠️ {s.incidentsCount}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Estat */}
                        <td className="py-3.5 px-3">{renderStatusBadge(s)}</td>

                        {/* Nivell Actual */}
                        <td className="py-3.5 px-3">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-extrabold font-mono border whitespace-nowrap ${
                              LEVEL_BADGE_STYLES[s.currentLevel] ||
                              'bg-slate-100 text-slate-800 border-slate-300'
                            }`}
                          >
                            Nivell {s.currentLevel} / {s.targetLevel}
                          </span>
                        </td>

                        {/* Progrés d'Objectius */}
                        <td className="py-3.5 px-3">
                          <div className="flex items-center justify-between text-xs font-bold mb-1">
                            <span className="text-slate-800 font-mono">
                              {s.totalMissionsCompleted} / {s.totalTargetMissions} obj.
                            </span>
                            <span className="text-teal-700 font-mono">{objPct}%</span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-1.5">
                            <div
                              className={`h-full transition-all duration-300 ${
                                s.gameStatus === 'WON' ? 'bg-emerald-500' : 'bg-teal-600'
                              }`}
                              style={{ width: `${objPct}%` }}
                            />
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {sessionLevels.map((lv) => {
                              const lvStat = s.missionsByLevel?.[lv] || { completed: 0, total: 5 };
                              const isDone = lvStat.total > 0 && lvStat.completed === lvStat.total;
                              const isCurrent = s.currentLevel === lv && s.gameStatus !== 'WON';
                              return (
                                <span
                                  key={lv}
                                  className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                                    isDone
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                      : isCurrent
                                        ? 'bg-amber-50 text-amber-800 border-amber-300'
                                        : 'bg-slate-50 text-slate-400 border-slate-200'
                                  }`}
                                >
                                  N{lv} {lvStat.completed}/{lvStat.total}
                                  {isDone ? '✓' : ''}
                                </span>
                              );
                            })}
                          </div>
                        </td>

                        {/* Freqüència i Balanç MW */}
                        <td className="py-3.5 px-3 font-mono text-xs">
                          <span className={`inline-block px-2 py-0.5 rounded border font-bold ${freqCls}`}>
                            {s.gridFrequency.toFixed(2)} Hz
                          </span>
                          <div className="text-[11px] text-slate-500 mt-1 whitespace-nowrap">
                            ⚡ {s.totalGenerationMW} / 🏙️ {s.totalDemandMW} MW
                          </div>
                        </td>

                        {/* Mix i CO2 */}
                        <td className="py-3.5 px-3 font-mono text-xs">
                          <div className="flex items-center gap-1">
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold">
                              {s.renewablePercentage}% Ren
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold">
                              {s.lowCarbonPercentage}% 0-CO₂
                            </span>
                          </div>
                          <div
                            className={`text-[11px] mt-1 font-bold ${
                              s.co2Pct >= 85
                                ? 'text-rose-600'
                                : s.co2Pct >= 55
                                  ? 'text-amber-600'
                                  : 'text-slate-500'
                            }`}
                          >
                            🔥 CO₂: {s.co2Pct}% ({s.co2EmissionsTons} t)
                          </div>
                        </td>

                        {/* Economia / MWh */}
                        <td className="py-3.5 px-3 font-mono text-xs">
                          <div
                            className={`font-extrabold ${
                              s.budgetEuros < 25 ? 'text-rose-600' : 'text-slate-800'
                            }`}
                          >
                            {s.budgetEuros} k€
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {s.scoreMWhDelivered} MWh · {s.linesCount} línies
                          </div>
                        </td>

                        {/* Última Acció */}
                        <td
                          className="py-3.5 px-3 text-xs text-slate-600 max-w-[230px] truncate"
                          title={s.lastActionSummary}
                        >
                          {s.lastActionSummary || '—'}
                        </td>

                        {/* Nota */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <span
                            className={`inline-block font-mono font-black text-sm px-2.5 py-1 rounded-lg ${
                              s.currentScore >= 7
                                ? 'bg-emerald-100 text-emerald-800'
                                : s.currentScore >= 5
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {s.currentScore.toFixed(1)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Modal de Detall Individual d'Objectius i Historial de l'Alumne */}
      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedStudentId(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-5xl w-full max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-teal-400">
                  Seguiment Individual d'Objectius i Decisions · Nivell {selectedStudent.currentLevel} /{' '}
                  {selectedStudent.targetLevel}
                </div>
                <h3 className="text-xl font-black flex items-center gap-2.5 flex-wrap">
                  <span>{selectedStudent.playerName}</span>
                  {renderStatusBadge(selectedStudent)}
                </h3>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right hidden sm:block">
                  <div className="text-[10px] uppercase text-slate-400 font-bold">Nota Actual</div>
                  <div className="text-2xl font-black font-mono text-teal-400">
                    {selectedStudent.currentScore.toFixed(1)} / 10
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedStudentId(null)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold cursor-pointer"
                >
                  ✕ Tancar
                </button>
              </div>
            </div>

            {/* Cos del Modal */}
            <div className="p-6 overflow-y-auto space-y-6">
              {/* Targetes Tècniques de l'Alumne */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-center">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Objectius</div>
                  <div className="text-lg font-black text-teal-700">
                    {selectedStudent.totalMissionsCompleted} / {selectedStudent.totalTargetMissions}
                  </div>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-400">MWh Entregats</div>
                  <div className="text-lg font-black font-mono text-slate-800">
                    {selectedStudent.scoreMWhDelivered}
                  </div>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Mix Ren. / 0-CO₂</div>
                  <div className="text-base font-black font-mono text-emerald-700">
                    {selectedStudent.renewablePercentage}% / {selectedStudent.lowCarbonPercentage}%
                  </div>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Pressupost</div>
                  <div className="text-lg font-black font-mono text-slate-800">
                    {selectedStudent.budgetEuros} k€
                  </div>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    Xarxa (Línies / BESS / Tech)
                  </div>
                  <div className="text-base font-black font-mono text-indigo-700">
                    {selectedStudent.linesCount} / {selectedStudent.batteriesInstalled} /{' '}
                    {selectedStudent.upgradesInstalledCount}
                  </div>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    Incidències / Vessament
                  </div>
                  <div className="text-base font-black font-mono text-rose-700">
                    {selectedStudent.incidentsCount} · {selectedStudent.curtailedEnergyMWh} MWh
                  </div>
                </div>
              </div>

              {/* Dues Columnes: 1) Objectius detallats per Nivell, 2) Cronologia d'accions */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Columna Esquerra: Checklist d'Objectius per Nivell */}
                <div className="lg:col-span-7 space-y-4">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Checklist d'Objectius per Nivell
                  </h4>

                  {sessionLevels.map((lv) => {
                    const lvlInfo = GAME_LEVELS.find((g) => g.level === lv);
                    const lvMissions = (selectedStudent.missionsDetail || []).filter(
                      (m) => m.level === lv
                    );
                    const doneCount = lvMissions.filter((m) => m.completed).length;
                    const isUnlocked = selectedStudent.currentLevel >= lv;

                    return (
                      <div
                        key={lv}
                        className={`rounded-xl border p-4 ${
                          isUnlocked
                            ? 'bg-white border-slate-200 shadow-2xs'
                            : 'bg-slate-50/70 border-slate-200 opacity-65'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <div className="font-extrabold text-xs sm:text-sm text-slate-900">
                            {lvlInfo ? lvlInfo.name : `Nivell ${lv}`}
                          </div>
                          <span
                            className={`text-[11px] font-mono font-extrabold px-2 py-0.5 rounded-md ${
                              doneCount === lvMissions.length && lvMissions.length > 0
                                ? 'bg-emerald-100 text-emerald-800'
                                : isUnlocked
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-200 text-slate-600'
                            }`}
                          >
                            {doneCount}/{lvMissions.length} completats
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          {lvMissions.map((m) => (
                            <div
                              key={m.id}
                              className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-xs border ${
                                m.completed
                                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                                  : 'bg-slate-50 border-slate-200 text-slate-700'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="shrink-0">{m.completed ? '✅' : isUnlocked ? '🎯' : '🔒'}</span>
                                <span className="font-semibold truncate">{m.title}</span>
                              </div>
                              <span
                                className={`font-mono text-[11px] shrink-0 font-bold ${
                                  m.completed ? 'text-emerald-700' : 'text-indigo-600'
                                }`}
                              >
                                {isUnlocked ? m.progressText : 'Bloquejat'}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Columna Dreta: Historial d'Accions i Fites */}
                <div className="lg:col-span-5 space-y-3">
                  <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Registre Cronològic de Fites i Decisions ({selectedStudent.actionsHistory?.length || 0})
                  </h4>
                  {!selectedStudent.actionsHistory || selectedStudent.actionsHistory.length === 0 ? (
                    <p className="text-sm text-slate-400 italic bg-slate-50 border border-slate-200 rounded-xl p-4">
                      L'alumne encara està en fase de disseny inicial i no ha executat cap acció registrada.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                      {[...selectedStudent.actionsHistory].reverse().map((act, idx) => (
                        <div
                          key={`${act.timestamp}-${idx}`}
                          className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 mb-1">
                            <span className="font-mono font-bold bg-slate-900 text-white px-2 py-0.5 rounded">
                              N{act.level} · Dia {act.day}
                            </span>
                            <span className="font-mono">
                              {new Date(act.timestamp).toLocaleTimeString('ca-ES', {
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                              })}
                            </span>
                          </div>
                          <div className="font-semibold text-slate-800 leading-snug">
                            {act.summary}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
