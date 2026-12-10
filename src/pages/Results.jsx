
import { useState, useEffect } from 'react';
import API_BASE_URL from '../api';

const API_URL = `${API_BASE_URL}/api/results`;

function Results() {

    const [studentname, setStudentname] = useState('');
    const [studentclass, setStudentclass] = useState('');
    const [subject, setSubject] = useState('');
    const [testscore, setTestscore] = useState('');
    const [examscore, setExamscore] = useState('');

    const [results, setResults] = useState([]);

    const [editId, setEditId] = useState(null);
    const [search, setSearch] = useState('');

    // LOGIN TOKEN
    function getHeaders(includeContentType = false) {
        const token = sessionStorage.getItem('token');

        const headers = {
            Authorization: `Bearer ${token}`
        };

        if (includeContentType) {
            headers['Content-Type'] = 'application/json';
        }

        return headers;
    }

    // GET: Retrieve results from the database
    useEffect(() => {
        async function fetchResults() {
            try {
                const response = await fetch(API_URL, {
                    headers: getHeaders()
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.message || 'Unable to retrieve results');
                }

                setResults(Array.isArray(data.results) ? data.results : []);

            } catch (error) {
                console.error('Error retrieving results:', error.message);
                alert(error.message);
            }
        }

        fetchResults();
    }, []);

    // POST and PUT: Save or update results
    async function handleSubmit(event) {
        event.preventDefault();

        const test = Number(testscore);
        const exam = Number(examscore);

        if (
            !Number.isInteger(test) || test < 0 || test > 30 ||
            !Number.isInteger(exam) || exam < 0 || exam > 70
        ) {
            alert('Test must be between 0 and 30, and examination between 0 and 70.');
            return;
        }

        const resultData = {
            name: studentname,
            studentclass: studentclass,
            subject: subject,
            test: test,
            exam: exam
        };

        try {
            const response = await fetch(
                editId === null ? API_URL : `${API_URL}/${editId}`,
                {
                    method: editId === null ? 'POST' : 'PUT',
                    headers: getHeaders(true),
                    body: JSON.stringify(resultData)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to save result');
            }

            if (editId === null) {
                setResults([data.result, ...results]);
                alert('Result saved successfully!');
            } else {
                setResults(results.map((result) =>
                    result.id === editId ? data.result : result
                ));

                setEditId(null);
                alert('Result updated successfully!');
            }

            setStudentname('');
            setStudentclass('');
            setSubject('');
            setTestscore('');
            setExamscore('');

        } catch (error) {
            console.error('Error saving result:', error.message);
            alert(error.message);
        }
    }

    // Load result details into the form
    function handleEdit(result) {
        setStudentname(result.name);
        setStudentclass(result.studentclass);
        setSubject(result.subject);
        setTestscore(String(result.test));
        setExamscore(String(result.exam));
        setEditId(result.id);
    }

    // DELETE: Remove a result from the database
    async function handleDelete(id) {
        const confirmDelete = window.confirm(
            'Are you sure you want to delete this result?'
        );

        if (!confirmDelete) {
            return;
        }

        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE',
                headers: getHeaders()
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to delete result');
            }

            setResults(results.filter((result) => result.id !== id));

            if (editId === id) {
                setEditId(null);
                setStudentname('');
                setStudentclass('');
                setSubject('');
                setTestscore('');
                setExamscore('');
            }

            alert('Result deleted successfully!');

        } catch (error) {
            console.error('Error deleting result:', error.message);
            alert(error.message);
        }
    }

    // SEARCH: Filter recorded results
    const filteredResults = results.filter((result) => {
        return (
            (result.name || '').toLowerCase().includes(search.toLowerCase()) ||
            (result.studentclass || '').toLowerCase().includes(search.toLowerCase()) ||
            (result.subject || '').toLowerCase().includes(search.toLowerCase())
        );
    });

    return (
        <section className="cat5">

            <h2>Student Results</h2>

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

                <label>Subject</label>
                <input
                    type="text"
                    placeholder="Enter subject"
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    required
                />

                <label>Test Score (30)</label>
                <input
                    type="number"
                    min="0"
                    max="30"
                    step="1"
                    placeholder="Enter test score"
                    value={testscore}
                    onChange={(event) => setTestscore(event.target.value)}
                    required
                />

                <label>Examination Score (70)</label>
                <input
                    type="number"
                    min="0"
                    max="70"
                    step="1"
                    placeholder="Enter examination score"
                    value={examscore}
                    onChange={(event) => setExamscore(event.target.value)}
                    required
                />

                <button type="submit">
                    {editId === null ? 'Save Result' : 'Update Result'}
                </button>

                {editId !== null && (
                    <button
                        type="button"
                        onClick={() => {
                            setEditId(null);
                            setStudentname('');
                            setStudentclass('');
                            setSubject('');
                            setTestscore('');
                            setExamscore('');
                        }}
                    >
                        Cancel Edit
                    </button>
                )}

            </form>

            <h2>Recorded Results</h2>

            <input
                type="text"
                placeholder="Search by student, class or subject"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
            />

            <div className="catresult">

                {filteredResults.map((result) => (
                    <div className="catresult1" key={result.id}>

                        <p>Student: {result.name}</p>
                        <p>Class: {result.studentclass}</p>
                        <p>Subject: {result.subject}</p>
                        <p>Test Score: {result.test}</p>
                        <p>Examination Score: {result.exam}</p>
                        <p>Total Score: {result.total}/100</p>

                        <button
                            type="button"
                            onClick={() => handleEdit(result)}
                        >
                            Edit
                        </button>

                        <button
                            type="button"
                            onClick={() => handleDelete(result.id)}
                        >
                            Delete
                        </button>

                    </div>
                ))}

                {filteredResults.length === 0 && (
                    <p>No results found.</p>
                )}

            </div>

        </section>
    );
}

export default Results;
