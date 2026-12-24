"""Launcher for KRONOS SOUND — Signature Montage Music & Caption Generator."""
import uvicorn


if __name__ == "__main__":
    print("=" * 64)
    print("  KRONOS SOUND — Signature Montage Music & Caption Studio")
    print("  Open in browser: http://127.0.0.1:8000")
    print("=" * 64)
    uvicorn.run("backend.main:app", host="127.0.0.1", port=8000, reload=False, log_level="info")
