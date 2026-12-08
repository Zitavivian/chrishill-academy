
import { useEffect, useState } from 'react';

const API_URL = 'http://localhost:5000/api';

const SCHOOL_CLASSES = [
  'JSS 1',
  'JSS 2',
  'JSS 3',
  'SS 1',
  'SS 2',
  'SS 3'
];

const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday'
];

function Timetable() {
  const [studentclass, setStudentclass] = useState('JSS 1');
  const [subject, setSubject] = useState('');
  const [teacher, setTeacher] = useState('');
  const [day, setDay] = useState('Monday');
  const [starttime, setStarttime] = useState('');
  const [endtime, setEndtime] = useState('');

  const [timetable, setTimetable] = useState([]);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState('');
  const [viewClass, setViewClass] = useState('JSS 1');
  const [loading, setLoading] = useState(false);

  // ======================================
  // FETCH TIMETABLE FROM DATABASE
  // ======================================

  async function fetchTimetable() {
    try {
      const response = await fetch(`${API_URL}/timetable`);

      if (!response.ok) {
        throw new Error('Unable to retrieve timetable');
      }

      const data = await response.json();
      setTimetable(data.timetable || []);

    } catch (error) {
      console.error(error);
      alert('Unable to load timetable. Please check your backend.');
    }
  }

  useEffect(() => {
    fetchTimetable();
  }, []);

  // ======================================
  // RESET FORM
  // ======================================

  function resetForm() {
    setStudentclass('JSS 1');
    setSubject('');
    setTeacher('');
    setDay('Monday');
    setStarttime('');
    setEndtime('');
    setEditId(null);
  }

  // ======================================
  // ADD OR UPDATE LESSON
  // ======================================

  async function handleSubmit(e) {
    e.preventDefault();

    if (endtime <= starttime) {
      alert('End time must be later than start time.');
      return;
    }

    // Check for overlapping lessons in the same class and day
    const hasConflict = timetable.some((lesson) => {
      const lessonStart = lesson.start_time.slice(0, 5);
      const lessonEnd = lesson.end_time.slice(0, 5);

      return (
        Number(lesson.id) !== Number(editId) &&
        lesson.studentclass.toLowerCase() === studentclass.toLowerCase() &&
        lesson.day === day &&
        starttime < lessonEnd &&
        endtime > lessonStart
      );
    });

    if (hasConflict) {
      alert('This class already has a lesson during that time.');
      return;
    }

    const lessonData = {
      studentclass,
      subject,
      teacher,
      day,
      start_time: starttime,
      end_time: endtime
    };

    try {
      setLoading(true);

      const url = editId !== null
        ? `${API_URL}/timetable/${editId}`
        : `${API_URL}/timetable`;

      const response = await fetch(url, {
        method: editId !== null ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(lessonData)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save lesson');
      }

      alert(data.message);

      resetForm();
      await fetchTimetable();

    } catch (error) {
      console.error(error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  }

  // ======================================
  // EDIT LESSON
  // ======================================

  function handleEdit(lesson) {
    setStudentclass(lesson.studentclass);
    setSubject(lesson.subject);
    setTeacher(lesson.teacher);
    setDay(lesson.day);
    setStarttime(lesson.start_time.slice(0, 5));
    setEndtime(lesson.end_time.slice(0, 5));
    setEditId(lesson.id);

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  // ======================================
  // DELETE LESSON
  // ======================================

  async function handleDelete(id) {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this lesson?'
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(
        `${API_URL}/timetable/${id}`,
        {
          method: 'DELETE'
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to delete lesson');
      }

      alert(data.message);

      if (Number(editId) === Number(id)) {
        resetForm();
      }

      await fetchTimetable();

    } catch (error) {
      console.error(error);
      alert(error.message);
    }
  }

  // ======================================
  // SEARCH AND FILTER TIMETABLE
  // ======================================

  const filteredTimetable = timetable.filter((lesson) => {
    const matchesClass = lesson.studentclass === viewClass;

    const searchText = search.toLowerCase();

    const matchesSearch =
      lesson.studentclass.toLowerCase().includes(searchText) ||
      lesson.subject.toLowerCase().includes(searchText) ||
      lesson.teacher.toLowerCase().includes(searchText) ||
      lesson.day.toLowerCase().includes(searchText);

    return matchesClass && matchesSearch;
  });

  // ======================================
  // CREATE TIME ROWS FOR THE TIMETABLE
  // ======================================

  const timeSlots = [
    ...new Map(
      filteredTimetable.map((lesson) => [
        `${lesson.start_time}-${lesson.end_time}`,
        {
          start: lesson.start_time,
          end: lesson.end_time
        }
      ])
    ).values()
  ].sort((a, b) => a.start.localeCompare(b.start));

  // ======================================
  // DISPLAY TIMETABLE
  // ======================================

  return (
    <section className="cat8">

      <h2>School Timetable Management</h2>

      {/* ADD AND EDIT LESSON FORM */}

      <div className="cattimetable">

        <h3>{editId !== null ? 'Edit Lesson' : 'Add New Lesson'}</h3>

        <form onSubmit={handleSubmit}>

          <label>Choose Class</label>

          <select
            value={studentclass}
            onChange={(e) => setStudentclass(e.target.value)}
            required
          >
            {SCHOOL_CLASSES.map((schoolclass) => (
              <option key={schoolclass} value={schoolclass}>
                {schoolclass}
              </option>
            ))}
          </select>

          <label>Subject</label>

          <input
            type="text"
            placeholder="Enter Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            required
          />

          <label>Teacher's Name</label>

          <input
            type="text"
            placeholder="Enter Teacher's Name"
            value={teacher}
            onChange={(e) => setTeacher(e.target.value)}
            required
          />

          <label>Day</label>

          <select
            value={day}
            onChange={(e) => setDay(e.target.value)}
          >
            {DAYS.map((schoolday) => (
              <option key={schoolday} value={schoolday}>
                {schoolday}
              </option>
            ))}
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

          <button type="submit" disabled={loading}>
            {loading
              ? 'Please wait...'
              : editId !== null
                ? 'Update Lesson'
                : 'Add Lesson'}
          </button>

          {editId !== null && (
            <button
              type="button"
              onClick={resetForm}
            >
              Cancel Edit
            </button>
          )}

        </form>

      </div>

      {/* WEEKLY TIMETABLE */}

      <div className="cattimetable">

        <h3>Weekly School Timetable</h3>

        <label>Choose Class to View</label>

        <select
          value={viewClass}
          onChange={(e) => setViewClass(e.target.value)}
        >
          {SCHOOL_CLASSES.map((schoolclass) => (
            <option key={schoolclass} value={schoolclass}>
              {schoolclass}
            </option>
          ))}
        </select>

        <input
          type="text"
          placeholder="Search by subject, teacher or day"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div style={{ overflowX: 'auto' }}>

          <table
            style={{
              width: '100%',
              minWidth: '850px',
              borderCollapse: 'collapse',
              marginTop: '20px'
            }}
          >

            <thead>
              <tr>
                <th>Time</th>

                {DAYS.map((schoolday) => (
                  <th key={schoolday}>
                    {schoolday}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>

              {timeSlots.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ textAlign: 'center' }}>
                    No lessons have been added for {viewClass}.
                  </td>
                </tr>
              ) : (
                timeSlots.map((slot) => (

                  <tr key={`${slot.start}-${slot.end}`}>

                    <td>
                      {slot.start.slice(0, 5)} - {slot.end.slice(0, 5)}
                    </td>

                    {DAYS.map((schoolday) => {

                      const lesson = filteredTimetable.find(
                        (item) =>
                          item.day === schoolday &&
                          item.start_time === slot.start &&
                          item.end_time === slot.end
                      );

                      return (
                        <td key={schoolday}>

                          {lesson ? (
                            <div>
                              <strong>{lesson.subject}</strong>

                              <p>{lesson.teacher}</p>

                              <button
                                type="button"
                                onClick={() => handleEdit(lesson)}
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDelete(lesson.id)}
                              >
                                Delete
                              </button>
                            </div>
                          ) : (
                            '-'
                          )}

                        </td>
                      );
                    })}

                  </tr>
                ))
              )}

            </tbody>

          </table>

        </div>

      </div>

    </section>
  );
}

export default Timetable;
