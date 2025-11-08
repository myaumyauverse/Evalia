import openai
from langchain.llms import OpenAI
from langchain.prompts import PromptTemplate
from langchain.chains import LLMChain
from typing import Dict, Any
import os

class AIAgent:
    def __init__(self):
        self.openai_client = openai.OpenAI(api_key=os.getenv("OPENAI_API_KEY"))
        
    def classify_intent(self, message: str) -> str:
        """Classify the intent of employee response"""
        prompt = f"""
        Classify the following employee response into one of these categories:
        - acceptance: Employee agrees to complete the task
        - extension_request: Employee asks for more time
        - clarification: Employee needs more information
        - decline: Employee cannot complete the task
        - completed: Employee says they finished the task
        
        Employee Response: "{message}"
        
        Return only the category name:
        """
        
        try:
            response = self.openai_client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[{"role": "user", "content": prompt}],
                max_tokens=50,
                temperature=0
            )
            return response.choices[0].message.content.strip().lower()
        except Exception as e:
            print(f"Error classifying intent: {e}")
            return "unknown"
    
    def generate_response(self, intent: str, employee_name: str, task_title: str, context: Dict[str, Any]) -> str:
        """Generate appropriate response based on intent"""
        
        response_templates = {
            "acceptance": f"Great, {employee_name}! I've marked you as confirmed for '{task_title}'. I'll send you a reminder 2 days before the deadline. Is there anything specific you need help with?",
            
            "extension_request": f"I understand you need more time for '{task_title}', {employee_name}. I've noted your extension request and will check with your manager. You should hear back within 2 hours.",
            
            "clarification": f"No problem, {employee_name}! I'd be happy to clarify the details for '{task_title}'. Let me get you more information.",
            
            "decline": f"I understand your concerns about '{task_title}', {employee_name}. I'll inform your manager about your situation so we can find an alternative solution.",
            
            "completed": f"Excellent work, {employee_name}! I've marked '{task_title}' as completed. Thank you for finishing on time.",
            
            "unknown": f"Thanks for your response about '{task_title}', {employee_name}. Could you please clarify if you're able to complete this task by the deadline?"
        }
        
        return response_templates.get(intent, response_templates["unknown"])
    
    def generate_initial_message(self, employee_name: str, task_title: str, due_date: str, description: str = None) -> str:
        """Generate initial task assignment message"""
        message = f"Hi {employee_name}! 👋\n\n"
        message += f"Your manager has assigned you a new task: '{task_title}'\n"
        
        if description:
            message += f"Description: {description}\n"
        
        message += f"📅 Due Date: {due_date}\n\n"
        message += "Can you confirm if you'll be able to complete this on time? Just reply with:\n"
        message += "• 'Yes' if you can complete it\n"
        message += "• 'Need extension' if you need more time\n"
        message += "• 'Need clarification' if you have questions"
        
        return message

# services.py - Business logic
from sqlalchemy.orm import Session
from database import Manager, Employee, TaskAssignment, EmployeeTask, Conversation
from models import TaskAssignmentCreate, EmployeeCreate
from agent import AIAgent
from datetime import datetime
from typing import List

class TaskService:
    def __init__(self, db: Session):
        self.db = db
        self.ai_agent = AIAgent()
    
    def create_task_assignment(self, manager_id: int, task_data: TaskAssignmentCreate) -> TaskAssignment:
        """Create a new task assignment and assign to employees"""
        
        # Create task assignment
        assignment = TaskAssignment(
            manager_id=manager_id,
            title=task_data.title,
            description=task_data.description,
            due_date=task_data.due_date,
            priority=task_data.priority
        )
        self.db.add(assignment)
        self.db.commit()
        self.db.refresh(assignment)
        
        # Find employees by email and create individual tasks
        for email in task_data.employee_emails:
            employee = self.db.query(Employee).filter(Employee.email == email).first()
            if employee:
                employee_task = EmployeeTask(
                    assignment_id=assignment.id,
                    employee_id=employee.id
                )
                self.db.add(employee_task)
                
                # Send initial message
                self._send_initial_message(employee, assignment)
        
        self.db.commit()
        return assignment
    
    def _send_initial_message(self, employee: Employee, assignment: TaskAssignment):
        """Send initial task assignment message to employee"""
        message = self.ai_agent.generate_initial_message(
            employee.name,
            assignment.title,
            assignment.due_date.strftime("%B %d, %Y"),
            assignment.description
        )
        
        # Store conversation
        conversation = Conversation(
            employee_id=employee.id,
            task_id=None,  # Will be set after employee_task is created
            message=message,
            sender_type="agent",
            intent_detected="initial_assignment"
        )
        self.db.add(conversation)
        
        # Here you would integrate with Slack/Teams/Email to actually send the message
        print(f"Sending message to {employee.email}: {message}")
    
    def process_employee_response(self, employee_id: int, task_id: int, response_text: str):
        """Process employee response and generate appropriate reply"""
        
        # Get employee and task
        employee = self.db.query(Employee).filter(Employee.id == employee_id).first()
        employee_task = self.db.query(EmployeeTask).filter(EmployeeTask.id == task_id).first()
        
        if not employee or not employee_task:
            return "Error: Employee or task not found"
        
        # Classify intent
        intent = self.ai_agent.classify_intent(response_text)
        
        # Store employee response
        conversation = Conversation(
            employee_id=employee_id,
            task_id=task_id,
            message=response_text,
            sender_type="employee",
            intent_detected=intent
        )
        self.db.add(conversation)
        
        # Update task status based on intent
        if intent == "acceptance":
            employee_task.status = "accepted"
        elif intent == "extension_request":
            employee_task.status = "extension_requested"
            employee_task.extension_requested = True
            employee_task.extension_reason = response_text
        elif intent == "decline":
            employee_task.status = "declined"
        elif intent == "completed":
            employee_task.status = "completed"
        
        employee_task.response_text = response_text
        employee_task.response_date = datetime.utcnow()
        
        # Generate AI response
        ai_response = self.ai_agent.generate_response(
            intent,
            employee.name,
            employee_task.assignment.title,
            {"due_date": employee_task.assignment.due_date}
        )
        
        # Store AI response
        ai_conversation = Conversation(
            employee_id=employee_id,
            task_id=task_id,
            message=ai_response,
            sender_type="agent",
            intent_detected=f"response_to_{intent}"
        )
        self.db.add(ai_conversation)
        
        self.db.commit()
        
        return ai_response
    
    def get_task_summary(self, assignment_id: int) -> dict:
        """Get summary of task assignment for manager"""
        assignment = self.db.query(TaskAssignment).filter(TaskAssignment.id == assignment_id).first()
        
        if not assignment:
            return {"error": "Assignment not found"}
        
        employee_tasks = self.db.query(EmployeeTask).filter(
            EmployeeTask.assignment_id == assignment_id
        ).all()
        
        summary = {
            "assignment": {
                "title": assignment.title,
                "due_date": assignment.due_date.isoformat(),
                "total_employees": len(employee_tasks)
            },
            "status_counts": {},
            "employees": []
        }
        
        status_counts = {"pending": 0, "accepted": 0, "completed": 0, "extension_requested": 0, "declined": 0}
        
        for task in employee_tasks:
            status_counts[task.status] += 1
            summary["employees"].append({
                "name": task.employee.name,
                "email": task.employee.email,
                "status": task.status,
                "response_date": task.response_date.isoformat() if task.response_date else None,
                "extension_reason": task.extension_reason if task.extension_requested else None
            })
        
        summary["status_counts"] = status_counts
        return summary
