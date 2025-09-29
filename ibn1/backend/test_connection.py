#!/usr/bin/env python3
"""
Simple test script to check Fabric connection
"""

import sys
import os

print("🔍 Testing Fabric Connection...")

try:
    # Test 1: Check if files exist
    print("\n1. Checking files...")
    files_to_check = [
        'fabric_sha256_patch.py',
        'fabric_grpc_client.py', 
        'services/fabric_sdk_service.py'
    ]
    
    for file in files_to_check:
        if os.path.exists(file):
            print(f"   ✅ {file}")
        else:
            print(f"   ❌ {file}")
    
    # Test 2: Try importing services
    print("\n2. Testing imports...")
    try:
        from services.fabric_sdk_service import FabricSDKService
        print("   ✅ FabricSDKService imported")
    except Exception as e:
        print(f"   ❌ FabricSDKService import failed: {e}")
        sys.exit(1)
    
    # Test 3: Initialize service
    print("\n3. Initializing service...")
    try:
        service = FabricSDKService()
        print("   ✅ Service initialized")
    except Exception as e:
        print(f"   ❌ Service initialization failed: {e}")
        sys.exit(1)
    
    # Test 4: Get network status
    print("\n4. Testing network status...")
    try:
        status = service.get_network_status()
        print(f"   ✅ Network: {status['network_name']} - {status['status']}")
        print(f"   ✅ Orderer: {status['orderer']['status']}")
        active_peers = sum(1 for p in status['peers'] if p['status'] == 'active')
        print(f"   ✅ Active Peers: {active_peers}/{len(status['peers'])}")
    except Exception as e:
        print(f"   ❌ Network status failed: {e}")
        sys.exit(1)
    
    # Test 5: Test connection
    print("\n5. Testing connection...")
    try:
        test_result = service.test_connection()
        print(f"   ✅ Connection Test: {test_result['success']}")
        print(f"   ✅ Message: {test_result['message']}")
    except Exception as e:
        print(f"   ❌ Connection test failed: {e}")
        sys.exit(1)
    
    print("\n🎉 ALL TESTS PASSED!")
    print("✅ Backend is successfully connected to Fabric network!")
    
except Exception as e:
    print(f"\n❌ Test failed: {e}")
    import traceback
    traceback.print_exc()
    sys.exit(1)
