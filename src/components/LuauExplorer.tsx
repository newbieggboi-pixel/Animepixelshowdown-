import React, { useState, useMemo } from 'react';
import { Copy, Check, Download, FolderOpen, FileCode2, Archive } from 'lucide-react';
import {
  LUAU_SCRIPTS,
  downloadSingleScript,
  downloadRojoZip,
  type LuauScriptFile,
} from '../luau';

const LUAU_KEYWORDS = new Set([
  'local',
  'function',
  'end',
  'if',
  'then',
  'elseif',
  'else',
  'for',
  'in',
  'do',
  'while',
  'repeat',
  'until',
  'return',
  'break',
  'continue',
  'and',
  'or',
  'not',
  'true',
  'false',
  'nil',
  'export',
  'type',
]);

// Safe React-only tokenizer for Luau syntax highlighting (zero raw HTML injection)
function highlightLuauLine(line: string): React.ReactNode {
  const commentIdx = line.indexOf('--');
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  const tokens = codePart.split(/("[^"]*"|\b[A-Za-z_][A-Za-z0-9_]*\b|\b\d+(?:\.\d+)?\b)/g);

  return (
    <>
      {tokens.map((tok, i) => {
        if (!tok) return null;
        if (tok.startsWith('"') && tok.endsWith('"')) {
          return (
            <span key={i} className="text-emerald-300">
              {tok}
            </span>
          );
        }
        if (LUAU_KEYWORDS.has(tok)) {
          return (
            <span key={i} className="font-semibold text-purple-400">
              {tok}
            </span>
          );
        }
        if (/^\d+(\.\d+)?$/.test(tok)) {
          return (
            <span key={i} className="text-amber-300">
              {tok}
            </span>
          );
        }
        return <span key={i}>{tok}</span>;
      })}
      {commentPart && <span className="text-slate-500">{commentPart}</span>}
    </>
  );
}

const SERVICE_ORDER: LuauScriptFile['service'][] = [
  'ReplicatedStorage/Modules',
  'ServerScriptService',
  'StarterPlayer/StarterPlayerScripts',
  'Rojo Project',
];

export const LuauExplorer: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(LUAU_SCRIPTS[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [zipBusy, setZipBusy] = useState(false);

  const selectedScript = useMemo(
    () => LUAU_SCRIPTS.find((s) => s.id === selectedId) ?? LUAU_SCRIPTS[0],
    [selectedId]
  );

  const lines = useMemo(() => selectedScript.code.split('\n'), [selectedScript.code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedScript.code);
      setCopiedId(selectedScript.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === selectedScript.id ? null : prev)), 2000);
    } catch {
      // Fallback copy via temporary textarea
      const ta = document.createElement('textarea');
      ta.value = selectedScript.code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopiedId(selectedScript.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleZip = async () => {
    setZipBusy(true);
    try {
      await downloadRojoZip();
    } finally {
      setZipBusy(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-[#0B0E17] lg:flex-row">
      {/* Left Roblox Studio Explorer Sidebar */}
      <aside className="flex w-full shrink-0 flex-col border-b border-slate-800 bg-[#111626] lg:w-80 lg:border-r lg:border-b-0">
        <div className="border-b border-slate-800 px-5 py-4">
          <h2 className="font-display text-base font-bold text-slate-100">
            Roblox Studio Explorer
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            ครบ 12 สคริปต์ Luau + default.project.json · ไม่มี TODO
          </p>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-4">
          {SERVICE_ORDER.map((service) => {
            const scripts = LUAU_SCRIPTS.filter((s) => s.service === service);
            return (
              <div key={service}>
                <div className="mb-2 flex items-center gap-2 px-1 text-xs font-semibold text-slate-400">
                  <FolderOpen className="h-3.5 w-3.5 text-amber-400" />
                  <span className="font-mono">{service}</span>
                </div>
                <div className="space-y-1">
                  {scripts.map((script) => {
                    const active = script.id === selectedScript.id;
                    return (
                      <button
                        key={script.id}
                        type="button"
                        onClick={() => setSelectedId(script.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition-colors ${
                          active
                            ? 'bg-purple-600/25 text-white ring-1 ring-purple-500/60'
                            : 'text-slate-300 hover:bg-[#192038] hover:text-white'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <FileCode2
                            className={`h-4 w-4 shrink-0 ${
                              script.scriptType === 'ModuleScript'
                                ? 'text-purple-400'
                                : script.scriptType === 'Script'
                                  ? 'text-emerald-400'
                                  : script.scriptType === 'LocalScript'
                                    ? 'text-sky-400'
                                    : 'text-amber-400'
                            }`}
                          />
                          <span className="truncate font-mono text-xs">{script.filename}</span>
                        </div>
                        <span className="font-mono text-[10px] text-slate-400 whitespace-nowrap shrink-0">
                          {script.scriptType === 'ModuleScript'
                            ? 'Module'
                            : script.scriptType === 'LocalScript'
                              ? 'Local'
                              : script.scriptType}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="border-t border-slate-800 p-4">
          <button
            type="button"
            disabled={zipBusy}
            onClick={handleZip}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-purple-500 whitespace-nowrap"
          >
            <Archive className="h-4 w-4" />
            {zipBusy ? 'กำลังสร้างไฟล์ ZIP...' : 'ดาวน์โหลดโปรเจกต์ Rojo (.zip)'}
          </button>
        </div>
      </aside>

      {/* Right Code Viewer */}
      <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#0D111C]">
        {/* Script Info & Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#14192B] px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-mono text-sm font-semibold text-slate-100">
                {selectedScript.studioPath}
              </h3>
              <span className="text-xs text-slate-500">·</span>
              <span className="font-mono text-xs text-slate-400 tabular-nums">
                {selectedScript.scriptType} · {lines.length} บรรทัด
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">{selectedScript.summaryThai}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#1E253D] px-3.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 whitespace-nowrap"
            >
              {copiedId === selectedScript.id ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  คัดลอกแล้ว
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  คัดลอกโค้ด
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => downloadSingleScript(selectedScript)}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-700 bg-[#1E253D] px-3.5 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              ดาวน์โหลดไฟล์นี้
            </button>
          </div>
        </div>

        {/* Syntax Highlighted Code Pane */}
        <div className="flex-1 overflow-auto p-4">
          <pre className="font-mono text-xs leading-relaxed text-slate-200">
            {lines.map((line, index) => (
              <div key={index} className="flex hover:bg-slate-800/40">
                <span className="w-12 shrink-0 pr-4 text-right text-slate-600 select-none tabular-nums">
                  {index + 1}
                </span>
                <span className="whitespace-pre">{highlightLuauLine(line)}</span>
              </div>
            ))}
          </pre>
        </div>
      </section>
    </div>
  );
};
