# My Tasks — Desktop Widget

A simple, modern floating task management widget for Windows (also works on macOS & Linux).

Dark glassmorphic UI · collapsible to icon · always-on-top · local storage · native notifications · system tray.

## Features

### Tasks
- Categories (Work, Personal, IT Support + custom)
- Right-click a category to delete it
- Due dates & flexible reminders
- Delete tasks from the list

### Notes
- Quick notes with title and body

### Vault (Password Manager)
- Master-password lock
- AES-GCM encrypted storage (PBKDF2 key derivation)
- Password generator + strength meter
- Search, copy username/password, edit entry

### Clipboard
- History of the last 10 copied texts
- Click to copy again

## Quick Start

```bash
npm install
npm start
```

## Build Windows .exe

**Easiest:** double-click `BUILD.bat` on Windows.

Or:

```bash
npm install
npm run dist:portable   # → dist/My Tasks-1.0.0-portable.exe
npm run dist:win        # installer + portable
```

## Project structure

```
├── package.json
├── BUILD.bat
├── BUILD-INSTRUCTIONS.txt
├── build/           # icons
└── src/
    ├── main.js      # Electron main process
    ├── preload.js
    └── index.html   # UI + app logic
```

## License

MIT
