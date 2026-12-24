
import './App.css';

import { useEffect, useState } from 'react';

import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
    Outlet,
    useNavigate
} from 'react-router-dom';

import API_BASE_URL from './api';

import Cathead from './components/Cathead';
import Catfoot from './components/Catfoot';
import Catnav from './components/Catnav';

import Home from './pages/Home';
import Classes from './pages/Classes';
import Results from './pages/Results';
import Attendance from './pages/Attendance';
import Fees from './pages/Fees';
import Timetable from './pages/Timetable';
import Login from './pages/Login';
import AdminApprovals from './pages/AdminApprovals';
import Students from './pages/Students';
import Teachers from './pages/Teachers';


// GET LOGGED-IN USER
function getLoggedInUser() {
    try {
        return JSON.parse(sessionStorage.getItem('user'));
    } catch {
        return null;
    }
}


// FORMAT CURRENCY IN NIGERIAN NAIRA
function formatCurrency(value) {
    return Number(value || 0).toLocaleString('en-NG', {
        style: 'currency',
        currency: 'NGN',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}


// FORMAT PAYMENT DATE
function formatPaymentDate(value) {
    if (!value) return 'Date not available';

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return 'Date not available';
    }

    return date.toLocaleDateString('en-NG', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
}


// CALCULATE STUDENT GRADE AND PASS/FAIL STATUS
function calculateStudentGrade(total) {
    const score = Number(total);

    if (
        total === null ||
        total === undefined ||
        total === '' ||
        !Number.isFinite(score) ||
        score < 0 ||
        score > 100
    ) {
        return null;
    }

    if (score >= 70) {
        return { grade: 'A', remark: 'Excellent', status: 'Pass' };
    }

    if (score >= 60) {
        return { grade: 'B', remark: 'Very Good', status: 'Pass' };
    }

    if (score >= 50) {
        return { grade: 'C', remark: 'Good', status: 'Pass' };
    }

    if (score >= 45) {
        return { grade: 'D', remark: 'Fair', status: 'Pass' };
    }

    if (score >= 40) {
        return { grade: 'E', remark: 'Pass', status: 'Pass' };
    }

    return { grade: 'F', remark: 'Fail', status: 'Fail' };
}


// GENERAL PROTECTED ROUTE
function ProtectedRoute() {
    const token = sessionStorage.getItem('token');
    const user = getLoggedInUser();

    if (!token || !user || !user.role) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}


// ROLE-BASED ROUTE PROTECTION
function RoleRoute({ allowedRoles, children }) {
    const user = getLoggedInUser();

    if (!user || !allowedRoles.includes(user.role)) {
        return <Navigate to="/" replace />;
    }

    return children;
}


// MAIN PORTAL LAYOUT
function PortalLayout() {
    return (
        <>
            <Cathead />

            <div className="catlayout">
                <Catnav />

                <main className="catcontent">
                    <Outlet />
                    <Catfoot />
                </main>
            </div>
        </>
    );
}


// ROLE-BASED HOME REDIRECTION
function RoleHome() {
    const user = getLoggedInUser();

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    switch (user.role) {
        case 'admin':
            return <Home />;

        case 'student':
            return <Navigate to="/student-dashboard" replace />;

        case 'teacher':
            return <Navigate to="/teacher-dashboard" replace />;

        case 'staff':
            return <Navigate to="/staff-dashboard" replace />;

        default:
            return <Navigate to="/login" replace />;
    }
}


// REUSABLE PROFILE DETAIL
function ProfileDetail({ label, value }) {
    return (
        <div className="catprofiledetail">
            <span className="catprofilelabel">{label}</span>
            <span className="catprofilevalue">
                {value || 'Not provided'}
            </span>
        </div>
    );
}


// REUSABLE SUMMARY CARD
function SummaryCard({ icon, label, value, description, variant }) {
    return (
        <div className={`catsummarycard ${variant || ''}`}>
            <div className="catsummarytop">
                <span className="catsummaryicon">{icon}</span>
            </div>

            <span className="catsummarylabel">{label}</span>

            <strong className="catsummaryvalue">{value}</strong>

            <span className="catsummarydescription">
                {description}
            </span>
        </div>
    );
}


// REUSABLE COLLAPSIBLE DASHBOARD SECTION
function DashboardAccordion({
    eyebrow,
    title,
    description,
    children,
    className = ''
}) {
    return (
        <details className={`catdashboardaccordion ${className}`}>
            <summary className="catdashboardaccordionsummary">
                <div>
                    <span className="catsectioneyebrow">
                        {eyebrow}
                    </span>

                    <h2>{title}</h2>

                    {description && <p>{description}</p>}
                </div>

                <span className="cataccordionarrow">⌄</span>
            </summary>

            <div className="catdashboardaccordioncontent">
                {children}
            </div>
        </details>
    );
}


// DASHBOARD LOADING DISPLAY
function DashboardLoading({ title }) {
    return (
        <div className="catdash catdashloading">
            <div className="catloadingcircle"></div>
            <h2>Loading {title}</h2>
            <p>Please wait while we prepare your dashboard.</p>
        </div>
    );
}


// STUDENT, TEACHER AND STAFF DASHBOARDS
function PortalDashboard({ role }) {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const navigate = useNavigate();

    useEffect(() => {
        let active = true;

        async function loadDashboard() {
            try {
                const token = sessionStorage.getItem('token');

                const response = await fetch(
                    `${API_BASE_URL}/api/portal/${role}`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                const result = await response.json();

                if (response.status === 401 || response.status === 403) {
                    sessionStorage.removeItem('token');
                    sessionStorage.removeItem('user');

                    navigate('/login', { replace: true });
                    return;
                }

                if (!response.ok) {
                    throw new Error(
                        result.message || 'Unable to load dashboard.'
                    );
                }

                if (active) {
                    setData(result);
                    setError('');
                }

            } catch (err) {
                if (active) {
                    setError(err.message);
                }

            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadDashboard();

        return () => {
            active = false;
        };
    }, [role, navigate]);

    const dashboardTitles = {
        student: 'Student Dashboard',
        teacher: 'Teacher Dashboard',
        staff: 'Staff Dashboard'
    };

    const dashboardDescriptions = {
        student: 'Your learning journey, academic progress and school information.',
        teacher: 'Your teaching activities, assigned classes and school information.',
        staff: 'Your staff information and school portal activities.'
    };

    if (loading) {
        return <DashboardLoading title={dashboardTitles[role]} />;
    }

    if (error) {
        return (
            <div className="catdash">
                <div className="caterrorcard">
                    <span className="caterroricon">!</span>
                    <h2>Unable to load dashboard</h2>
                    <p>{error}</p>

                    <button
                        className="catretrybutton"
                        onClick={() => window.location.reload()}
                    >
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    if (!data) return null;

    const profile = data.student || data.teacher || data.staff;

    if (!profile) {
        return (
            <div className="catdash">
                <div className="caterrorcard">
                    <h2>Profile information unavailable</h2>
                    <p>Please contact the school administrator.</p>
                </div>
            </div>
        );
    }

    const displayName = profile.name || profile.fullname || 'User';

    const initials = displayName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map(word => word.charAt(0).toUpperCase())
        .join('');

    const profileEmail = profile.email || 'Not provided';

    const studentResults = Array.isArray(data.results)
        ? data.results
        : [];

    const attendanceRecords = Array.isArray(data.attendance)
        ? data.attendance
        : [];

    const teacherClasses = Array.isArray(data.classes)
        ? data.classes
        : [];

    const teacherTimetable = Array.isArray(data.timetable)
        ? data.timetable
        : [];

    // STUDENT FEE DATA
    const feeAccounts = Array.isArray(data.feeAccounts)
        ? data.feeAccounts
        : [];

    const payments = Array.isArray(data.payments)
        ? data.payments
        : [];

    const totalFees = Number(
        data.feeSummary?.totalFees ??
        feeAccounts.reduce(
            (sum, fee) => sum + Number(fee.amount_due || 0),
            0
        )
    );

    const totalPaid = Number(
        data.feeSummary?.totalPaid ??
        feeAccounts.reduce(
            (sum, fee) => sum + Number(fee.amount_paid || 0),
            0
        )
    );

    const outstandingBalance = Number(
        data.feeSummary?.outstandingBalance ??
        feeAccounts.reduce(
            (sum, fee) => sum + Math.max(
                0,
                Number(fee.amount_due || 0) -
                Number(fee.amount_paid || 0)
            ),
            0
        )
    );

    return (
        <div className="catdash">

            {/* PAGE HEADING */}
            <div className="catdashpageheading">
                <div>
                    <span className="catdasheyebrow">
                        CHRISHILL ACADEMY PORTAL
                    </span>

                    <h1>{dashboardTitles[role]}</h1>

                    <p>
                        Welcome to your personal school dashboard.
                    </p>
                </div>

                <div className="catdashdate">
                    <span>ACCOUNT TYPE</span>
                    <strong>
                        {role === 'staff'
                            ? 'NON-TEACHING STAFF'
                            : role.toUpperCase()}
                    </strong>
                </div>
            </div>

            {/* WELCOME BANNER */}
            <section className="catwelcomebanner">
                <div className="catwelcometext">
                    <span className="catwelcomeeyebrow">
                        WELCOME BACK
                    </span>

                    <h2>Hello, {displayName}!</h2>

                    <p>{dashboardDescriptions[role]}</p>
                </div>

                <div className="catwelcomeemblem">
                    <span>CA</span>
                </div>
            </section>

            {/* PROFILE INFORMATION */}
            <DashboardAccordion
                eyebrow="ACCOUNT INFORMATION"
                title="My Profile"
                description="Click to view your registered school account details."
            >
                <div className="catprofilecard">
                    <div className="catprofileintro">
                        <div className="catprofileavatar">
                            {initials || 'U'}
                        </div>

                        <div className="catprofileidentity">
                            <h3>{displayName}</h3>
                            <span>
                                {role === 'student'
                                    ? 'Student'
                                    : role === 'teacher'
                                        ? 'Teaching Staff'
                                        : 'Non-Teaching Staff'}
                            </span>
                        </div>
                    </div>

                    <div className="catprofiledivider"></div>

                    <div className="catprofilegrid">
                        {role === 'student' && (
                            <>
                                <ProfileDetail label="Full Name" value={profile.name} />
                                <ProfileDetail label="Admission Number" value={profile.admission_number} />
                                <ProfileDetail label="Current Class" value={profile.studentclass} />
                                <ProfileDetail label="Email Address" value={profileEmail} />
                            </>
                        )}

                        {role === 'teacher' && (
                            <>
                                <ProfileDetail label="Full Name" value={profile.name} />
                                <ProfileDetail label="Staff ID" value={profile.staff_id} />
                                <ProfileDetail
                                    label="Subjects"
                                    value={
                                        Array.isArray(profile.subjects)
                                            ? profile.subjects.join(', ')
                                            : profile.subject
                                    }
                                />
                                <ProfileDetail label="Email Address" value={profileEmail} />
                                <ProfileDetail label="Phone Number" value={profile.phone} />
                            </>
                        )}

                        {role === 'staff' && (
                            <>
                                <ProfileDetail label="Full Name" value={profile.name} />
                                <ProfileDetail label="Staff ID" value={profile.staff_id} />
                                <ProfileDetail label="Position" value={profile.position} />
                                <ProfileDetail label="Department" value={profile.department || 'Not assigned'} />
                                <ProfileDetail label="Email Address" value={profileEmail} />
                                <ProfileDetail label="Phone Number" value={profile.phone} />
                            </>
                        )}
                    </div>
                </div>
            </DashboardAccordion>

            {/* STUDENT DASHBOARD */}
            {role === 'student' && (
                <>
                    {/* ACADEMIC SUMMARY */}
                    <DashboardAccordion
                        eyebrow="LEARNING OVERVIEW"
                        title="My Academic Summary"
                        description="Click to view a quick overview of your academic records."
                    >
                        <div className="catsummarygrid">
                            <SummaryCard
                                icon="▤"
                                label="Results Available"
                                value={studentResults.length}
                                description="Academic result records"
                                variant="catbluecard"
                            />

                            <SummaryCard
                                icon="✓"
                                label="Attendance Records"
                                value={attendanceRecords.length}
                                description="Recorded attendance entries"
                                variant="catgreencard"
                            />
                        </div>
                    </DashboardAccordion>

                    {/* INDIVIDUAL ACADEMIC RESULTS */}
                    <DashboardAccordion
                        eyebrow="ACADEMIC PERFORMANCE"
                        title="My Academic Results"
                        description="Click to view your test scores, examination scores, grades and Pass/Fail status."
                    >
                        <div className="catinformationcard catstudentresults">
                            {studentResults.length > 0 ? (
                                <div className="catresultslist">
                                    {studentResults.map((result, index) => {
                                        const grading = calculateStudentGrade(result.total);

                                        return (
                                            <div
                                                className="catstudentresultitem"
                                                key={result.id || index}
                                            >
                                                <div className="catstudentresultheading">
                                                    <div>
                                                        <span className="catstudentresultlabel">
                                                            SUBJECT
                                                        </span>
                                                        <h3>
                                                            {result.subject || 'Unnamed Subject'}
                                                        </h3>
                                                    </div>

                                                    <span className="catstudentresulttotal">
                                                        {result.total ?? '—'} / 100
                                                    </span>
                                                </div>

                                                <div className="catstudentresultdetails">
                                                    <div>
                                                        <span>Test Score</span>
                                                        <strong>
                                                            {result.test ?? '—'} / 30
                                                        </strong>
                                                    </div>

                                                    <div>
                                                        <span>Examination Score</span>
                                                        <strong>
                                                            {result.exam ?? '—'} / 70
                                                        </strong>
                                                    </div>

                                                    <div>
                                                        <span>Total Score</span>
                                                        <strong>
                                                            {result.total ?? '—'} / 100
                                                        </strong>
                                                    </div>

                                                    <div className="catstudentresultgrade">
                                                        <span>Grade</span>
                                                        <strong>
                                                            {grading?.grade || '—'}
                                                        </strong>
                                                    </div>

                                                    <div className="catstudentresultremark">
                                                        <span>Remark</span>
                                                        <strong>
                                                            {grading?.remark || 'Not available'}
                                                        </strong>
                                                    </div>

                                                    <div className="catstudentresultstatus">
                                                        <span>Result Status</span>

                                                        {grading ? (
                                                            <strong
                                                                className={
                                                                    grading.status === 'Pass'
                                                                        ? 'catresultpass'
                                                                        : 'catresultfail'
                                                                }
                                                            >
                                                                {grading.status === 'Pass'
                                                                    ? 'PASS'
                                                                    : 'FAIL'}
                                                            </strong>
                                                        ) : (
                                                            <strong>Not available</strong>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="catempty">
                                    <span>▤</span>
                                    <h3>No results available yet</h3>
                                    <p>
                                        Your academic results will appear here
                                        when they have been entered by the school
                                        administrator.
                                    </p>
                                </div>
                            )}
                        </div>
                    </DashboardAccordion>

                    {/* STUDENT FEES */}
                    <DashboardAccordion
                        eyebrow="SCHOOL FINANCE"
                        title="My Fee Information"
                        description="Click to view your total fees, payments and outstanding balance."
                    >
                        <div className="catsummarygrid catfeesummarygrid">
                            <SummaryCard
                                icon="₦"
                                label="Total Fees"
                                value={formatCurrency(totalFees)}
                                description="Total fees charged to your account"
                                variant="catgoldcard"
                            />

                            <SummaryCard
                                icon="✓"
                                label="Total Amount Paid"
                                value={formatCurrency(totalPaid)}
                                description="Payments recorded in your account"
                                variant="catgreencard"
                            />

                            <SummaryCard
                                icon="!"
                                label="Outstanding Balance"
                                value={formatCurrency(outstandingBalance)}
                                description="Amount remaining to be paid"
                                variant="catpurplecard"
                            />
                        </div>

                        {/* INDIVIDUAL FEE ACCOUNTS */}
                        <details className="catnestedfeeaccordion">
                            <summary>
                                <span>My Individual Fees ({feeAccounts.length})</span>
                                <span className="cataccordionarrow">⌄</span>
                            </summary>

                            <div className="catnestedaccordioncontent">
                                <p>
                                    Details of each fee assigned to your account.
                                </p>

                                {feeAccounts.length > 0 ? (
                                    <div className="catfeelist">
                                        {feeAccounts.map((fee, index) => {
                                            const amountDue = Number(fee.amount_due || 0);
                                            const amountPaid = Number(fee.amount_paid || 0);
                                            const balance = Math.max(0, amountDue - amountPaid);

                                            return (
                                                <div
                                                    className="catfeeitem"
                                                    key={fee.id || index}
                                                >
                                                    <div className="catfeeitemheading">
                                                        <div>
                                                            <span>FEE DESCRIPTION</span>
                                                            <h4>
                                                                {fee.feedescription || 'School Fee'}
                                                            </h4>
                                                        </div>

                                                        <strong className="catfeeamountdue">
                                                            {formatCurrency(amountDue)}
                                                        </strong>
                                                    </div>

                                                    <div className="catfeedetails">
                                                        <div>
                                                            <span>Amount Due</span>
                                                            <strong>
                                                                {formatCurrency(amountDue)}
                                                            </strong>
                                                        </div>

                                                        <div>
                                                            <span>Amount Paid</span>
                                                            <strong className="catfeepaid">
                                                                {formatCurrency(amountPaid)}
                                                            </strong>
                                                        </div>

                                                        <div>
                                                            <span>Balance</span>
                                                            <strong className="catfeebalance">
                                                                {formatCurrency(balance)}
                                                            </strong>
                                                        </div>
                                                    </div>

                                                    <div className="catfeeprogress">
                                                        <div
                                                            className="catfeeprogressbar"
                                                            style={{
                                                                width: `${amountDue > 0
                                                                    ? Math.min(100, (amountPaid / amountDue) * 100)
                                                                    : 0}%`
                                                            }}
                                                        ></div>
                                                    </div>

                                                    <span className="catfeeprogresslabel">
                                                        {amountDue > 0
                                                            ? `${Math.min(100, Math.round((amountPaid / amountDue) * 100))}% paid`
                                                            : 'No fee amount recorded'}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="catempty">
                                        <span>₦</span>
                                        <h3>No fee accounts available</h3>
                                        <p>
                                            Your individual school fees will appear
                                            here when the school administrator
                                            assigns them to your account.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </details>

                        {/* PAYMENT HISTORY */}
                        <details className="catnestedfeeaccordion">
                            <summary>
                                <span>My Payment History ({payments.length})</span>
                                <span className="cataccordionarrow">⌄</span>
                            </summary>

                            <div className="catnestedaccordioncontent">
                                <p>
                                    A record of payments made towards your school fees.
                                </p>

                                {payments.length > 0 ? (
                                    <div className="catpaymentlist">
                                        {payments.map((payment, index) => (
                                            <div
                                                className="catpaymentitem"
                                                key={payment.id || index}
                                            >
                                                <div className="catpaymenticon">
                                                    ₦
                                                </div>

                                                <div className="catpaymentinfo">
                                                    <strong>
                                                        {payment.feedescription || 'School Fee Payment'}
                                                    </strong>

                                                    <span>
                                                        {formatPaymentDate(payment.payment_date)}
                                                    </span>
                                                </div>

                                                <strong className="catpaymentamount">
                                                    {formatCurrency(payment.amount_paid)}
                                                </strong>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="catempty">
                                        <span>↗</span>
                                        <h3>No payment records available</h3>
                                        <p>
                                            Your recorded fee payments will appear
                                            here when payments have been entered
                                            by the school.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </details>
                    </DashboardAccordion>
                </>
            )}

            {/* TEACHER DASHBOARD */}
            {role === 'teacher' && (
                <>
                    <DashboardAccordion
                        eyebrow="TEACHING OVERVIEW"
                        title="My Teaching Activities"
                        description="Click to view your assigned classes and lesson schedule."
                    >
                        <div className="catsummarygrid">
                            <SummaryCard
                                icon="▦"
                                label="Assigned Classes"
                                value={teacherClasses.length}
                                description="Classes assigned to you"
                                variant="catbluecard"
                            />

                            <SummaryCard
                                icon="◷"
                                label="Scheduled Lessons"
                                value={teacherTimetable.length}
                                description="Lessons on your timetable"
                                variant="catgreencard"
                            />
                        </div>
                    </DashboardAccordion>

                    <DashboardAccordion
                        eyebrow="CLASS ASSIGNMENTS"
                        title="My Assigned Classes"
                        description="Click to view your current teaching assignments."
                    >
                        <div className="catinformationcard">
                            {teacherClasses.length > 0 ? (
                                <div className="catclasslist">
                                    {teacherClasses.map((item, index) => (
                                        <div
                                            className="catclassitem"
                                            key={item.id || index}
                                        >
                                            <span className="catclassicon">▦</span>

                                            <div>
                                                <strong>{item.name}</strong>
                                                <span>Assigned class</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="catempty">
                                    <span>▦</span>
                                    <h3>No classes assigned yet</h3>
                                    <p>
                                        Your assigned classes will appear here
                                        when the school administrator adds them.
                                    </p>
                                </div>
                            )}
                        </div>
                    </DashboardAccordion>

                    <DashboardAccordion
                        eyebrow="LESSON SCHEDULE"
                        title="My Timetable"
                        description="Click to view your scheduled lessons."
                    >
                        <div className="catinformationcard">
                            {teacherTimetable.length > 0 ? (
                                <div className="catclasslist">
                                    {teacherTimetable.map((item, index) => (
                                        <div
                                            className="catclassitem"
                                            key={item.id || index}
                                        >
                                            <span className="catclassicon">◷</span>

                                            <div>
                                                <strong>
                                                    {item.subject || item.name || 'Scheduled Lesson'}
                                                </strong>
                                                <span>
                                                    {[item.day, item.start_time, item.end_time, item.studentclass]
                                                        .filter(Boolean)
                                                        .join(' • ') || 'Lesson details'}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="catempty">
                                    <span>◷</span>
                                    <h3>No timetable available</h3>
                                    <p>
                                        Your scheduled lessons will appear here
                                        when they have been assigned.
                                    </p>
                                </div>
                            )}
                        </div>
                    </DashboardAccordion>
                </>
            )}

            {/* NON-TEACHING STAFF DASHBOARD */}
            {role === 'staff' && (
                <DashboardAccordion
                    eyebrow="STAFF INFORMATION"
                    title="My School Account"
                    description="Click to view your staff portal information."
                >
                    <div className="catinformationcard">
                        <div className="catstaffwelcome">
                            <span className="catstafficon">✦</span>

                            <div>
                                <h3>Welcome to the Staff Portal</h3>
                                <p>
                                    Your staff account is connected to the
                                    CHRISHILL ACADEMY school portal.
                                    Your account information is available
                                    in your profile section.
                                </p>
                            </div>
                        </div>
                    </div>
                </DashboardAccordion>
            )}

            {/* DASHBOARD FOOTNOTE */}
            <div className="catdashnote">
                <span>✦</span>
                <p>
                    CHRISHILL ACADEMY — Excellence in Learning,
                    Character and Service.
                </p>
            </div>
        </div>
    );
}


// MAIN APPLICATION
function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/login" element={<Login />} />

                <Route element={<ProtectedRoute />}>
                    <Route element={<PortalLayout />}>
                        <Route path="/" element={<RoleHome />} />

                        {/* ADMIN PAGES */}

                                                {/* ADMIN PAGES */}

                        {/* STUDENTS PAGE */}
                        <Route
                            path="/students"
                            element={
                                <RoleRoute allowedRoles={['admin']}>
                                    <Students />
                                </RoleRoute>
                            }
                        />

                        {/* TEACHERS PAGE */}
                        <Route
                            path="/teachers"
                            element={
                                <RoleRoute allowedRoles={['admin']}>
                                    <Teachers />
                                </RoleRoute>
                            }
                        />

                        <Route
                            path="/classes"
                            element={
                                <RoleRoute allowedRoles={['admin']}>
                                    <Classes />
                                </RoleRoute>
                            }
                        />

                        <Route
                            path="/results"
                            element={
                                <RoleRoute allowedRoles={['admin']}>
                                    <Results />
                                </RoleRoute>
                            }
                        />

                        <Route
                            path="/attendance"
                            element={
                                <RoleRoute allowedRoles={['admin']}>
                                    <Attendance />
                                </RoleRoute>
                            }
                        />

                        <Route
                            path="/fees"
                            element={
                                <RoleRoute allowedRoles={['admin']}>
                                    <Fees />
                                </RoleRoute>
                            }
                        />

                        <Route
                            path="/timetable"
                            element={
                                <RoleRoute allowedRoles={['admin']}>
                                    <Timetable />
                                </RoleRoute>
                            }
                        />

                        <Route
                            path="/admin-approvals"
                            element={
                                <RoleRoute allowedRoles={['admin']}>
                                    <AdminApprovals />
                                </RoleRoute>
                            }
                        />
                        <Route
                            path="/classes"
                            element={
                                <RoleRoute allowedRoles={['admin']}>
                                    <Classes />
                                </RoleRoute>
                            }
                        />

                        <Route
                            path="/results"
                            element={
                                <RoleRoute allowedRoles={['admin']}>
                                    <Results />
                                </RoleRoute>
                            }
                        />

                        <Route
                            path="/attendance"
                            element={
                                <RoleRoute allowedRoles={['admin']}>
                                    <Attendance />
                                </RoleRoute>
                            }
                        />

                        <Route
                            path="/fees"
                            element={
                                <RoleRoute allowedRoles={['admin']}>
                                    <Fees />
                                </RoleRoute>
                            }
                        />

                        <Route
                            path="/timetable"
                            element={
                                <RoleRoute allowedRoles={['admin']}>
                                    <Timetable />
                                </RoleRoute>
                            }
                        />

                        <Route
                            path="/admin-approvals"
                            element={
                                <RoleRoute allowedRoles={['admin']}>
                                    <AdminApprovals />
                                </RoleRoute>
                            }
                        />

                        {/* STUDENT DASHBOARD */}
                        <Route
                            path="/student-dashboard"
                            element={
                                <RoleRoute allowedRoles={['student']}>
                                    <PortalDashboard role="student" />
                                </RoleRoute>
                            }
                        />

                        {/* TEACHER DASHBOARD */}
                        <Route
                            path="/teacher-dashboard"
                            element={
                                <RoleRoute allowedRoles={['teacher']}>
                                    <PortalDashboard role="teacher" />
                                </RoleRoute>
                            }
                        />

                        {/* STAFF DASHBOARD */}
                        <Route
                            path="/staff-dashboard"
                            element={
                                <RoleRoute allowedRoles={['staff']}>
                                    <PortalDashboard role="staff" />
                                </RoleRoute>
                            }
                        />
                    </Route>
                </Route>

                <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
