import { useState } from 'react';
import { Palette, Check } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeSwitcher({ compact = false }) {
  const { theme, setTheme, themes } = useTheme();
  const [open, setOpen] = useState(false);

  const current = themes.find((t) => t.id === theme) || themes[0];

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-2 px-3 py-2 rounded-xl glass-card hover:border-cyan-400/50 text-xs font-medium text-slate-200 transition-all cursor-pointer"
        title="Switch Website Theme"
      >
        <Palette className="w-3.5 h-3.5 text-cyan-400" />
        {!compact && <span className="hidden sm:inline">{current.name}</span>}
        <span className="flex items-center gap-1">
          {current.swatches.slice(1).map((c) => (
            <span key={c} className="w-2 h-2 rounded-full" style={{ backgroundColor: c }} />
          ))}
        </span>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-56 rounded-2xl glass-card-strong p-2 shadow-2xl z-50 space-y-1">
            <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Website Themes
            </div>
            {themes.map((t) => {
              const active = t.id === theme;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTheme(t.id);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                      : 'text-slate-200 hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="flex -space-x-1">
                      {t.swatches.map((color) => (
                        <span
                          key={color}
                          className="w-3 h-3 rounded-full border border-white/20"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </span>
                    <span className="font-medium">{t.name}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400">{t.badge}</span>
                    {active && <Check className="w-3.5 h-3.5 text-cyan-400" />}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
