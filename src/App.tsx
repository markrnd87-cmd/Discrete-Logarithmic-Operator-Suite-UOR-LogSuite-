/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ConformanceReport, verifyR8Exhaustive } from './math/wittRing';
import { OverviewPage, WorkbenchJumpTarget } from './components/OverviewPage';
import { OperatorsWorkbench, WorkbenchPresetSignal } from './components/OperatorsWorkbench';
import { ConformanceView } from './components/ConformanceView';
import { EmergentLabsView } from './components/EmergentLabsView';
import { SpeculationPage } from './components/SpeculationPage';

type ActiveView = 'overview' | 'operators' | 'conformance' | 'emergent' | 'speculation';

const NAV_ITEMS: Array<{ id: ActiveView; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'operators', label: 'Operators' },
  { id: 'conformance', label: 'Conformance' },
  { id: 'emergent', label: 'Emergent Labs' },
  { id: 'speculation', label: 'Speculation' },
];

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('autostart=1')) {
      return 'operators';
    }
    return 'overview';
  });
  const [presetSignal, setPresetSignal] = useState<WorkbenchPresetSignal | null>(null);
  const [conformanceReport, setConformanceReport] = useState<ConformanceReport | null>(() =>
    verifyR8Exhaustive()
  );
  const [runningConformance, setRunningConformance] = useState(false);

  const handleRunR8Suite = () => {
    setRunningConformance(true);
    setActiveView('conformance');
    setTimeout(() => {
      const next = verifyR8Exhaustive();
      setConformanceReport(next);
      setRunningConformance(false);
    }, 10);
  };

  const handleOpenWorkbench = (target?: WorkbenchJumpTarget) => {
    if (target) {
      setPresetSignal((prev) => ({
        n: target.n,
        a: target.a,
        b: target.b,
        seq: (prev?.seq ?? 0) + 1,
      }));
    }
    setActiveView('operators');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              setActiveView('overview');
            }}
            className="text-sm sm:text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            UOR-LogSuite
          </a>

          <nav aria-label="Primary sections" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleRunR8Suite}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              Run R₈ Suite
            </button>
          </div>
        </div>
        <nav
          aria-label="Mobile sections"
          className="md:hidden border-t border-slate-100 px-3 flex items-center justify-between gap-1.5 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`py-2.5 text-[11px] font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-blue-700 text-blue-700'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1320px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {activeView !== 'overview' && (
          <div className="flex flex-wrap items-baseline justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Discrete Logarithmic Operator Suite
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Exact bitwise &amp; 2-adic instrumentation over Rₙ = ℤ/2ⁿℤ, 𝔽₂ⁿ, GF(2ⁿ), and Cayley–Dickson algebras Aₙ.
              </p>
            </div>
            <div className="text-xs font-mono text-slate-500 tabular-nums">
              {conformanceReport?.passed
                ? `R₈ & GF(2⁸) conformance verified · ${conformanceReport.elapsedMs} ms`
                : 'R₈ conformance ready'}
            </div>
          </div>
        )}

        {activeView === 'overview' && (
          <OverviewPage
            onOpenWorkbench={handleOpenWorkbench}
            onOpenConformance={() => setActiveView('conformance')}
            onOpenLabs={() => setActiveView('emergent')}
            onOpenSpeculation={() => setActiveView('speculation')}
          />
        )}
        {activeView === 'operators' && <OperatorsWorkbench presetSignal={presetSignal} />}
        {activeView === 'conformance' && (
          <ConformanceView
            report={conformanceReport}
            running={runningConformance}
            onRunSuite={handleRunR8Suite}
          />
        )}
        {activeView === 'emergent' && <EmergentLabsView />}
        {activeView === 'speculation' && <SpeculationPage />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 px-4 sm:px-6 text-xs text-slate-500">
        <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-4">
          <span>UOR-LogSuite Engineering Workbench · Substrate Rₙ = ℤ/2ⁿℤ (3 ≤ n ≤ 64)</span>
          <span>Zero floating-point arithmetic · Kernel / Bridge / User 3-space model</span>
        </div>
      </footer>
    </div>
  );
}
