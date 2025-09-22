#!/usr/bin/env python3
"""
Script để kiểm tra nội dung database MongoDB Atlas của dự án IBN
"""

import pymongo
from pymongo import MongoClient
from datetime import datetime
import json
from bson import ObjectId

# MongoDB Atlas connection string từ docker-compose.yml
MONGODB_URI = "mongodb+srv://callmeduongne:Callmenam1@luong.efq8mjx.mongodb.net/ibn"

class JSONEncoder(json.JSONEncoder):
    """Custom JSON encoder để handle ObjectId và datetime"""
    def default(self, obj):
        if isinstance(obj, ObjectId):
            return str(obj)
        if isinstance(obj, datetime):
            return obj.isoformat()
        return super().default(obj)

def check_database():
    """Kiểm tra nội dung database"""
    try:
        print("🔗 Đang kết nối đến MongoDB Atlas...")
        client = MongoClient(MONGODB_URI)
        
        # Test connection
        client.admin.command('ping')
        print("✅ Kết nối thành công!")
        
        # Lấy database
        db = client.ibn
        
        # Liệt kê tất cả collections
        collections = db.list_collection_names()
        print(f"\n📊 Database 'ibn' có {len(collections)} collections:")
        
        for collection_name in collections:
            print(f"  - {collection_name}")
        
        print("\n" + "="*60)
        
        # Kiểm tra từng collection
        for collection_name in collections:
            collection = db[collection_name]
            count = collection.count_documents({})
            
            print(f"\n📁 Collection: {collection_name}")
            print(f"   Số lượng documents: {count}")
            
            if count > 0:
                # Lấy 3 documents đầu tiên làm mẫu
                sample_docs = list(collection.find().limit(3))
                print(f"   Mẫu documents (tối đa 3):")
                
                for i, doc in enumerate(sample_docs, 1):
                    print(f"   Document {i}:")
                    # Pretty print document
                    doc_str = json.dumps(doc, indent=4, cls=JSONEncoder, ensure_ascii=False)
                    # Indent each line
                    indented_doc = '\n'.join('     ' + line for line in doc_str.split('\n'))
                    print(indented_doc)
                    print()
            else:
                print("   (Collection trống)")
            
            print("-" * 40)
        
        # Thống kê tổng quan
        print(f"\n📈 TỔNG QUAN DATABASE:")
        print(f"   Database name: ibn")
        print(f"   Tổng số collections: {len(collections)}")
        
        total_docs = 0
        for collection_name in collections:
            count = db[collection_name].count_documents({})
            total_docs += count
            print(f"   - {collection_name}: {count} documents")
        
        print(f"   Tổng số documents: {total_docs}")
        
        client.close()
        
    except Exception as e:
        print(f"❌ Lỗi khi kết nối database: {e}")
        return False
    
    return True

if __name__ == "__main__":
    print("🔍 KIỂM TRA DATABASE IBN")
    print("=" * 60)
    check_database()