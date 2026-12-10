
import { useEffect, useState } from 'react';
import './AdminApprovals.css';
import API_BASE_URL from '../api';

function AdminApprovals() {
    const [accounts, setAccounts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);
    const [message, setMessage] = useState('');

    const token = sessionStorage.getItem('token');

    let user = null;

    try {
        user = JSON.parse(sessionStorage.getItem('user'));
    } catch {
        user = null;
    }

    const API_URL = `${API_BASE_URL}/api`;

    const fetchPendingAccounts = async () => {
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

            if (!response.ok) {
                setMessage(data.message || 'Unable to load requests.');
                return;
            }

            setAccounts(data.accounts || []);

        } catch {
            setMessage('Unable to connect to the server.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (token && user?.role === 'admin') {
            fetchPendingAccounts();
        } else {
            setLoading(false);
        }
    }, []);

    const handleAccountStatus = async (accountId, status) => {
        setUpdatingId(accountId);
        setMessage('');

        try {
            const response = await fetch(
                `${API_URL}/admin/accounts/${accountId}/status`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        account_status: status
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                setMessage(data.message || 'Unable to update account.');
                return;
            }

            setAccounts(previous =>
                previous.filter(account => account.id !== accountId)
            );

            setMessage(data.message || `Account ${status} successfully.`);

        } catch {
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

    return (
        <section className="cat1 catapproval">

            <h2>Account Approval</h2>

            <p className="catwelcome">
                CHRISHILL ACADEMY
            </p>

            <p>
                Review and manage student and teacher account requests.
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

            </div>

            <div className="catapprovalheading">
                <h2>Pending Account Requests</h2>

                <button
                    type="button"
                    className="catapprovalrefresh"
                    onClick={fetchPendingAccounts}
                    disabled={loading}
                >
                    {loading ? 'Loading...' : 'Refresh Requests'}
                </button>
            </div>

            {message && (
                <p className="catapprovalmessage">{message}</p>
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
                                <th>Role</th>
                                <th>Action</th>
                            </tr>
                        </thead>

                        <tbody>
                            {accounts.map(account => (
                                <tr key={account.id}>
                                    <td>{account.fullname}</td>
                                    <td>{account.email}</td>
                                    <td>{account.role}</td>

                                    <td className="catapprovalactions">
                                        <button
                                            type="button"
                                            className="catapprove"
                                            disabled={updatingId !== null}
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
