import atexit
import os
import shutil
import sys
import tempfile
from pathlib import Path

from fastapi.testclient import TestClient

_test_data = Path(tempfile.mkdtemp(prefix="attendance-sight-no-auth-test-"))
atexit.register(shutil.rmtree, _test_data, ignore_errors=True)
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.update(
    {
        "APP_ENV": "development",
        "LOCAL_DEMO_MODE": "true",
        "DATABASE_URL": f"sqlite+aiosqlite:///{(_test_data / 'attendance.db').as_posix()}",
        "SECRET_KEY": "test-secret-key-for-no-auth-tests-only",
        "FACE_IMAGES_DIR": str(_test_data / "face_images"),
        "MODEL_WEIGHTS_DIR": str(_test_data / "models"),
        "FAISS_INDEX_DIR": str(_test_data / "faiss"),
        "LOG_FILE": str(_test_data / "app.log"),
    }
)

from src.main import app


def test_portal_and_api_accessible_without_login():
    with TestClient(app) as client:
        index = client.get("/")
        assert index.status_code == 200
        assert "AuthScreen.js" not in index.text
        assert "AccountSettingsModal.js" not in index.text

        assert client.get("/api/v1/auth/login").status_code == 404
        assert client.post("/api/v1/auth/login", json={"username": "a", "password": "b"}).status_code == 404

        assert client.get("/api/v1/attendance/shift_policy").status_code == 200
        assert client.get("/api/v1/employees/").status_code == 200
        assert client.get("/api/v1/cameras/").status_code == 200
        assert client.get("/api/v1/stream/live_status").status_code == 200
        assert client.get("/api/v1/stream/camera_source").status_code == 200

        with client.websocket_connect("/api/v1/stream/ws") as ws:
            msg = ws.receive_json()
            assert "ai_status" in msg
