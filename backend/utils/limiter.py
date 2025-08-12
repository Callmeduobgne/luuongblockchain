from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

# Global limiter factory; to be bound with app in app.py
limiter = Limiter(key_func=get_remote_address)
