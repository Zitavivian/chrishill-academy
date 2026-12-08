
import './App.css';

import { BrowserRouter, Routes, Route } from 'react-router-dom';

import Cathead from './components/Cathead';
import Catfoot from './components/Catfoot';
import Catnav from './components/Catnav';

import Home from './pages/Home';
import Students from './pages/Students';
import Teachers from './pages/Teachers';
import Classes from './pages/Classes';
import Results from './pages/Results';
import Attendance from './pages/Attendance';
import Fees from './pages/Fees';
import Timetable from './pages/Timetable';

function App() {
  return (
    <BrowserRouter>
      <Cathead />

      <div className="catlayout">

        <Catnav />

        <main className="catcontent">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/students" element={<Students />} />
            <Route path="/teachers" element={<Teachers />} />
            <Route path="/classes" element={<Classes />} />
            <Route path="/results" element={<Results />} />
            <Route path="/attendance" element={<Attendance />} />
            <Route path="/fees" element={<Fees />} />
            <Route path="/timetable" element={<Timetable />} />
          </Routes>

          <Catfoot />
        </main>

      </div>
    </BrowserRouter>
  );
}

export default App;
