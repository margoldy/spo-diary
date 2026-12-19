import argparse
import logging
import os
import shutil
import subprocess
import threading
from pathlib import Path

import uvicorn
from dotenv import dotenv_values

ROOT = Path(__file__).resolve().parent
logger = logging.getLogger(__name__)


def start_frontend(port):
    client = ROOT.parent / "client"
    vite = client / "node_modules/vite/bin/vite.js"
    node = shutil.which("node")
    if node is None:
        raise SystemExit("Node.js не найден в PATH.")
    if not vite.is_file():
        raise SystemExit("Для установки зависимостей фронтенда выполните npm ci в папке client.")
    env = {**os.environ, "API_PROXY_TARGET": f"http://127.0.0.1:{port}"}
    return subprocess.Popen([node, str(vite), "--host", "127.0.0.1", "--strictPort"], cwd=client, env=env)


def serve(port, frontend=None):
    from app.worker import main as worker

    server = uvicorn.Server(uvicorn.Config("app.main:app", host="127.0.0.1", port=port))
    stopped = threading.Event()
    errors = []

    def run_worker():
        try:
            worker(stopped)
        except BaseException as error:
            if not stopped.is_set():
                errors.append("Обработчик отзывов завершился с ошибкой.")
                logger.error("Обработчик остановлен (%s)", type(error).__name__)
                server.should_exit = True

    def watch_frontend():
        while not stopped.wait(0.25):
            if frontend.poll() is not None:
                errors.append("Фронтенд завершился.")
                server.should_exit = True
                return

    thread = threading.Thread(target=run_worker, name="review-worker", daemon=True)
    thread.start()
    if frontend is not None:
        threading.Thread(target=watch_frontend, name="vite-watch", daemon=True).start()
    try:
        server.run()
    finally:
        stopped.set()
        thread.join(timeout=5)
    if errors:
        raise SystemExit(errors[0])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--fullstack", action="store_true")
    args = parser.parse_args()

    env = ROOT / "app/.env"
    if not env.is_file():
        raise SystemExit("Файл app/.env отсутствует.")
    values = dotenv_values(env)
    try:
        port = int(os.environ.get("API_PORT") or values.get("API_PORT") or 8000)
        if not 1 <= port <= 65535:
            raise ValueError
    except ValueError:
        raise SystemExit("API_PORT должен быть числом от 1 до 65535.") from None
    from data.load import main as load

    load()
    print(f"API: http://127.0.0.1:{port}/api/v1", flush=True)
    if not args.fullstack:
        serve(port)
        return
    with start_frontend(port) as frontend:
        try:
            serve(port, frontend)
        finally:
            if frontend.poll() is None:
                frontend.terminate()


if __name__ == "__main__":
    main()
