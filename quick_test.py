#!/usr/bin/env python3
"""
Quick test for JWT cookies
"""

import requests
import json

def quick_test():
    """Quick test"""
    print("🧪 Quick JWT Cookies Test")
    print("=" * 30)
    
    base_url = "http://localhost:5001"
    api_base = f"{base_url}/api/v1"
    
    session = requests.Session()
    
    # Test 1: Health check
    print("\n1️⃣ Health Check")
    try:
        response = session.get(f"{api_base}/health")
        print(f"   Status: {response.status_code}")
        if response.status_code == 200:
            print("   ✅ Backend is running")
        else:
            print("   ❌ Backend not accessible")
            return
    except Exception as e:
        print(f"   ❌ Error: {e}")
        return
    
    # Test 2: Login
    print("\n2️⃣ Login Test")
    login_data = {
        "email": "admin@ibn.com",
        "password": "admin123"
    }
    
    try:
        response = session.post(f"{api_base}/auth/login", json=login_data)
        print(f"   Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"   ✅ Login successful: {data.get('message', 'OK')}")
            
            # Check cookies
            cookies = session.cookies
            print(f"   🍪 Cookies: {len(cookies)} received")
            for cookie in cookies:
                print(f"      - {cookie.name}")
        else:
            print(f"   ❌ Login failed: {response.text}")
            return
            
    except Exception as e:
        print(f"   ❌ Login error: {e}")
        return
    
    # Test 3: JWT Debug
    print("\n3️⃣ JWT Debug")
    try:
        response = session.get(f"{api_base}/jwt-debug")
        print(f"   Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"   ✅ JWT Debug successful")
            print(f"   👤 User ID: {data.get('user_id')}")
        else:
            print(f"   ❌ JWT Debug failed: {response.text}")
            
    except Exception as e:
        print(f"   ❌ JWT Debug error: {e}")
    
    # Test 4: Get Current User
    print("\n4️⃣ Get Current User")
    try:
        response = session.get(f"{api_base}/auth/me")
        print(f"   Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"   ✅ Get Current User successful")
            print(f"   👤 User: {data.get('name')} ({data.get('email')})")
        else:
            print(f"   ❌ Get Current User failed: {response.text}")
            
    except Exception as e:
        print(f"   ❌ Get Current User error: {e}")
    
    print("\n" + "=" * 30)
    print("🏁 Quick Test Complete")

if __name__ == "__main__":
    quick_test()
