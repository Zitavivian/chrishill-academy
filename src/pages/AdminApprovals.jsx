
import { useEffect, useCallback, useState } from 'react';
import './AdminApprovals.css';
import API_BASE_URL from '../api';

const SCHOOL_CLASSES = [
    'JSS 1',
    'JSS 2',
    'JSS 3',
    'SS 1',
    'SS 2',
    'SS 3'
];

function AdminApprovals() {
    const [accounts, setAccounts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);
    const [message, setMessage] = useState('');
    const [selectedClasses, setSelectedClasses] = useState({});

    const token = sessionStorage.getItem('token');

    let user = null;

    try {
        user = JSON.parse(sessionStorage.getItem('user'));
    } catch {
        user = null;
    }

    const API_URL = `${API_BASE_URL}/api`;

    const fetchPendingAccounts = useCallback(async () => {
        setLoading(true);
        setMessage('');

        try {
            const response = await fetch(
                `${API_URL}/admin/pending-accounts`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (response.status === 401 || response.status === 403) {
                setAccounts([]);
                setMessage(
                    'Your session has expired or you do not have permission. Please log in again.'
                );
                return;
            }

            if (!response.ok) {
                setMessage(data.message || 'Unable to load requests.');
                return;
            }

            setAccounts(data.accounts || []);

            const initialClasses = {};

            (data.accounts || []).forEach(account => {
                if (account.role === 'student' && SCHOOL_CLASSES.includes(account.studentclass)) {
                    initialClasses[account.id] = account.studentclass;
                }
            });

            setSelectedClasses(initialClasses);

        } catch (error) {
            console.error(error);
            setMessage('Unable to connect to the server.');
        } finally {
            setLoading(false);
        }
    }, [API_URL, token]);

    useEffect(() => {
        if (token && user?.role === 'admin') {
            fetchPendingAccounts();
        } else {
            setLoading(false);
        }
    }, [token, user?.role, fetchPendingAccounts]);

    const handleClassChange = (accountId, studentclass) => {
        setSelectedClasses(previous => ({
            ...previous,
            [accountId]: studentclass
        }));
    };

    const handleAccountStatus = async (accountId, status) => {
        const account = accounts.find(item => item.id === accountId);

        if (!account) {
            setMessage('Account request not found.');
            return;
        }

        const studentclass = selectedClasses[accountId];

        if (
            status === 'approved' &&
            account.role === 'student' &&
            !SCHOOL_CLASSES.includes(studentclass)
        ) {
            setMessage('Please select a class before approving this student.');
            return;
        }

        setUpdatingId(accountId);
        setMessage('');

        try {
            const requestBody = {
                account_status: status
            };

            if (account.role === 'student' && status === 'approved') {
                requestBody.studentclass = studentclass;
            }

            const response = await fetch(
                `${API_URL}/admin/accounts/${accountId}/status`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify(requestBody)
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || 'Unable to update account.');
                return;
            }

            setAccounts(previous =>
                previous.filter(item => item.id !== accountId)
            );

            setSelectedClasses(previous => {
                const updated = { ...previous };
                delete updated[accountId];
                return updated;
            });

            setMessage(
                data.message || `Account ${status} successfully.`
            );

        } catch (error) {
            console.error(error);
            setMessage('Unable to connect to the server.');
        } finally {
            setUpdatingId(null);
        }
    };

    if (!user || user.role !== 'admin') {
        return (
            <section className="cat1">
                <h2>Access Denied</h2>
                <p>Only administrators can access this page.</p>
            </section>
        );
    }

    const studentCount = accounts.filter(
        account => account.role === 'student'
    ).length;

    const teacherCount = accounts.filter(
        account => account.role === 'teacher'
    ).length;

    const staffCount = accounts.filter(
        account => account.role === 'staff'
    ).length;

    const formatRole = role => {
        const roles = {
            student: 'Student',
            teacher: 'Teacher',
            staff: 'Non-Teaching Staff'
        };

        return roles[role] || role;
    };

    return (
        <section className="cat1 catapproval">

            <h2>Account Approval</h2>

            <p className="catwelcome">
                CHRISHILL ACADEMY
            </p>

            <p>
                Review and manage student, teacher and staff registration requests.
            </p>

            <h2>Approval Overview</h2>

            <div className="catdash">

                <div className="catdash1">
                    <h3>Pending Requests</h3>
                    <p className="catapprovalnumber">{accounts.length}</p>
                </div>

                <div className="catdash1">
                    <h3>Student Requests</h3>
                    <p className="catapprovalnumber">{studentCount}</p>
                </div>

                <div className="catdash1">
                    <h3>Teacher Requests</h3>
                    <p className="catapprovalnumber">{teacherCount}</p>
                </div>

                <div className="catdash1">
                    <h3>Staff Requests</h3>
                    <p className="catapprovalnumber">{staffCount}</p>
                </div>

            </div>

            <div className="catapprovalheading">

                <h2>Pending Account Requests</h2>

                <button
                    type="button"
                    className="catapprovalrefresh"
                    onClick={fetchPendingAccounts}
                    disabled={loading || updatingId !== null}
                >
                    {loading ? 'Loading...' : 'Refresh Requests'}
                </button>

            </div>

            {message && (
                <p className="catapprovalmessage">
                    {message}
                </p>
            )}

            {loading ? (
                <p>Loading pending accounts...</p>
            ) : accounts.length === 0 ? (
                <p className="catapprovalempty">
                    There are currently no pending account requests.
                </p>
            ) : (

                <div className="catapprovaltable">

                    <table>
                        <thead>
                            <tr>
                                <th>Full Name</th>
                                <th>Email Address</th>
                                <th>Account Type</th>
                                <th>Registration Date</th>
                                <th>Class Assignment</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {accounts.map(account => (
                                <tr key={account.id}>

                                    <td>{account.fullname}</td>

                                    <td>{account.email}</td>

                                    <td>{formatRole(account.role)}</td>

                                    <td>
                                        {account.created_at
                                            ? new Date(account.created_at).toLocaleDateString()
                                            : 'Not available'}
                                    </td>

                                    <td>
                                        {account.role === 'student' ? (
                                            <select
                                                className="catapprovalclass"
                                                value={selectedClasses[account.id] || ''}
                                                onChange={event =>
                                                    handleClassChange(
                                                        account.id,
                                                        event.target.value
                                                    )
                                                }
                                                disabled={updatingId !== null}
                                            >
                                                <option value="">
                                                    Select Class
                                                </option>

                                                {SCHOOL_CLASSES.map(studentclass => (
                                                    <option
                                                        key={studentclass}
                                                        value={studentclass}
                                                    >
                                                        {studentclass}
                                                    </option>
                                                ))}
                                            </select>
                                        ) : (
                                            'Not applicable'
                                        )}
                                    </td>

                                    <td className="catapprovalactions">

                                        <button
                                            type="button"
                                            className="catapprove"
                                            disabled={
                                                updatingId !== null ||
                                                (
                                                    account.role === 'student' &&
                                                    !SCHOOL_CLASSES.includes(selectedClasses[account.id])
                                                )
                                            }
                                            onClick={() =>
                                                handleAccountStatus(
                                                    account.id,
                                                    'approved'
                                                )
                                            }
                                        >
                                            {updatingId === account.id
                                                ? 'Processing...'
                                                : 'Approve'}
                                        </button>

                                        <button
                                            type="button"
                                            className="catreject"
                                            disabled={updatingId !== null}
                                            onClick={() =>
                                                handleAccountStatus(
                                                    account.id,
                                                    'rejected'
                                                )
                                            }
                                        >
                                            Reject
                                        </button>

                                    </td>

                                </tr>
                            ))}
                        </tbody>
                    </table>

                </div>
            )}

        </section>
    );
}

export default AdminApprovals;
