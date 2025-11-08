// **********************************
// * JAVASCRIPT LOGIC (V10 - Delete Task & UI Fix)
// **********************************
        
let defaultDatabase = {
    tasks: [
        {
            id: 1,
            title: "Complete Technical Assessment",
            description: "Complete the Q3 technical assessment.\n\nPlease review all materials and submit by the deadline.",
            assignedTo: ["Alice Johnson", "Bob Smith", "Carol Davis", "David Wilson", "Eve Brown", "Frank Miller"],
            deadline: "2025-11-20T23:59",
            priority: "high",
            category: "assessment",
            createdAt: "2025-11-01T10:00",
            notes: "This assessment is critical for Q3 performance review.",
            responses: {
                "Alice Johnson": { status: "completed", message: "Done!", timestamp: "2025-11-02T14:30" },
                "Bob Smith": { status: "pending", message: "Working on it", timestamp: "2025-11-02T11:00" },
                "Carol Davis": { status: "extension", message: "Need 2 more days", timestamp: "2025-11-02T12:15" },
                "David Wilson": { status: "pending", message: "", timestamp: "" },
                "Eve Brown": { status: "completed", message: "Submitted", timestamp: "2025-11-02T16:45" },
                "Frank Miller": { status: "pending", message: "", timestamp: "" }
            },
            comments: [ 
                {
                    author: "Manager",
                    text: "Please prioritize this, it's critical for the Q3 reviews.",
                    timestamp: "2025-11-01T10:05:00"
                },
                {
                    author: "Alice Johnson",
                    text: "Understood. I will start on this first thing tomorrow.",
                    timestamp: "2025-11-01T11:15:00"
                }
            ]
        },
        {
            id: 2,
            title: "Team Meeting Attendance",
            description: "Confirm attendance for next week's team meeting. The agenda is attached.",
            assignedTo: ["Alice Johnson", "Bob Smith", "Carol Davis"],
            deadline: "2025-11-15T17:00",
            priority: "medium",
            category: "meeting",
            createdAt: "2025-11-01T09:00",
            notes: "",
            responses: {
                "Alice Johnson": { status: "completed", message: "Will attend", timestamp: "2025-11-01T10:30" },
                "Bob Smith": { status: "pending", message: "", timestamp: "" },
                "Carol Davis": { status: "completed", message: "Will attend", timestamp: "2025-11-01T11:15" }
            },
            comments: []
        }
    ],
    employees: ["Alice Johnson", "Bob Smith", "Carol Davis", "David Wilson", "Eve Brown", "Frank Miller"],
    currentUser: "manager",
    currentEmployee: "Alice Johnson",
    taskIdCounter: 3,
    chatHistory: []
};

let database; 
let currentUser;
let selectedPriority;
let selectedEmployees;
let toastTimeout;
let currentOpenTaskId = null;
let currentEditingTaskId = null; 

function getPriorityDetails(priority) {
    switch (priority) {
        case 'high':
            return { icon: '🔥', text: 'High', color: 'var(--color-danger)' };
        case 'medium':
            return { icon: '⚡', text: 'Medium', color: 'var(--color-warning)' };
        case 'low':
            return { icon: '✓', text: 'Low', color: 'var(--color-success)' };
        default:
            return { icon: '–', text: 'None', color: 'var(--color-text-subtle)' };
    }
}

function saveDataToLocalStorage() {
    localStorage.setItem('aiTaskDB_v10', JSON.stringify(database));
}

function loadDataFromLocalStorage() {
    const savedData = localStorage.getItem('aiTaskDB_v10');
    if (savedData) {
        database = JSON.parse(savedData);
        database = { ...defaultDatabase, ...database };
        database.tasks.forEach(task => {
            if (!task.comments) {
                task.comments = [];
            }
        });
    } else {
        database = { ...defaultDatabase };
    }
    currentUser = database.currentUser;
    selectedPriority = 'medium';
    selectedEmployees = [];
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toastNotification');
    if (toastTimeout) clearTimeout(toastTimeout);
    toast.textContent = message;
    toast.className = ''; 
    toast.classList.add(type);
    toast.classList.add('active');
    toastTimeout = setTimeout(() => {
        toast.classList.remove('active');
    }, 3000);
}

function switchUser(userType) {
    currentUser = userType;
    database.currentUser = userType;
    document.getElementById('managerBtn').classList.toggle('active', userType === 'manager');
    document.getElementById('employeeBtn').classList.toggle('active', userType === 'employee');
    updateChatInterface();
    loadChatHistory();
    updateStats();
    renderTaskList(); 
    saveDataToLocalStorage();
}

function openEmployeeModal() {
    const listEl = document.getElementById('employeeSelectionList');
    listEl.innerHTML = '';
    database.employees.forEach(name => {
        const btn = document.createElement('button');
        btn.className = 'employee-select-button';
        btn.textContent = name;
        btn.onclick = () => selectEmployee(name);
        listEl.appendChild(btn);
    });
    document.getElementById('employeeModalOverlay').style.display = 'flex';
}

function selectEmployee(name) {
    database.currentEmployee = name;
    closeEmployeeModal();
    switchUser('employee');
}

function closeEmployeeModal() {
    document.getElementById('employeeModalOverlay').style.display = 'none';
}

function updateChatInterface() {
    const chatTitle = document.getElementById('chatTitle');
    const chatSubtitle = document.getElementById('chatSubtitle');
    if (currentUser === 'manager') {
        chatTitle.textContent = 'AI Agent - Manager Portal';
        chatSubtitle.textContent = 'Manage tasks and communicate with your team';
        document.getElementById('quickActionCreate').style.display = 'block';
        document.getElementById('quickActionRemind').style.display = 'block';
        document.getElementById('quickActionReport').style.display = 'block';
    } else {
        chatTitle.textContent = 'Employee Portal';
        chatSubtitle.textContent = `Viewing as: ${database.currentEmployee}`;
        document.getElementById('quickActionCreate').style.display = 'none';
        document.getElementById('quickActionRemind').style.display = 'none';
        document.getElementById('quickActionReport').style.display = 'none';
    }
}

function updateStats() {
    let total = 0, completed = 0, pending = 0;
    if (currentUser === 'manager') {
        total = database.tasks.length;
        database.tasks.forEach(task => {
            const allDone = Object.values(task.responses).length === task.assignedTo.length &&
                            Object.values(task.responses).every(r => r.status === 'completed');
            if (allDone) completed++;
            else pending++;
        });
    } else {
        const userTasks = database.tasks.filter(t => t.assignedTo.includes(database.currentEmployee));
        total = userTasks.length;
        userTasks.forEach(task => {
            const response = task.responses[database.currentEmployee];
            if (response && response.status === 'completed') completed++;
            else pending++;
        });
    }
    document.getElementById('totalTasks').textContent = total;
    document.getElementById('completedTasks').textContent = completed;
    document.getElementById('pendingTasks').textContent = pending;
}

function loadChatHistory() {
    const messagesDiv = document.getElementById('chatMessages');
    messagesDiv.innerHTML = '';
    let userKey = currentUser === 'manager' ? 'manager' : database.currentEmployee;
    let history = database.chatHistory.filter(m => m.userKey === userKey);
    if (history.length === 0) {
        let initialMessage = (currentUser === 'manager')
            ? "Hello! I'm your AI Agent. I can help you create tasks, send requests, and track progress. How can I assist you today?"
            : `Hello ${database.currentEmployee}! I can help you view your assigned tasks and submit responses. How can I help you today?`;
        addMessage(initialMessage, 'ai', false);
    } else {
        history.forEach(msg => {
            const messageDiv = document.createElement('div');
            messageDiv.className = `message ${msg.sender}`;
            messageDiv.textContent = msg.content;
            messagesDiv.appendChild(messageDiv);
        });
    }
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

function renderTaskList() {
    const taskList = document.getElementById('taskList');
    const query = document.getElementById('taskSearchInput').value.toLowerCase();
    taskList.innerHTML = '';
    let tasksToRender = database.tasks;
    
    if (query) {
        tasksToRender = tasksToRender.filter(task => 
            task.title.toLowerCase().includes(query)
        );
    }
    
    let tasksFound = 0;
    
    tasksToRender.forEach(task => {
        if (currentUser === 'employee' && !task.assignedTo.includes(database.currentEmployee)) {
            return;
        }
        
        const taskCard = document.createElement('div');
        taskCard.className = 'task-card';
        taskCard.dataset.taskId = task.id;
        
        const priorityDetails = getPriorityDetails(task.priority);
        
        let statusClass = 'status-pending';
        let statusText = '⏳ Pending';
        
        if (currentUser === 'manager') {
            const completedCount = Object.values(task.responses).filter(r => r.status === 'completed').length;
            const totalCount = task.assignedTo.length;
            const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;
            
            if (completedCount === totalCount && totalCount > 0) {
                statusClass = 'status-completed'; statusText = '✓ Completed';
            } else if (new Date(task.deadline) < new Date()) {
                statusClass = 'status-overdue'; statusText = '⚠ Overdue';
            }
            taskCard.innerHTML = `
                <div class="task-title">${getCategoryIcon(task.category)} ${task.title}</div>
                <div class="task-status ${statusClass}">${statusText}</div>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${progressPercent}%"></div>
                </div>
                <div class="task-meta">
                    <div class="meta-item">📅 <strong>${formatDate(task.deadline)}</strong></div>
                    <div class="meta-item">
                        <strong style="color: ${priorityDetails.color}">${priorityDetails.icon} ${priorityDetails.text}</strong>
                    </div>
                </div>
            `;
        } else {
            const userResponse = task.responses[database.currentEmployee];
            const userStatus = userResponse ? userResponse.status : 'pending';
            if (userStatus === 'completed') {
                statusClass = 'status-completed'; statusText = '✓ Completed';
            } else if (new Date(task.deadline) < new Date() && userStatus !== 'completed') {
                statusClass = 'status-overdue'; statusText = '⚠ Overdue';
            }
            taskCard.innerHTML = `
                <div class="task-title">${getCategoryIcon(task.category)} ${task.title}</div>
                <div class="task-status ${statusClass}">${statusText}</div>
                <div class="task-meta">
                    <div class="meta-item">📅 <strong>${formatDate(task.deadline)}</strong></div>
                    <div class="meta-item">
                        <strong style="color: ${priorityDetails.color}">${priorityDetails.icon} ${priorityDetails.text}</strong>
                    </div>
                </div>
            `;
        }
        
        taskCard.addEventListener('click', () => openTaskDetailModal(task.id));
        taskList.appendChild(taskCard);

        setTimeout(() => {
            taskCard.classList.add('visible');
        }, tasksFound * 75);

        tasksFound++;
    });
    
    if (tasksFound === 0) {
        taskList.innerHTML = `<div style="padding: 2rem; text-align: center; color: var(--color-text-muted);">${query ? 'No tasks match your search.' : 'No tasks found.'}</div>`;
    }
}

// *
// * MODIFIED: openTaskDetailModal()
// * Now injects buttons into left/right containers
// *
function openTaskDetailModal(taskId) {
    currentOpenTaskId = taskId;
    const task = database.tasks.find(t => t.id === taskId);
    if (!task) return;
    
    const priorityDetails = getPriorityDetails(task.priority);
    
    document.getElementById('taskDetailTitle').innerHTML = `
        ${getCategoryIcon(task.category)} ${task.title}
        <span class="task-status" style="background: ${priorityDetails.color}; color: white;">
            ${priorityDetails.icon} ${priorityDetails.text}
        </span>
    `;
    document.getElementById('taskDetailDeadline').textContent = formatDate(task.deadline);
    document.getElementById('taskDetailPriority').textContent = `${priorityDetails.icon} ${priorityDetails.text}`;
    document.getElementById('taskDetailPriority').style.color = priorityDetails.color;
    document.getElementById('taskDetailCategory').textContent = task.category.charAt(0).toUpperCase() + task.category.slice(1);
    document.getElementById('taskDetailDescription').textContent = task.description || "No description provided.";
    
    if (task.notes) {
        document.getElementById('taskDetailNotesSection').style.display = 'block';
        document.getElementById('taskDetailNotes').textContent = task.notes;
    } else {
        document.getElementById('taskDetailNotesSection').style.display = 'none';
    }
    
    const dynamicContentEl = document.getElementById('taskDetailDynamicContent');
    // --- NEW DELETE FEATURE: Get new button containers ---
    const modalActionsLeft = document.getElementById('modalActionsLeft');
    const modalActionsRight = document.getElementById('modalActionsRight');
    
    // Clear dynamic content and buttons
    dynamicContentEl.innerHTML = '';
    modalActionsLeft.innerHTML = '';
    // Clear only dynamic buttons from right side (leaves "Close" button)
    const oldEditButton = document.getElementById('modalEditButton');
    if (oldEditButton) oldEditButton.remove();
    // --- END NEW ---

    if (currentUser === 'manager') {
        document.getElementById('taskDetailStatus').textContent = "Manager View";
        let html = '<h3>Assigned Employees</h3><ul class="assignee-list">';
        task.assignedTo.forEach(name => {
            const response = task.responses[name];
            const status = response ? response.status : 'pending';
            let statusColor = 'var(--color-warning)';
            if (status === 'completed') statusColor = 'var(--color-success)';
            if (status === 'extension') statusColor = 'var(--color-warning)';
            if (status === 'pending' && new Date(task.deadline) < new Date()) statusColor = 'var(--color-danger)';

            html += `
                <li class="assignee-list-item">
                    <span>${name}</span>
                    <span class="status-tag" style="background: ${statusColor}">${status.toUpperCase()}</span>
                </li>
            `;
        });
        html += '</ul>';
        dynamicContentEl.innerHTML = html;

        // --- NEW DELETE FEATURE: Inject buttons into correct containers ---
        // Create and inject Edit Button (Right side)
        const editButton = document.createElement('button');
        editButton.type = 'button';
        editButton.className = 'btn-info';
        editButton.textContent = 'Edit Task';
        editButton.id = 'modalEditButton';
        editButton.onclick = () => openTaskForEdit(task.id);
        modalActionsRight.prepend(editButton); // Add to right, before "Close"

        // Create and inject Delete Button (Left side)
        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'btn-danger'; 
        deleteButton.textContent = 'Delete Task';
        deleteButton.id = 'modalDeleteButton';
        deleteButton.onclick = () => handleDeleteTask(task.id);
        modalActionsLeft.appendChild(deleteButton); // Add to left
        // --- END NEW ---

    } else { // Employee view
        const userResponse = task.responses[database.currentEmployee];
        const userStatus = userResponse ? userResponse.status : 'pending';
        document.getElementById('taskDetailStatus').textContent = userStatus.charAt(0).toUpperCase() + userStatus.slice(1);

        let html = '<h3>Your Status</h3>';
        if (userStatus === 'completed') {
            html += `<p style="font-weight: 600; color: var(--color-success);">You have completed this task.</p>`;
        } else {
            if (userStatus === 'extension') {
                html += `<p style="font-weight: 500; color: var(--color-warning);">You have requested an extension. Your manager will review this.</p>`;
            } else {
                 html += `<p>This task is pending your response.</p>`;
            }
            html += `
                <div class="task-detail-actions">
                    <button class="btn-success" id="modalCompleteButton">Mark as Complete</button>
                    <button class="btn-warning" id="modalExtensionButton">Request Extension</button>
                </div>
            `;
        }
        dynamicContentEl.innerHTML = html;
        
        if (document.getElementById('modalCompleteButton')) {
            document.getElementById('modalCompleteButton').onclick = () => handleCompleteTask(taskId);
        }
        if (document.getElementById('modalExtensionButton')) {
            document.getElementById('modalExtensionButton').onclick = () => handleRequestExtension(taskId);
        }
    }

    renderComments(taskId); 
    
    const addCommentFormContainer = document.getElementById('addCommentFormContainer');
    addCommentFormContainer.innerHTML = `
        <textarea id="newCommentText" placeholder="Add a comment..."></textarea>
        <button id="postCommentButton">Post Comment</button>
    `;
    
    document.getElementById('postCommentButton').onclick = () => handlePostComment(taskId);

    document.getElementById('taskDetailModalOverlay').style.display = 'flex';
}

function renderComments(taskId) {
    const task = database.tasks.find(t => t.id === taskId);
    const commentsListContainer = document.getElementById('taskDetailCommentsList');
    commentsListContainer.innerHTML = ''; 

    if (!task.comments || task.comments.length === 0) {
        commentsListContainer.innerHTML = `<div class="no-comments">No comments on this task yet.</div>`;
        return;
    }

    task.comments.forEach(comment => {
        const commentItem = document.createElement('div');
        commentItem.className = 'comment-item';
        
        if (comment.author === 'Manager') {
            commentItem.classList.add('is-manager');
        } else {
            commentItem.classList.add('is-employee');
        }

        commentItem.innerHTML = `
            <div class="comment-header">
                <span class="comment-author">${comment.author}</span>
                <span class="comment-timestamp">${formatDate(comment.timestamp)}</span>
            </div>
            <p class="comment-text">${comment.text}</p>
        `;
        commentsListContainer.appendChild(commentItem);
    });

    commentsListContainer.scrollTop = commentsListContainer.scrollHeight;
}

function handlePostComment(taskId) {
    const task = database.tasks.find(t => t.id === taskId);
    const commentTextarea = document.getElementById('newCommentText');
    const text = commentTextarea.value.trim();

    if (!text) {
        showToast("Comment cannot be empty.", "error");
        return;
    }

    const author = currentUser === 'manager' ? 'Manager' : database.currentEmployee;

    const newComment = {
        author: author,
        text: text,
        timestamp: new Date().toISOString()
    };

    task.comments.push(newComment);
    saveDataToLocalStorage();
    renderComments(taskId); 
    commentTextarea.value = ''; 
}

// *
// * MODIFIED: closeTaskDetailModal()
// * Now also clears the button containers
// *
function closeTaskDetailModal() {
    document.getElementById('taskDetailModalOverlay').style.display = 'none';
    currentOpenTaskId = null;
    document.getElementById('addCommentFormContainer').innerHTML = '';
    // --- NEW DELETE FEATURE: Clear dynamic buttons ---
    document.getElementById('modalActionsLeft').innerHTML = '';
    const oldEditButton = document.getElementById('modalEditButton');
    if (oldEditButton) oldEditButton.remove();
    // --- END NEW ---
}

// --- NEW DELETE FEATURE ---
function handleDeleteTask(taskId) {
    const task = database.tasks.find(t => t.id === taskId);
    if (!task) return;

    // Show a native browser confirmation
    if (confirm(`Are you sure you want to permanently delete this task?\n\n"${task.title}"`)) {
        
        // Find the index of the task to remove
        const taskIndex = database.tasks.findIndex(t => t.id === taskId);
        
        if (taskIndex > -1) {
            database.tasks.splice(taskIndex, 1); // Remove task from array
        }

        // Save, close, and refresh
        saveDataToLocalStorage();
        closeTaskDetailModal();
        renderTaskList();
        updateStats();
        
        // Notify user
        addMessage(`System: The task "${task.title}" was permanently deleted.`, 'system');
        showToast('Task deleted.', 'info');
    }
}
// --- END NEW ---

function handleCompleteTask(taskId) {
    const task = database.tasks.find(t => t.id === taskId);
    task.responses[database.currentEmployee] = { 
        status: 'completed', message: 'Task completed', timestamp: new Date().toISOString()
    };
    showToast(`Task "${task.title}" marked as complete!`, 'success');
    saveDataToLocalStorage();
    closeTaskDetailModal();
    renderTaskList();
    updateStats();
}

function handleRequestExtension(taskId) {
    const task = database.tasks.find(t => t.id === taskId);
    task.responses[database.currentEmployee] = { 
        status: 'extension', message: 'Extension requested', timestamp: new Date().toISOString()
    };
    showToast(`Extension requested for "${task.title}".`, 'warning');
    saveDataToLocalStorage();
    closeTaskDetailModal();
    renderTaskList();
    updateStats();
}

function getCategoryIcon(category) {
    const icons = { assessment: '📝', training: '🎓', meeting: '🤝', review: '👀', development: '💻', other: '📌' };
    return icons[category] || '📌';
}

function showTypingIndicator() { document.getElementById('typingIndicator').style.display = 'flex'; }
function hideTypingIndicator() { document.getElementById('typingIndicator').style.display = 'none'; }

function addMessage(content, sender, save = true) {
    const messagesDiv = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    messageDiv.textContent = content;
    messagesDiv.appendChild(messageDiv);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
    
    if (save) {
        let userKey = currentUser === 'manager' ? 'manager' : database.currentEmployee;
        if (database.chatHistory.length > 50) database.chatHistory.shift();
        database.chatHistory.push({
            userKey: userKey,
            sender: sender,
            content: content,
            timestamp: new Date().toISOString()
        });
        saveDataToLocalStorage();
    }
}

function handleKeyPress(event) { if (event.key === 'Enter') sendMessage(); }

function sendMessage() {
    const input = document.getElementById('messageInput');
    const message = input.value.trim();
    if (message) {
        addMessage(message, 'user');
        input.value = '';
        showTypingIndicator();
        setTimeout(() => {
            hideTypingIndicator();
            processMessage(message); 
        }, 1000 + Math.random() * 1000);
    }
}

function parseDeadline(text) {
    const now = new Date();
    let deadlineDate = new Date(now); 
    deadlineDate.setHours(17, 0, 0, 0); 

    if (text.includes('tomorrow')) {
        deadlineDate.setDate(now.getDate() + 1);
    } else if (text.includes('today')) {
        if (deadlineDate.getTime() < now.getTime()) {
             deadlineDate.setHours(now.getHours() + 2); 
        }
    } else if (text.includes('next week')) {
        deadlineDate.setDate(now.getDate() + 7);
    } else {
        const daysOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        let dayFound = false;
        for (let i = 0; i < daysOfWeek.length; i++) {
            if (text.includes(daysOfWeek[i])) {
                let targetDay = i;
                let currentDay = now.getDay();
                let daysToAdd = (targetDay - currentDay + 7) % 7;
                if (daysToAdd === 0) { 
                     daysToAdd = 7; 
                }
                deadlineDate.setDate(now.getDate() + daysToAdd);
                dayFound = true;
                break;
            }
        }
        if (!dayFound) return null; 
    }
    
    return formatDateForInput(deadlineDate);
}

function formatDateForInput(date) {
    const localDate = new Date(date.getTime() - (date.getTimezoneOffset() * 60000));
    return localDate.toISOString().slice(0, 16);
}

function parseTaskFromMessage(message) {
    const lowerMessage = message.toLowerCase();
    let taskDetails = {
        title: null,
        assignedTo: [],
        priority: null,
        deadline: null
    };

    const titleRegex = /'(.*?)'|"(.*?)"/;
    const titleMatch = message.match(titleRegex);
    if (titleMatch) {
        taskDetails.title = titleMatch[1] || titleMatch[2];
    }

    let foundEmployees = new Set();
    database.employees.forEach(employee => {
        const firstName = employee.split(' ')[0].toLowerCase();
        if (lowerMessage.includes(employee.toLowerCase()) || lowerMessage.includes(firstName)) {
            foundEmployees.add(employee);
        }
    });
    taskDetails.assignedTo = [...foundEmployees];

    if (lowerMessage.includes('high priority') || lowerMessage.includes('high')) {
        taskDetails.priority = 'high';
    } else if (lowerMessage.includes('medium priority') || lowerMessage.includes('medium')) {
        taskDetails.priority = 'medium';
    } else if (lowerMessage.includes('low priority') || lowerMessage.includes('low')) {
        taskDetails.priority = 'low';
    }

    taskDetails.deadline = parseDeadline(lowerMessage);

    return taskDetails;
}

function processMessage(message) {
    const lowerMessage = message.toLowerCase();
    let response = '';
    
    if (currentUser === 'manager') {
        const createKeywords = ['create', 'assign', 'new task', 'ask'];
        
        if (createKeywords.some(kw => lowerMessage.includes(kw))) {
            const taskDetails = parseTaskFromMessage(message);

            if (taskDetails.title || taskDetails.assignedTo.length > 0 || taskDetails.deadline) {
                openTaskForm(taskDetails); 
                response = "I've pre-filled the task form with the details I understood. Please review and confirm.";
            } else {
                openTaskForm(); 
                response = "I've opened the task creation form for you.";
            }

        } else if (lowerMessage.includes('remind') || lowerMessage.includes('follow up')) {
            response = sendReminders();
        } else if (lowerMessage.includes('report') || lowerMessage.includes('generate')) {
            response = generateComprehensiveReport();
        } else {
            response = "I can help you create tasks, send reminders, or generate reports. What would you like to do?";
        }
    } else { 
        if (lowerMessage.includes('task') || lowerMessage.includes('assignment')) {
            response = getEmployeeTasks();
        } else {
            response = `I can help you view your tasks. You can click any task in the sidebar to see details and update its status.`;
        }
    }
    addMessage(response, 'ai');
}
        
function sendReminders() {
    let totalRemindersSent = 0;
    const now = new Date();
    database.tasks.forEach(task => {
        if (new Date(task.deadline) > now) {
             task.assignedTo.forEach(employee => {
                const response = task.responses[employee];
                if (!response || response.status === 'pending') {
                    totalRemindersSent++;
                }
            });
        }
    });
    if (totalRemindersSent > 0) {
        showToast(`📧 ${totalRemindersSent} reminders sent!`, 'success');
        return `I've sent reminders to ${totalRemindersSent} employees with pending tasks.`;
    } else {
        return "✅ Everyone is up to date! No reminders were needed.";
    }
}

function generateComprehensiveReport() {
    const totalTasks = database.tasks.length;
    const completedTasks = database.tasks.filter(task => 
        Object.values(task.responses).filter(r => r.status === 'completed').length === task.assignedTo.length
    ).length;
    const overdueTasks = database.tasks.filter(task => 
        new Date(task.deadline) < new Date() &&
        Object.values(task.responses).filter(r => r.status === 'completed').length < task.assignedTo.length
    ).length;

    return `📈 Comprehensive Report:\n\n• Total Tasks: ${totalTasks}\n• Completed: ${completedTasks}\n• In Progress: ${totalTasks - completedTasks}\n• Overdue: ${overdueTasks}`;
}

function getEmployeeTasks() {
    const userTasks = database.tasks.filter(task => task.assignedTo.includes(database.currentEmployee));
    if (userTasks.length === 0) return "You don't have any tasks assigned.";
    
    const pending = userTasks.filter(t => (t.responses[database.currentEmployee]?.status || 'pending') !== 'completed').length;
    
    let report = `📋 You have ${userTasks.length} total task(s) (${pending} pending).\n`;
    userTasks.forEach(task => {
        const userStatus = task.responses[database.currentEmployee]?.status || 'pending';
        report += `\n• ${task.title} (Status: ${userStatus.toUpperCase()})`;
    });
    return report;
}

function quickAction(action) {
    let message = '';
    if (action === 'remind') message = 'send reminders to pending employees';
    if (action === 'report') message = 'generate a comprehensive report';
    if (message) {
        addMessage(message, 'user');
        showTypingIndicator();
        setTimeout(() => {
            hideTypingIndicator(); 
            processMessage(message);
        }, 500);
    }
}

function openTaskForm(details = {}) {
    resetTaskForm(); 
    document.getElementById('taskFormOverlay').style.display = 'flex';
    populateEmployeeSelection();
    
    if (details.title) {
        document.getElementById('taskTitle').value = details.title;
    }
    if (details.deadline) {
        document.getElementById('taskDeadline').value = details.deadline;
    } else {
        setMinDateTime(); 
    }
    if (details.priority) {
        selectPriority(details.priority);
    }
    if (details.assignedTo && details.assignedTo.length > 0) {
        details.assignedTo.forEach(employeeName => {
            const empId = `emp_${employeeName.replace(/\s/g, '_')}`;
            const checkbox = document.getElementById(empId);
            if (checkbox) {
                checkbox.checked = true;
            }
        });
        updateSelectedEmployees(); 
    }

    setTimeout(() => { document.getElementById('taskTitle').focus(); }, 100);
}

function openTaskForEdit(taskId) {
    const task = database.tasks.find(t => t.id === taskId);
    if (!task) return;

    currentEditingTaskId = taskId;

    document.getElementById('taskForm').querySelector('h2').textContent = 'Edit Task';
    document.getElementById('taskCreationForm').querySelector('button[type="submit"]').textContent = 'Save Changes';

    document.getElementById('taskTitle').value = task.title;
    document.getElementById('taskDescription').value = task.description;
    document.getElementById('taskDeadline').value = task.deadline;
    document.getElementById('taskCategory').value = task.category;
    document.getElementById('taskNotes').value = task.notes;
    
    selectPriority(task.priority);
    
    populateEmployeeSelection(); 
    task.assignedTo.forEach(employee => {
        const empId = `emp_${employee.replace(/\s/g, '_')}`;
        const checkbox = document.getElementById(empId);
        if (checkbox) {
            checkbox.checked = true;
        }
    });
    updateSelectedEmployees(); 

    closeTaskDetailModal();
    document.getElementById('taskFormOverlay').style.display = 'flex';
}

function closeTaskForm() {
    document.getElementById('taskFormOverlay').style.display = 'none';
    resetTaskForm();
}

function populateEmployeeSelection() {
    const employeeSelection = document.getElementById('employeeSelection');
    employeeSelection.innerHTML = '';
    database.employees.forEach(employee => {
        const checkboxDiv = document.createElement('div');
        checkboxDiv.className = 'employee-checkbox';
        const empId = `emp_${employee.replace(/\s/g, '_')}`;
        checkboxDiv.innerHTML = `
            <input type="checkbox" id="${empId}" value="${employee}">
            <label for="${empId}">${employee}</label>
        `;
        checkboxDiv.querySelector('input').addEventListener('change', updateSelectedEmployees);
        employeeSelection.appendChild(checkboxDiv);
    });
}

function updateSelectedEmployees() {
    const checkboxes = document.querySelectorAll('#employeeSelection input[type="checkbox"]');
    selectedEmployees = Array.from(checkboxes).filter(cb => cb.checked).map(cb => cb.value);
    const selectedDiv = document.getElementById('selectedEmployees');
    const selectedList = document.getElementById('selectedEmployeesList');
    if (selectedEmployees.length > 0) {
        selectedDiv.style.display = 'block';
        selectedList.innerHTML = selectedEmployees.map(emp => `<span>${emp}</span>`).join('');
    } else {
        selectedDiv.style.display = 'none';
    }
}

function selectPriority(priority) {
    selectedPriority = priority;
    document.querySelectorAll('.priority-option').forEach(option => option.classList.remove('selected'));
    document.querySelector(`.priority-option[data-priority="${priority}"]`).classList.add('selected');
}

function setMinDateTime() {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset() + 60);
    document.getElementById('taskDeadline').min = now.toISOString().slice(0, 16);
}

function resetTaskForm() {
    document.getElementById('taskCreationForm').reset();
    selectedEmployees = [];
    selectPriority('medium');
    document.getElementById('selectedEmployees').style.display = 'none';

    currentEditingTaskId = null;
    document.getElementById('taskForm').querySelector('h2').textContent = 'Create New Task';
    document.getElementById('taskCreationForm').querySelector('button[type="submit"]').textContent = 'Create Task';
}

function formatDate(dateTimeString) {
    if (!dateTimeString) return "No date";
    const date = new Date(dateTimeString);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    
    if (isToday) {
        return date.toLocaleTimeString('en-US', { hour: '2-digit', minute:'2-digit' });
    } else {
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' });
    }
}

function handleTaskFormSubmit(e) {
    e.preventDefault();
    if (selectedEmployees.length === 0) {
        showToast('Please select at least one employee.', 'error'); return;
    }
    if (!document.getElementById('taskDeadline').value) {
        showToast('Please set a deadline.', 'error'); return;
    }
    
    if (currentEditingTaskId) {
        const taskToUpdate = database.tasks.find(t => t.id === currentEditingTaskId);
        
        taskToUpdate.title = document.getElementById('taskTitle').value;
        taskToUpdate.description = document.getElementById('taskDescription').value;
        taskToUpdate.assignedTo = selectedEmployees;
        taskToUpdate.deadline = document.getElementById('taskDeadline').value;
        taskToUpdate.priority = selectedPriority;
        taskToUpdate.category = document.getElementById('taskCategory').value;
        taskToUpdate.notes = document.getElementById('taskNotes').value || "";
        
        const newEmployeeSet = new Set(selectedEmployees);
        for (const employee in taskToUpdate.responses) {
            if (!newEmployeeSet.has(employee)) {
                delete taskToUpdate.responses[employee];
            }
        }
        selectedEmployees.forEach(employee => {
            if (!taskToUpdate.responses[employee]) {
                taskToUpdate.responses[employee] = { status: "pending", message: "", timestamp: "" };
            }
        });

        closeTaskForm(); 
        addMessage(`System: Task "${taskToUpdate.title}" was updated.`, 'system');
        showToast('Task updated successfully!', 'info');
        
        renderTaskList();
        updateStats();
        saveDataToLocalStorage();

    } else {
        const newTask = {
            id: database.taskIdCounter++,
            title: document.getElementById('taskTitle').value,
            description: document.getElementById('taskDescription').value,
            assignedTo: selectedEmployees,
            deadline: document.getElementById('taskDeadline').value,
            priority: selectedPriority,
            category: document.getElementById('taskCategory').value,
            createdAt: new Date().toISOString(),
            notes: document.getElementById('taskNotes').value || "",
            responses: {},
            comments: [] 
        };
        selectedEmployees.forEach(employee => {
            newTask.responses[employee] = { status: "pending", message: "", timestamp: "" };
        });
        
        database.tasks.push(newTask);
        closeTaskForm();
        addMessage(`System: Task "${newTask.title}" created.`, 'system');
        showToast('Task created successfully!', 'success');
        
        setTimeout(() => {
            const aiResponse = `Perfect! I've created the task "${newTask.title}" and assigned it to ${selectedEmployees.length} employee(s). They are being notified now.`;
            addMessage(aiResponse, 'ai');
            renderTaskList();
            updateStats();
            saveDataToLocalStorage();
        }, 500);
    }
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadDataFromLocalStorage();
    
    document.getElementById('managerBtn').addEventListener('click', () => switchUser('manager'));
    document.getElementById('employeeBtn').addEventListener('click', openEmployeeModal);
    document.getElementById('cancelEmployeeSelect').addEventListener('click', closeEmployeeModal);
    document.getElementById('sendButton').addEventListener('click', sendMessage);
    document.getElementById('messageInput').addEventListener('keypress', handleKeyPress);
    document.getElementById('quickActionCreate').addEventListener('click', () => openTaskForm()); 
    document.getElementById('quickActionRemind').addEventListener('click', () => quickAction('remind'));
    document.getElementById('quickActionReport').addEventListener('click', () => quickAction('report'));
    document.getElementById('taskCreationForm').addEventListener('submit', handleTaskFormSubmit);
    document.getElementById('cancelTaskForm').addEventListener('click', closeTaskForm);
    document.getElementById('closeTaskDetail').addEventListener('click', closeTaskDetailModal);
    document.getElementById('taskSearchInput').addEventListener('input', renderTaskList);
    
    document.querySelectorAll('.priority-option').forEach(option => {
        option.addEventListener('click', function() {
            selectPriority(this.dataset.priority);
        });
    });

    document.getElementById(currentUser + 'Btn').classList.add('active');
    updateChatInterface();
    loadChatHistory();
    updateStats();
    renderTaskList();
});