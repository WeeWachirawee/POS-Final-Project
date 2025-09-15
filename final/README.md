# POS System with AI Object Recognition

A Point of Sale (POS) system with real-time AI object recognition using YOLOv11 model.

## Features

- 🎥 **Real-time Camera Recognition**: Automatically detects products using camera
- 🛒 **Shopping Cart**: Add/remove items with quantity controls
- 💰 **Payment Processing**: Cash and e-payment options with change calculation
- 🔍 **Product Search**: Search and filter products by category
- 🤖 **AI Integration**: YOLOv11 model for product recognition
- 📱 **Responsive Design**: Works on desktop and mobile devices

## Installation

1. **Install Python Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

2. **Ensure Model File**: Make sure `yolov11-model-com.pt` is in the project directory

3. **Start the Server**:
   ```bash
   python run.py
   ```

4. **Open Browser**: Navigate to `http://localhost:5000`

## Usage

### Starting the System
1. Run `python run.py` to start the Flask server
2. Open your browser and go to `http://localhost:5000`
3. Click on the camera section to start the camera
4. The system will automatically start real-time product recognition

### Using AI Recognition
- **Automatic Mode**: Camera automatically analyzes frames every 2 seconds
- **Manual Mode**: Click the yellow capture button for instant recognition
- **High Confidence**: Products with >80% confidence are automatically added to cart

### Managing Cart
- **Add Items**: Click "ใส่ตะกร้า" on any product or use AI recognition
- **Adjust Quantity**: Use +/- buttons in the cart
- **Remove Items**: Set quantity to 0 or use the - button

### Payment
- **Cash Payment**: Enter cash amount to see change calculation
- **E-payment**: Click "แสกนจ่าย" (future feature)
- **Checkout**: Click "ชำระเงิน" to complete the order

## File Structure

```
├── app.py                    # Flask backend server
├── run.py                    # Application runner
├── fix_model.py              # Model compatibility fixer
├── templates/
│   └── order.html            # Main web interface
├── static/
│   ├── styles.css            # CSS styling
│   ├── script.js             # Frontend JavaScript
│   ├── database.json         # Product database
│   ├── canation.jpg          # Product images
│   ├── Dreamy.jpg
│   ├── GreenTeaChaTraMue.jpg
│   ├── MitPon.jpg
│   └── RedCup.jpg
├── yolov11-model-com.pt      # YOLOv11 model file
├── requirements.txt          # Python dependencies
└── README.md                # This file
```

## API Endpoints

- `GET /` - Main web interface
- `POST /predict` - AI prediction endpoint
- `GET /products` - Get all products
- `GET /health` - Health check

## Configuration

### Model Configuration
- Model file: `yolov11-model-com.pt`
- Confidence threshold: 0.5 (configurable in app.py)
- Auto-add threshold: 0.8 (configurable in script.js)

### Camera Settings
- Resolution: 640x480
- Frame rate: Every 2 seconds for real-time analysis
- Camera preference: Back camera on mobile devices

## Troubleshooting

### Common Issues

1. **Camera not working**:
   - Ensure browser has camera permissions
   - Try using HTTPS (required for camera access on some browsers)

2. **AI not detecting products**:
   - Check if Flask server is running
   - Verify model file exists and is accessible
   - Check browser console for errors

3. **Backend connection failed**:
   - Ensure Flask server is running on port 5000
   - Check firewall settings
   - Verify all dependencies are installed

### Performance Tips

- Use a good lighting environment for better recognition
- Keep products clearly visible in camera frame
- Ensure stable internet connection for real-time processing

## Development

### Adding New Products
1. Add product to `database.json`
2. Ensure product ID matches YOLOv11 model class labels
3. Add product image to project directory

### Modifying AI Behavior
- Adjust confidence thresholds in `app.py` and `script.js`
- Change prediction interval in `script.js`
- Modify auto-add behavior in `sendToBackend()` function

## License

This project is for educational and commercial use.
