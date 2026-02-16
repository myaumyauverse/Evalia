# Evalia — AI Employee Coordination Agent

Evalia is an AI-powered employee coordination and task management system that helps teams assign tasks, track progress, and balance workload through a simple interface and backend API. It is designed as a lightweight AI operations assistant for teams, startups, and small organizations.

Evalia acts as a central coordination layer between managers and employees. It allows teams to create tasks, assign them efficiently, monitor workload, and improve productivity using intelligent task distribution logic. The current version is a full-stack prototype combining a FastAPI backend, a coordination agent, and a basic frontend interface.

The AI agent currently uses **rule-based workload balancing** and can be upgraded to LLM-based coordination later.

## 🧪 Current Features

- Employee management  
- Task assignment  
- AI workload suggestion  
- Basic frontend interface  
- FastAPI backend  
- Modular structure  

---

## 🚧 Current Status

Prototype version  
Built as a learning + portfolio + startup-style project.

Future improvements planned:
- Smart AI scheduling  
- Real-time notifications  
- Database scaling  
- Authentication  
- Dashboard analytics  
- Slack/WhatsApp integration  

---

## Project Structure

```
Evalia/
│
├── main.py              FastAPI server
├── agent.py             AI coordination logic
├── models.py            Data models
├── database.py          Database placeholder / future integration
│
├── frontend2.html       Frontend interface
├── script.js            Frontend logic
├── style.css            Styling
│
├── requirements.txt
└── README.md
```

## How It Works

Employees are added to the system and tasks are created with details and deadlines.  
Tasks are assigned to employees and the coordination agent evaluates workload distribution to ensure balanced task allocation. Managers can track task progress and update status through the interface or API.  

The current version stores data in-memory and is built in a modular way so that databases, authentication, and advanced AI logic can be integrated easily in future versions.

## Features

- Employee management  
- Task assignment  
- Task status tracking  
- AI-based workload suggestion  
- FastAPI backend  
- Basic frontend interface  
- Modular and scalable structure  

## Running the Project

Clone the repository:

```
git clone https://github.com/myaumyauverse/Evalia.git
cd Evalia
```

Install dependencies:

```
pip install -r requirements.txt
```

Run the server:

```
uvicorn main:app --reload
```

## Roadmap

- Database integration  
- Authentication system  
- Advanced AI coordination  
- Real-time updates  
- Dashboard analytics  
- SaaS deployment  

## Vision

Evalia aims to evolve into an intelligent AI operations manager that automates internal coordination, reduces manual management overhead, and improves productivity across teams.

## Author

Yuvraj Singh  
Satvik Porwal 
