
import { useState } from 'react';

function Students() {

    const [studentname, setStudentname] = useState('');
    const [studentclass, setStudentclass] = useState('');

    const [students, setStudents] = useState([]);

    const [editId, setEditId] = useState(null);

    const [search, setSearch] = useState('');

    function handleSubmit(event) {
        event.preventDefault();

        if (editId === null) {

            const newStudent = {
                id: Date.now(),
                name: studentname,
                studentclass: studentclass
            };

            setStudents([...students, newStudent]);

        } else {

            const updatedStudents = students.map((student) => {
                if (student.id === editId) {
                    return {
                        ...student,
                        name: studentname,
                        studentclass: studentclass
                    };
                }

                return student;
            });

            setStudents(updatedStudents);
            setEditId(null);
        }

        setStudentname('');
        setStudentclass('');
    }

    function handleEdit(student) {
        setStudentname(student.name);
        setStudentclass(student.studentclass);
        setEditId(student.id);
    }

    function handleDelete(id) {
        const remainingStudents = students.filter((student) => {
            return student.id !== id;
        });

        setStudents(remainingStudents);
    }

    const filteredStudents = students.filter((student) => {
        return (
            student.name.toLowerCase().includes(search.toLowerCase()) ||
            student.studentclass.toLowerCase().includes(search.toLowerCase())
        );
    });

    return (
        <section className="cat2">

            <h2>Student Registration</h2>

            <form onSubmit={handleSubmit}>

                <label>Student Name</label>

                <input
                    type="text"
                    placeholder="Enter student name"
                    value={studentname}
                    onChange={(event) => setStudentname(event.target.value)}
                    required
                />

                <label>Class</label>

                <input
                    type="text"
                    placeholder="Enter student class"
                    value={studentclass}
                    onChange={(event) => setStudentclass(event.target.value)}
                    required
                />

                <button type="submit">
                    {editId === null ? 'Register Student' : 'Update Student'}
                </button>

            </form>

            <h2>Registered Students</h2>

            <input
                type="text"
                placeholder="Search by student name or class"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
            />

            <div className="catstudent">

                {filteredStudents.map((student) => (
                    <div className="catstudent1" key={student.id}>

                        <p>Student Name: {student.name}</p>

                        <p>Class: {student.studentclass}</p>

                        <button onClick={() => handleEdit(student)}>
                            Edit
                        </button>

                        <button onClick={() => handleDelete(student.id)}>
                            Delete
                        </button>

                    </div>
                ))}

                {filteredStudents.length === 0 && (
                    <p>No students found.</p>
                )}

            </div>

        </section>
    );
}

export default Students;
