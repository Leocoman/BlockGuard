
import { Bell, Search, UserCircle } from "lucide-react";

export default function Header() {
  return (
    <header className="sticky top-0 z-40 flex h-[75px] items-center justify-between border-b border-[#1e2b3e] bg-[#0b1422]/95 px-8 backdrop-blur">

      <div className="flex w-[340px] items-center gap-3 rounded-xl border border-[#25354b] bg-[#111e30] px-4 py-3">
        <Search size={18} className="text-slate-500" />

        <input
          type="text"
          placeholder="Search transactions, IDs..."
          className="w-full bg-transparent text-xs text-white outline-none placeholder:text-slate-500"
        />

        <span className="whitespace-nowrap text-[10px] text-slate-500">
          Ctrl K
        </span>
      </div>

      <div className="flex items-center gap-6">

        <button className="relative text-slate-400 transition hover:text-white">
          <Bell size={20} />
          <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-500" />
        </button>

        <div className="h-8 w-px bg-slate-700" />

        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-slate-800 text-emerald-400">
            <UserCircle size={23} />
          </div>

          <div>
            <p className="text-xs font-semibold text-white">
              Administrator
            </p>
            <p className="mt-1 text-[10px] text-slate-500">
              Security Analyst
            </p>
          </div>
        </div>

      </div>
    </header>
  );
}
