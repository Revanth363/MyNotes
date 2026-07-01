<p align="center">
  <img src="screenshots/logo.png" width="128" alt="MyNotes Logo">
</p>

<h1 align="center">MyNotes</h1>

<p align="center">
A lightweight, offline, keyboard-first notes app for Windows.
</p>

<p align="center">

![Platform](https://img.shields.io/badge/Platform-Windows-blue)
![Electron](https://img.shields.io/badge/Electron-Desktop-47848F)
![React](https://img.shields.io/badge/React-Frontend-61DAFB)
![SQLite](https://img.shields.io/badge/SQLite-Database-003B57)
![License](https://img.shields.io/badge/License-MIT-green)

</p>

---

<p align="center">
  <img src="screenshots/main.png" alt="MyNotes Main Workspace" width="880">
</p>

---

<p align="center">
<b>No login. No internet. No subscriptions. No clutter.</b>
</p>

<p align="center">
⚠️ <b>Currently supports Windows only.</b>
</p>

---

## Table of Contents

- [Download](#download)
- [Requirements](#requirements)
- [Motivation](#motivation)
- [Why MyNotes?](#why-mynotes)
- [Features](#features)
- [Screenshots](#screenshots)
- [Keyboard Shortcuts](#keyboard-shortcuts)
- [Architecture](#architecture)
- [Storage](#storage)
- [Project Structure](#project-structure)
- [Development](#development)
- [Build](#build)
- [First Launch](#first-launch)
- [Tech Stack](#tech-stack)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## Download

Download the latest Windows installer from the **Releases** page.

```
MyNotes Setup x.x.x.exe
```

No additional software is required to run the application.

---

## Requirements

- Windows 10 or Windows 11
- No internet connection required
- No additional software required

---

## Motivation

I built MyNotes because I wanted a lightweight desktop notes application that stayed organized without the complexity of larger note-taking tools. I wanted something that opened instantly, worked completely offline, and let me focus on writing instead of managing notes.
---

## Why MyNotes?

Most note apps are either too simple (Notepad) or too complex (Notion, Obsidian).  
MyNotes sits in between — providing a fast, distraction-free, and completely offline note-taking experience.

Everything is stored locally in a single SQLite database on your machine.  
The application is local-first — your notes are always available, even without an internet connection.  
Your notes never leave your computer.

## Highlights

- ⚡ SQLite-powered instant full-text search (FTS5)
- 💾 Automatic background saving
- 🔒 Hidden workspace protected by a PIN
- 📁 Local-first storage (no cloud required)
- ⌨️ Keyboard-first workflow
- 🖥️ Native Windows desktop application

---

## Features

**Normal Workspace**
- Notes sorted by most recently modified
- First line of the note becomes its title automatically
- Autosaves 750ms after you stop typing — no save button
- Live full-text search across all titles and content
- Favourite notes with Ctrl+Shift+F
- Restores cursor position and scroll when you reopen a note
- Minimizes to the system tray instead of closing

**Hidden Workspace**
- Hidden from the normal interface — accessible only with `Ctrl+Shift+H` and a valid PIN
- Deleted hidden notes go to Hidden Trash, purged after 30 days
- Full create, edit, search, and favourite support

**Search**
- Live results as you type
- Searches both note titles and full content
- Scoped to the current workspace — hidden notes never appear in normal search

---

## Screenshots

### Main Workspace
![Main Workspace](screenshots/main.png)

### Hidden Workspace
![Hidden Workspace](screenshots/hidden.png)

### Search
![Search](screenshots/search.png)

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| Ctrl+N | New note |
| Ctrl+R | Focus note list |
| Ctrl+Shift+F | Toggle favourite |
| Ctrl+Shift+S | Focus search |
| Ctrl+Shift+H | Lock / unlock hidden workspace |
| Ctrl+Shift+T | Open hidden trash (inside hidden workspace only) |
| Esc | Exit hidden workspace |

---

## Architecture

```
┌──────────────────────────┐
│ React UI                 │
│ (Renderer Process)       │
└─────────────┬────────────┘
              │ IPC (contextBridge)
              ▼
┌──────────────────────────┐
│ Electron Main Process    │
│ (Node.js)                │
│                          │
│  storage.js  search.js   │
│  settings.js hidden.js   │
└─────────────┬────────────┘
              │ better-sqlite3
              ▼
┌──────────────────────────┐
│ SQLite Database          │
│ FTS5 · Transactions      │
│ Schema Migrations        │
└──────────────────────────┘
```

The renderer never touches the database directly.  
All data access goes through IPC into the main process, which owns SQLite exclusively.  
This keeps the security boundary clean and makes the storage layer straightforward to extend in the future.

---

## Storage

```
%APPDATA%\MyNotes\
  mynotes.db     — SQLite database (notes, settings, PIN hash)
  Images\        — pasted images stored as files
```

- The PIN is stored as a bcrypt hash, never in plaintext
- No encryption in v1 — planned via SQLCipher in a future release

---

## Project Structure

```
MyNotes/
├── main/                   ← Electron main process
│   ├── main.js              — window, tray, app lifecycle
│   ├── preload.js            — IPC bridge to renderer
│   ├── db.js                 — SQLite schema and migrations
│   ├── storage.js             — notes, images, trash
│   ├── search.js              — FTS5 full-text search
│   ├── settings.js             — PIN, window state
│   ├── hidden.js               — hidden workspace PIN gate
│   └── ipcHandlers.js           — IPC channel registry
│
└── renderer/               ← React UI
    └── src/
        ├── components/      — NoteList, Editor, SearchBar,
        │                      HiddenPinModal, HiddenTrash, Settings
        ├── hooks/           — useKeyboardShortcuts, useAutosave
        ├── styles/          — theme.css (dark mode, Flux tokens)
        └── App.jsx
```

---

## Development

**Requirements**
- Node.js 18+
- Python 3.x
- Visual Studio Build Tools with the **Desktop development with C++** workload

```bash
git clone https://github.com/yourname/mynotes.git
cd mynotes
npm install
npm run dev
```

`npm run dev` starts the Vite dev server and launches Electron pointed at it.  
Changes to renderer files reflect instantly without restarting.

---

## Build

```bash
npm run build
```

Outputs a Windows installer to `build/MyNotes Setup x.x.x.exe`.

---

## First Launch

The app opens straight to an empty note list — no setup, no account.

To enable the hidden workspace, open Settings and set a 4-digit PIN.  
If you forget your PIN, change it in Settings while the app is open.  
There is no recovery mechanism by design.

---

## Tech Stack

| | |
|---|---|
| Shell | Electron |
| UI | React + Vite |
| Database | SQLite (better-sqlite3) |
| Search | SQLite FTS5 |
| PIN hashing | bcryptjs |
| Packaging | electron-builder |

---

## Roadmap

- Encryption via SQLCipher
- Export and import
- Backup and restore
- Cloud sync *(long-term)*

---

## Contributing

Issues and feature suggestions are welcome.  
Feel free to open an issue if you encounter a bug or have an idea for improving MyNotes.

---

## License

MIT