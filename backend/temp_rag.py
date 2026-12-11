from rag import process_video

url = "https://www.youtube.com/watch?v=f2EqECiTBL8"

video_id, chain = process_video(url)

while True:

    question = input("Ask a question: ")

    if question.lower() == "exit":
        break

    answer = chain.invoke(question)

    print("\nAnswer:", answer)