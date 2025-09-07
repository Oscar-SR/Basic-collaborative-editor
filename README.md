# Collaborative editor

This project consists of a collaborative editor similar to Google Docs, but with basic functionality. It was implemented using FastAPI and WebSockets to handle communication between the client and the server. It uses the approach of operational transformation, a technique to ensure consistency in shared data.

---

## Usage

### Server
1. Go to the `server` folder
2. Install dependencies: `pip install -r requirements.txt`
3. Run the server: `uvicorn server:app`

### Client
1. Open `client/index.html` in your web browser
2. Ensure the server is running and accessible from your computer
3. Enter the server computer's IP in the input box
4. Write some text

---

## Gallery

![Screenshot 1](Screenshots/screenshot1.png)
![Screenshot 2](Screenshots/screenshot2.png)
