// Categories module

// Initialize categories
function initCategories() {
    setupCategoryListeners();
    loadCategories();
}

// Setup category event listeners
function setupCategoryListeners() {
    // Add category button
    const addBtn = document.getElementById('add-category-btn');
    if (addBtn) {
        addBtn.addEventListener('click', () => openCategoryModal());
    }
    
    // Category form
    const form = document.getElementById('category-form');
    if (form) {
        form.addEventListener('submit', handleCategorySubmit);
    }
    
    // Cancel button
    const cancelBtn = document.getElementById('cancel-category-btn');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', closeCategoryModal);
    }
    
    // Modal close
    const modal = document.getElementById('category-modal');
    if (modal) {
        const closeBtn = modal.querySelector('.close');
        if (closeBtn) {
            closeBtn.addEventListener('click', closeCategoryModal);
        }
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeCategoryModal();
        });
    }
}

// Load categories
async function loadCategories() {
    try {
        const data = await apiRequest('/categories');
        displayCategories(data.categories);
        
        // Also update category filter in transactions view
        updateCategoryFilter(data.categories);
    } catch (error) {
        console.error('Error loading categories:', error);
        if (error.message.includes('Token') || error.message.includes('401')) {
            handleLogout();
        }
    }
}

// Display categories
function displayCategories(categories) {
    const container = document.getElementById('categories-list');
    if (!container) return;
    
    container.innerHTML = '';
    
    if (categories.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: var(--text-light);">No categories yet. Create one to get started!</p>';
        return;
    }
    
    categories.forEach(category => {
        const card = document.createElement('div');
        card.className = 'category-card';
        card.innerHTML = `
            <div class="category-color" style="background-color: ${category.color}"></div>
            <h3>${category.name}</h3>
            <div class="action-buttons">
                <button class="btn btn-secondary" onclick="editCategory(${category.id})">Edit</button>
                <button class="btn btn-danger" onclick="deleteCategory(${category.id})">Delete</button>
            </div>
        `;
        container.appendChild(card);
    });
}

// Update category filter dropdown
function updateCategoryFilter(categories) {
    const filter = document.getElementById('category-filter');
    if (!filter) return;
    
    const currentValue = filter.value;
    filter.innerHTML = '<option value="">All Categories</option>';
    
    categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category.id;
        option.textContent = category.name;
        filter.appendChild(option);
    });
    
    if (currentValue) {
        filter.value = currentValue;
    }
}

// Open category modal
async function openCategoryModal(categoryId = null) {
    const modal = document.getElementById('category-modal');
    const form = document.getElementById('category-form');
    const title = document.getElementById('category-modal-title');
    
    if (categoryId) {
        title.textContent = 'Edit Category';
        // Load category data
        try {
            const data = await apiRequest(`/categories/${categoryId}`);
            const c = data.category;
            document.getElementById('category-id').value = c.id;
            document.getElementById('category-name').value = c.name;
            document.getElementById('category-color').value = c.color;
        } catch (error) {
            showError('category-form-error', error.message);
            return;
        }
    } else {
        title.textContent = 'Add Category';
        form.reset();
        document.getElementById('category-id').value = '';
        document.getElementById('category-color').value = '#3498db';
    }
    
    modal.classList.add('show');
}

// Close category modal
function closeCategoryModal() {
    const modal = document.getElementById('category-modal');
    modal.classList.remove('show');
    document.getElementById('category-form').reset();
    document.getElementById('category-form-error').textContent = '';
}

// Handle category submit
async function handleCategorySubmit(e) {
    e.preventDefault();
    const errorDiv = document.getElementById('category-form-error');
    errorDiv.textContent = '';
    errorDiv.classList.remove('show');
    
    const categoryId = document.getElementById('category-id').value;
    const data = {
        name: document.getElementById('category-name').value.trim(),
        color: document.getElementById('category-color').value
    };
    
    try {
        if (categoryId) {
            await apiRequest(`/categories/${categoryId}`, {
                method: 'PUT',
                body: JSON.stringify(data)
            });
        } else {
            await apiRequest('/categories', {
                method: 'POST',
                body: JSON.stringify(data)
            });
        }
        
        closeCategoryModal();
        loadCategories();
        // Reload transactions to update category filter
        if (typeof loadTransactions === 'function') {
            if (typeof loadCategoriesForSelect === 'function') {
                await loadCategoriesForSelect();
            }
            loadTransactions();
        }
    } catch (error) {
        showError('category-form-error', error.message);
    }
}

// Edit category
function editCategory(id) {
    openCategoryModal(id);
}

// Delete category
function deleteCategory(id) {
    const modal = document.getElementById('delete-modal');
    const message = document.getElementById('delete-message');
    const confirmBtn = document.getElementById('confirm-delete-btn');
    
    message.textContent = 'Are you sure you want to delete this category?';
    
    const handleConfirm = async () => {
        try {
            await apiRequest(`/categories/${id}`, { method: 'DELETE' });
            modal.classList.remove('show');
            loadCategories();
            // Reload transactions to update category filter
            if (typeof loadTransactions === 'function') {
                if (typeof loadCategoriesForSelect === 'function') {
                    await loadCategoriesForSelect();
                }
                loadTransactions();
            }
            confirmBtn.removeEventListener('click', handleConfirm);
        } catch (error) {
            showError('category-form-error', error.message);
        }
    };
    
    confirmBtn.onclick = handleConfirm;
    modal.classList.add('show');
}
