# SORTIFY – Number Sorting Visualizer

A first-year engineering **C programming mini-project** with a clean React + TypeScript interface and a genuine **C (GCC)** sorting backend.

## Project Structure

```
sortify/
├── backend/
│   ├── sort.h          # Data structures & function declarations
│   ├── sort.c          # bubbleSort(), selectionSort(), insertionSort()
│   └── server.c        # Lightweight C HTTP server (POST /api/sort, GET /api/health)
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.ts
    └── src/
        ├── App.tsx
        ├── types.ts
        ├── index.css
        └── components/
            ├── Navbar.tsx
            ├── HomeSection.tsx
            ├── VisualizerSection.tsx
            └── AboutSection.tsx
```

## How to Run

### 1. Compile and Start the C Backend (Terminal 1)

On Windows (MinGW GCC):

```powershell
cd sortify
gcc -Wall -Wextra -O2 backend\server.c backend\sort.c -o backend\sortify_server.exe -lws2_32
.\backend\sortify_server.exe
```

The C server runs at `http://localhost:8080`.

### 2. Start the Frontend (Terminal 2)

```powershell
cd sortify\frontend
npm.cmd install
npm.cmd run dev
```

Open the URL printed by Vite (usually `http://localhost:5173`).
