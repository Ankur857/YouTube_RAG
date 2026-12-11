from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from rag import process_video

app = FastAPI(title="YouTube RAG API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

video_chains = {}


class VideoRequest(BaseModel):
    url: str


class ChatRequest(BaseModel):
    video_id: str
    question: str


@app.get("/")
def home():
    return {"message": "YouTube RAG API is running"}


@app.post("/process")
def process(request: VideoRequest):

    try:
        video_id, chain = process_video(request.url)

        video_chains[video_id] = chain

        return {
            "video_id": video_id,
            "message": "Video processed successfully"
        }

    except ValueError as e:
        raise HTTPException(
            status_code=400,
            detail=str(e)
        )

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Unable to process video"
        )


@app.post("/chat")
def chat(request: ChatRequest):

    if request.video_id not in video_chains:
        raise HTTPException(
            status_code=404,
            detail="Process the video first"
        )

    chain = video_chains[request.video_id]

    try:
        answer = chain.invoke(request.question)

        return {"answer": answer}

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Unable to generate answer"
        )