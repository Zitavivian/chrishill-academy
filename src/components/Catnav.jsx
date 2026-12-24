
import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';

function Catnav() {
    const navigate = useNavigate();
    const [menuOpen, setMenuOpen] = useState(false);

    let user = null;

    try {
        user = JSON.parse(sessionStorage.getItem('user'));
    } catch {
        user = null;
    }

    const handleLogout = () => {
        sessionStorage.removeItem('token');
        sessionStorage.removeItem('user');

        localStorage.removeItem('token');
        localStorage.removeItem('user');

        navigate('/login', { replace: true });
    };

    const closeMenu = () => {
        setMenuOpen(false);
    };

    return (
        <nav className={`catnav ${menuOpen ? 'catnav-open' : ''}`}>

            <button
                type="button"
                className="catnav-toggle"
                onClick={() => setMenuOpen(!menuOpen)}
                aria-expanded={menuOpen}
                aria-label="Toggle navigation menu"
            >
                {menuOpen ? '✕ Close Menu' : '☰ Menu'}
            </button>

            {/* ADMIN NAVIGATION */}

            {user?.role === 'admin' && (
                <>
                    <Link to="/" onClick={closeMenu}>Dashboard</Link>
                    <Link to="/students" onClick={closeMenu}>Students</Link>
                    <Link to="/teachers" onClick={closeMenu}>Teachers</Link>
                    <Link to="/classes" onClick={closeMenu}>Classes</Link>
                    <Link to="/results" onClick={closeMenu}>Results</Link>
                    <Link to="/attendance" onClick={closeMenu}>Attendance</Link>
                    <Link to="/fees" onClick={closeMenu}>Fees</Link>
                    <Link to="/timetable" onClick={closeMenu}>Timetable</Link>
                    <Link to="/admin-approvals" onClick={closeMenu}>
                        Admin Approvals
                    </Link>
                </>
            )}

            {/* STUDENT NAVIGATION */}

            {user?.role === 'student' && (
                <Link to="/student-dashboard" onClick={closeMenu}>
                    My Dashboard
                </Link>
            )}

            {/* TEACHER NAVIGATION */}

            {user?.role === 'teacher' && (
                <Link to="/teacher-dashboard" onClick={closeMenu}>
                    My Dashboard
                </Link>
            )}

            {/* NON-TEACHING STAFF NAVIGATION */}

            {user?.role === 'staff' && (
                <Link to="/staff-dashboard" onClick={closeMenu}>
                    My Dashboard
                </Link>
            )}

            <button
                type="button"
                className="catlogout"
                onClick={handleLogout}
            >
                Logout
            </button>

        </nav>
    );
}

export default Catnav;
