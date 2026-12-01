
import { Link } from 'react-router-dom';

function Home() {

  return (
    <section className="cat1">

      <h2>Welcome to CHRISHILL ACADEMY</h2>

      <p className="catwelcome">
        School Management Portal
      </p>

      <p>
        Manage your school's activities from one place.
      </p>

      <h2>Dashboard Overview</h2>

      <div className="catdash">

        <div className="catdash1">
          <h3>Students</h3>
          <p>Register and manage students.</p>
          <Link to="/students">Manage Students</Link>
        </div>

        <div className="catdash1">
          <h3>Teachers</h3>
          <p>Register and manage teachers.</p>
          <Link to="/teachers">Manage Teachers</Link>
        </div>

        <div className="catdash1">
          <h3>Classes</h3>
          <p>Organise your school classes.</p>
          <Link to="/classes">Manage Classes</Link>
        </div>

        <div className="catdash1">
          <h3>Results</h3>
          <p>Record and manage examination results.</p>
          <Link to="/results">Manage Results</Link>
        </div>

      </div>

    </section>
  );
}

export default Home;
