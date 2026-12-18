
import { useEffect, useState } from 'react';
import API_BASE_URL from '../api';

const API_URL = `${API_BASE_URL}/api`;

const SCHOOL_CLASSES = [
    'JSS 1',
    'JSS 2',
    'JSS 3',
    'SS 1',
    'SS 2',
    'SS 3'
];

function Fees() {
    const [students, setStudents] = useState([]);
    const [feeStructure, setFeeStructure] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [payments, setPayments] = useState([]);

    const [studentId, setStudentId] = useState('');
    const [selectedFees, setSelectedFees] = useState([]);

    const [selectedAccount, setSelectedAccount] = useState('');
    const [amountPaid, setAmountPaid] = useState('');

    const [editingAccount, setEditingAccount] = useState(null);
    const [editAmount, setEditAmount] = useState('');

    const [search, setSearch] = useState('');
    const [selectedClass, setSelectedClass] = useState('');
    const [assignmentClass, setAssignmentClass] = useState('');
    const [expandedStudentId, setExpandedStudentId] = useState('');

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [showAssignment, setShowAssignment] = useState(false);
    const [showPaymentForm, setShowPaymentForm] = useState(false);

    const selectedStudent = students.find(
        student => String(student.id) === String(studentId)
    );

    const studentClass = selectedStudent?.studentclass || '';

    function formatMoney(amount) {
        return Number(amount || 0).toLocaleString('en-NG', {
            style: 'currency',
            currency: 'NGN'
        });
    }

    function getAuthHeaders(extraHeaders = {}) {
        const token = sessionStorage.getItem('token');

        if (!token) {
            throw new Error('Please log in again. Your login token was not found.');
        }

        return {
            ...extraHeaders,
            Authorization: `Bearer ${token}`
        };
    }

    async function fetchStudents() {
        const response = await fetch(`${API_URL}/students`, {
            headers: getAuthHeaders()
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Unable to retrieve students.');
        }

        setStudents(data.students || []);
        return data.students || [];
    }

    async function fetchFeeStructure() {
        const response = await fetch(`${API_URL}/fee-structure`, {
            headers: getAuthHeaders()
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Unable to retrieve fee structure.');
        }

        setFeeStructure(data.feeStructure || []);
    }

    async function fetchAccounts() {
        const response = await fetch(`${API_URL}/fee-accounts`, {
            headers: getAuthHeaders()
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Unable to retrieve fee accounts.');
        }

        setAccounts(data.accounts || []);
    }

    async function loadData() {
        setLoading(true);

        try {
            await Promise.all([
                fetchStudents(),
                fetchFeeStructure(),
                fetchAccounts()
            ]);
        } catch (error) {
            console.error(error.message);
            alert(error.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadData();
    }, []);

    const availableFees = feeStructure.filter(
        fee => fee.studentclass === studentClass
    );

    const totalSelected = availableFees
        .filter(fee => selectedFees.includes(Number(fee.id)))
        .reduce((total, fee) => total + Number(fee.amount), 0);

    const assignmentStudents = students.filter(
        student => student.studentclass === assignmentClass
    );

    const classStudents = students.filter(student => {
        const matchesClass = student.studentclass === selectedClass;

        const matchesSearch =
            `${student.name} ${student.studentclass}`
                .toLowerCase()
                .includes(search.toLowerCase());

        return matchesClass && matchesSearch;
    });

    async function handleCreateAccounts(event) {
        event.preventDefault();

        if (!selectedStudent) {
            alert('Please select an approved student.');
            return;
        }

        if (selectedFees.length === 0) {
            alert('Please select at least one fee.');
            return;
        }

        setSaving(true);

        try {
            const response = await fetch(`${API_URL}/fee-accounts`, {
                method: 'POST',
                headers: getAuthHeaders({
                    'Content-Type': 'application/json'
                }),
                body: JSON.stringify({
                    studentId: Number(selectedStudent.id),
                    feeStructureIds: selectedFees
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to create fee accounts.');
            }

            alert(
                `Student: ${selectedStudent.name}\n` +
                `Class: ${selectedStudent.studentclass}\n\n` +
                `${data.message}`
            );

            setSelectedFees([]);
            setStudentId('');
            setAssignmentClass('');
            setShowAssignment(false);

            await Promise.all([
                fetchStudents(),
                fetchAccounts()
            ]);

        } catch (error) {
            console.error(error.message);
            alert(error.message);
        } finally {
            setSaving(false);
        }
    }

    async function fetchPaymentHistory(accountId) {
        try {
            const response = await fetch(
                `${API_URL}/fee-accounts/${accountId}/payments`,
                {
                    headers: getAuthHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to retrieve payment history.'
                );
            }

            setPayments(data.payments || []);
            setSelectedAccount(String(accountId));

        } catch (error) {
            console.error(error.message);
            alert(error.message);
        }
    }

    async function handlePayment(event) {
        event.preventDefault();

        const account = accounts.find(
            item => String(item.id) === String(selectedAccount)
        );

        if (!account) {
            alert('Please select a fee to pay.');
            return;
        }

        const payment = Number(amountPaid);
        const balance = Number(account.balance);

        if (amountPaid === '' || !Number.isFinite(payment) || payment <= 0) {
            alert('Please enter a valid payment amount.');
            return;
        }

        if (payment > balance) {
            alert('Payment cannot be greater than the outstanding balance.');
            return;
        }

        setSaving(true);

        try {
            const response = await fetch(
                `${API_URL}/fee-accounts/${selectedAccount}/payments`,
                {
                    method: 'POST',
                    headers: getAuthHeaders({
                        'Content-Type': 'application/json'
                    }),
                    body: JSON.stringify({ amountPaid: payment })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to record payment.');
            }

            alert('Payment recorded successfully!');

            setAmountPaid('');

            await fetchAccounts();
            await fetchPaymentHistory(selectedAccount);

        } catch (error) {
            console.error(error.message);
            alert(error.message);
        } finally {
            setSaving(false);
        }
    }

    function handleEditClick(account) {
        setEditingAccount(account.id);
        setEditAmount(String(account.amount_due));
    }

    async function handleUpdateFee(accountId) {
        const amount = Number(editAmount);

        if (editAmount === '' || !Number.isFinite(amount) || amount < 0) {
            alert('Please enter a valid fee amount.');
            return;
        }

        const account = accounts.find(
            item => Number(item.id) === Number(accountId)
        );

        if (account && amount < Number(account.amount_paid)) {
            alert('Fee amount cannot be less than the amount already paid.');
            return;
        }

        setSaving(true);

        try {
            const response = await fetch(
                `${API_URL}/fee-accounts/${accountId}`,
                {
                    method: 'PUT',
                    headers: getAuthHeaders({
                        'Content-Type': 'application/json'
                    }),
                    body: JSON.stringify({ amountDue: amount })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to update fee.');
            }

            alert('Fee amount updated successfully!');

            setEditingAccount(null);
            setEditAmount('');

            await fetchAccounts();

        } catch (error) {
            console.error(error.message);
            alert(error.message);
        } finally {
            setSaving(false);
        }
    }

    async function handleDeleteFee(accountId) {
        const confirmed = window.confirm(
            'Are you sure you want to delete this fee item?'
        );

        if (!confirmed) return;

        setSaving(true);

        try {
            const response = await fetch(
                `${API_URL}/fee-accounts/${accountId}`,
                {
                    method: 'DELETE',
                    headers: getAuthHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to delete fee.');
            }

            alert(data.message);

            if (String(selectedAccount) === String(accountId)) {
                setSelectedAccount('');
                setPayments([]);
            }

            await fetchAccounts();

        } catch (error) {
            console.error(error.message);
            alert(error.message);
        } finally {
            setSaving(false);
        }
    }

    async function handleDeletePayment(paymentId) {
        const confirmed = window.confirm(
            'Are you sure you want to delete this payment record?'
        );

        if (!confirmed) return;

        setSaving(true);

        try {
            const response = await fetch(
                `${API_URL}/fee-accounts/${selectedAccount}/payments/${paymentId}`,
                {
                    method: 'DELETE',
                    headers: getAuthHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to delete payment.');
            }

            alert(data.message);

            await fetchAccounts();
            await fetchPaymentHistory(selectedAccount);

        } catch (error) {
            console.error(error.message);
            alert(error.message);
        } finally {
            setSaving(false);
        }
    }

    async function handleDeleteEntireStudentFeeRecord(student) {
        const confirmed = window.confirm(
            `WARNING: You are about to delete ALL fee records for ${student.studentname} (${student.studentclass}).\n\n` +
            'This includes every fee item and all payment history belonging to this student.\n\n' +
            'The student will NOT be deleted from the portal.\n\n' +
            'Other students will NOT be affected.\n\n' +
            'Do you want to continue?'
        );

        if (!confirmed) return;

        setSaving(true);

        try {
            const response = await fetch(
                `${API_URL}/student-fee-records/${student.studentId}`,
                {
                    method: 'DELETE',
                    headers: getAuthHeaders()
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to delete the student fee records.'
                );
            }

            const selectedAccountBelongsToStudent = accounts.some(
                account =>
                    Number(account.id) === Number(selectedAccount) &&
                    Number(account.student_id) === Number(student.studentId)
            );

            if (selectedAccountBelongsToStudent) {
                setSelectedAccount('');
                setPayments([]);
            }

            setEditingAccount(null);
            setEditAmount('');

            alert(data.message);

            await fetchAccounts();

        } catch (error) {
            console.error(error.message);
            alert(error.message);
        } finally {
            setSaving(false);
        }
    }

    const totalDue = accounts.reduce(
        (total, account) => total + Number(account.amount_due),
        0
    );

    const totalPaid = accounts.reduce(
        (total, account) => total + Number(account.amount_paid),
        0
    );

    const totalBalance = totalDue - totalPaid;

    const paidCount = accounts.filter(
        account => Number(account.balance) <= 0
    ).length;

    const unpaidCount = accounts.filter(
        account => Number(account.balance) > 0
    ).length;

    function getStudentAccounts(student) {
        return accounts.filter(
            account =>
                Number(account.student_id) === Number(student.id)
        );
    }

    function getStudentTotals(studentAccounts) {
        return studentAccounts.reduce(
            (totals, account) => ({
                due: totals.due + Number(account.amount_due),
                paid: totals.paid + Number(account.amount_paid),
                balance: totals.balance + Number(account.balance)
            }),
            { due: 0, paid: 0, balance: 0 }
        );
    }

    function getPaymentStatus(totals) {
        if (totals.due === 0) return 'No Fees Assigned';
        if (totals.balance <= 0) return 'Fully Paid';
        if (totals.paid > 0) return 'Part Payment';
        return 'Unpaid';
    }

    return (
        <section className="cat7 catmodernpage catfeespage">

            <div className="catmodernheader">
                <div>
                    <span className="catmoderneyebrow">SCHOOL FINANCE</span>
                    <h2>Fees & Payments Management</h2>
                    <p>
                        Select a class, choose a student and manage their school fees.
                    </p>
                </div>

                <div className="catmodernheadericon">₦</div>
            </div>

            {loading ? (
                <div className="catmodernpanel catfeesloading">
                    <p>Loading school fee information...</p>
                </div>
            ) : (
                <>
                    <div className="catmodernstats catfeesstats">
                        <div className="catmodernstatcard">
                            <div className="catmodernstaticon">₦</div>
                            <div>
                                <span>Total Fees</span>
                                <strong>{formatMoney(totalDue)}</strong>
                            </div>
                        </div>

                        <div className="catmodernstatcard">
                            <div className="catmodernstaticon catfeepaidicon">✓</div>
                            <div>
                                <span>Total Collected</span>
                                <strong>{formatMoney(totalPaid)}</strong>
                            </div>
                        </div>

                        <div className="catmodernstatcard">
                            <div className="catmodernstaticon catfeebalanceicon">◷</div>
                            <div>
                                <span>Outstanding</span>
                                <strong>{formatMoney(totalBalance)}</strong>
                            </div>
                        </div>

                        <div className="catmodernstatcard">
                            <div className="catmodernstaticon catfeeaccounticon">▤</div>
                            <div>
                                <span>Fee Accounts</span>
                                <strong>{accounts.length}</strong>
                            </div>
                        </div>
                    </div>

                    <div className="catfeesquicksummary">
                        <div>
                            <span>Fully Paid Fee Items</span>
                            <strong>{paidCount}</strong>
                        </div>
                        <div>
                            <span>Outstanding Fee Items</span>
                            <strong>{unpaidCount}</strong>
                        </div>
                        <div>
                            <span>Registered Students</span>
                            <strong>{students.length}</strong>
                        </div>
                    </div>

                    {/* ASSIGN FEES */}

                    <div className="catmodernpanel catfeesactionpanel">
                        <div className="catmodernpanelheading">
                            <div>
                                <h3>Assign Fees to Students</h3>
                                <p>
                                    Add the appropriate fee items to a registered student.
                                </p>
                            </div>

                            <button
                                type="button"
                                className="catmodernprimarybutton"
                                onClick={() => setShowAssignment(!showAssignment)}
                            >
                                {showAssignment ? '− Close Form' : '+ Assign Fees'}
                            </button>
                        </div>

                        {showAssignment && (
                            <form
                                className="catmodernformgrid catfeesform"
                                onSubmit={handleCreateAccounts}
                            >
                                <div className="catmodernfield">
                                    <label>Select Class</label>
                                    <select
                                        value={assignmentClass}
                                        onChange={event => {
                                            setAssignmentClass(event.target.value);
                                            setStudentId('');
                                            setSelectedFees([]);
                                        }}
                                        required
                                    >
                                        <option value="">Choose a class</option>
                                        {SCHOOL_CLASSES.map(className => (
                                            <option key={className} value={className}>
                                                {className}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="catmodernfield">
                                    <label>Approved Student</label>
                                    <select
                                        value={studentId}
                                        onChange={event => {
                                            setStudentId(event.target.value);
                                            setSelectedFees([]);
                                        }}
                                        required
                                        disabled={!assignmentClass}
                                    >
                                        <option value="">
                                            {assignmentClass
                                                ? 'Select a student'
                                                : 'Choose a class first'}
                                        </option>

                                        {assignmentStudents.map(student => (
                                            <option key={student.id} value={student.id}>
                                                {student.name} - {student.studentclass}
                                            </option>
                                        ))}
                                    </select>

                                    {assignmentClass && assignmentStudents.length === 0 && (
                                        <small>
                                            No approved students are available in {assignmentClass}.
                                        </small>
                                    )}
                                </div>

                                {selectedStudent && (
                                    <div className="catfeesstudentdetails">
                                        <div>
                                            <span>Student Name</span>
                                            <strong>{selectedStudent.name}</strong>
                                        </div>
                                        <div>
                                            <span>Class</span>
                                            <strong>{studentClass}</strong>
                                        </div>
                                    </div>
                                )}

                                {studentId && (
                                    <div className="catfeesavailablefees">
                                        <h4>Available Fees for {studentClass}</h4>

                                        {availableFees.length === 0 ? (
                                            <p>No fees have been set up for this class.</p>
                                        ) : (
                                            <div className="catfeescheckboxgrid">
                                                {availableFees.map(fee => {
                                                    const alreadyExists = accounts.some(
                                                        account =>
                                                            Number(account.student_id) === Number(studentId) &&
                                                            Number(account.fee_structure_id) === Number(fee.id)
                                                    );

                                                    return (
                                                        <label
                                                            className={`catfeescheckboxitem ${alreadyExists ? 'catfeesalreadyadded' : ''}`}
                                                            key={fee.id}
                                                        >
                                                            <input
                                                                type="checkbox"
                                                                checked={selectedFees.includes(Number(fee.id))}
                                                                disabled={alreadyExists}
                                                                onChange={() => {
                                                                    const id = Number(fee.id);

                                                                    setSelectedFees(current =>
                                                                        current.includes(id)
                                                                            ? current.filter(item => item !== id)
                                                                            : [...current, id]
                                                                    );
                                                                }}
                                                            />

                                                            <span className="catfeescheckboxdescription">
                                                                <strong>{fee.feedescription}</strong>
                                                                <small>
                                                                    {alreadyExists ? 'Already added' : 'Select this fee'}
                                                                </small>
                                                            </span>

                                                            <strong className="catfeescheckboxamount">
                                                                {formatMoney(fee.amount)}
                                                            </strong>
                                                        </label>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        <div className="catfeestotalselected">
                                            <span>Total Selected Fees</span>
                                            <strong>{formatMoney(totalSelected)}</strong>
                                        </div>

                                        <div className="catmodernformactions">
                                            <button
                                                type="submit"
                                                className="catmodernprimarybutton"
                                                disabled={saving || selectedFees.length === 0}
                                            >
                                                {saving ? 'Saving...' : 'Add Selected Fees'}
                                            </button>

                                            <button
                                                type="button"
                                                className="catmoderncancelbutton"
                                                onClick={() => {
                                                    setShowAssignment(false);
                                                    setStudentId('');
                                                    setAssignmentClass('');
                                                    setSelectedFees([]);
                                                }}
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </form>
                        )}
                    </div>

                    {/* RECORD PAYMENT */}

                    <div className="catmodernpanel catfeesactionpanel">
                        <div className="catmodernpanelheading">
                            <div>
                                <h3>Record Student Payment</h3>
                                <p>Record a payment against an existing fee account.</p>
                            </div>

                            <button
                                type="button"
                                className="catmodernprimarybutton"
                                onClick={() => setShowPaymentForm(!showPaymentForm)}
                            >
                                {showPaymentForm ? '− Close Form' : '+ Record Payment'}
                            </button>
                        </div>

                        {showPaymentForm && (
                            <form
                                className="catmodernformgrid catfeesform"
                                onSubmit={handlePayment}
                            >
                                <div className="catmodernfield">
                                    <label>Select Fee Account</label>
                                    <select
                                        value={selectedAccount}
                                        onChange={event => {
                                            setSelectedAccount(event.target.value);
                                            setAmountPaid('');
                                            setPayments([]);
                                        }}
                                        required
                                    >
                                        <option value="">Select fee to pay</option>
                                        {accounts
                                            .filter(account => Number(account.balance) > 0)
                                            .map(account => (
                                                <option key={account.id} value={account.id}>
                                                    {account.studentname} - {account.studentclass} - {account.feedescription} - Balance: {formatMoney(account.balance)}
                                                </option>
                                            ))}
                                    </select>
                                </div>

                                <div className="catmodernfield">
                                    <label>Amount to Pay (₦)</label>
                                    <input
                                        type="number"
                                        placeholder="Enter payment amount"
                                        value={amountPaid}
                                        onChange={event => setAmountPaid(event.target.value)}
                                        min="0.01"
                                        step="0.01"
                                        required
                                    />
                                </div>

                                <div className="catmodernformactions">
                                    <button
                                        type="submit"
                                        className="catmodernprimarybutton"
                                        disabled={saving || !selectedAccount}
                                    >
                                        {saving ? 'Processing...' : 'Save Payment'}
                                    </button>

                                    <button
                                        type="button"
                                        className="catmoderncancelbutton"
                                        onClick={() => {
                                            setShowPaymentForm(false);
                                            setAmountPaid('');
                                        }}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>

                    {/* CLASS AND STUDENT SELECTION */}

                    <div className="catmodernpanel catfeesclasspanel">
                        <div className="catmodernpanelheading">
                            <div>
                                <h3>Student Fee Records</h3>
                                <p>
                                    Choose a class to see its registered students.
                                    Select a student to open their fee details.
                                </p>
                            </div>
                        </div>

                        <div className="catfeesclassselector">
                            <div className="catmodernfield">
                                <label>Select Class</label>
                                <select
                                    value={selectedClass}
                                    onChange={event => {
                                        setSelectedClass(event.target.value);
                                        setExpandedStudentId('');
                                        setSelectedAccount('');
                                        setPayments([]);
                                        setSearch('');
                                    }}
                                >
                                    <option value="">Choose a class</option>
                                    {SCHOOL_CLASSES.map(className => (
                                        <option key={className} value={className}>
                                            {className}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {selectedClass && (
                                <div className="catfeesclasscount">
                                    <strong>{classStudents.length}</strong>
                                    <span>Students in {selectedClass}</span>
                                </div>
                            )}
                        </div>

                        {!selectedClass ? (
                            <div className="catmodernempty">
                                <span>🏫</span>
                                <h3>Select a Class</h3>
                                <p>
                                    Choose a class above to display its registered students.
                                </p>
                            </div>
                        ) : (
                            <>
                                <div className="catmodernsearch catfeessearch">
                                    <span>⌕</span>
                                    <input
                                        type="text"
                                        placeholder="Search students in this class..."
                                        value={search}
                                        onChange={event => setSearch(event.target.value)}
                                    />
                                </div>

                                {classStudents.length === 0 ? (
                                    <div className="catmodernempty">
                                        <span>👨‍🎓</span>
                                        <h3>No Students Found</h3>
                                        <p>
                                            There are no registered students matching this class and search.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="catfeesstudentlist">
                                        {classStudents.map(student => {
                                            const isExpanded =
                                                String(expandedStudentId) === String(student.id);

                                            const studentFeeAccounts =
                                                getStudentAccounts(student);

                                            const totals =
                                                getStudentTotals(studentFeeAccounts);

                                            const status =
                                                getPaymentStatus(totals);

                                            return (
                                                <div
                                                    className={`catfeesstudentitem ${isExpanded ? 'catfeesstudentitemactive' : ''}`}
                                                    key={student.id}
                                                >
                                                    <button
                                                        type="button"
                                                        className="catfeesstudentbutton"
                                                        onClick={() => {
                                                            setExpandedStudentId(
                                                                isExpanded ? '' : String(student.id)
                                                            );
                                                            setSelectedAccount('');
                                                            setPayments([]);
                                                            setEditingAccount(null);
                                                        }}
                                                    >
                                                        <div className="catfeesstudentleft">
                                                            <div className="catfeesstudentavatar">
                                                                {(student.name || 'S')
                                                                    .charAt(0)
                                                                    .toUpperCase()}
                                                            </div>

                                                            <div>
                                                                <strong>{student.name}</strong>
                                                                <span>{student.studentclass}</span>
                                                            </div>
                                                        </div>

                                                        <div className="catfeesstudentright">
                                                            <span className={`catfeepaymentstatus ${
                                                                status === 'Fully Paid'
                                                                    ? 'catfeepaidstatus'
                                                                    : status === 'Part Payment'
                                                                        ? 'catfeepartstatus'
                                                                        : 'catfeeunpaidstatus'
                                                            }`}>
                                                                {status}
                                                            </span>

                                                            <span className="catfeesstudentchevron">
                                                                {isExpanded ? '−' : '+'}
                                                            </span>
                                                        </div>
                                                    </button>

                                                    {isExpanded && (
                                                        <div className="catfeesstudentdetailsopen">
                                                            <div className="catfeesstudentoverview">
                                                                <div>
                                                                    <span>Total Fees</span>
                                                                    <strong>{formatMoney(totals.due)}</strong>
                                                                </div>
                                                                <div>
                                                                    <span>Amount Paid</span>
                                                                    <strong className="catfeegreen">
                                                                        {formatMoney(totals.paid)}
                                                                    </strong>
                                                                </div>
                                                                <div>
                                                                    <span>Outstanding</span>
                                                                    <strong className="catfeered">
                                                                        {formatMoney(totals.balance)}
                                                                    </strong>
                                                                </div>
                                                            </div>

                                                            <div className="catfeesdetailsheading">
                                                                <h4>Fee Breakdown</h4>
                                                                <button
                                                                    type="button"
                                                                    className="catmodernprimarybutton"
                                                                    onClick={() => {
                                                                        setStudentId(String(student.id));
                                                                        setAssignmentClass(student.studentclass);
                                                                        setSelectedFees([]);
                                                                        setShowAssignment(true);
                                                                        window.scrollTo({
                                                                            top: 0,
                                                                            behavior: 'smooth'
                                                                        });
                                                                    }}
                                                                >
                                                                    + Assign Fees
                                                                </button>
                                                            </div>

                                                            {studentFeeAccounts.length === 0 ? (
                                                                <div className="catfeesnoaccounts">
                                                                    <p>
                                                                        No fees have been assigned to this student yet.
                                                                    </p>
                                                                    <button
                                                                        type="button"
                                                                        className="catmodernprimarybutton"
                                                                        onClick={() => {
                                                                            setStudentId(String(student.id));
                                                                            setAssignmentClass(student.studentclass);
                                                                            setSelectedFees([]);
                                                                            setShowAssignment(true);
                                                                            window.scrollTo({
                                                                                top: 0,
                                                                                behavior: 'smooth'
                                                                            });
                                                                        }}
                                                                    >
                                                                        Assign Student Fees
                                                                    </button>
                                                                </div>
                                                            ) : (
                                                                <div className="catfeetablewrapper">
                                                                    <table className="catmodernfeestable">
                                                                        <thead>
                                                                            <tr>
                                                                                <th>Fee Description</th>
                                                                                <th>Amount Due</th>
                                                                                <th>Amount Paid</th>
                                                                                <th>Balance</th>
                                                                                <th>Actions</th>
                                                                            </tr>
                                                                        </thead>

                                                                        <tbody>
                                                                            {studentFeeAccounts.map(account => (
                                                                                <tr key={account.id}>
                                                                                    <td data-label="Fee Description">
                                                                                        {account.feedescription}
                                                                                    </td>

                                                                                    {editingAccount === account.id ? (
                                                                                        <>
                                                                                            <td data-label="Amount Due">
                                                                                                <input
                                                                                                    className="catfeeeditinput"
                                                                                                    type="number"
                                                                                                    min={Number(account.amount_paid)}
                                                                                                    step="0.01"
                                                                                                    value={editAmount}
                                                                                                    onChange={event =>
                                                                                                        setEditAmount(event.target.value)
                                                                                                    }
                                                                                                />
                                                                                            </td>

                                                                                            <td data-label="Amount Paid">
                                                                                                {formatMoney(account.amount_paid)}
                                                                                            </td>

                                                                                            <td data-label="Balance">
                                                                                                {formatMoney(
                                                                                                    Number(editAmount || 0) -
                                                                                                    Number(account.amount_paid)
                                                                                                )}
                                                                                            </td>

                                                                                            <td data-label="Actions">
                                                                                                <div className="catfeeactionbuttons">
                                                                                                    <button
                                                                                                        type="button"
                                                                                                        className="catmoderneditbutton"
                                                                                                        disabled={saving}
                                                                                                        onClick={() =>
                                                                                                            handleUpdateFee(account.id)
                                                                                                        }
                                                                                                    >
                                                                                                        Save
                                                                                                    </button>

                                                                                                    <button
                                                                                                        type="button"
                                                                                                        className="catmoderncancelbutton"
                                                                                                        onClick={() => {
                                                                                                            setEditingAccount(null);
                                                                                                            setEditAmount('');
                                                                                                        }}
                                                                                                    >
                                                                                                        Cancel
                                                                                                    </button>
                                                                                                </div>
                                                                                            </td>
                                                                                        </>
                                                                                    ) : (
                                                                                        <>
                                                                                            <td data-label="Amount Due">
                                                                                                {formatMoney(account.amount_due)}
                                                                                            </td>
                                                                                            <td data-label="Amount Paid">
                                                                                                {formatMoney(account.amount_paid)}
                                                                                            </td>
                                                                                            <td data-label="Balance">
                                                                                                {formatMoney(account.balance)}
                                                                                            </td>
                                                                                            <td data-label="Actions">
                                                                                                <div className="catfeeactionbuttons">
                                                                                                    <button
                                                                                                        type="button"
                                                                                                        className="catmoderneditbutton"
                                                                                                        onClick={() =>
                                                                                                            handleEditClick(account)
                                                                                                        }
                                                                                                    >
                                                                                                        Edit
                                                                                                    </button>

                                                                                                    <button
                                                                                                        type="button"
                                                                                                        className="catmoderndeletebutton"
                                                                                                        disabled={saving}
                                                                                                        onClick={() =>
                                                                                                            handleDeleteFee(account.id)
                                                                                                        }
                                                                                                    >
                                                                                                        Delete
                                                                                                    </button>

                                                                                                    <button
                                                                                                        type="button"
                                                                                                        className="catmodernhistorybutton"
                                                                                                        onClick={() =>
                                                                                                            fetchPaymentHistory(account.id)
                                                                                                        }
                                                                                                    >
                                                                                                        History
                                                                                                    </button>
                                                                                                </div>
                                                                                            </td>
                                                                                        </>
                                                                                    )}
                                                                                </tr>
                                                                            ))}
                                                                        </tbody>
                                                                    </table>
                                                                </div>
                                                            )}

                                                            {studentFeeAccounts.length > 0 && (
                                                                <div className="catmodernstudentfeefooter">
                                                                    <span>
                                                                        {studentFeeAccounts.length} Fee Items
                                                                    </span>

                                                                    <button
                                                                        type="button"
                                                                        className="catmoderndeletebutton"
                                                                        disabled={saving}
                                                                        onClick={() =>
                                                                            handleDeleteEntireStudentFeeRecord({
                                                                                studentId: student.id,
                                                                                studentname: student.name,
                                                                                studentclass: student.studentclass
                                                                            })
                                                                        }
                                                                    >
                                                                        {saving
                                                                            ? 'Please wait...'
                                                                            : 'Delete All Fee Records'}
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    {/* PAYMENT HISTORY */}

                    {selectedAccount && (
                        <div className="catmodernpanel catfeehistorypanel">
                            <div className="catmodernpanelheading">
                                <div>
                                    <h3>Payment History</h3>
                                    <p>
                                        Payment transactions for the selected fee account.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    className="catmoderncancelbutton"
                                    onClick={() => {
                                        setSelectedAccount('');
                                        setPayments([]);
                                    }}
                                >
                                    Close History
                                </button>
                            </div>

                            {payments.length === 0 ? (
                                <div className="catmodernempty">
                                    <span>🧾</span>
                                    <p>No payments recorded for this fee yet.</p>
                                </div>
                            ) : (
                                <div className="catfeehistorylist">
                                    {payments.map(payment => (
                                        <div
                                            className="catfeehistoryitem"
                                            key={payment.id}
                                        >
                                            <div>
                                                <strong>
                                                    {formatMoney(payment.amount_paid)}
                                                </strong>
                                                <span>
                                                    {new Date(payment.payment_date).toLocaleString()}
                                                </span>
                                            </div>

                                            <button
                                                type="button"
                                                className="catmoderndeletebutton"
                                                disabled={saving}
                                                onClick={() =>
                                                    handleDeletePayment(payment.id)
                                                }
                                            >
                                                Delete Payment
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </>
            )}
        </section>
    );
}

export default Fees;
