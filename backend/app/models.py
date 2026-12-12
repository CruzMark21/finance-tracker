from pydantic import BaseModel, Field
from typing import Optional


class CategoryBase(BaseModel):
    name: str
    type: str
    color: str


class CategoryCreate(CategoryBase):
    pass


class Category(CategoryBase):
    id: int

    class Config:
        from_attributes = True


class TransactionBase(BaseModel):
    amount: float = Field(gt=0)
    type: str
    category_id: int
    date: str
    description: str
    note: str = ""


class TransactionCreate(TransactionBase):
    pass


class Transaction(TransactionBase):
    id: int

    class Config:
        from_attributes = True


class BudgetBase(BaseModel):
    category_id: int
    month: str
    amount: float = Field(gt=0)


class BudgetCreate(BudgetBase):
    pass


class Budget(BudgetBase):
    id: int

    class Config:
        from_attributes = True


class GoalBase(BaseModel):
    name: str
    target_amount: float = Field(gt=0)
    current_amount: float = Field(default=0, ge=0)
    target_date: str


class GoalCreate(GoalBase):
    pass


class Goal(GoalBase):
    id: int

    class Config:
        from_attributes = True


class GoalUpdate(BaseModel):
    current_amount: Optional[float] = None


class DashboardStats(BaseModel):
    total_income: float
    total_expense: float
    balance: float
    recent_transactions: list[Transaction]
    monthly_summary: list[dict]