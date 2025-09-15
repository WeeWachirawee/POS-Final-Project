// Global variables
let products = [];
let cart = [];
let stream = null;
let isPredicting = false;
let predictionInterval = null;

// Initialize the application
async function init() {
    await loadProducts();
    displayProducts();
    updateCart();
    checkBackendHealth();
}

// Load products from database
async function loadProducts() {
    try {
        const response = await fetch('/static/database.json');
        const data = await response.json();
        products = data.products;
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

// Check backend health
async function checkBackendHealth() {
    try {
        const response = await fetch('http://localhost:5000/health');
        const data = await response.json();
        if (data.status === 'healthy') {
            console.log('Backend is healthy and ready');
            updateAIStatus('ระบบ AI พร้อมใช้งาน', 'success');
        } else if (data.status === 'degraded') {
            console.log('Backend is running with mock predictions');
            updateAIStatus('ระบบ AI ทำงานในโหมดทดสอบ (Mock Predictions)', 'info');
        } else {
            updateAIStatus('ระบบ AI ไม่พร้อมใช้งาน', 'error');
        }
    } catch (error) {
        console.error('Backend not available:', error);
        updateAIStatus('ไม่สามารถเชื่อมต่อกับระบบ AI', 'error');
    }
}

// Update AI status display
function updateAIStatus(message, type = 'info') {
    const statusDiv = document.getElementById('aiStatus');
    statusDiv.textContent = message;
    statusDiv.classList.remove('hidden');
    
    // Remove existing status classes
    statusDiv.classList.remove('status-success', 'status-error', 'status-info');
    
    // Add appropriate status class
    if (type === 'success') {
        statusDiv.classList.add('status-success');
    } else if (type === 'error') {
        statusDiv.classList.add('status-error');
    } else {
        statusDiv.classList.add('status-info');
    }
}

// Start camera
async function startCamera() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({ 
            video: { 
                width: 640, 
                height: 480,
                facingMode: 'environment' // Use back camera on mobile
            } 
        });
        const video = document.getElementById('cameraFeed');
        video.srcObject = stream;
        video.style.display = 'block';
        document.getElementById('cameraPlaceholder').style.display = 'none';
        
        // Setup bounding box canvas
        setupBoundingBoxCanvas();
        
        // Start real-time prediction
        startRealTimePrediction();
        
    } catch (error) {
        console.error('Error accessing camera:', error);
        alert('ไม่สามารถเข้าถึงกล้องได้');
    }
}

// Setup bounding box canvas
function setupBoundingBoxCanvas() {
    const video = document.getElementById('cameraFeed');
    const canvas = document.getElementById('boundingBoxCanvas');
    const ctx = canvas.getContext('2d');
    
    // Wait for video to load
    video.addEventListener('loadedmetadata', () => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
    });
}

// Start real-time prediction
function startRealTimePrediction() {
    if (predictionInterval) {
        clearInterval(predictionInterval);
    }
    
    // Send frames for prediction every 2 seconds
    predictionInterval = setInterval(() => {
        if (stream && !isPredicting) {
            captureAndPredict();
        }
    }, 2000);
    
    updateAIStatus('กำลังวิเคราะห์ภาพแบบเรียลไทม์...', 'info');
}

// Stop real-time prediction
function stopRealTimePrediction() {
    if (predictionInterval) {
        clearInterval(predictionInterval);
        predictionInterval = null;
    }
    updateAIStatus('หยุดการวิเคราะห์ภาพ', 'info');
}

// Capture image from camera
function captureImage() {
    const video = document.getElementById('cameraFeed');
    const canvas = document.getElementById('captureCanvas');
    const ctx = canvas.getContext('2d');
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    
    // Convert to blob and send to AI model
    canvas.toBlob(async (blob) => {
        await predictProduct(blob);
    }, 'image/jpeg', 0.8);
}

// Capture and predict for real-time analysis
function captureAndPredict() {
    const video = document.getElementById('cameraFeed');
    const canvas = document.getElementById('captureCanvas');
    const ctx = canvas.getContext('2d');
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    
    // Convert to base64 and send to backend
    const imageData = canvas.toDataURL('image/jpeg', 0.8);
    sendToBackend(imageData);
}

// Send image to backend for prediction
async function sendToBackend(imageData) {
    if (isPredicting) return;
    
    isPredicting = true;
    
    try {
        const response = await fetch('http://localhost:5000/predict', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                image: imageData
            })
        });
        
        const result = await response.json();
        
        if (result.success && result.predictions.length > 0) {
            const bestPrediction = result.predictions[0];
            const product = bestPrediction.product;
            const confidence = bestPrediction.confidence;
            
            updateAIStatus(`พบสินค้า: ${product.name} (ความมั่นใจ: ${(confidence * 100).toFixed(1)}%)`, 'success');
            highlightProduct(product.id);
            
            // Draw bounding boxes for all predictions
            drawBoundingBoxes(result.predictions);
            
            // Auto-add to cart if confidence is very high
            if (confidence > 0.8) {
                addToCart(product.id);
                updateAIStatus(`เพิ่ม ${product.name} ลงตะกร้าอัตโนมัติ`, 'success');
            }
        } else {
            updateAIStatus('ไม่พบสินค้าในภาพ', 'info');
            // Remove highlights and clear bounding boxes
            document.querySelectorAll('.product-card').forEach(card => {
                card.classList.remove('ai-detected');
            });
            clearBoundingBoxes();
        }
        
    } catch (error) {
        console.error('Error sending to backend:', error);
        updateAIStatus('เกิดข้อผิดพลาดในการเชื่อมต่อ', 'error');
        clearBoundingBoxes();
    } finally {
        isPredicting = false;
    }
}

// Predict product using AI model (for manual capture)
async function predictProduct(imageBlob) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    img.onload = function() {
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        const imageData = canvas.toDataURL('image/jpeg', 0.8);
        sendToBackend(imageData);
    };
    
    img.src = URL.createObjectURL(imageBlob);
}

// Draw bounding boxes on camera feed
function drawBoundingBoxes(predictions) {
    const canvas = document.getElementById('boundingBoxCanvas');
    const ctx = canvas.getContext('2d');
    const video = document.getElementById('cameraFeed');
    
    // Clear previous drawings
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Calculate scale factors
    const scaleX = canvas.width / video.videoWidth;
    const scaleY = canvas.height / video.videoHeight;
    
    predictions.forEach((prediction, index) => {
        const bbox = prediction.bbox;
        const product = prediction.product;
        const confidence = prediction.confidence;
        
        // Scale bounding box coordinates
        const x = bbox[0] * scaleX;
        const y = bbox[1] * scaleY;
        const width = (bbox[2] - bbox[0]) * scaleX;
        const height = (bbox[3] - bbox[1]) * scaleY;
        
        // Choose color based on confidence
        let color = '#FF0000'; // Red for low confidence
        if (confidence > 0.8) {
            color = '#00FF00'; // Green for high confidence
        } else if (confidence > 0.6) {
            color = '#FFA500'; // Orange for medium confidence
        }
        
        // Draw bounding box
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, width, height);
        
        // Draw label background
        const labelText = `${product.name} (${(confidence * 100).toFixed(1)}%)`;
        const textMetrics = ctx.measureText(labelText);
        const labelWidth = textMetrics.width + 10;
        const labelHeight = 25;
        
        ctx.fillStyle = color;
        ctx.fillRect(x, y - labelHeight, labelWidth, labelHeight);
        
        // Draw label text
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '14px Arial';
        ctx.fillText(labelText, x + 5, y - 8);
        
        // Add confidence indicator
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(x + width - 10, y + 10, 8, 0, 2 * Math.PI);
        ctx.fill();
        
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText((confidence * 100).toFixed(0), x + width - 10, y + 15);
        ctx.textAlign = 'left';
    });
}

// Clear bounding boxes
function clearBoundingBoxes() {
    const canvas = document.getElementById('boundingBoxCanvas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
}

// Highlight predicted product
function highlightProduct(productId) {
    // Remove previous highlights
    document.querySelectorAll('.product-card').forEach(card => {
        card.classList.remove('ai-detected');
    });
    
    // Highlight the predicted product
    const productCard = document.querySelector(`[data-product-id="${productId}"]`);
    if (productCard) {
        productCard.classList.add('ai-detected');
        productCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

// Display products
function displayProducts() {
    const grid = document.getElementById('productsGrid');
    grid.innerHTML = '';
    
    products.forEach(product => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        productCard.setAttribute('data-product-id', product.id);
        
        productCard.innerHTML = `
                    <img src="/static/${product.image}" alt="${product.name}" class="product-image" onerror="this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAiIGhlaWdodD0iODAiIHZpZXdCb3g9IjAgMCA4MCA4MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjgwIiBoZWlnaHQ9IjgwIiBmaWxsPSIjRjVGNUY1Ii8+CjxwYXRoIGQ9Ik00MCAyMEMzMC4wNTkgMjAgMjIgMjguMDU5IDIyIDM4QzIyIDQ3Ljk0MSAzMC4wNTkgNTYgNDAgNTZDNTEuMDQ1IDU2IDYwIDQ3Ljk0MSA2MCAzOEM2MCAyOC4wNTkgNTEuMDQ1IDIwIDQwIDIwWiIgZmlsbD0iI0NDQyIvPgo8L3N2Zz4K'">
            <div class="product-name">${product.name}</div>
            <div class="product-price">฿${product.price.toFixed(2)}</div>
            <button class="add-to-cart-btn" onclick="addToCart(${product.id})">ใส่ตะกร้า</button>
        `;
        
        grid.appendChild(productCard);
    });
}

// Filter products
function filterProducts() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const category = document.getElementById('categorySelect').value;
    
    const filteredProducts = products.filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(searchTerm);
        const matchesCategory = !category || product.catagory === category;
        return matchesSearch && matchesCategory;
    });
    
    const grid = document.getElementById('productsGrid');
    grid.innerHTML = '';
    
    filteredProducts.forEach(product => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        productCard.setAttribute('data-product-id', product.id);
        
        productCard.innerHTML = `
                    <img src="/static/${product.image}" alt="${product.name}" class="product-image" onerror="this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODAiIGhlaWdodD0iODAiIHZpZXdCb3g9IjAgMCA4MCA4MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjgwIiBoZWlnaHQ9IjgwIiBmaWxsPSIjRjVGNUY1Ii8+CjxwYXRoIGQ9Ik00MCAyMEMzMC4wNTkgMjAgMjIgMjguMDU5IDIyIDM4QzIyIDQ3Ljk0MSAzMC4wNTkgNTYgNDAgNTZDNTEuMDQ1IDU2IDYwIDQ3Ljk0MSA2MCAzOEM2MCAyOC4wNTkgNTEuMDQ1IDIwIDQwIDIwWiIgZmlsbD0iI0NDQyIvPgo8L3N2Zz4K'">
            <div class="product-name">${product.name}</div>
            <div class="product-price">฿${product.price.toFixed(2)}</div>
            <button class="add-to-cart-btn" onclick="addToCart(${product.id})">ใส่ตะกร้า</button>
        `;
        
        grid.appendChild(productCard);
    });
}

// Add product to cart
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    const existingItem = cart.find(item => item.id === productId);
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity: 1
        });
    }
    
    updateCart();
}

// Remove product from cart
function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    updateCart();
}

// Update quantity
function updateQuantity(productId, change) {
    const item = cart.find(item => item.id === productId);
    if (item) {
        item.quantity += change;
        if (item.quantity <= 0) {
            removeFromCart(productId);
        } else {
            updateCart();
        }
    }
}

// Update cart display
function updateCart() {
    const cartItems = document.getElementById('cartItems');
    const totalAmount = document.getElementById('totalAmount');
    const checkoutBtn = document.getElementById('checkoutBtn');
    
    cartItems.innerHTML = '';
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<div style="text-align: center; color: #666; padding: 20px;">ตะกร้าว่าง</div>';
        checkoutBtn.disabled = true;
    } else {
        checkoutBtn.disabled = false;
        
        cart.forEach(item => {
            const cartItem = document.createElement('div');
            cartItem.className = 'cart-item';
            cartItem.innerHTML = `
                        <img src="/static/${item.image}" alt="${item.name}" class="cart-item-image" onerror="this.src='data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNTAiIGhlaWdodD0iNTAiIHZpZXdCb3g9IjAgMCA1MCA1MCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHJlY3Qgd2lkdGg9IjUwIiBoZWlnaHQ9IjUwIiBmaWxsPSIjRjVGNUY1Ii8+CjxwYXRoIGQ9Ik0yNSAxMEMxOC45Mjg5IDEwIDE0IDE0LjkyODkgMTQgMjFDMTQgMjcuMDcxMSAxOC45Mjg5IDMyIDI1IDMyQzMxLjA3MTEgMzIgMzYgMjcuMDcxMSAzNiAyMUMzNiAxNC45Mjg5IDMxLjA3MTEgMTAgMjUgMTBaIiBmaWxsPSIjQ0NDIi8+Cjwvc3ZnPgo='">
                <div class="cart-item-details">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-price">฿${item.price.toFixed(2)}</div>
                </div>
                <div class="quantity-controls">
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, -1)">-</button>
                    <span class="quantity-display">${item.quantity}</span>
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, 1)">+</button>
                </div>
            `;
            cartItems.appendChild(cartItem);
        });
    }
    
    // Calculate total
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    totalAmount.textContent = total.toFixed(2);
    
    calculateChange();
}

// Calculate change
function calculateChange() {
    const cashInput = document.getElementById('cashInput');
    const changeDisplay = document.getElementById('changeDisplay');
    const changeAmount = document.getElementById('changeAmount');
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const cash = parseFloat(cashInput.value) || 0;
    const change = cash - total;
    
    if (cash > 0 && change >= 0) {
        changeDisplay.classList.remove('hidden');
        changeAmount.textContent = change.toFixed(2);
    } else {
        changeDisplay.classList.add('hidden');
    }
}

// Scan to pay (mock function)
function scanToPay() {
    alert('ฟีเจอร์แสกนจ่ายจะเปิดใช้งานในอนาคต');
}

// Checkout
function checkout() {
    if (cart.length === 0) {
        alert('ตะกร้าว่าง');
        return;
    }
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const cash = parseFloat(document.getElementById('cashInput').value) || 0;
    
    if (cash < total) {
        alert('เงินไม่เพียงพอ');
        return;
    }
    
    // Process checkout
    const orderData = {
        items: cart,
        total: total,
        cash: cash,
        change: cash - total,
        timestamp: new Date().toISOString()
    };
    
    console.log('Order processed:', orderData);
    alert(`ชำระเงินสำเร็จ!\nรวม: ฿${total.toFixed(2)}\nเงินสด: ฿${cash.toFixed(2)}\nเงินทอน: ฿${(cash - total).toFixed(2)}`);
    
    // Clear cart
    cart = [];
    updateCart();
    document.getElementById('cashInput').value = '';
}

// Initialize when page loads
window.addEventListener('load', init);

// Start camera when clicking on camera section
document.addEventListener('DOMContentLoaded', function() {
    const cameraSection = document.querySelector('.camera-section');
    if (cameraSection) {
        cameraSection.addEventListener('click', () => {
            if (!stream) {
                startCamera();
            } else {
                // Toggle prediction on/off
                if (predictionInterval) {
                    stopRealTimePrediction();
                } else {
                    startRealTimePrediction();
                }
            }
        });
    }
    
    // Stop prediction when page is unloaded
    window.addEventListener('beforeunload', () => {
        stopRealTimePrediction();
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }
    });
});
