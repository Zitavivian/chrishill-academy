
import { useState } from 'react';

function Attendance() {
  const [studentname, setStudentname] = useState('');
  const [studentclass, setStudentclass] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('Present');

  const [attendance, setAttendance] = useState([]);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState('');

  function handleSubmit(e) {
    e.preventDefault();

    if (editId !== null) {
      const updatedAttendance = attendance.map((record) =>
        record.id === editId
          ? { ...record, studentname, studentclass, date, status }
          : record
      );

      setAttendance(updatedAttendance);
      setEditId(null);
    } else {
      const newAttendance = {
        id: Date.now(),
        studentname,
        studentclass,
        date,
        status
      };

      setAttendance([...attendance, newAttendance]);
    }

    setStudentname('');
    setStudentclass('');
    setDate('');
    setStatus('Present');
  }

  function handleEdit(record) {
    setStudentname(record.studentname);
    setStudentclass(record.studentclass);
    setDate(record.date);
    setStatus(record.status);
    setEditId(record.id);
  }

  function handleDelete(id) {
    setAttendance(attendance.filter((record) => record.id !== id));

    if (editId === id) {
      setEditId(null);
      setStudentname('');
      setStudentclass('');
      setDate('');
      setStatus('Present');
    }
  }

  const filteredAttendance = attendance.filter((record) =>
    record.studentname.toLowerCase().includes(search.toLowerCase()) ||
    record.studentclass.toLowerCase().includes(search.toLowerCase()) ||
    record.status.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <section className="cat6">
      <h2>Attendance Management</h2>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Student Name"
          value={studentname}
          onChange={(e) => setStudentname(e.target.value)}
          required
        />

        <input
          type="text"
          placeholder="Student Class"
          value={studentclass}
          onChange={(e) => setStudentclass(e.target.value)}
          required
        />

        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          required
        />

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="Present">Present</option>
          <option value="Absent">Absent</option>
          <option value="Late">Late</option>
        </select>

        <button type="submit">
          {editId !== null ? 'Update Attendance' : 'Record Attendance'}
        </button>
      </form>

      <h3>Attendance Records</h3>

      <input
        type="text"
        placeholder="Search by student, class or status"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {filteredAttendance.map((record) => (
        <div className="catattendance" key={record.id}>
          <p>Student: {record.studentname}</p>
          <p>Class: {record.studentclass}</p>
          <p>Date: {record.date}</p>
          <p>Status: {record.status}</p>

          <button onClick={() => handleEdit(record)}>
            Edit
          </button>

          <button onClick={() => handleDelete(record.id)}>
            Delete
          </button>
        </div>
      ))}
    </section>
  );
}

export default Attendance;
