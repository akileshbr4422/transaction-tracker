// Transactions module

let currentPage = 1;
let totalPages = 1;
let currentFilters = {};

// Initialize transactions
function initTransactions() {
    setupTransactionListeners();
    loadTransactions();
}

// Setup transaction event listeners
function setupTransactionListeners() {
    // Add transaction button
    const addBtn = document.getElementById('add-transaction-btn');
    if (addBtn) {
        addBtn.addEventListener('click', () => openTransactionModal());
    }
    
    // Transaction form
    const form = document.getElementById('transaction-form');
    if (form) {
        form.addEventListener('submit', handleTransactionSubmit);
    }
    
    // Cancel button
    const cancelBtn = document.getElementById('cancel-transaction-btn');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', closeTransactionModal);
    }
    
    // Modal close
    const modal = document.getElementById('transaction-modal');
    if (modal) {
        const closeBtn = modal.querySelector('.close');
        if (closeBtn) {
            closeBtn.addEventListener('click', closeTransactionModal);
        }
        modal.addEventListener('click', (e) => {
            if (e.target === modal) closeTransactionModal();
        });
    }
    
    // Filters
    const searchInput = document.getElementById('search-input');
    const typeFilter = document.getElementById('type-filter');
    const categoryFilter = document.getElementById('category-filter');
    const startDate = document.getElementById('start-date');
    const endDate = document.getElementById('end-date');
    const clearFiltersBtn = document.getElementById('clear-filters-btn');
    const exportBtn = document.getElementById('export-btn');
    
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                currentFilters.search = e.target.value;
                currentPage = 1;
                loadTransactions();
            }, 500);
        });
    }
    
    if (typeFilter) {
        typeFilter.addEventListener('change', (e) => {
            currentFilters.type = e.target.value || null;
            currentPage = 1;
            loadTransactions();
        });
    }
    
    if (categoryFilter) {
        categoryFilter.addEventListener('change', (e) => {
            currentFilters.category_id = e.target.value || null;
            currentPage = 1;
            loadTransactions();
        });
    }
    
    if (startDate) {
        startDate.addEventListener('change', (e) => {
            currentFilters.start_date = e.target.value || null;
            currentPage = 1;
            loadTransactions();
        });
    }
    
    if (endDate) {
        endDate.addEventListener('change', (e) => {
            currentFilters.end_date = e.target.value || null;
            currentPage = 1;
            loadTransactions();
        });
    }
    
    if (clearFiltersBtn) {
        clearFiltersBtn.addEventListener('click', clearFilters);
    }
    
    if (exportBtn) {
        exportBtn.addEventListener('click', handleExport);
    }
}

// Load transactions
async function loadTransactions() {
    try {
        const params = new URLSearchParams({
            page: currentPage,
            per_page: 50
        });
        
        if (currentFilters.search) params.append('search', currentFilters.search);
        if (currentFilters.type) params.append('type', currentFilters.type);
        if (currentFilters.category_id) params.append('category_id', currentFilters.category_id);
        if (currentFilters.start_date) params.append('start_date', currentFilters.start_date);
        if (currentFilters.end_date) params.append('end_date', currentFilters.end_date);
        
        const data = await apiRequest(`/transactions?${params.toString()}`);
        
        displayTransactions(data.transactions);
        updatePagination(data.pagination);
    } catch (error) {
        console.error('Error loading transactions:', error);
        if (error.message.includes('Token') || error.message.includes('401')) {
            handleLogout();
        }
    }
}

// Display transactions
function displayTransactions(transactions) {
    const tbody = document.getElementById('transactions-tbody');
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (transactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">No transactions found</td></tr>';
        return;
    }
    
    transactions.forEach(transaction => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${formatDate(transaction.date)}</td>
            <td><span class="badge ${transaction.type}">${transaction.type}</span></td>
            <td class="${transaction.type === 'income' ? 'positive' : 'negative'}">${formatCurrency(transaction.amount)}</td>
            <td>${transaction.description || '-'}</td>
            <td>
                ${transaction.category ? `<span style="color: ${transaction.category.color}">${transaction.category.name}</span>` : 'Uncategorized'}
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-secondary" onclick="editTransaction(${transaction.id})">Edit</button>
                    <button class="btn btn-danger" onclick="deleteTransaction(${transaction.id})">Delete</button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Update pagination
function updatePagination(pagination) {
    totalPages = pagination.pages;
    const paginationDiv = document.getElementById('pagination');
    if (!paginationDiv) return;
    
    paginationDiv.innerHTML = '';
    
    if (totalPages <= 1) return;
    
    // Previous button
    const prevBtn = document.createElement('button');
    prevBtn.textContent = 'Previous';
    prevBtn.disabled = currentPage === 1;
    prevBtn.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            loadTransactions();
        }
    });
    paginationDiv.appendChild(prevBtn);
    
    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= currentPage - 2 && i <= currentPage + 2)) {
            const pageBtn = document.createElement('button');
            pageBtn.textContent = i;
            pageBtn.classList.toggle('active', i === currentPage);
            pageBtn.addEventListener('click', () => {
                currentPage = i;
                loadTransactions();
            });
            paginationDiv.appendChild(pageBtn);
        } else if (i === currentPage - 3 || i === currentPage + 3) {
            const ellipsis = document.createElement('span');
            ellipsis.textContent = '...';
            paginationDiv.appendChild(ellipsis);
        }
    }
    
    // Next button
    const nextBtn = document.createElement('button');
    nextBtn.textContent = 'Next';
    nextBtn.disabled = currentPage === totalPages;
    nextBtn.addEventListener('click', () => {
        if (currentPage < totalPages) {
            currentPage++;
            loadTransactions();
        }
    });
    paginationDiv.appendChild(nextBtn);
}

// Open transaction modal
async function openTransactionModal(transactionId = null) {
    const modal = document.getElementById('transaction-modal');
    const form = document.getElementById('transaction-form');
    const title = document.getElementById('transaction-modal-title');
    
    // Load categories
    await loadCategoriesForSelect();
    
    if (transactionId) {
        title.textContent = 'Edit Transaction';
        // Load transaction data
        try {
            const data = await apiRequest(`/transactions/${transactionId}`);
            const t = data.transaction;
            document.getElementById('transaction-id').value = t.id;
            document.getElementById('transaction-type').value = t.type;
            document.getElementById('transaction-amount').value = t.amount;
            document.getElementById('transaction-description').value = t.description || '';
            document.getElementById('transaction-category').value = t.category_id || '';
            document.getElementById('transaction-date').value = formatDateTimeForInput(t.date);
        } catch (error) {
            showError('transaction-form-error', error.message);
            return;
        }
    } else {
        title.textContent = 'Add Transaction';
        form.reset();
        document.getElementById('transaction-id').value = '';
        document.getElementById('transaction-date').value = new Date().toISOString().slice(0, 16);
    }
    
    modal.classList.add('show');
}

// Close transaction modal
function closeTransactionModal() {
    const modal = document.getElementById('transaction-modal');
    modal.classList.remove('show');
    document.getElementById('transaction-form').reset();
    document.getElementById('transaction-form-error').textContent = '';
}

// Handle transaction submit
async function handleTransactionSubmit(e) {
    e.preventDefault();
    const errorDiv = document.getElementById('transaction-form-error');
    errorDiv.textContent = '';
    errorDiv.classList.remove('show');
    
    const transactionId = document.getElementById('transaction-id').value;
    const data = {
        type: document.getElementById('transaction-type').value,
        amount: parseFloat(document.getElementById('transaction-amount').value),
        description: document.getElementById('transaction-description').value,
        category_id: document.getElementById('transaction-category').value || null,
        date: document.getElementById('transaction-date').value
    };
    
    try {
        if (transactionId) {
            await apiRequest(`/transactions/${transactionId}`, {
                method: 'PUT',
                body: JSON.stringify(data)
            });
        } else {
            await apiRequest('/transactions', {
                method: 'POST',
                body: JSON.stringify(data)
            });
        }
        
        closeTransactionModal();
        loadTransactions();
        if (typeof loadReports === 'function') loadReports();
    } catch (error) {
        showError('transaction-form-error', error.message);
    }
}

// Edit transaction
function editTransaction(id) {
    openTransactionModal(id);
}

// Delete transaction
function deleteTransaction(id) {
    const modal = document.getElementById('delete-modal');
    const message = document.getElementById('delete-message');
    const confirmBtn = document.getElementById('confirm-delete-btn');
    
    message.textContent = 'Are you sure you want to delete this transaction?';
    
    const handleConfirm = async () => {
        try {
            await apiRequest(`/transactions/${id}`, { method: 'DELETE' });
            modal.classList.remove('show');
            loadTransactions();
            if (typeof loadReports === 'function') loadReports();
            confirmBtn.removeEventListener('click', handleConfirm);
        } catch (error) {
            showError('transaction-form-error', error.message);
        }
    };
    
    confirmBtn.onclick = handleConfirm;
    modal.classList.add('show');
}

// Clear filters
function clearFilters() {
    currentFilters = {};
    document.getElementById('search-input').value = '';
    document.getElementById('type-filter').value = '';
    document.getElementById('category-filter').value = '';
    document.getElementById('start-date').value = '';
    document.getElementById('end-date').value = '';
    currentPage = 1;
    loadTransactions();
}

// Handle export
async function handleExport() {
    try {
        const params = new URLSearchParams();
        if (currentFilters.search) params.append('search', currentFilters.search);
        if (currentFilters.type) params.append('type', currentFilters.type);
        if (currentFilters.category_id) params.append('category_id', currentFilters.category_id);
        if (currentFilters.start_date) params.append('start_date', currentFilters.start_date);
        if (currentFilters.end_date) params.append('end_date', currentFilters.end_date);
        
        const url = `${API_BASE_URL}/transactions/export?${params.toString()}`;
        const token = getToken();
        
        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (!response.ok) throw new Error('Export failed');
        
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `transactions_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(downloadUrl);
    } catch (error) {
        console.error('Export error:', error);
        alert('Failed to export transactions');
    }
}

// Load categories for select dropdown
async function loadCategoriesForSelect() {
    try {
        const data = await apiRequest('/categories');
        const select = document.getElementById('transaction-category');
        if (!select) return;
        
        // Keep the "No Category" option
        const currentValue = select.value;
        select.innerHTML = '<option value="">No Category</option>';
        
        data.categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category.id;
            option.textContent = category.name;
            select.appendChild(option);
        });
        
        // Restore previous value if editing
        if (currentValue) {
            select.value = currentValue;
        }
    } catch (error) {
        console.error('Error loading categories:', error);
    }
}
