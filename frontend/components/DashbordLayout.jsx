
import Sidebar from "./Sidebar";
import Header from "./Header";
import { Outlet } from "react-router-dom";

export default function DashboardLayout() {
  return (
    <div className="min-h-screen bg-[#080f1c]">

      <Sidebar />

      <main className="min-h-screen pl-[250px]">

        <Header />

        <div className="mx-auto max-w-[1700px] p-8">
          <Outlet/>
        </div>

      </main>

    </div>
  );
}
