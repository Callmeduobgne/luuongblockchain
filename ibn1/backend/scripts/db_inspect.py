#!/usr/bin/env python3
"""
Database Inspector

Connects to MongoDB using MONGODB_URI and prints:
- Connection info and target database
- Collections list
- Document counts per collection
- Indexes per collection
- Up to N sample documents per collection (fields trimmed)

Usage:
  python3 scripts/db_inspect.py                # uses env MONGODB_URI and DB_NAME (default ibn)
  DB_NAME=mydb MONGODB_URI=... python3 scripts/db_inspect.py

Works inside Docker container as well.
"""

import json
import os
import sys
from datetime import datetime
from typing import Any, Dict

from pymongo import MongoClient
from pymongo.errors import PyMongoError


def to_serializable(obj: Any) -> Any:
    try:
        json.dumps(obj)
        return obj
    except TypeError:
        if hasattr(obj, "__str__"):
            return str(obj)
        return repr(obj)


def print_header(title: str) -> None:
    print("\n" + "==" * 32)
    print(f"{title}")
    print("==" * 32)


def safe_env(name: str, default: str = "") -> str:
    val = os.getenv(name, default)
    return val.strip() if isinstance(val, str) else default


def main() -> int:
    mongo_uri = safe_env(
        "MONGODB_URI",
        "mongodb+srv://callmeduongne:Callmenam1@luong.efq8mjx.mongodb.net/ibn",
    )
    db_name = safe_env("DB_NAME", "ibn")
    sample_limit = int(safe_env("SAMPLE_LIMIT", "5") or 5)

    print_header("MongoDB Inspector")
    print(f"Time: {datetime.utcnow().isoformat()}Z")
    print(f"Target DB: {db_name}")
    print(f"URI host: {mongo_uri.split('@')[-1].split('/')[0]}")

    try:
        client = MongoClient(mongo_uri, serverSelectionTimeoutMS=8000)
        # Trigger initial connection
        client.admin.command("ping")
    except PyMongoError as e:
        print(f"❌ Connection failed: {e}")
        return 1

    try:
        db = client.get_database(db_name)
        collections = sorted(db.list_collection_names())

        if not collections:
            print("No collections found.")
            return 0

        print_header("Collections")
        for name in collections:
            print(f"- {name}")

        print_header("Counts")
        for name in collections:
            try:
                count = db[name].count_documents({})
                print(f"{name}: {count}")
            except PyMongoError as e:
                print(f"{name}: count error: {e}")

        print_header("Indexes")
        for name in collections:
            try:
                idx = list(db[name].list_indexes())
                print(f"{name}:")
                for i in idx:
                    # Convert ObjectId/keys to serializable
                    doc: Dict[str, Any] = {k: to_serializable(v) for k, v in dict(i).items()}
                    print("  -", json.dumps(doc, ensure_ascii=False))
            except PyMongoError as e:
                print(f"{name}: index error: {e}")

        print_header(f"Samples (limit {sample_limit})")
        for name in collections:
            print(f"{name}:")
            try:
                cursor = db[name].find({}, limit=sample_limit)
                empty = True
                for doc in cursor:
                    empty = False
                    serializable = {k: to_serializable(v) for k, v in doc.items()}
                    print("  ", json.dumps(serializable, ensure_ascii=False))
                if empty:
                    print("   (no documents)")
            except PyMongoError as e:
                print(f"   sample error: {e}")

        print("\n✅ Inspection completed.")
        return 0

    finally:
        try:
            client.close()
        except Exception:
            pass


if __name__ == "__main__":
    sys.exit(main())


