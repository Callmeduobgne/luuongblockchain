"""
Password Validator for IBN Blockchain Network
Provides secure password validation and generation
"""

import re
import string
import secrets
from typing import Tuple, List

class PasswordValidator:
    """
    Validates password strength and generates secure passwords
    """
    
    def __init__(self, min_length=12):
        self.min_length = min_length
        
        # Common weak passwords to reject
        self.common_passwords = [
            'password', '123456', 'admin123', 'password123',
            'admin', 'root', 'user', 'test', 'guest',
            'qwerty', 'abc123', '111111', '000000',
            'login', 'welcome', 'monkey', 'dragon',
            'master', 'shadow', 'superman', 'michael',
            'football', 'baseball', 'trustno1', 'iloveyou'
        ]
    
    def validate_password(self, password: str) -> Tuple[bool, List[str]]:
        """
        Validate password strength according to security policy
        
        Args:
            password (str): Password to validate
            
        Returns:
            Tuple[bool, List[str]]: (is_valid, list_of_errors)
        """
        errors = []
        
        # Length check
        if len(password) < self.min_length:
            errors.append(f"Password must be at least {self.min_length} characters long")
        
        if len(password) > 128:
            errors.append("Password must not exceed 128 characters")
        
        # Character type checks
        if not re.search(r'[A-Z]', password):
            errors.append("Password must contain at least one uppercase letter (A-Z)")
        
        if not re.search(r'[a-z]', password):
            errors.append("Password must contain at least one lowercase letter (a-z)")
        
        if not re.search(r'\d', password):
            errors.append("Password must contain at least one number (0-9)")
        
        if not re.search(r'[!@#$%^&*(),.?":{}|<>]', password):
            errors.append("Password must contain at least one special character (!@#$%^&*(),.?\":{}|<>)")
        
        # Common password check
        if password.lower() in self.common_passwords:
            errors.append("Password is too common and easily guessable")
        
        # Sequential characters check
        if self._has_sequential_chars(password):
            errors.append("Password should not contain sequential characters (e.g., 123, abc)")
        
        # Repeated characters check
        if self._has_repeated_chars(password):
            errors.append("Password should not contain more than 2 consecutive identical characters")
        
        # Dictionary word check (basic)
        if self._contains_dictionary_word(password):
            errors.append("Password should not contain common dictionary words")
        
        return len(errors) == 0, errors
    
    def _has_sequential_chars(self, password: str) -> bool:
        """Check for sequential characters like 123, abc, etc."""
        for i in range(len(password) - 2):
            # Check for ascending sequence
            if (ord(password[i]) + 1 == ord(password[i+1]) and 
                ord(password[i+1]) + 1 == ord(password[i+2])):
                return True
            # Check for descending sequence
            if (ord(password[i]) - 1 == ord(password[i+1]) and 
                ord(password[i+1]) - 1 == ord(password[i+2])):
                return True
        return False
    
    def _has_repeated_chars(self, password: str) -> bool:
        """Check for more than 2 consecutive identical characters"""
        for i in range(len(password) - 2):
            if password[i] == password[i+1] == password[i+2]:
                return True
        return False
    
    def _contains_dictionary_word(self, password: str) -> bool:
        """Basic check for common dictionary words"""
        common_words = [
            'password', 'admin', 'user', 'login', 'welcome',
            'blockchain', 'fabric', 'network', 'system', 'secure'
        ]
        
        password_lower = password.lower()
        for word in common_words:
            if word in password_lower:
                return True
        return False
    
    def generate_secure_password(self, length=16) -> str:
        """
        Generate a cryptographically secure random password
        
        Args:
            length (int): Desired password length (minimum 12)
            
        Returns:
            str: Secure random password
        """
        if length < 12:
            length = 12
        
        # Define character sets
        lowercase = string.ascii_lowercase
        uppercase = string.ascii_uppercase
        digits = string.digits
        special = "!@#$%^&*(),.?\":{}|<>"
        
        # Ensure at least one character from each required set
        password = [
            secrets.choice(lowercase),
            secrets.choice(uppercase),
            secrets.choice(digits),
            secrets.choice(special)
        ]
        
        # Fill the rest randomly from all character sets
        all_chars = lowercase + uppercase + digits + special
        for _ in range(length - 4):
            password.append(secrets.choice(all_chars))
        
        # Shuffle the password to randomize character positions
        secrets.SystemRandom().shuffle(password)
        
        return ''.join(password)
    
    def check_password_strength(self, password: str) -> dict:
        """
        Check password strength and return detailed analysis
        
        Args:
            password (str): Password to analyze
            
        Returns:
            dict: Detailed strength analysis
        """
        analysis = {
            'length': len(password),
            'has_lowercase': bool(re.search(r'[a-z]', password)),
            'has_uppercase': bool(re.search(r'[A-Z]', password)),
            'has_digits': bool(re.search(r'\d', password)),
            'has_special': bool(re.search(r'[!@#$%^&*(),.?":{}|<>]', password)),
            'has_sequential': self._has_sequential_chars(password),
            'has_repeated': self._has_repeated_chars(password),
            'is_common': password.lower() in self.common_passwords,
            'contains_dictionary_word': self._contains_dictionary_word(password)
        }
        
        # Calculate strength score (0-100)
        score = 0
        
        # Length scoring
        if analysis['length'] >= 12:
            score += 20
        elif analysis['length'] >= 8:
            score += 10
        
        # Character type scoring
        if analysis['has_lowercase']:
            score += 15
        if analysis['has_uppercase']:
            score += 15
        if analysis['has_digits']:
            score += 15
        if analysis['has_special']:
            score += 15
        
        # Penalty for weaknesses
        if analysis['has_sequential']:
            score -= 10
        if analysis['has_repeated']:
            score -= 10
        if analysis['is_common']:
            score -= 30
        if analysis['contains_dictionary_word']:
            score -= 15
        
        # Bonus for length
        if analysis['length'] >= 16:
            score += 10
        if analysis['length'] >= 20:
            score += 10
        
        score = max(0, min(100, score))  # Clamp between 0-100
        
        # Determine strength level
        if score >= 80:
            strength = 'Very Strong'
        elif score >= 60:
            strength = 'Strong'
        elif score >= 40:
            strength = 'Medium'
        elif score >= 20:
            strength = 'Weak'
        else:
            strength = 'Very Weak'
        
        analysis['score'] = score
        analysis['strength'] = strength
        
        return analysis
    
    def suggest_improvements(self, password: str) -> List[str]:
        """
        Suggest improvements for a weak password
        
        Args:
            password (str): Password to analyze
            
        Returns:
            List[str]: List of improvement suggestions
        """
        suggestions = []
        analysis = self.check_password_strength(password)
        
        if analysis['length'] < self.min_length:
            suggestions.append(f"Increase length to at least {self.min_length} characters")
        
        if not analysis['has_lowercase']:
            suggestions.append("Add lowercase letters (a-z)")
        
        if not analysis['has_uppercase']:
            suggestions.append("Add uppercase letters (A-Z)")
        
        if not analysis['has_digits']:
            suggestions.append("Add numbers (0-9)")
        
        if not analysis['has_special']:
            suggestions.append("Add special characters (!@#$%^&*)")
        
        if analysis['has_sequential']:
            suggestions.append("Avoid sequential characters (123, abc)")
        
        if analysis['has_repeated']:
            suggestions.append("Avoid repeated characters (aaa, 111)")
        
        if analysis['is_common']:
            suggestions.append("Avoid common passwords")
        
        if analysis['contains_dictionary_word']:
            suggestions.append("Avoid dictionary words")
        
        if analysis['score'] < 60:
            suggestions.append("Consider using a password manager to generate a strong password")
        
        return suggestions
