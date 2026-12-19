import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { ONTOLOGY_REGISTRY, SPEC_ARTIFACTS } from '../data/artifacts';

export const SpecProofsView: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(SPEC_ARTIFACTS[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedArtifact =
    SPEC_ARTIFACTS.find((a) => a.id === selectedId) ?? SPEC_ARTIFACTS[0];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedArtifact.content);
      setCopiedId(selectedArtifact.id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Fallback ignored if clipboard permissions restricted
    }
  };

  const handleDownload = () => {
    const blob = new Blob([selectedArtifact.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = selectedArtifact.filename.split('/').pop() ?? 'artifact.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* 3-Space Ontology & Lean 4 Proof Promotion Matrix */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="pb-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">
            3-Space Ontology Registry &amp; Lean 4 Proof Promotion Matrix
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Aligned with UOR-Foundation IRIs (<code className="font-mono text-slate-700">https://uor.foundation/</code>). Only theorems proved
            universally for ∀ n ≥ 3 in Lean 4 carry <code className="font-mono text-slate-700">proof:universalScope = true</code>.
          </p>
        </div>

        <div className="overflow-x-auto mt-3">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 px-3">Class IRI &amp; Space</th>
                <th className="py-2 px-3">Identity / Proof</th>
                <th className="py-2 px-3">BitVec 8 Kernel</th>
                <th className="py-2 px-3">∀ n ≥ 3 Universal</th>
                <th className="py-2 pl-3 text-right">universalScope</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {ONTOLOGY_REGISTRY.map((entry) => (
                <tr key={entry.index} className="hover:bg-slate-50/70">
                  <td className="py-2.5 pr-3 font-mono text-slate-500">{entry.index}</td>
                  <td className="py-2.5 px-3">
                    <div className="font-mono font-medium text-slate-900">{entry.classIri}</div>
                    <div className="text-slate-500">
                      {entry.space} · {entry.modulePath} · {entry.symbol}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-700">
                    <div>{entry.identityId}</div>
                    <div className="text-slate-500">{entry.proofId}</div>
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-700">{entry.r8Status}</td>
                  <td className="py-2.5 px-3 font-medium">
                    <span
                      className={
                        entry.leanUniversalStatus === 'Proved'
                          ? 'text-emerald-700'
                          : entry.leanUniversalStatus === 'Unit Proved'
                          ? 'text-blue-700'
                          : 'text-amber-700'
                      }
                    >
                      {entry.leanUniversalStatus}
                    </span>
                  </td>
                  <td className="py-2.5 pl-3 text-right font-mono">
                    <span className={entry.universalScope ? 'text-emerald-700' : 'text-slate-600'}>
                      {entry.universalScope ? 'true' : 'false'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deliverable Artifact Browser */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
          <div className="flex flex-wrap items-center gap-1.5">
            {SPEC_ARTIFACTS.map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => setSelectedId(art.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                  selectedId === art.id
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {art.phase} · {art.filename.split('/').pop()}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 whitespace-nowrap shrink-0"
            >
              {copiedId === selectedArtifact.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy Source
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Download
            </button>
          </div>
        </div>

        <div className="p-4 border-b border-slate-100 text-xs text-slate-600">
          <span className="font-mono font-semibold text-slate-900 mr-2">
            {selectedArtifact.filename}
          </span>
          <span>— {selectedArtifact.summary}</span>
        </div>

        <pre className="p-4 text-xs font-mono text-slate-800 bg-slate-50 overflow-x-auto leading-relaxed">
          <code>{selectedArtifact.content}</code>
        </pre>
      </section>
    </div>
  );
};
