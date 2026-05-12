import argparse
import json
import sys
from datetime import datetime
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app import create_app
from app.services.customer_import_service import import_customers_from_csv


def main():
    parser = argparse.ArgumentParser(description="CSV'den müşteri içe aktar")
    parser.add_argument(
        "--file",
        default=str(BACKEND_ROOT / "instance/imports/customers.csv"),
        help="CSV dosya yolu",
    )
    parser.add_argument(
        "--update-existing",
        action="store_true",
        help="Aynı email varsa müşteri kaydını güncelle",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Veritabanına yazmadan simülasyon çalıştır",
    )
    args = parser.parse_args()

    app = create_app()
    with app.app_context():
        summary = import_customers_from_csv(
            file_path=args.file,
            update_existing=args.update_existing,
            dry_run=args.dry_run,
        )

    print("\nImport Özeti")
    print("-" * 40)
    print(json.dumps(summary, ensure_ascii=False, indent=2))

    logs_dir = BACKEND_ROOT / "instance/imports/logs"
    logs_dir.mkdir(parents=True, exist_ok=True)
    ts = datetime.now().strftime("%Y%m%d_%H%M%S")
    log_file = logs_dir / f"customer_import_{ts}.json"
    log_file.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nLog kaydedildi: {log_file}")


if __name__ == "__main__":
    main()
