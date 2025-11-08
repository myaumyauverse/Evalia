# main.py
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from langchain_openai import ChatOpenAI
from langchain.chains import ConversationChain
from langchain.memory import ConversationBufferMemory
import os

app = FastAPI()

# Allow frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Setup OpenAI API key
os.environ["OPENAI_API_KEY"] = ""

# Chat model and memory
chat = ChatOpenAI(temperature=0.7)
memory = ConversationBufferMemory()
conversation = ConversationChain(llm=chat, memory=memory)

# Input model
class UserMessage(BaseModel):
    message: str

@app.post("/chat")
async def chat_endpoint(user_input: UserMessage):
    response = conversation.run(user_input.message)
    return {"reply": response}
