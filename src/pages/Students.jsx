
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

function Fees() {
    const [students, setStudents] = useState([]);
    const [feeStructure, setFeeStructure] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [payments, setPayments] = useState([]);

    const [studentName, setStudentName] = useState('');
    const [studentClass, setStudentClass] = useState('');
    const [selectedFees, setSelectedFees] = useState([]);

    const [selectedAccount, setSelectedAccount] = useState('');
    const [amountPaid, setAmountPaid] = useState('');

    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    function formatMoney(amount) {
        return Number(amount).toLocaleString('en-NG', {
            style: 'currency',
            currency: 'NGN'
        });
    }

    async function fetchStudents() {
        const response = await fetch(`${API_URL}/students`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Unable to retrieve students');
        }

        setStudents(data.students || []);
        return data.students || [];
    }

    async function fetchFeeStructure() {
        const response = await fetch(`${API_URL}/fee-structure`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Unable to retrieve fee structure');
        }

        setFeeStructure(data.feeStructure || []);
    }

    async function fetchAccounts() {
        const response = await fetch(`${API_URL}/fee-accounts`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Unable to retrieve fee accounts');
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

    function handleFeeSelection(feeId) {
        const id = Number(feeId);

        setSelectedFees(current =>
            current.includes(id)
                ? current.filter(item => item !== id)
                : [...current, id]
        );
    }

    async function handleCreateAccounts(e) {
        e.preventDefault();

        const cleanName = studentName.trim();

        if (!cleanName || !studentClass) {
            alert('Please enter the student name and select a class.');
            return;
        }

        if (selectedFees.length === 0) {
            alert('Please select at least one fee.');
            return;
        }

        setSaving(true);

        try {
            // Check whether this student is already registered.
            const existingStudent = students.find(student =>
                student.name.trim().toLowerCase() === cleanName.toLowerCase() &&
                student.studentclass === studentClass
            );

            let studentId;

            if (existingStudent) {
                // Use the existing student record.
                studentId = existingStudent.id;
            } else {
                // Register the student if they do not already exist.
                const registerResponse = await fetch(`${API_URL}/students`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        name: cleanName,
                        studentclass: studentClass
                    })
                });

                const registerData = await registerResponse.json();

                if (!registerResponse.ok) {
                    throw new Error(
                        registerData.message || 'Unable to register student'
                    );
                }

                studentId = registerData.student.id;
            }

            // Create accounts for the selected fees.
            const response = await fetch(`${API_URL}/fee-accounts`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    studentId: Number(studentId),
                    feeStructureIds: selectedFees
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to create fee accounts'
                );
            }

            alert(
                `Student: ${cleanName}\n` +
                `Class: ${studentClass}\n\n` +
                `${data.message}`
            );

            setStudentName('');
            setStudentClass('');
            setSelectedFees([]);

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
                `${API_URL}/fee-accounts/${accountId}/payments`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Unable to retrieve payment history'
                );
            }

            setPayments(data.payments || []);
            setSelectedAccount(String(accountId));

        } catch (error) {
            console.error(error.message);
            alert(error.message);
        }
    }

    async function handlePayment(e) {
        e.preventDefault();

        const account = accounts.find(
            item => String(item.id) === String(selectedAccount)
        );

        if (!account) {
            alert('Please select a fee to pay.');
            return;
        }

        const payment = Number(amountPaid);
        const balance = Number(account.balance);

        if (
            amountPaid === '' ||
            !Number.isFinite(payment) ||
            payment <= 0
        ) {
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
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        amountPaid: payment
                    })
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Unable to record payment');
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

    const filteredAccounts = accounts.filter(account =>
        `${account.studentname} ${account.studentclass} ${account.feedescription}`
            .toLowerCase()
            .includes(search.toLowerCase())
    );

    const totalDue = accounts.reduce(
        (total, account) => total + Number(account.amount_due),
        0
    );

    const totalPaid = accounts.reduce(
        (total, account) => total + Number(account.amount_paid),
        0
    );

    const totalBalance = totalDue - totalPaid;

    return (
        <section className="cat7">

            <h2>School Fees Management</h2>

            {loading ? (
                <p>Loading school fee information...</p>
            ) : (
                <>

                    <div className="catpayment">
                        <h3>Payment Overview</h3>

                        <p>
                            <strong>Total Fees:</strong>{' '}
                            {formatMoney(totalDue)}
                        </p>

                        <p>
                            <strong>Total Paid:</strong>{' '}
                            {formatMoney(totalPaid)}
                        </p>

                        <p>
                            <strong>Outstanding Balance:</strong>{' '}
                            {formatMoney(totalBalance)}
                        </p>
                    </div>


                    {/* STUDENT NAME AND CLASS */}

                    <form
                        className="catpayment"
                        onSubmit={handleCreateAccounts}
                    >

                        <h3>Student Registration and Fee Selection</h3>

                        <label>
                            Student Name
                        </label>

                        <input
                            type="text"
                            placeholder="Enter student's full name"
                            value={studentName}
                            onChange={e => {
                                setStudentName(e.target.value);
                                setSelectedFees([]);
                            }}
                            required
                        />

                        <label>
                            Select Class
                        </label>

                        <select
                            value={studentClass}
                            onChange={e => {
                                setStudentClass(e.target.value);
                                setSelectedFees([]);
                            }}
                            required
                        >
                            <option value="">Select Class</option>

                            {SCHOOL_CLASSES.map(schoolClass => (
                                <option
                                    key={schoolClass}
                                    value={schoolClass}
                                >
                                    {schoolClass}
                                </option>
                            ))}
                        </select>


                        {studentClass && (
                            <>
                                <h4>Available Fees for {studentClass}</h4>

                                {availableFees.length === 0 ? (
                                    <p>
                                        No approved fees found for this class.
                                    </p>
                                ) : (
                                    availableFees.map(fee => {
                                        const existingStudent = students.find(
                                            student =>
                                                student.name.trim().toLowerCase() ===
                                                    studentName.trim().toLowerCase() &&
                                                student.studentclass === studentClass
                                        );

                                        const alreadyExists = existingStudent &&
                                            accounts.some(account =>
                                                Number(account.student_id) ===
                                                    Number(existingStudent.id) &&
                                                Number(account.fee_structure_id) ===
                                                    Number(fee.id)
                                            );

                                        return (
                                            <div key={fee.id}>
                                                <label>
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedFees.includes(
                                                            Number(fee.id)
                                                        )}
                                                        disabled={alreadyExists}
                                                        onChange={() =>
                                                            handleFeeSelection(fee.id)
                                                        }
                                                    />

                                                    {fee.feedescription} -{' '}
                                                    {formatMoney(fee.amount)}

                                                    {alreadyExists && (
                                                        <span>
                                                            {' '}(Already added)
                                                        </span>
                                                    )}
                                                </label>
                                            </div>
                                        );
                                    })
                                )}

                                <h3>
                                    Total Selected: {formatMoney(totalSelected)}
                                </h3>

                                <button
                                    type="submit"
                                    disabled={
                                        saving ||
                                        !studentName.trim() ||
                                        selectedFees.length === 0
                                    }
                                >
                                    {saving ? 'Saving...' : 'Continue and Add Fees'}
                                </button>
                            </>
                        )}

                    </form>


                    {/* RECORD PAYMENT */}

                    <form
                        className="catpayment"
                        onSubmit={handlePayment}
                    >

                        <h3>Record a Payment</h3>

                        <select
                            value={selectedAccount}
                            onChange={e => {
                                setSelectedAccount(e.target.value);
                                setAmountPaid('');
                                setPayments([]);
                            }}
                            required
                        >
                            <option value="">Select Fee to Pay</option>

                            {accounts
                                .filter(account => Number(account.balance) > 0)
                                .map(account => (
                                    <option
                                        key={account.id}
                                        value={account.id}
                                    >
                                        {account.studentname} -{' '}
                                        {account.feedescription} - Balance:{' '}
                                        {formatMoney(account.balance)}
                                    </option>
                                ))
                            }
                        </select>

                        <input
                            type="number"
                            placeholder="Amount to Pay"
                            value={amountPaid}
                            onChange={e => setAmountPaid(e.target.value)}
                            min="0.01"
                            step="0.01"
                            required
                        />

                        <button
                            type="submit"
                            disabled={saving || !selectedAccount}
                        >
                            {saving ? 'Processing...' : 'Record Payment'}
                        </button>

                    </form>


                    {/* STUDENT FEE ACCOUNTS */}

                    <h3>Student Fee Accounts</h3>

                    <input
                        type="text"
                        placeholder="Search by student, class or fee"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />

                    {filteredAccounts.length === 0 ? (
                        <p>No fee accounts found.</p>
                    ) : (
                        filteredAccounts.map(account => {
                            const balance = Number(account.balance);

                            const status =
                                balance <= 0
                                    ? 'Paid'
                                    : Number(account.amount_paid) > 0
                                        ? 'Part Payment'
                                        : 'Unpaid';

                            return (
                                <div
                                    className="catpayment"
                                    key={account.id}
                                >

                                    <h4>{account.studentname}</h4>

                                    <p>
                                        <strong>Class:</strong>{' '}
                                        {account.studentclass}
                                    </p>

                                    <p>
                                        <strong>Fee:</strong>{' '}
                                        {account.feedescription}
                                    </p>

                                    <p>
                                        <strong>Amount Due:</strong>{' '}
                                        {formatMoney(account.amount_due)}
                                    </p>

                                    <p>
                                        <strong>Amount Paid:</strong>{' '}
                                        {formatMoney(account.amount_paid)}
                                    </p>

                                    <p>
                                        <strong>Balance:</strong>{' '}
                                        {formatMoney(balance)}
                                    </p>

                                    <p>
                                        <strong>Status:</strong> {status}
                                    </p>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            fetchPaymentHistory(account.id)
                                        }
                                    >
                                        View Payment History
                                    </button>

                                </div>
                            );
                        })
                    )}


                    {/* PAYMENT HISTORY */}

                    {selectedAccount && (
                        <div className="catpayment">

                            <h3>Payment History</h3>

                            {payments.length === 0 ? (
                                <p>No payments recorded for this fee yet.</p>
                            ) : (
                                payments.map(payment => (
                                    <p key={payment.id}>
                                        {formatMoney(payment.amount_paid)} -{' '}
                                        {new Date(
                                            payment.payment_date
                                        ).toLocaleString()}
                                    </p>
                                ))
                            )}

                        </div>
                    )}

                </>
            )}

        </section>
    );
}

export default Fees;
