import axios from "axios";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// Process YouTube video
export const processVideo = async (url) => {
  const response = await API.post("/process", {
    url: url,
  });

  return response.data;
};

// Ask question
export const askQuestion = async (videoId, question) => {
  const response = await API.post("/chat", {
    video_id: videoId,
    question: question,
  });

  return response.data;
};