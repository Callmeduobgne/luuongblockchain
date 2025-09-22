"""
Custom exception classes for IBN Blockchain Network
"""

class IBNException(Exception):
    """Base exception class for IBN application"""
    def __init__(self, message, error_code=None, details=None):
        super().__init__(message)
        self.message = message
        self.error_code = error_code
        self.details = details
        self.timestamp = __import__('datetime').datetime.utcnow()

class AuthenticationError(IBNException):
    """Authentication related errors"""
    def __init__(self, message="Authentication failed", error_code="AUTH_ERROR", details=None):
        super().__init__(message, error_code, details)

class InvalidCredentialsError(AuthenticationError):
    """Invalid login credentials"""
    def __init__(self, message="Invalid credentials", details=None):
        super().__init__(message, "INVALID_CREDENTIALS", details)

class AccountLockedError(AuthenticationError):
    """Account is locked due to failed attempts"""
    def __init__(self, message="Account is temporarily locked", details=None):
        super().__init__(message, "ACCOUNT_LOCKED", details)

class InactiveAccountError(AuthenticationError):
    """Account is not active"""
    def __init__(self, message="Account is not active", details=None):
        super().__init__(message, "INACTIVE_ACCOUNT", details)

class FabricNetworkError(IBNException):
    """Fabric network related errors"""
    def __init__(self, message="Fabric network error", error_code="FABRIC_ERROR", details=None):
        super().__init__(message, error_code, details)

class NetworkStatusError(FabricNetworkError):
    """Network status check failed"""
    def __init__(self, message="Failed to get network status", details=None):
        super().__init__(message, "NETWORK_STATUS_ERROR", details)

class ChaincodeDeploymentError(FabricNetworkError):
    """Chaincode deployment failed"""
    def __init__(self, message="Chaincode deployment failed", details=None):
        super().__init__(message, "CHAINCODE_DEPLOYMENT_ERROR", details)

class ValidationError(IBNException):
    """Data validation errors"""
    def __init__(self, message="Validation error", error_code="VALIDATION_ERROR", details=None):
        super().__init__(message, error_code, details)

class DatabaseError(IBNException):
    """Database operation errors"""
    def __init__(self, message="Database error", error_code="DATABASE_ERROR", details=None):
        super().__init__(message, error_code, details)
