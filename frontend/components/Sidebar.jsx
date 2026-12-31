
import {
  LayoutDashboard,
  ArrowLeftRight,
  ChartNoAxesCombined,
  BrainCircuit,
  History,
  Settings,
  ShieldCheck,
  Blocks,
  Coins
} from "lucide-react";

import { Activity } from "lucide-react";

import { NavLink } from "react-router-dom";

const menuItems = [
  { title: "Dashboard", path: "/dashbord", icon: LayoutDashboard },
  { title: "Transactions", path: "/transactions", icon: ArrowLeftRight },
  { title: "Analytics", path: "/analytics", icon: ChartNoAxesCombined },
  { title: "ML Models", path: "/models", icon: BrainCircuit },
  { title: "Blockchain", path: "/blockchain", icon: Blocks },
  { title: "Tokenomics", path: "/tokenomics", icon: Coins },
  { title: "History", path: "/history", icon: History },
  { title: "Settings", path: "/settings", icon: Settings },
  {title: "BGU Transfers", path: "/bgu-transfers", icon: Activity,
},
];

export default function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 z-50 flex h-screen w-[250px] flex-col border-r border-[#1e2b3e] bg-[#0c1626] px-5 py-7">

      {/* BRAND */}
      <div className="mb-12 flex items-center gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-xl border border-emerald-800 bg-emerald-950 text-emerald-400">
          <ShieldCheck size={25} />
        </div>

        <div>
          <h2 className="text-lg font-extrabold tracking-tight text-white">
            BlockGuard
          </h2>
          <span className="text-[9px] font-semibold tracking-[2px] text-slate-500">
            FRAUD DETECTION
          </span>
        </div>
      </div>

      {/* MENU */}
      <div>
        <p className="mb-4 px-3 text-[10px] font-bold tracking-[1.5px] text-slate-500">
          MAIN MENU
        </p>

        <nav className="flex flex-col gap-2">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all ${
                    isActive
                      ? "border border-emerald-900 bg-emerald-950/70 text-emerald-400"
                      : "text-slate-400 hover:bg-slate-800/70 hover:text-white"
                  }`
                }
              >
                <Icon size={19} />
                <span>{item.title}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* SYSTEM STATUS */}
      <div className="mt-auto">
        <div className="flex items-center gap-3 rounded-xl border border-emerald-900/60 bg-emerald-950/40 p-3">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399]" />
          <span className="text-xs text-emerald-400">
            System operational
          </span>
        </div>

        <div className="mt-5 px-2 text-[10px] text-slate-500">
          Blockchain Fraud Detection
          <p className="mt-1">Version 1.0.0</p>
        </div>
      </div>

    </aside>
  );
}
