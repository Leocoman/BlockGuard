

from pathlib import Path
import sqlite3

# Database location
BASE_DIR = Path(__file__).resolve().parent.parent
DATABASE_DIR = BASE_DIR / "database"
DATABASE_PATH = DATABASE_DIR / "blockguard.db"


def get_connection():
    DATABASE_DIR.mkdir(parents=True, exist_ok=True)

    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row

    return connection


def init_history_db():
    connection = get_connection()

    try:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS transaction_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tx_id INTEGER NOT NULL,
                timestep INTEGER,
                original_class TEXT,
                model TEXT NOT NULL,
                prediction INTEGER NOT NULL,
                classification TEXT NOT NULL,
                probability_licit REAL NOT NULL,
                probability_illicit REAL NOT NULL,
                threshold REAL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        """)

        connection.commit()
        print("History database initialized successfully.")

    finally:
        connection.close()


def save_analysis(
    tx_id,
    timestep,
    original_class,
    model,
    prediction,
    classification,
    probability_licit,
    probability_illicit,
    threshold
):
    connection = get_connection()

    try:
        cursor = connection.execute("""
            INSERT INTO transaction_history (
                tx_id,
                timestep,
                original_class,
                model,
                prediction,
                classification,
                probability_licit,
                probability_illicit,
                threshold
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            tx_id,
            timestep,
            original_class,
            model,
            prediction,
            classification,
            probability_licit,
            probability_illicit,
            threshold
        ))

        connection.commit()

        return cursor.lastrowid

    finally:
        connection.close()


def get_history(limit=100):
    connection = get_connection()

    try:
        rows = connection.execute("""
            SELECT *
            FROM transaction_history
            ORDER BY id DESC
            LIMIT ?
        """, (limit,)).fetchall()

        return [dict(row) for row in rows]

    finally:
        connection.close()


def get_history_stats():
    connection = get_connection()

    try:
        row = connection.execute("""
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN classification = 'licit' THEN 1 ELSE 0 END) AS licit,
                SUM(CASE WHEN classification = 'illicit' THEN 1 ELSE 0 END) AS illicit
            FROM transaction_history
        """).fetchone()

        return {
            "total": row["total"] or 0,
            "licit": row["licit"] or 0,
            "illicit": row["illicit"] or 0
        }

    finally:
        connection.close()


def get_analytics_summary():
    connection = get_connection()

    try:
        row = connection.execute("""
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN classification = 'licit' THEN 1 ELSE 0 END) AS licit,
                SUM(CASE WHEN classification = 'illicit' THEN 1 ELSE 0 END) AS illicit,
                AVG(probability_illicit) AS avg_illicit_probability
            FROM transaction_history
        """).fetchone()

        return {
            "total": row["total"] or 0,
            "licit": row["licit"] or 0,
            "illicit": row["illicit"] or 0,
            "avg_illicit_probability": (
                row["avg_illicit_probability"] or 0
            )
        }

    finally:
        connection.close()


def get_analytics_by_model():
    connection = get_connection()

    try:
        rows = connection.execute("""
            SELECT
                model,
                COUNT(*) AS total,
                SUM(CASE WHEN classification = 'licit' THEN 1 ELSE 0 END) AS licit,
                SUM(CASE WHEN classification = 'illicit' THEN 1 ELSE 0 END) AS illicit,
                AVG(probability_illicit) AS avg_illicit_probability
            FROM transaction_history
            GROUP BY model
            ORDER BY total DESC
        """).fetchall()

        return [dict(row) for row in rows]

    finally:
        connection.close()


def get_analytics_timeline():
    connection = get_connection()

    try:
        rows = connection.execute("""
            SELECT
                date(created_at) AS date,
                COUNT(*) AS total,
                SUM(CASE WHEN classification = 'licit' THEN 1 ELSE 0 END) AS licit,
                SUM(CASE WHEN classification = 'illicit' THEN 1 ELSE 0 END) AS illicit
            FROM transaction_history
            GROUP BY date(created_at)
            ORDER BY date ASC
        """).fetchall()

        return [dict(row) for row in rows]

    finally:
        connection.close()


def get_analytics():
    return {
        "summary": get_analytics_summary(),
        "by_model": get_analytics_by_model(),
        "timeline": get_analytics_timeline()
    }



from pathlib import Path
import sqlite3

# Database location
BASE_DIR = Path(__file__).resolve().parent.parent
DATABASE_DIR = BASE_DIR / "database"
DATABASE_PATH = DATABASE_DIR / "blockguard.db"


def get_connection():
    DATABASE_DIR.mkdir(parents=True, exist_ok=True)

    connection = sqlite3.connect(DATABASE_PATH)
    connection.row_factory = sqlite3.Row

    return connection


def init_history_db():
    connection = get_connection()

    try:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS transaction_history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tx_id INTEGER NOT NULL,
                timestep INTEGER,
                original_class TEXT,
                model TEXT NOT NULL,
                prediction INTEGER NOT NULL,
                classification TEXT NOT NULL,
                probability_licit REAL NOT NULL,
                probability_illicit REAL NOT NULL,
                threshold REAL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        """)

        connection.commit()
        print("History database initialized successfully.")

    finally:
        connection.close()


def save_analysis(
    tx_id,
    timestep,
    original_class,
    model,
    prediction,
    classification,
    probability_licit,
    probability_illicit,
    threshold
):
    connection = get_connection()

    try:
        cursor = connection.execute("""
            INSERT INTO transaction_history (
                tx_id,
                timestep,
                original_class,
                model,
                prediction,
                classification,
                probability_licit,
                probability_illicit,
                threshold
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            tx_id,
            timestep,
            original_class,
            model,
            prediction,
            classification,
            probability_licit,
            probability_illicit,
            threshold
        ))

        connection.commit()

        return cursor.lastrowid

    finally:
        connection.close()


def get_history(limit=100):
    connection = get_connection()

    try:
        rows = connection.execute("""
            SELECT *
            FROM transaction_history
            ORDER BY id DESC
            LIMIT ?
        """, (limit,)).fetchall()

        return [dict(row) for row in rows]

    finally:
        connection.close()


def get_history_stats():
    connection = get_connection()

    try:
        row = connection.execute("""
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN classification = 'licit' THEN 1 ELSE 0 END) AS licit,
                SUM(CASE WHEN classification = 'illicit' THEN 1 ELSE 0 END) AS illicit
            FROM transaction_history
        """).fetchone()

        return {
            "total": row["total"] or 0,
            "licit": row["licit"] or 0,
            "illicit": row["illicit"] or 0
        }

    finally:
        connection.close()


def get_analytics_summary():
    connection = get_connection()

    try:
        row = connection.execute("""
            SELECT
                COUNT(*) AS total,
                SUM(CASE WHEN classification = 'licit' THEN 1 ELSE 0 END) AS licit,
                SUM(CASE WHEN classification = 'illicit' THEN 1 ELSE 0 END) AS illicit,
                AVG(probability_illicit) AS avg_illicit_probability
            FROM transaction_history
        """).fetchone()

        return {
            "total": row["total"] or 0,
            "licit": row["licit"] or 0,
            "illicit": row["illicit"] or 0,
            "avg_illicit_probability": (
                row["avg_illicit_probability"] or 0
            )
        }

    finally:
        connection.close()


def get_analytics_by_model():
    connection = get_connection()

    try:
        rows = connection.execute("""
            SELECT
                model,
                COUNT(*) AS total,
                SUM(CASE WHEN classification = 'licit' THEN 1 ELSE 0 END) AS licit,
                SUM(CASE WHEN classification = 'illicit' THEN 1 ELSE 0 END) AS illicit,
                AVG(probability_illicit) AS avg_illicit_probability
            FROM transaction_history
            GROUP BY model
            ORDER BY total DESC
        """).fetchall()

        return [dict(row) for row in rows]

    finally:
        connection.close()


def get_analytics_timeline():
    connection = get_connection()

    try:
        rows = connection.execute("""
            SELECT
                date(created_at) AS date,
                COUNT(*) AS total,
                SUM(CASE WHEN classification = 'licit' THEN 1 ELSE 0 END) AS licit,
                SUM(CASE WHEN classification = 'illicit' THEN 1 ELSE 0 END) AS illicit
            FROM transaction_history
            GROUP BY date(created_at)
            ORDER BY date ASC
        """).fetchall()

        return [dict(row) for row in rows]

    finally:
        connection.close()


def get_analytics():
    return {
        "summary": get_analytics_summary(),
        "by_model": get_analytics_by_model(),
        "timeline": get_analytics_timeline()
    }
