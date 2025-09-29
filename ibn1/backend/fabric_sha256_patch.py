#!/usr/bin/env python3
"""
Workaround patch for fabric-sdk-py _sha256 module issue
This creates a mock _sha256 module that fabric-sdk-py can use
"""

import hashlib
import sys

class SHA256Hash:
    """Mock SHA256 class that mimics the _sha256 module interface"""
    
    def __init__(self, data=b''):
        self.data = data
        self.hash_obj = hashlib.sha256()
        if data:
            self.hash_obj.update(data)
    
    def update(self, data):
        self.hash_obj.update(data)
    
    def digest(self):
        return self.hash_obj.digest()
    
    def hexdigest(self):
        return self.hash_obj.hexdigest()

def sha256(data=b''):
    """Mock sha256 function"""
    return SHA256Hash(data)

# Create the _sha256 module
class MockSHA256Module:
    """Mock _sha256 module for fabric-sdk-py compatibility"""
    
    def __init__(self):
        self.sha256 = sha256
    
    def __getattr__(self, name):
        if name == 'sha256':
            return sha256
        raise AttributeError(f"module '_sha256' has no attribute '{name}'")

# Inject the mock module into sys.modules before fabric-sdk-py tries to import it
if '_sha256' not in sys.modules:
    sys.modules['_sha256'] = MockSHA256Module()

print("✅ _sha256 module patch installed successfully")
