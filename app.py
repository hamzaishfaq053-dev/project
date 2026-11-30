from flask import Flask, request, jsonify, session, send_from_directory
from werkzeug.security import generate_password_hash, check_password_hash
import sqlite3
import os

app = Flask(__name__)
app.secret_key = "studyflow_secret_key_2026"

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "studyflow.db")


def connect_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = connect_db()
    c = conn.cursor()

    c.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL
    )
    """)

    for table in ["tasks", "assignments", "timetable", "notes"]:
        c.execute(f"""
        CREATE TABLE IF NOT EXISTS {table} (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            title TEXT NOT NULL,
            details TEXT,
            date TEXT,
            status TEXT DEFAULT 'Pending'
        )
        """)

    conn.commit()
    conn.close()


@app.route("/")
def home():
    return send_from_directory(BASE_DIR, "index4.html")


@app.route("/<path:filename>")
def files(filename):
    for folder in [BASE_DIR, os.path.join(BASE_DIR, "static")]:
        if os.path.isfile(os.path.join(folder, filename)):
            return send_from_directory(folder, filename)
    return "File not found", 404


@app.route("/api/signup", methods=["POST"])
def signup():
    data = request.get_json()
    name = data.get("name", "").strip()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    if not name or not email or len(password) < 6:
        return jsonify({"error": "Invalid details"}), 400

    conn = connect_db()

    try:
        conn.execute(
            "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
            (name, email, generate_password_hash(password))
        )
        conn.commit()
        return jsonify({"message": "Signup successful"}), 201

    except sqlite3.IntegrityError:
        return jsonify({"error": "Email already registered"}), 409

    finally:
        conn.close()


@app.route("/api/login", methods=["POST"])
def login():
    data = request.get_json()
    email = data.get("email", "").strip().lower()
    password = data.get("password", "")

    conn = connect_db()
    user = conn.execute(
        "SELECT * FROM users WHERE email = ?", (email,)
    ).fetchone()
    conn.close()

    if user and check_password_hash(user["password"], password):
        session["user_id"] = user["id"]
        return jsonify({"message": "Login successful", "name": user["name"]})

    return jsonify({"error": "Invalid email or password"}), 401


@app.route("/api/logout", methods=["POST"])
def logout():
    session.clear()
    return jsonify({"message": "Logged out"})


def get_records(table):
    user_id = session.get("user_id")

    if not user_id:
        return jsonify({"error": "Login required"}), 401

    conn = connect_db()
    rows = conn.execute(
        f"SELECT * FROM {table} WHERE user_id = ? ORDER BY id DESC",
        (user_id,)
    ).fetchall()
    conn.close()

    return jsonify([dict(row) for row in rows])


def add_record(table):
    user_id = session.get("user_id")

    if not user_id:
        return jsonify({"error": "Login required"}), 401

    data = request.get_json() or {}
    title = data.get("title", "").strip()

    if not title:
        return jsonify({"error": "Title required"}), 400

    conn = connect_db()
    cursor = conn.execute(
        f"""INSERT INTO {table}
        (user_id, title, details, date, status)
        VALUES (?, ?, ?, ?, ?)""",
        (
            user_id,
            title,
            data.get("details", ""),
            data.get("date", ""),
            data.get("status", "Pending")
        )
    )

    conn.commit()
    new_id = cursor.lastrowid
    conn.close()

    return jsonify({"message": "Saved", "id": new_id}), 201


def update_record(table, record_id):
    user_id = session.get("user_id")

    if not user_id:
        return jsonify({"error": "Login required"}), 401

    data = request.get_json() or {}
    conn = connect_db()

    cursor = conn.execute(
        f"""UPDATE {table}
        SET title = ?, details = ?, date = ?, status = ?
        WHERE id = ? AND user_id = ?""",
        (
            data.get("title", ""),
            data.get("details", ""),
            data.get("date", ""),
            data.get("status", "Pending"),
            record_id,
            user_id
        )
    )

    conn.commit()
    changed = cursor.rowcount
    conn.close()

    if changed:
        return jsonify({"message": "Updated"})

    return jsonify({"error": "Record not found"}), 404


def delete_record(table, record_id):
    user_id = session.get("user_id")

    if not user_id:
        return jsonify({"error": "Login required"}), 401

    conn = connect_db()
    cursor = conn.execute(
        f"DELETE FROM {table} WHERE id = ? AND user_id = ?",
        (record_id, user_id)
    )

    conn.commit()
    changed = cursor.rowcount
    conn.close()

    if changed:
        return jsonify({"message": "Deleted"})

    return jsonify({"error": "Record not found"}), 404


@app.route("/api/tasks", methods=["GET", "POST"])
def tasks():
    if request.method == "GET":
        return get_records("tasks")
    return add_record("tasks")


@app.route("/api/tasks/<int:record_id>", methods=["PUT", "DELETE"])
def task_detail(record_id):
    if request.method == "PUT":
        return update_record("tasks", record_id)
    return delete_record("tasks", record_id)


@app.route("/api/assignments", methods=["GET", "POST"])
def assignments():
    if request.method == "GET":
        return get_records("assignments")
    return add_record("assignments")


@app.route("/api/assignments/<int:record_id>", methods=["PUT", "DELETE"])
def assignment_detail(record_id):
    if request.method == "PUT":
        return update_record("assignments", record_id)
    return delete_record("assignments", record_id)


@app.route("/api/timetable", methods=["GET", "POST"])
def timetable():
    if request.method == "GET":
        return get_records("timetable")
    return add_record("timetable")


@app.route("/api/timetable/<int:record_id>", methods=["PUT", "DELETE"])
def timetable_detail(record_id):
    if request.method == "PUT":
        return update_record("timetable", record_id)
    return delete_record("timetable", record_id)


@app.route("/api/notes", methods=["GET", "POST"])
def notes():
    if request.method == "GET":
        return get_records("notes")
    return add_record("notes")


@app.route("/api/notes/<int:record_id>", methods=["PUT", "DELETE"])
def note_detail(record_id):
    if request.method == "PUT":
        return update_record("notes", record_id)
    return delete_record("notes", record_id)


@app.route("/api/progress", methods=["GET"])
def progress():
    user_id = session.get("user_id")

    if not user_id:
        return jsonify({"error": "Login required"}), 401

    conn = connect_db()

    total = conn.execute(
        "SELECT COUNT(*) FROM tasks WHERE user_id = ?",
        (user_id,)
    ).fetchone()[0]

    completed = conn.execute(
        "SELECT COUNT(*) FROM tasks WHERE user_id = ? AND status = 'Completed'",
        (user_id,)
    ).fetchone()[0]

    conn.close()

    percentage = round(completed / total * 100) if total else 0

    return jsonify({
        "total": total,
        "completed": completed,
        "percentage": percentage
    })


if __name__ == "__main__":
    init_db()
    app.run(debug=True)