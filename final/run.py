#!/usr/bin/env python3
"""
Simple script to run the Flask application
"""

from app import app

if __name__ == '__main__':
    print("=" * 50)
    print("🚀 Starting POS System with AI Recognition")
    print("=" * 50)
    print("📱 Web Interface: http://localhost:5000")
    print("🔧 API Endpoint: http://localhost:5000/predict")
    print("💊 Health Check: http://localhost:5000/health")
    print("=" * 50)
    print("Press Ctrl+C to stop the server")
    print("=" * 50)
    
    app.run(debug=True, host='0.0.0.0', port=5000)
