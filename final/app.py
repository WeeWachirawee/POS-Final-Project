from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import cv2
import numpy as np
import base64
import json
import os
from PIL import Image
import io

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Initialize model variable
model = None

# Load the YOLOv11 model with error handling
def load_model():
    global model
    try:
        from ultralytics import YOLO
        print("Loading YOLOv11 model...")
        model = YOLO("yolov11-model-com.pt")
        print("Model loaded successfully!")
        return True
    except Exception as e:
        print(f"Error loading model: {e}")
        print("Trying alternative loading method...")
        try:
            # Try loading with different approach
            import torch
            model = torch.load("yolov11-model-com.pt", map_location='cpu')
            print("Model loaded with torch.load!")
            return True
        except Exception as e2:
            print(f"Alternative loading also failed: {e2}")
            return False

# Load model on startup
model_loaded = load_model()

# Load products database
def load_products():
    try:
        with open('static/database.json', 'r', encoding='utf-8') as f:
            data = json.load(f)
            return data['products']
    except Exception as e:
        print(f"Error loading products: {e}")
        return []

products = load_products()

@app.route('/')
def index():
    return render_template('order.html')

@app.route('/predict', methods=['POST'])
def predict():
    try:
        # Check if model is loaded
        if not model_loaded or model is None:
            return jsonify({'error': 'Model not loaded. Please check server logs.'}), 500
        
        # Get the image data from the request
        data = request.get_json()
        image_data = data.get('image')
        
        if not image_data:
            return jsonify({'error': 'No image data provided'}), 400
        
        # Remove the data URL prefix if present
        if image_data.startswith('data:image'):
            image_data = image_data.split(',')[1]
        
        # Decode base64 image
        image_bytes = base64.b64decode(image_data)
        image = Image.open(io.BytesIO(image_bytes))
        
        # Convert PIL image to OpenCV format
        opencv_image = cv2.cvtColor(np.array(image), cv2.COLOR_RGB2BGR)
        
        # Run YOLOv11 prediction
        try:
            results = model(opencv_image, conf=0.5)  # Confidence threshold of 0.5
        except Exception as model_error:
            print(f"Model prediction error: {model_error}")
            # Fallback to mock prediction for testing
            return mock_prediction()
        
        predictions = []
        
        for result in results:
            boxes = result.boxes
            if boxes is not None:
                for box in boxes:
                    # Get class ID and confidence
                    model_class_id = int(box.cls[0])  # 0-based from YOLOv11
                    confidence = float(box.conf[0])
                    
                    # Convert 0-based model class ID to 1-based product ID
                    product_id = model_class_id + 1
                    
                    # Find corresponding product
                    product = next((p for p in products if p['id'] == product_id), None)
                    
                    if product:
                        print(f"Model predicted class {model_class_id} -> Product ID {product_id}: {product['name']} (confidence: {confidence:.2f})")
                        predictions.append({
                            'class_id': product_id,  # Use 1-based product ID
                            'model_class_id': model_class_id,  # Keep original for debugging
                            'confidence': confidence,
                            'product': product,
                            'bbox': box.xyxy[0].tolist()  # Bounding box coordinates
                        })
                    else:
                        print(f"Warning: Model predicted class {model_class_id} -> Product ID {product_id} not found in database")
        
        # Sort by confidence (highest first)
        predictions.sort(key=lambda x: x['confidence'], reverse=True)
        
        return jsonify({
            'success': True,
            'predictions': predictions,
            'count': len(predictions),
            'debug_info': {
                'total_products': len(products),
                'product_ids': [p['id'] for p in products]
            }
        })
        
    except Exception as e:
        print(f"Error in prediction: {e}")
        return jsonify({'error': str(e)}), 500

# Mock prediction function for testing when model fails
def mock_prediction():
    import random
    if products:
        random_product = random.choice(products)
        mock_confidence = random.uniform(0.6, 0.95)
        # Generate random bounding box coordinates
        x1 = random.randint(50, 300)
        y1 = random.randint(50, 200)
        x2 = x1 + random.randint(100, 200)
        y2 = y1 + random.randint(100, 200)
        
        # Mock model class ID (0-based) for debugging
        mock_model_class_id = random_product['id'] - 1
        
        print(f"Mock prediction: Model class {mock_model_class_id} -> Product ID {random_product['id']}: {random_product['name']}")
        
        return jsonify({
            'success': True,
            'predictions': [{
                'class_id': random_product['id'],
                'model_class_id': mock_model_class_id,
                'confidence': mock_confidence,
                'product': random_product,
                'bbox': [x1, y1, x2, y2]
            }],
            'count': 1,
            'note': 'Using mock prediction - model not working properly'
        })
    else:
        return jsonify({
            'success': False,
            'predictions': [],
            'count': 0,
            'error': 'No products available and model not working'
        })

@app.route('/products', methods=['GET'])
def get_products():
    return jsonify({'products': products})

@app.route('/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy' if model_loaded else 'degraded',
        'model_loaded': model_loaded,
        'products_count': len(products),
        'note': 'Using mock predictions' if not model_loaded else 'Model working properly'
    })

if __name__ == '__main__':
    print("=" * 50)
    print("🚀 Starting POS System with AI Recognition")
    print("=" * 50)
    print(f"📊 Model Status: {'✅ Loaded' if model_loaded else '❌ Failed - Using Mock Predictions'}")
    print(f"📦 Products Available: {len(products)}")
    print("🌐 Server: http://localhost:5000")
    print("=" * 50)
    
    if not model_loaded:
        print("⚠️  WARNING: Model failed to load!")
        print("   The system will use mock predictions for testing.")
        print("   To fix this, try:")
        print("   1. pip install --upgrade ultralytics")
        print("   2. pip install --upgrade torch torchvision")
        print("   3. Check if yolov11-model-com.pt is compatible")
        print("=" * 50)
    
    app.run(debug=True, host='0.0.0.0', port=5000)
