// Main application module

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

// Initialize application
function initApp() {
    // Initialize authentication
    initAuth();
    
    // Setup dashboard tab navigation
    setupDashboardTabs();
    
    // Setup delete modal
    setupDeleteModal();
}

// Setup dashboard tabs
function setupDashboardTabs() {
    const tabButtons = document.querySelectorAll('.dashboard-tabs .tab-btn');
    const views = document.querySelectorAll('.view');
    
    tabButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const viewName = e.target.dataset.view;
            
            // Update active tab
            tabButtons.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            
            // Show corresponding view
            views.forEach(v => v.classList.remove('active'));
            const targetView = document.getElementById(`${viewName}-view`);
            if (targetView) {
                targetView.classList.add('active');
                
                // Load data for the view
                switch(viewName) {
                    case 'transactions':
                        if (typeof initTransactions === 'function') {
                            initTransactions();
                        }
                        break;
                    case 'categories':
                        if (typeof initCategories === 'function') {
                            initCategories();
                        }
                        break;
                    case 'reports':
                        if (typeof initReports === 'function') {
                            initReports();
                        }
                        break;
                }
            }
        });
    });
}

// Setup delete modal
function setupDeleteModal() {
    const modal = document.getElementById('delete-modal');
    const cancelBtn = document.getElementById('cancel-delete-btn');
    
    if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
            modal.classList.remove('show');
        });
    }
    
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('show');
            }
        });
    }
}
