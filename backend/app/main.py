from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional
from datetime import date, datetime
import sqlite3

from app.database import get_conn, init_db
from app.models import (
    Category, CategoryCreate,
    Transaction, TransactionCreate,
    Budget, BudgetCreate,
    Goal, GoalCreate, GoalUpdate,
    DashboardStats,
)

app = FastAPI(title="Personal Finance Tracker API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()


# ---------- Categories ----------

@app.get("/api/categories", response_model=List[Category])
def list_categories():
    conn = get_conn()
    rows = conn.execute("SELECT * FROM categories ORDER BY type, name").fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.post("/api/categories", response_model=Category, status_code=201)
def create_category(cat: CategoryCreate):
    conn = get_conn()
    cur = conn.execute(
        "INSERT INTO categories (name, type, color) VALUES (?, ?, ?)",
        (cat.name, cat.type, cat.color),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM categories WHERE id = ?", (cur.lastrowid,)).fetchone()
    conn.close()
    return dict(row)


# ---------- Transactions ----------

@app.get("/api/transactions", response_model=List[Transaction])
def list_transactions(
    type: Optional[str] = Query(None, description="income or expense"),
    category_id: Optional[int] = Query(None),
    month: Optional[str] = Query(None, description="YYYY-MM"),
):
    conn = get_conn()
    query = "SELECT * FROM transactions WHERE 1=1"
    params: list = []
    if type:
        query += " AND type = ?"
        params.append(type)
    if category_id:
        query += " AND category_id = ?"
        params.append(category_id)
    if month:
        query += " AND date LIKE ?"
        params.append(f"{month}-%")
    query += " ORDER BY date DESC, id DESC"
    rows = conn.execute(query, params).fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.post("/api/transactions", response_model=Transaction, status_code=201)
def create_transaction(tx: TransactionCreate):
    conn = get_conn()
    cur = conn.execute(
        "INSERT INTO transactions (amount, type, category_id, date, description, note) VALUES (?, ?, ?, ?, ?, ?)",
        (tx.amount, tx.type, tx.category_id, tx.date, tx.description, tx.note),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM transactions WHERE id = ?", (cur.lastrowid,)).fetchone()
    conn.close()
    return dict(row)


@app.delete("/api/transactions/{tx_id}", status_code=204)
def delete_transaction(tx_id: int):
    conn = get_conn()
    cur = conn.execute("DELETE FROM transactions WHERE id = ?", (tx_id,))
    conn.commit()
    if cur.rowcount == 0:
        conn.close()
        raise HTTPException(status_code=404, detail="Transaction not found")
    conn.close()
    return


# ---------- Budgets ----------

@app.get("/api/budgets", response_model=List[Budget])
def list_budgets(month: Optional[str] = Query(None)):
    conn = get_conn()
    if month:
        rows = conn.execute("SELECT * FROM budgets WHERE month = ? ORDER BY category_id", (month,)).fetchall()
    else:
        rows = conn.execute("SELECT * FROM budgets ORDER BY month DESC, category_id").fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.post("/api/budgets", response_model=Budget, status_code=201)
def create_budget(budget: BudgetCreate):
    conn = get_conn()
    try:
        cur = conn.execute(
            "INSERT INTO budgets (category_id, month, amount) VALUES (?, ?, ?)",
            (budget.category_id, budget.month, budget.amount),
        )
        conn.commit()
    except sqlite3.IntegrityError:
        conn.close()
        raise HTTPException(status_code=409, detail="Budget already exists for this category/month")
    row = conn.execute("SELECT * FROM budgets WHERE id = ?", (cur.lastrowid,)).fetchone()
    conn.close()
    return dict(row)


# ---------- Goals ----------

@app.get("/api/goals", response_model=List[Goal])
def list_goals():
    conn = get_conn()
    rows = conn.execute("SELECT * FROM goals ORDER BY id").fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.post("/api/goals", response_model=Goal, status_code=201)
def create_goal(goal: GoalCreate):
    conn = get_conn()
    cur = conn.execute(
        "INSERT INTO goals (name, target_amount, current_amount, target_date) VALUES (?, ?, ?, ?)",
        (goal.name, goal.target_amount, goal.current_amount, goal.target_date),
    )
    conn.commit()
    row = conn.execute("SELECT * FROM goals WHERE id = ?", (cur.lastrowid,)).fetchone()
    conn.close()
    return dict(row)


@app.put("/api/goals/{goal_id}", response_model=Goal)
def update_goal(goal_id: int, update: GoalUpdate):
    conn = get_conn()
    row = conn.execute("SELECT * FROM goals WHERE id = ?", (goal_id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Goal not found")
    current = update.current_amount if update.current_amount is not None else row["current_amount"]
    conn.execute("UPDATE goals SET current_amount = ? WHERE id = ?", (current, goal_id))
    conn.commit()
    row = conn.execute("SELECT * FROM goals WHERE id = ?", (goal_id,)).fetchone()
    conn.close()
    return dict(row)


# ---------- Dashboard ----------

@app.get("/api/dashboard", response_model=DashboardStats)
def dashboard():
    conn = get_conn()

    total_income = conn.execute("SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE type = 'income'").fetchone()[0]
    total_expense = conn.execute("SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE type = 'expense'").fetchone()[0]
    balance = total_income - total_expense

    recent = conn.execute(
        "SELECT * FROM transactions ORDER BY date DESC, id DESC LIMIT 5"
    ).fetchall()

    # Monthly summary for last 6 months
    rows = conn.execute(
        """
        SELECT strftime('%Y-%m', date) AS month,
               SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS income,
               SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expense
        FROM transactions
        GROUP BY month
        ORDER BY month DESC
        LIMIT 6
        """
    ).fetchall()
    monthly_summary = [dict(r) for r in rows]

    conn.close()

    return {
        "total_income": total_income,
        "total_expense": total_expense,
        "balance": balance,
        "recent_transactions": [dict(r) for r in recent],
        "monthly_summary": monthly_summary,
    }