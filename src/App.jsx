
import './App.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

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
import Login from './pages/Login';
import AdminApprovals from './pages/AdminApprovals';

function ProtectedRoute({ children }) {
    const token = sessionStorage.getItem('token');

    if (!token) {
        return <Navigate to="/login" replace />;
    }

    return children;
}

function App() {
    return (
        <BrowserRouter>
            <Routes>

                <Route path="/login" element={<Login />} />

                <Route
                    path="*"
                    element={
                        <ProtectedRoute>
                            <>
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

                                            <Route
                                                path="/admin-approvals"
                                                element={<AdminApprovals />}
                                            />
                                        </Routes>

                                        <Catfoot />
                                    </main>
                                </div>
                            </>
                        </ProtectedRoute>
                    }
                />

            </Routes>
        </BrowserRouter>
    );
}

export default App;
