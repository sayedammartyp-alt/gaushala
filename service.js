const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "50mb" }));

// MYSQL CONNECTION

const db = mysql.createConnection({
    host: process.env.DB_HOST,
    port: 4000,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
        minVersion: "TLSv1.2"
    }
});

db.connect((err) => {

    if (err) {
        console.log("MySQL Connection Failed");
        console.log(err);
        return;
    }

    console.log("MySQL Connected");

});

// ==========================
// SIGNUP
// ==========================

app.post("/signup", (req, res) => {

    const {
        username,
        email,
        password,
        name,
        mobile,
        gaushala_name
    } = req.body;

    db.query(

        "SELECT id FROM users WHERE username=? OR email=?",

        [username, email],

        (err, result) => {

            if (err) {
                return res.status(500).json(err);
            }

            if (result.length > 0) {

                return res.json({
                    success: false,
                    message: "Username or Email already exists"
                });

            }

            db.query(

                `INSERT INTO users
                (
                    username,
                    email,
                    password,
                    name,
                    mobile,
                    gaushala_name,
                    role,
                    status
                )
                VALUES(?,?,?,?,?,?,?,?)`,

                [
                    username,
                    email,
                    password,
                    name,
                    mobile,
                    gaushala_name,
                    "user",
                    "pending"
                ],

                (err) => {

                    if (err) {
                        return res.status(500).json(err);
                    }

                    res.json({
                        success: true,
                        message: "Signup request sent. Wait for admin approval."
                    });

                }

            );

        }

    );

});

// ==========================
// LOGIN
// ==========================

app.post("/login", (req, res) => {

    const {
        loginId,
        password
    } = req.body;

    db.query(

        `SELECT * FROM users
         WHERE (username=? OR email=?)
         AND password=?`,

        [
            loginId,
            loginId,
            password
        ],

        (err, result) => {

            if (err) {
                return res.status(500).json(err);
            }

            if (result.length === 0) {

                return res.json({
                    success: false,
                    message: "Invalid Login"
                });

            }

            const user = result[0];

            if (user.status === "pending") {

                return res.json({
                    success: false,
                    message: "Waiting for Admin Approval"
                });

            }

            if (user.status === "paused") {

                return res.json({
                    success: false,
                    message: "Account Paused By Admin"
                });

            }

            if (user.status === "rejected") {

                return res.json({
                    success: false,
                    message: "Account Rejected"
                });

            }

            res.json({

                success: true,

                admin: user.role === "admin",

                user: {
                    id: user.id,
                    username: user.username,
                    email: user.email,
                    name: user.name,
                    mobile: user.mobile,
                    gaushala_name: user.gaushala_name,
                    role: user.role
                }

            });

        }

    );

});

// ==========================
// ADMIN APIs
// ==========================

// PENDING USERS

app.get("/pending-users", (req, res) => {

    db.query(

        "SELECT * FROM users WHERE status='pending'",

        (err, result) => {

            if (err) {
                return res.status(500).json(err);
            }

            res.json(result);

        }

    );

});

// APPROVE USER

app.put("/approve-user/:id", (req, res) => {

    db.query(

        "UPDATE users SET status='approved' WHERE id=?",

        [req.params.id],

        (err) => {

            if (err) {
                return res.status(500).json(err);
            }

            res.json({
                success: true,
                message: "User Approved"
            });

        }

    );

});

// REJECT USER

app.put("/reject-user/:id", (req, res) => {

    db.query(

        "UPDATE users SET status='rejected' WHERE id=?",

        [req.params.id],

        (err) => {

            if (err) {
                return res.status(500).json(err);
            }

            res.json({
                success: true,
                message: "User Rejected"
            });

        }

    );

});

// PAUSE USER

app.put("/pause-user/:id", (req, res) => {

    db.query(

        "UPDATE users SET status='paused' WHERE id=?",

        [req.params.id],

        (err) => {

            if (err) {
                return res.status(500).json(err);
            }

            res.json({
                success: true,
                message: "User Paused"
            });

        }

    );

});

// ACTIVATE USER

app.put("/activate-user/:id", (req, res) => {

    db.query(

        "UPDATE users SET status='approved' WHERE id=?",

        [req.params.id],

        (err) => {

            if (err) {
                return res.status(500).json(err);
            }

            res.json({
                success: true,
                message: "User Activated"
            });

        }

    );

});

// DELETE USER + ALL HISTORY

app.delete("/delete-user/:id", (req, res) => {

    db.query(

        "DELETE FROM users WHERE id=?",

        [req.params.id],

        (err) => {

            if (err) {
                return res.status(500).json(err);
            }

            res.json({
                success: true,
                message: "User Deleted"
            });

        }

    );

});

// ALL USERS

app.get("/users", (req, res) => {

    db.query(

        "SELECT * FROM users ORDER BY id DESC",

        (err, result) => {

            if (err) {
                return res.status(500).json(err);
            }

            res.json(result);

        }

    );

});

// ==========================
// DONATIONS
// ==========================

// SAVE DONATION

app.post("/add-donation", (req, res) => {

    const {
        user_id,
        donor_name,
        mobile,
        donation_items,
        amount,
        reason,
        donation_date,
        gaushala_name,
        donor_photo,
        logo
    } = req.body;

    // Convert amount to a valid number for the DECIMAL column,
    // or null if it's empty/invalid (prevents "Incorrect decimal value" errors)
    const parsedAmount =
        amount === "" || amount === null || amount === undefined || isNaN(amount)
            ? null
            : Number(amount);

    db.query(

        `INSERT INTO donations
        (
            user_id,
            donor_name,
            mobile,
            donation_items,
            amount,
            reason,
            donation_date,
            gaushala_name,
            donor_photo,
            logo
        )
        VALUES(?,?,?,?,?,?,?,?,?,?)`,

        [
            user_id,
            donor_name,
            mobile,
            donation_items,
            parsedAmount,
            reason,
            donation_date,
            gaushala_name,
            donor_photo,
            logo
        ],

        (err, result) => {

            if (err) {

                console.log("========== DONATION ERROR ==========");
                console.log(err);
                console.log(req.body);

                return res.status(500).json({
                    success: false,
                    message: err.message,
                    error: err.message
                });
            }

            res.json({
                success: true,
                message: "Donation saved successfully",
                donation_id: result.insertId
            });

        }

    );

});

// USER HISTORY

app.get("/history/:user_id", (req, res) => {

    db.query(

        "SELECT * FROM donations WHERE user_id=? ORDER BY id DESC",

        [req.params.user_id],

        (err, result) => {

            if (err) {
                return res.status(500).json(err);
            }

            res.json(result);

        }

    );

});

// DONATION ANNIVERSARY REMINDERS
// Shows donations whose 1-year (or 2-year, 3-year...) anniversary
// falls within the next 3 days, so the user can reach out to the donor.

app.get("/donation-reminders/:user_id", (req, res) => {

    db.query(

        "SELECT * FROM donations WHERE user_id=? ORDER BY donation_date ASC",

        [req.params.user_id],

        (err, result) => {

            if (err) {
                return res.status(500).json({
                    success: false,
                    message: err.message,
                    error: err.message
                });
            }

            const REMINDER_WINDOW_DAYS = 3;

            const today = new Date();
            today.setHours(0, 0, 0, 0);

            const reminders = result.filter((donation) => {

                if (!donation.donation_date) return false;

                const donationDate = new Date(donation.donation_date);

                // Find the next anniversary of this donation on/after today
                let anniversary = new Date(
                    today.getFullYear(),
                    donationDate.getMonth(),
                    donationDate.getDate()
                );

                if (anniversary < today) {
                    anniversary.setFullYear(anniversary.getFullYear() + 1);
                }

                const daysUntil = Math.round(
                    (anniversary - today) / (1000 * 60 * 60 * 24)
                );

                // Don't remind about donations made this year (no anniversary yet)
                const yearsSinceDonation =
                    anniversary.getFullYear() - donationDate.getFullYear();

                return (
                    yearsSinceDonation >= 1 &&
                    daysUntil >= 0 &&
                    daysUntil <= REMINDER_WINDOW_DAYS
                );

            });

            res.json({
                success: true,
                reminders
            });

        }

    );

});

// DELETE DONATION

app.delete("/delete-donation/:id/:user_id", (req, res) => {

    db.query(

        "DELETE FROM donations WHERE id=? AND user_id=?",

        [
            req.params.id,
            req.params.user_id
        ],

        (err) => {

            if (err) {
                return res.status(500).json(err);
            }

            res.json({
                success: true,
                message: "Donation Deleted"
            });

        }

    );

});

// ==========================
// DASHBOARD STATS
// ==========================

app.get("/dashboard-stats", (req, res) => {

    db.query(

        `
        SELECT
        (SELECT COUNT(*) FROM users) AS total_users,
        (SELECT COUNT(*) FROM users WHERE status='pending') AS pending_users,
        (SELECT COUNT(*) FROM users WHERE status='approved') AS approved_users,
        (SELECT COUNT(*) FROM users WHERE status='paused') AS paused_users,
        (SELECT COUNT(*) FROM donations) AS total_donations
        `,

        (err, result) => {

            if (err) {

                console.log("DONATION ERROR:");
                console.log(err);

                return res.status(500).json({
                    success: false,
                    error: err.message
                });
            }

            res.json(result[0]);

        }

    );

});

// ==========================

app.listen(5000, () => {

    console.log("Server running on port 5000");

});