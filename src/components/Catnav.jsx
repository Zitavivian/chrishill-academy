import { Link } from 'react-router-dom';

function Catnav() {
    return (
        <nav className="catnav">
            <Link to="/">Home</Link>
            <Link to="/students">Students</Link>
            <Link to="/teachers">Teachers</Link>
            <Link to="/classes">Classes</Link>
            <Link to="/results">Results</Link>
            <Link to="/attendance">Attendance</Link>
            <Link to="/fees">Fees</Link>
            <Link to="/timetable">Timetable</Link>
        </nav>
    );
}

export default Catnav;