from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional, List
from enum import Enum

class TaskPriority(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"

class TaskStatus(str, Enum):
    pending = "pending"
    accepted = "accepted"
    completed = "completed"
    extension_requested = "extension_requested"
    declined = "declined"

class EmployeeCreate(BaseModel):
    name: str
    email: EmailStr
    department: Optional[str] = None
    manager_id: Optional[int] = None
    slack_id: Optional[str] = None

class EmployeeResponse(BaseModel):
    id: int
    name: str
    email: str
    department: Optional[str]
    slack_id: Optional[str]
    created_at: datetime

class TaskAssignmentCreate(BaseModel):
    title: str
    description: Optional[str] = None
    employee_emails: List[str]
    due_date: datetime
    priority: TaskPriority = TaskPriority.medium

class TaskAssignmentResponse(BaseModel):
    id: int
    title: str
    description: Optional[str]
    due_date: datetime
    priority: str
    status: str
    created_at: datetime
    assigned_employees: List[EmployeeResponse]

class EmployeeTaskResponse(BaseModel):
    id: int
    employee_name: str
    employee_email: str
    status: str
    response_text: Optional[str]
    response_date: Optional[datetime]
    extension_requested: bool
    extension_reason: Optional[str]