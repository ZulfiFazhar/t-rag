# 🦖 Terminal RAG System (T-RAG)

```text
                                              ██████████████
                                             ███  ███████████
  ████████╗   ██████╗  █████╗  ██████╗       ██████████
  ╚══██╔══╝   ██╔══██╗██╔══██╗██╔════╝       █████████████
     ██║█████╗██████╔╝███████║██║  ███╗█    ████████████
     ██║╚════╝██╔══██╗██╔══██║██║   ██║███ ██████████  █
     ██║      ██║  ██║██║  ██║╚██████╔╝ █████████████
     ╚═╝      ╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝    ████  ████
                                            █     █
                                            ██    ██
```

**Terminal RAG System (T-RAG)** is a Node.js/Bun-based Command Line Interface (CLI) application that allows you to interact with various AI models (Large Language Models) directly from the terminal. Equipped with **Local Retrieval-Augmented Generation (RAG)** features, this system can read your PDF files offline and use them as conversational context.

## ✨ Key Features

- **Multi-Provider Support**: Fully integrated with OpenAI, Google (Gemini), Anthropic, Mistral, and *Custom Providers* (like LM Studio or Ollama).
- **Flexible Model Management**: Add, edit, and delete custom *Chat Models* and *Embedding Models* as you like.
- **Local RAG Pipeline (PDF to Chat)**: Scan local PDF files, convert them into vectors, and ask the AI about the document's content.
- **Persistent RAG Memory**: Vector memory is stored locally (`.vector_cache.json`), so documents remain accessible even if the app is closed/restarted.
- **Custom Base URL Support**: Easily point to a *local host* (e.g., `http://localhost:1234/v1`) to run AI 100% locally and for free.
- **Interactive Interface**: Uses `@clack/prompts` for a beautiful navigation menu and smooth typewriter-style streaming effects.
- **Single Executable**: Can be compiled into a standalone executable file without requiring external dependencies.

## 🚀 Installation & Build

This project is recommended to run on **[Bun](https://bun.sh/)** for maximum performance.

1. **Clone the Repository**
	```
	git clone [https://github.com/ZulfiFazhar/t-rag.git](https://github.com/ZulfiFazhar/t-rag)
	cd t-rag
	```
2. **Install Dependencies**
	```
	bun i
	```
3. **Run in Development Mode**
	```
	bun dev
	```
4. **Build into a Single Executable (Optional)** You can package this app into a standalone `.exe` / binary file.
	```
	bun run build
	```
	*Run with `./t-rag` (Linux/Mac) or `t-rag.exe` (Windows).*

## 📖 Usage Guide

When the app runs, you will be greeted by a chat interface. Use the following commands to configure the system:

### System Commands

| Command | Description |
| --- | --- |
| `/help` | Displays a list of all available commands. |
| `/provider` | Change or add an AI provider (OpenAI, Gemini, Ollama, etc.). |
| `/models` | Select, add, or delete the Chat Model to use. |
| `/embeddings` | Select, add, or delete the Embedding Model for RAG. |
| `/baseurl` | Set the Base URL (suitable for pointing to local servers/LM Studio). |
| `/apikey` | Save the API Key for providers that require it (securely stored locally). |
| `/info` | Displays the current configuration status. |
| `/scan` | **(RAG)** Scans the `documents` folder and embeds the selected PDF file. |
| `exit` | Closes the application and stops the connection. |

### 📚 How to Use the RAG Feature (PDF Documents)

1. Ensure the `documents` folder exists next to the application file (it will be created automatically on the first run).
2. Move the `.pdf` file you want to read into the `documents` folder.
3. In the app, run the `/scan` command.
4. Select the PDF file using the keyboard arrow keys and press *Enter*.
5. The system will split the document and save it to vector memory.
6. Start chatting! Ask questions related to the document's content, and the AI will respond based on the PDF context.

## 📂 Project Structure

```
t-rag-system/
├── src/
│   ├── commands/      # System command logic (/models, /scan, etc.)
│   ├── core/          # Configuration manager, global state, & polyfill
│   ├── llm/           # Engine connecting LangChain & Vector Store
│   ├── ui/            # Terminal UI components (header, live-prompt)
│   └── index.ts       # Application entry point / Main loop
├── documents/         # Folder for storing PDF files
├── config.json        # (Auto-generated) Stores user state & preferences
└── package.json
```

## 🛠️ Technologies Used

- [LangChain.js](https://js.langchain.com/) - LLM & RAG Orchestration Framework.
- [Clack Prompts](https://www.npmjs.com/package/@clack/prompts) - Modern Terminal UI.
- [pdf2json](https://www.npmjs.com/package/pdf2json) - PDF text extractor without workers.
- [Bun](https://bun.sh/) - Super-fast runtime & bundler.
