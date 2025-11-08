from sqlalchemy import create_engine, Column, Integer, String, DateTime, Text, Boolean, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from sqlalchemy.sql import func
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class Manager(Base):
    __tablename__ = "managers"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    department = Column(String)
    role = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    task_assignments = relationship("TaskAssignment", back_populates="manager")

class Employee(Base):
    __tablename__ = "employees"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, nullable=False)
    department = Column(String)
    manager_id = Column(Integer, ForeignKey("managers.id"))
    slack_id = Column(String, unique=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    manager = relationship("Manager")
    employee_tasks = relationship("EmployeeTask", back_populates="employee")
    conversations = relationship("Conversation", back_populates="employee")

class TaskAssignment(Base):
    __tablename__ = "task_assignments"
    
    id = Column(Integer, primary_key=True, index=True)
    manager_id = Column(Integer, ForeignKey("managers.id"))
    title = Column(String, nullable=False)
    description = Column(Text)
    due_date = Column(DateTime(timezone=True))
    priority = Column(String, default="medium")  # low, medium, high
    status = Column(String, default="active")  # active, completed, cancelled
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    manager = relationship("Manager", back_populates="task_assignments")
    employee_tasks = relationship("EmployeeTask", back_populates="assignment")

class EmployeeTask(Base):
    __tablename__ = "employee_tasks"
    
    id = Column(Integer, primary_key=True, index=True)
    assignment_id = Column(Integer, ForeignKey("task_assignments.id"))
    employee_id = Column(Integer, ForeignKey("employees.id"))
    status = Column(String, default="pending")  # pending, accepted, completed, extension_requested, declined
    response_text = Column(Text)
    response_date = Column(DateTime(timezone=True))
    extension_requested = Column(Boolean, default=False)
    extension_reason = Column(Text)
    extension_date = Column(DateTime(timezone=True))
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    
    assignment = relationship("TaskAssignment", back_populates="employee_tasks")
    employee = relationship("Employee", back_populates="employee_tasks")
    conversations = relationship("Conversation", back_populates="task")

class Conversation(Base):
    __tablename__ = "conversations"
    
    id = Column(Integer, primary_key=True, index=True)
    employee_id = Column(Integer, ForeignKey("employees.id"))
    task_id = Column(Integer, ForeignKey("employee_tasks.id"))
    message = Column(Text, nullable=False)
    sender_type = Column(String, nullable=False)  # agent, employee
    intent_detected = Column(String)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
    
    employee = relationship("Employee", back_populates="conversations")
    task = relationship("EmployeeTask", back_populates="conversations")

# Create all tables
Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
