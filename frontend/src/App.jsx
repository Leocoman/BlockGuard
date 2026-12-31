import { BrowserRouter, Routes, Route } from "react-router-dom";
import DashboardLayout from "../components/DashbordLayout";
import Dashboard from "../page/Dashbord";
import Transactions from "../page/Transactions";
import History from "../page/History";
import Analytics from "../page/Analytics";
import Models from "../page/Models";
import Settings from "../page/Settings";
import Blockchain from "../page/Blockchain";
import Tokenomics from "../page/Tokenomics";
import BGUTransfers from "../page/BGUTransfers";


function Placeholder({ title }) {
  return (
    <div>
      <p className="text-xs font-bold tracking-widest text-emerald-400">
        BLOCKGUARD
      </p>
      <h1 className="mt-3 text-3xl font-bold text-white">{title}</h1>
      <p className="mt-2 text-sm text-slate-400">
        This section will be developed in the next stages.
      </p>
    </div>
  );
}


export default function App(){

  return(
    <BrowserRouter>


    <Routes>
      <Route path="/" element={<DashboardLayout/>}>
       <Route path="dashbord" element={<Dashboard/>}/>
        <Route path="transactions" element={<Transactions/>} />
       <Route path="analytics" element={<Analytics/>} />
          <Route path="models" element={<Models />} />
          <Route path="history" element={<History />} />
          <Route path="settings" element={<Settings />} />
           <Route path="blockchain" element={< Blockchain/>} />
            <Route path="tokenomics" element={< Tokenomics/>}/>
            <Route path="bgu-transfers" element={<BGUTransfers />} />
      </Route>
     
      
          

    </Routes>
    
    </BrowserRouter>
  )
}