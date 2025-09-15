#!/usr/bin/env python3
"""
Script to fix YOLOv11 model compatibility issues
"""

import subprocess
import sys
import os

def run_command(command):
    """Run a command and return the result"""
    try:
        result = subprocess.run(command, shell=True, capture_output=True, text=True)
        return result.returncode == 0, result.stdout, result.stderr
    except Exception as e:
        return False, "", str(e)

def main():
    print("🔧 YOLOv11 Model Compatibility Fixer")
    print("=" * 50)
    
    # Check if model file exists
    if not os.path.exists("yolov11-model-com.pt"):
        print("❌ Model file 'yolov11-model-com.pt' not found!")
        print("   Please ensure the model file is in the current directory.")
        return
    
    print("✅ Model file found: yolov11-model-com.pt")
    
    # Step 1: Upgrade ultralytics
    print("\n📦 Step 1: Upgrading ultralytics...")
    success, stdout, stderr = run_command("pip install --upgrade ultralytics")
    if success:
        print("✅ ultralytics upgraded successfully")
    else:
        print(f"❌ Failed to upgrade ultralytics: {stderr}")
    
    # Step 2: Upgrade torch
    print("\n🔥 Step 2: Upgrading PyTorch...")
    success, stdout, stderr = run_command("pip install --upgrade torch torchvision")
    if success:
        print("✅ PyTorch upgraded successfully")
    else:
        print(f"❌ Failed to upgrade PyTorch: {stderr}")
    
    # Step 3: Install additional dependencies
    print("\n📚 Step 3: Installing additional dependencies...")
    dependencies = [
        "opencv-python",
        "Pillow",
        "numpy",
        "Flask",
        "Flask-CORS"
    ]
    
    for dep in dependencies:
        success, stdout, stderr = run_command(f"pip install {dep}")
        if success:
            print(f"✅ {dep} installed successfully")
        else:
            print(f"❌ Failed to install {dep}: {stderr}")
    
    # Step 4: Test model loading
    print("\n🧪 Step 4: Testing model loading...")
    try:
        from ultralytics import YOLO
        model = YOLO("yolov11-model-com.pt")
        print("✅ Model loaded successfully!")
        print("🎉 All fixes applied successfully!")
        
        # Test prediction
        print("\n🔍 Testing prediction...")
        import numpy as np
        test_image = np.zeros((640, 640, 3), dtype=np.uint8)
        results = model(test_image)
        print("✅ Prediction test successful!")
        
    except Exception as e:
        print(f"❌ Model loading failed: {e}")
        print("\n🔧 Alternative solutions:")
        print("1. Try downloading a fresh YOLOv11 model:")
        print("   from ultralytics import YOLO")
        print("   model = YOLO('yolo11n.pt')  # Download fresh model")
        print("2. Check if your model was trained with a different ultralytics version")
        print("3. Consider retraining the model with the current ultralytics version")
    
    print("\n" + "=" * 50)
    print("🚀 You can now try running: python run.py")

if __name__ == "__main__":
    main()
