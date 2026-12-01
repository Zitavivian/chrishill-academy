
import { useState } from 'react';

function Timetable() {
  const [studentclass, setStudentclass] = useState('');
  const [subject, setSubject] = useState('');
  const [teacher, setTeacher] = useState('');
  const [day, setDay] = useState('Monday');
  const [starttime, setStarttime] = useState('');
  const [endtime, setEndtime] = useState('');

  const [timetable, setTimetable] = useState([]);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState('');

  function handleSubmit(e) {
    e.preventDefault();

    if (endtime <= starttime) {
      alert('End time must be later than start time.');
      return;
    }

    const hasConflict = timetable.some((lesson) =>
      lesson.id !== editId &&
      lesson.studentclass.toLowerCase() === studentclass.toLowerCase() &&
      lesson.day === day &&
      starttime < lesson.endtime &&
      endtime > lesson.starttime
    );

    if (hasConflict) {
      alert('This class already has a lesson during that time.');
      return;
    }

    if (editId !== null) {
      const updatedTimetable = timetable.map((lesson) =>
        lesson.id === editId
          ? {
              ...lesson,
              studentclass,
              subject,
              teacher,
              day,
              starttime,
              endtime
            }
          : lesson
      );

      setTimetable(updatedTimetable);
      setEditId(null);
    } else {
      const newLesson = {
        id: Date.now(),
        studentclass,
        subject,
        teacher,
        day,
        starttime,
        endtime
      };

      setTimetable([...timetable, newLesson]);
    }

    setStudentclass('');
    setSubject('');
    setTeacher('');
    setDay('Monday');
    setStarttime('');
    setEndtime('');
  }

  function handleEdit(lesson) {
    setStudentclass(lesson.studentclass);
    setSubject(lesson.subject);
    setTeacher(lesson.teacher);
    setDay(lesson.day);
    setStarttime(lesson.starttime);
    setEndtime(lesson.endtime);
    setEditId(lesson.id);
  }

  function handleDelete(id) {
    setTimetable(timetable.filter((lesson) => lesson.id !== id));

    if (editId === id) {
      setEditId(null);
      setStudentclass('');
      setSubject('');
      setTeacher('');
      setDay('Monday');
      setStarttime('');
      setEndtime('');
    }
  }

  const filteredTimetable = timetable.filter((lesson) =>
    lesson.studentclass.toLowerCase().includes(search.toLowerCase()) ||
    lesson.subject.toLowerCase().includes(search.toLowerCase()) ||
    lesson.teacher.toLowerCase().includes(search.toLowerCase()) ||
    lesson.day.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <section className="cat8">
      <h2>School Timetable Management</h2>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="Class Name"
          value={studentclass}
          onChange={(e) => setStudentclass(e.target.value)}
          required
        />

        <input
          type="text"
          placeholder="Subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          required
        />

        <input
          type="text"
          placeholder="Teacher's Name"
          value={teacher}
          onChange={(e) => setTeacher(e.target.value)}
          required
        />

        <select
          value={day}
          onChange={(e) => setDay(e.target.value)}
        >
          <option value="Monday">Monday</option>
          <option value="Tuesday">Tuesday</option>
          <option value="Wednesday">Wednesday</option>
          <option value="Thursday">Thursday</option>
          <option value="Friday">Friday</option>
        </select>

        <label>Start Time</label>
        <input
          type="time"
          value={starttime}
          onChange={(e) => setStarttime(e.target.value)}
          required
        />

        <label>End Time</label>
        <input
          type="time"
          value={endtime}
          onChange={(e) => setEndtime(e.target.value)}
          required
        />

        <button type="submit">
          {editId !== null ? 'Update Lesson' : 'Add Lesson'}
        </button>
      </form>

      <h3>School Timetable</h3>

      <input
        type="text"
        placeholder="Search by class, subject, teacher or day"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {filteredTimetable.map((lesson) => (
        <div className="cattimetable" key={lesson.id}>
          <p>Class: {lesson.studentclass}</p>
          <p>Subject: {lesson.subject}</p>
          <p>Teacher: {lesson.teacher}</p>
          <p>Day: {lesson.day}</p>
          <p>Time: {lesson.starttime} - {lesson.endtime}</p>

          <button onClick={() => handleEdit(lesson)}>
            Edit
          </button>

          <button onClick={() => handleDelete(lesson.id)}>
            Delete
          </button>
        </div>
      ))}
    </section>
  );
}

export default Timetable;
