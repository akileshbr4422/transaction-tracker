// Reports module

let categoryChart = null;
let timelineChart = null;

// Initialize reports
function initReports() {
    setupReportListeners();
    loadReports();
}

// Setup report event listeners
function setupReportListeners() {
    const applyBtn = document.getElementById('apply-report-filters-btn');
    if (applyBtn) {
        applyBtn.addEventListener('click', loadReports);
    }
}

// Load reports
async function loadReports() {
    try {
        const startDate = document.getElementById('report-start-date')?.value || '';
        const endDate = document.getElementById('report-end-date')?.value || '';
        
        const params = new URLSearchParams();
        if (startDate) params.append('start_date', startDate);
        if (endDate) params.append('end_date', endDate);
        
        // Load summary
        const summaryData = await apiRequest(`/reports/summary?${params.toString()}`);
        displaySummary(summaryData.summary);
        
        // Load category breakdown
        const categoryParams = new URLSearchParams(params);
        categoryParams.append('type', 'expense');
        const categoryData = await apiRequest(`/reports/by-category?${categoryParams.toString()}`);
        displayCategoryChart(categoryData.by_category);
        
        // Load timeline
        const timelineParams = new URLSearchParams(params);
        timelineParams.append('group_by', 'day');
        const timelineData = await apiRequest(`/reports/timeline?${timelineParams.toString()}`);
        displayTimelineChart(timelineData.timeline);
    } catch (error) {
        console.error('Error loading reports:', error);
        if (error.message.includes('Token') || error.message.includes('401')) {
            handleLogout();
        }
    }
}

// Display summary
function displaySummary(summary) {
    const totalIncomeEl = document.getElementById('total-income');
    const totalExpenseEl = document.getElementById('total-expense');
    const balanceEl = document.getElementById('balance');
    const transactionCountEl = document.getElementById('transaction-count');
    
    if (totalIncomeEl) {
        totalIncomeEl.textContent = formatCurrency(summary.total_income);
        totalIncomeEl.className = 'amount positive';
    }
    
    if (totalExpenseEl) {
        totalExpenseEl.textContent = formatCurrency(summary.total_expense);
        totalExpenseEl.className = 'amount negative';
    }
    
    if (balanceEl) {
        balanceEl.textContent = formatCurrency(summary.balance);
        balanceEl.className = summary.balance >= 0 ? 'amount positive' : 'amount negative';
    }
    
    if (transactionCountEl) {
        transactionCountEl.textContent = summary.transaction_count;
    }
}

// Display category chart
function displayCategoryChart(categories) {
    const ctx = document.getElementById('category-chart');
    if (!ctx) return;
    
    if (categoryChart) {
        categoryChart.destroy();
    }
    
    if (categories.length === 0) {
        ctx.parentElement.innerHTML = '<p style="text-align: center; color: var(--text-light);">No data available</p>';
        return;
    }
    
    const labels = categories.map(c => c.category_name);
    const data = categories.map(c => c.total);
    const colors = categories.map(c => c.color);
    
    categoryChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors,
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'right'
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = formatCurrency(context.parsed);
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.parsed / total) * 100).toFixed(1);
                            return `${label}: ${value} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
}

// Display timeline chart
function displayTimelineChart(timeline) {
    const ctx = document.getElementById('timeline-chart');
    if (!ctx) return;
    
    if (timelineChart) {
        timelineChart.destroy();
    }
    
    if (timeline.length === 0) {
        ctx.parentElement.innerHTML = '<p style="text-align: center; color: var(--text-light);">No data available</p>';
        return;
    }
    
    const labels = timeline.map(t => {
        const date = new Date(t.period);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    });
    const incomeData = timeline.map(t => t.income);
    const expenseData = timeline.map(t => t.expense);
    
    timelineChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Income',
                    data: incomeData,
                    borderColor: '#2ecc71',
                    backgroundColor: 'rgba(46, 204, 113, 0.1)',
                    tension: 0.4,
                    fill: true
                },
                {
                    label: 'Expense',
                    data: expenseData,
                    borderColor: '#e74c3c',
                    backgroundColor: 'rgba(231, 76, 60, 0.1)',
                    tension: 0.4,
                    fill: true
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return formatCurrency(value);
                        }
                    }
                }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ${formatCurrency(context.parsed.y)}`;
                        }
                    }
                }
            }
        }
    });
}
