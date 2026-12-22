#!/usr/bin/env python3
"""
JJJ Eğitim Platformu (v4.0) — Otomatik Yedekleme Betiği (backup_on_push.py)
© 2026 Assem Alatrassh. Tüm hakları saklıdır.
"""
import datetime
import os
import zipfile

EXCLUDE_DIRS = {".git", "backups", "node_modules", "__pycache__"}


def create_backup(root_dir="."):
    root_abs = os.path.abspath(root_dir)
    backups_dir = os.path.join(root_abs, "backups")
    os.makedirs(backups_dir, exist_ok=True)
    ts = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
    zip_path = os.path.join(backups_dir, f"jjj-v4-backup-{ts}.zip")

    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for dirpath, dirnames, filenames in os.walk(root_abs):
            dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS]
            for fn in filenames:
                full = os.path.join(dirpath, fn)
                rel = os.path.relpath(full, root_abs)
                zf.write(full, rel)

    print(f"[JJJ Backup] Yedek oluşturuldu: {zip_path}")
    return zip_path


if __name__ == "__main__":
    create_backup()
