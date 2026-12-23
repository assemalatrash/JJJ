import os
import sys
import zipfile
from datetime import datetime

PROJECT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BACKUP_ROOT = os.path.join(os.path.dirname(PROJECT_DIR), "jjj-platform-backups")
EXCLUDE_DIRS = {".git", "backups", "__pycache__", "node_modules"}
MAX_BACKUPS = 15

def create_backup():
    os.makedirs(BACKUP_ROOT, exist_ok=True)
    ts = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
    zip_name = f"jjj-platform_{ts}.zip"
    zip_path = os.path.join(BACKUP_ROOT, zip_name)

    file_count = 0
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for root, dirs, files in os.walk(PROJECT_DIR):
            dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]
            for fn in files:
                if fn.endswith(".zip"):
                    continue
                full_path = os.path.join(root, fn)
                rel_path = os.path.relpath(full_path, PROJECT_DIR)
                zf.write(full_path, arcname=os.path.join("jjj-platform", rel_path))
                file_count += 1

    # Rotate old backups if exceeding MAX_BACKUPS
    zips = sorted(
        [f for f in os.listdir(BACKUP_ROOT) if f.startswith("jjj-platform_") and f.endswith(".zip")]
    )
    while len(zips) > MAX_BACKUPS:
        oldest = zips.pop(0)
        try:
            os.remove(os.path.join(BACKUP_ROOT, oldest))
        except OSError:
            pass

    size_mb = os.path.getsize(zip_path) / (1024 * 1024)
    print(f"[JJJ Backup] Created: {zip_path} ({file_count} files, {size_mb:.2f} MB)")

if __name__ == "__main__":
    try:
        create_backup()
    except Exception as exc:
        print(f"[JJJ Backup] Warning: Backup failed: {exc}", file=sys.stderr)
        sys.exit(1)
