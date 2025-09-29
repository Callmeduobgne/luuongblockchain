#!/usr/bin/env python3
"""
Script để kiểm tra và chẩn đoán vấn đề kết nối Fabric
"""

import os
import sys
import json
import socket
from pathlib import Path

def check_fabric_sdk():
    """Kiểm tra Fabric SDK"""
    print("🔍 Kiểm tra Fabric SDK...")
    try:
        from hfc.fabric import Client
        print("✅ Fabric SDK đã được cài đặt")
        return True
    except ImportError as e:
        print(f"❌ Fabric SDK chưa được cài đặt: {e}")
        print("💡 Cài đặt bằng: pip install fabric-sdk-py")
        return False

def check_network_connectivity():
    """Kiểm tra kết nối mạng đến Fabric nodes"""
    print("\n🔍 Kiểm tra kết nối mạng...")
    
    endpoints = [
        ("localhost", 7050, "Orderer"),
        ("localhost", 7051, "Peer0.Ibn"),
        ("localhost", 8051, "Peer0.Partner1"),
        ("localhost", 9051, "Peer0.Partner2")
    ]
    
    all_connected = True
    for host, port, name in endpoints:
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(3)
            result = sock.connect_ex((host, port))
            sock.close()
            
            if result == 0:
                print(f"✅ {name} ({host}:{port}) - Kết nối thành công")
            else:
                print(f"❌ {name} ({host}:{port}) - Không thể kết nối")
                all_connected = False
        except Exception as e:
            print(f"❌ {name} ({host}:{port}) - Lỗi: {e}")
            all_connected = False
    
    return all_connected

def check_crypto_materials():
    """Kiểm tra crypto materials"""
    print("\n🔍 Kiểm tra crypto materials...")
    
    # Đường dẫn trong container
    crypto_paths = [
        "/app/fabric-network/crypto-config-cryptogen",
        "../fabric-ibn-network/deployment-package/crypto-config-cryptogen",
        "./fabric-ibn-network/deployment-package/crypto-config-cryptogen"
    ]
    
    for crypto_path in crypto_paths:
        if os.path.exists(crypto_path):
            print(f"✅ Tìm thấy crypto materials tại: {crypto_path}")
            
            # Kiểm tra admin cert
            admin_cert_path = f"{crypto_path}/peerOrganizations/ibn.ictu.edu.vn/users/Admin@ibn.ictu.edu.vn/msp/signcerts"
            admin_key_path = f"{crypto_path}/peerOrganizations/ibn.ictu.edu.vn/users/Admin@ibn.ictu.edu.vn/msp/keystore"
            
            if os.path.exists(admin_cert_path):
                print(f"✅ Admin certificate path exists: {admin_cert_path}")
            else:
                print(f"❌ Admin certificate path missing: {admin_cert_path}")
                
            if os.path.exists(admin_key_path):
                print(f"✅ Admin keystore path exists: {admin_key_path}")
            else:
                print(f"❌ Admin keystore path missing: {admin_key_path}")
                
            return True
    
    print("❌ Không tìm thấy crypto materials")
    return False

def check_connection_profile():
    """Kiểm tra connection profile"""
    print("\n🔍 Kiểm tra connection profile...")
    
    profile_paths = [
        "/app/fabric-network/connection-localhost.json",
        "../fabric-ibn-network/deployment-package/connection-localhost.json",
        "./fabric-ibn-network/deployment-package/connection-localhost.json"
    ]
    
    for profile_path in profile_paths:
        if os.path.exists(profile_path):
            print(f"✅ Tìm thấy connection profile tại: {profile_path}")
            try:
                with open(profile_path, 'r') as f:
                    profile = json.load(f)
                print(f"✅ Connection profile hợp lệ")
                print(f"   - Network: {profile.get('name', 'Unknown')}")
                print(f"   - Organizations: {len(profile.get('organizations', {}))}")
                print(f"   - Peers: {len(profile.get('peers', {}))}")
                print(f"   - Orderers: {len(profile.get('orderers', {}))}")
                return True
            except Exception as e:
                print(f"❌ Lỗi đọc connection profile: {e}")
                return False
    
    print("❌ Không tìm thấy connection profile")
    return False

def test_fabric_client():
    """Test khởi tạo Fabric client"""
    print("\n🔍 Test khởi tạo Fabric client...")
    
    try:
        from hfc.fabric import Client
        
        # Tìm connection profile
        profile_paths = [
            "/app/fabric-network/connection-localhost.json",
            "../fabric-ibn-network/deployment-package/connection-localhost.json",
            "./fabric-ibn-network/deployment-package/connection-localhost.json"
        ]
        
        profile_path = None
        for path in profile_paths:
            if os.path.exists(path):
                profile_path = path
                break
        
        if not profile_path:
            print("❌ Không tìm thấy connection profile")
            return False
        
        print(f"📄 Sử dụng profile: {profile_path}")
        client = Client(net_profile=profile_path)
        print("✅ Fabric client khởi tạo thành công")
        
        # Test get user
        try:
            admin_user = client.get_user('IbnMSP', 'Admin')
            if admin_user:
                print("✅ Admin user loaded thành công")
            else:
                print("❌ Admin user không tồn tại")
        except Exception as e:
            print(f"⚠️ Không thể load admin user: {e}")
        
        return True
        
    except Exception as e:
        print(f"❌ Lỗi khởi tạo Fabric client: {e}")
        return False

def main():
    print("🚀 IBN Fabric Connection Diagnostic Tool")
    print("=" * 50)
    
    # Kiểm tra các thành phần
    sdk_ok = check_fabric_sdk()
    network_ok = check_network_connectivity()
    crypto_ok = check_crypto_materials()
    profile_ok = check_connection_profile()
    
    if sdk_ok:
        client_ok = test_fabric_client()
    else:
        client_ok = False
    
    # Tổng kết
    print("\n" + "=" * 50)
    print("📊 KẾT QUẢ CHẨN ĐOÁN:")
    print(f"   Fabric SDK: {'✅' if sdk_ok else '❌'}")
    print(f"   Network Connectivity: {'✅' if network_ok else '❌'}")
    print(f"   Crypto Materials: {'✅' if crypto_ok else '❌'}")
    print(f"   Connection Profile: {'✅' if profile_ok else '❌'}")
    print(f"   Fabric Client: {'✅' if client_ok else '❌'}")
    
    if all([sdk_ok, network_ok, crypto_ok, profile_ok, client_ok]):
        print("\n🎉 TẤT CẢ KIỂM TRA THÀNH CÔNG!")
        print("Backend có thể kết nối đến Fabric network.")
    else:
        print("\n⚠️ CÓ VẤN ĐỀ CẦN KHẮC PHỤC:")
        
        if not sdk_ok:
            print("   1. Cài đặt Fabric SDK: pip install fabric-sdk-py")
        
        if not network_ok:
            print("   2. Kiểm tra Fabric network đang chạy: ./ibn-network.sh status")
        
        if not crypto_ok:
            print("   3. Tạo lại crypto materials: ./ibn-network.sh crypto")
        
        if not profile_ok:
            print("   4. Kiểm tra connection profile có tồn tại và hợp lệ")
        
        if not client_ok:
            print("   5. Kiểm tra cấu hình đường dẫn trong backend")

if __name__ == "__main__":
    main()