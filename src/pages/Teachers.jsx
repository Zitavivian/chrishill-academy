
import { useState } from 'react';

function Teachers() {

    const [teachername, setTeachername] = useState('');
    const [subject, setSubject] = useState('');

    const [teachers, setTeachers] = useState([]);

    const [editId, setEditId] = useState(null);

    const [search, setSearch] = useState('');

    function handleSubmit(event) {
        event.preventDefault();

        if (editId === null) {

            const newTeacher = {
                id: Date.now(),
                name: teachername,
                subject: subject
            };

            setTeachers([...teachers, newTeacher]);

        } else {

            const updatedTeachers = teachers.map((teacher) => {
                if (teacher.id === editId) {
                    return {
                        ...teacher,
                        name: teachername,
                        subject: subject
                    };
                }

                return teacher;
            });

            setTeachers(updatedTeachers);
            setEditId(null);
        }

        setTeachername('');
        setSubject('');
    }

    function handleEdit(teacher) {
        setTeachername(teacher.name);
        setSubject(teacher.subject);
        setEditId(teacher.id);
    }

    function handleDelete(id) {
        const remainingTeachers = teachers.filter((teacher) => {
            return teacher.id !== id;
        });

        setTeachers(remainingTeachers);
    }

    const filteredTeachers = teachers.filter((teacher) => {
        return (
            teacher.name.toLowerCase().includes(search.toLowerCase()) ||
            teacher.subject.toLowerCase().includes(search.toLowerCase())
        );
    });

    return (
        <section className="cat3">

            <h2>Teacher Registration</h2>

            <form onSubmit={handleSubmit}>

                <label>Teacher Name</label>

                <input
                    type="text"
                    placeholder="Enter teacher name"
                    value={teachername}
                    onChange={(event) => setTeachername(event.target.value)}
                    required
                />

                <label>Subject</label>

                <input
                    type="text"
                    placeholder="Enter subject taught"
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    required
                />

                <button type="submit">
                    {editId === null ? 'Register Teacher' : 'Update Teacher'}
                </button>

            </form>

            <h2>Registered Teachers</h2>

            <input
                type="text"
                placeholder="Search by teacher name or subject"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
            />

            <div className="catteacher">

                {filteredTeachers.map((teacher) => (
                    <div className="catteacher1" key={teacher.id}>

                        <p>Teacher Name: {teacher.name}</p>

                        <p>Subject: {teacher.subject}</p>

                        <button onClick={() => handleEdit(teacher)}>
                            Edit
                        </button>

                        <button onClick={() => handleDelete(teacher.id)}>
                            Delete
                        </button>

                    </div>
                ))}

                {filteredTeachers.length === 0 && (
                    <p>No teachers found.</p>
                )}

            </div>

        </section>
    );
}

export default Teachers;
