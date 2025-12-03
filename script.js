// Configuration - Thay đổi URL này thành API endpoint của AI service
const AI_SERVICE_URL = 'https://hoangngan100104.app.n8n.cloud/workflow/Uod8vi1ersDm0LcZ';

// DOM Elements
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const statusSection = document.getElementById('statusSection');
const resultSection = document.getElementById('resultSection');
const errorSection = document.getElementById('errorSection');
const statusTitle = document.getElementById('statusTitle');
const statusMessage = document.getElementById('statusMessage');
const resultContent = document.getElementById('resultContent');
const errorContent = document.getElementById('errorContent');
const progressFill = document.getElementById('progressFill');

// State management
let currentFiles = [];
let isProcessing = false;

// Initialize event listeners
document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners();
});

function initializeEventListeners() {
    // File input change - check if already added
    if (!fileInput.hasAttribute('data-listener-added')) {
        fileInput.addEventListener('change', handleFileSelect);
        fileInput.setAttribute('data-listener-added', 'true');
    }
    
    // Drag and drop events
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);
    // Single click handler for upload area
    uploadArea.addEventListener('click', (e) => {
        console.log('Upload area clicked, target:', e.target);
        
        // Don't trigger if clicking directly on file input
        if (e.target === fileInput) {
            console.log('Clicked directly on file input, skipping');
            return;
        }
        
        // Prevent the file input from triggering its own change event
        e.preventDefault();
        e.stopPropagation();
        
        console.log('Triggering file input click');
        fileInput.click();
    });
    
    // Prevent default drag behaviors
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });
}

function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

function handleDragOver(e) {
    uploadArea.classList.add('dragover');
}

function handleDragLeave(e) {
    uploadArea.classList.remove('dragover');
}

function handleDrop(e) {
    uploadArea.classList.remove('dragover');
    const files = e.dataTransfer.files;
    handleFiles(files);
}

function handleFileSelect(e) {
    console.log('handleFileSelect called');
    e.stopPropagation(); // Prevent event bubbling
    const files = e.target.files;
    handleFiles(files);
}

function handleFiles(files) {
    console.log('handleFiles called with', files.length, 'files');
    if (isProcessing) {
        console.log('Already processing, ignoring duplicate call');
        showError('Đang xử lý file khác, vui lòng chờ...');
        return;
    }
    
    if (files.length === 0) return;
    
    // Validate files
    const validFiles = Array.from(files).filter(file => {
        const isValidType = file.type.startsWith('image/') || file.type === 'application/pdf';
        const isValidSize = file.size <= 10 * 1024 * 1024; // 10MB
        
        if (!isValidType) {
            showError(`File "${file.name}" không đúng định dạng. Chỉ chấp nhận ảnh và PDF.`);
            return false;
        }
        
        if (!isValidSize) {
            showError(`File "${file.name}" quá lớn. Kích thước tối đa là 10MB.`);
            return false;
        }
        
        return true;
    });
    
    if (validFiles.length === 0) return;
    
    currentFiles = validFiles;
    showFilePreview();
    processFiles();
}

function showFilePreview() {
    const preview = document.createElement('div');
    preview.className = 'file-preview';
    
    if (currentFiles.length === 1) {
        const file = currentFiles[0];
        if (file.type.startsWith('image/')) {
            const img = document.createElement('img');
            img.src = URL.createObjectURL(file);
            preview.appendChild(img);
        }
        
        const fileInfo = document.createElement('div');
        fileInfo.className = 'file-info';
        fileInfo.innerHTML = `
            <h4>${file.name}</h4>
            <p>Kích thước: ${formatFileSize(file.size)}</p>
            <p>Loại: ${file.type}</p>
        `;
        preview.appendChild(fileInfo);
    } else {
        const fileInfo = document.createElement('div');
        fileInfo.className = 'file-info';
        fileInfo.innerHTML = `
            <h4>${currentFiles.length} files được chọn</h4>
            <p>Tổng kích thước: ${formatFileSize(currentFiles.reduce((sum, file) => sum + file.size, 0))}</p>
        `;
        preview.appendChild(fileInfo);
    }
    
    uploadArea.innerHTML = '';
    uploadArea.appendChild(preview);
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

async function processFiles() {
    if (isProcessing) return;
    
    isProcessing = true;
    showStatus();
    
    try {
        // Simulate progress
        simulateProgress();
        
        // Process each file
        const results = [];
        for (let i = 0; i < currentFiles.length; i++) {
            const file = currentFiles[i];
            updateStatus(`Đang phân tích file ${i + 1}/${currentFiles.length}: ${file.name}`);
            
            const result = await analyzeFile(file);
            results.push({
                fileName: file.name,
                result: result
            });
        }
        
        showResults(results);
        
    } catch (error) {
        console.error('Error processing files:', error);
        showError('Có lỗi xảy ra khi xử lý file. Vui lòng thử lại.');
    } finally {
        isProcessing = false;
    }
}

async function analyzeFile(file) {
    try {
        // Upload file to get URL
        const imageUrl = await uploadFileToTempHost(file);
        
        // Prepare data for AI service - format phù hợp với webhook của bạn
        const payload = {
            headers: {
                "content-type": "application/json",
                "user-agent": navigator.userAgent,
                "accept": "*/*"
            },
            params: {},
            query: {},
            body: {
                image: imageUrl,
                fileName: file.name,
                fileType: file.type,
                fileSize: file.size,
                timestamp: new Date().toISOString()
            }
        };
        
        console.log('Sending to AI service:', AI_SERVICE_URL);
        console.log('Payload size:', JSON.stringify(payload).length, 'bytes');
        
        // Send to AI service
        const response = await fetch(AI_SERVICE_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        });
        
        console.log('Response status:', response.status);
        console.log('Response headers:', response.headers);
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('Error response:', errorText);
            
            // Parse error response if it's JSON
            let errorMessage = `HTTP ${response.status}: ${errorText}`;
            try {
                const errorData = JSON.parse(errorText);
                if (errorData.message) {
                    errorMessage = errorData.message;
                }
            } catch (e) {
                // Keep original error message if not JSON
            }
            
            throw new Error(errorMessage);
        }
        
                // Check if response has content
                const responseText = await response.text();
                console.log('Raw response:', responseText);
                
                if (!responseText || responseText.trim() === '') {
                    throw new Error('AI service trả về phản hồi trống. Vui lòng kiểm tra workflow n8n.');
                }
                
                // Check if response is HTML (error page)
                if (responseText.trim().startsWith('<')) {
                    throw new Error('AI service trả về trang lỗi HTML. Vui lòng kiểm tra cấu hình workflow n8n.');
                }
                
                // If response is text (not JSON), return it directly
                if (!responseText.trim().startsWith('{') && !responseText.trim().startsWith('[')) {
                    console.log('AI returned text response, not JSON');
                    return {
                        status: "success",
                        message: responseText,
                        type: "text_response"
                    };
                }
                
                let result;
                try {
                    result = JSON.parse(responseText);
                } catch (parseError) {
                    console.error('JSON parse error:', parseError);
                    console.error('Response that failed to parse:', responseText);
                    throw new Error('AI service trả về dữ liệu không hợp lệ. Vui lòng kiểm tra workflow n8n và đảm bảo có node "Respond to Webhook" ở cuối workflow.');
                }
                
                console.log('Success result:', result);
                console.log('Result type:', typeof result);
        
        // Check if this is just a workflow started message
        if (result.message && result.message === "Workflow was started") {
            // This means the AI system is processing, we need to wait for the actual result
            // For now, we'll simulate waiting and return a processing message
            await new Promise(resolve => setTimeout(resolve, 3000)); // Wait 3 seconds

            // In a real implementation, you might want to poll for results
            // or use WebSocket to get real-time updates
            return {
                status: "processing",
                message: "AI đang phân tích ảnh, vui lòng chờ...",
                invoiceType: "Đang xử lý..."
            };
        }

        // If result is a string (text response from AI), return it directly
        if (typeof result === 'string') {
            return {
                status: "success",
                message: result,
                type: "text_response"
            };
        }
        
        return result;
        
    } catch (error) {
        console.error('Error analyzing file:', error);
        
        // Provide more specific error messages
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            throw new Error('Không thể kết nối đến server. Vui lòng kiểm tra kết nối internet.');
        } else if (error.message.includes('CORS')) {
            throw new Error('Lỗi CORS. Server không cho phép truy cập từ trình duyệt này.');
        } else if (error.message.includes('HTTP 404')) {
            throw new Error('AI service không tồn tại. Vui lòng kiểm tra URL.');
        } else if (error.message.includes('Workflow could not be started')) {
            throw new Error('Workflow AI chưa được kích hoạt. Vui lòng kiểm tra n8n workflow và thử lại.');
        } else if (error.message.includes('HTTP 500')) {
            throw new Error('Lỗi server. Vui lòng thử lại sau.');
        } else {
            throw new Error(`Lỗi: ${error.message}`);
        }
    }
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const base64 = reader.result.split(',')[1]; // Remove data:image/...;base64, prefix
            resolve(base64);
        };
        reader.onerror = error => reject(error);
    });
}

// Upload file to temporary hosting service to get URL
async function uploadFileToTempHost(file) {
    try {
        // Sử dụng data URL trực tiếp vì webhook của bạn đã hoạt động tốt với format này
        console.log('Creating data URL for image:', file.name);
        const base64 = await fileToBase64(file);
        const dataUrl = `data:${file.type};base64,${base64}`;
        console.log('Data URL created successfully');
        return dataUrl;
    } catch (error) {
        console.error('Error creating data URL:', error);
        throw new Error('Không thể tạo URL cho ảnh. Vui lòng thử lại.');
    }
}

function simulateProgress() {
    let progress = 0;
    const interval = setInterval(() => {
        progress += Math.random() * 15;
        if (progress > 90) progress = 90;
        
        progressFill.style.width = progress + '%';
        
        if (progress >= 90) {
            clearInterval(interval);
        }
    }, 200);
}

function showStatus() {
    hideAllSections();
    statusSection.style.display = 'block';
    updateStatus('Đang chuẩn bị phân tích...');
    progressFill.style.width = '0%';
}

function updateStatus(message) {
    statusTitle.textContent = 'Đang phân tích ảnh...';
    statusMessage.textContent = message;
}

function showResults(results) {
    hideAllSections();
    resultSection.style.display = 'block';
    
    let html = '<div class="results">';
    
    results.forEach((item, index) => {
        html += `
            <div class="result-item">
                <h4>File ${index + 1}: ${item.fileName}</h4>
                <div class="result-details">
                    ${formatResult(item.result)}
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    resultContent.innerHTML = html;
    
    // Complete progress
    progressFill.style.width = '100%';
}

// Format AI text with highlighted numbers only
function formatAIText(text) {
    if (!text) return '';
    
    return text
        // Highlight numbers only (including decimals, percentages, currency)
        .replace(/(\d+(?:\.\d+)?(?:%|VND|đ|₫)?)/g, '<span class="highlight-number">$1</span>')
        // Convert line breaks to HTML
        .replace(/\n/g, '<br>');
}

function formatResult(result) {
    console.log('formatResult called with:', result);
    if (!result) {
        return '<p class="no-result">Không có kết quả phân tích</p>';
    }
    
    // Check if still processing
    if (result.status === "processing") {
        return `
            <div class="processing-message">
                <div class="processing-icon">
                    <i class="fas fa-spinner fa-spin"></i>
                </div>
                <p><strong>${result.message}</strong></p>
                <p>Loại hóa đơn: ${result.invoiceType}</p>
                <div class="processing-note">
                    <small>Hệ thống AI đang xử lý ảnh. Kết quả sẽ được trả về sau khi hoàn thành phân tích.</small>
                </div>
            </div>
        `;
    }

    // Check if it's a text response from AI
    if (result.type === "text_response" && result.message) {
        // Format text with highlighted numbers and special formatting
        const formattedText = formatAIText(result.message);
        
        return `
            <div class="ai-response">
                <div class="response-header">
                    <i class="fas fa-robot"></i>
                    <h3>Kết quả phân tích AI</h3>
                </div>
                <div class="response-content">
                    <div class="formatted-text">${formattedText}</div>
                </div>
            </div>
        `;
    }
    
    // Format the result based on what n8n returns
    let html = '';
    
    if (result.invoiceType) {
        html += `<p><strong>Loại hóa đơn:</strong> ${result.invoiceType}</p>`;
    }
    
    
    if (result.template) {
        html += `<p><strong>Template:</strong> ${result.template}</p>`;
    }
    
    if (result.extractedData) {
        html += '<div class="extracted-data">';
        html += '<h5>Thông tin trích xuất:</h5>';
        html += '<ul>';
        Object.entries(result.extractedData).forEach(([key, value]) => {
            html += `<li><strong>${key}:</strong> ${value}</li>`;
        });
        html += '</ul>';
        html += '</div>';
    }
    
    if (result.analysis) {
        html += `<div class="analysis"><p><strong>Phân tích:</strong> ${result.analysis}</p></div>`;
    }
    
    if (html === '') {
        html = '<p class="raw-result">' + JSON.stringify(result, null, 2) + '</p>';
    }
    
    return html;
}

function showError(message) {
    hideAllSections();
    errorSection.style.display = 'block';
    errorContent.innerHTML = `<p>${message}</p>`;
}

function hideAllSections() {
    statusSection.style.display = 'none';
    resultSection.style.display = 'none';
    errorSection.style.display = 'none';
}

function resetUpload() {
    hideAllSections();
    currentFiles = [];
    isProcessing = false;
    fileInput.value = '';
    
    // Reset upload area
    uploadArea.innerHTML = `
        <div class="upload-content">
            <i class="fas fa-cloud-upload-alt upload-icon"></i>
            <h3>Kéo thả ảnh hóa đơn vào đây</h3>
            <p>hoặc <span class="browse-link">chọn file</span> từ máy tính</p>
            <p class="file-types">Hỗ trợ: JPG, PNG, PDF (tối đa 10MB)</p>
        </div>
        <input type="file" id="fileInput" accept="image/*,.pdf" multiple>
    `;
    
    // Re-initialize file input
    const newFileInput = document.getElementById('fileInput');
    // Add event listener only if not already added
    if (!newFileInput.hasAttribute('data-listener-added')) {
        newFileInput.addEventListener('change', handleFileSelect);
        newFileInput.setAttribute('data-listener-added', 'true');
    }
    
    // Re-initialize upload area click
    uploadArea.addEventListener('click', (e) => {
        console.log('Upload area clicked (reset), target:', e.target);
        
        // Don't trigger if clicking directly on file input
        if (e.target === newFileInput) {
            console.log('Clicked directly on file input, skipping');
            return;
        }
        
        // Prevent the file input from triggering its own change event
        e.preventDefault();
        e.stopPropagation();
        
        console.log('Triggering file input click (reset)');
        newFileInput.click();
    });
}

// Utility function to test webhook connection
async function testWebhook() {
    try {
        const response = await fetch(AI_SERVICE_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ test: true })
        });
        
        if (response.ok) {
            console.log('AI service connection successful');
            return true;
        } else {
            console.error('AI service connection failed:', response.status);
            return false;
        }
    } catch (error) {
        console.error('AI service connection error:', error);
        return false;
    }
}

// Test AI service on page load - Disabled to avoid showing error immediately
// window.addEventListener('load', () => {
//     testWebhook().then(success => {
//         if (!success) {
//             console.warn('AI service connection test failed. Please check the AI_SERVICE_URL in script.js');
//             showError('Không thể kết nối đến AI service. Vui lòng kiểm tra URL và thử lại.');
//         }
//     });
// });

// Test button removed
