const app = {
    transactions: [],
    categories: [],
    budget: { monthly: 0 },
    charts: {},
    templates: [],
    recurringTransactions: [],
    showingRecurring: false,
    currentPeriodType: 'monthly',
    currentPeriodOffset: 0, // 0 = current, -1 = previous, 1 = next
    customStartDate: null,
    customEndDate: null,
    transactionsPeriod: 'monthly',
    transactionsOffset: 0,
    transactionsCustomStartDate: null,
    transactionsCustomEndDate: null,

    init() {
        this.loadData();
        this.initializeDefaultCategories();
        this.setupEventListeners();
        this.setDefaultDate();
        this.initializeCustomDropdowns();
        this.render();
    },

    loadData() {
        const saved = localStorage.getItem('budgetTrackerData');
        if (saved) {
            const data = JSON.parse(saved);
            this.transactions = data.transactions || [];
            this.categories = data.categories || [];
            this.budget = data.budget || { monthly: 0 };
            this.templates = data.templates || [];
            this.recurringTransactions = data.recurringTransactions || [];
        }
    },

    saveData() {
        localStorage.setItem('budgetTrackerData', JSON.stringify({
            transactions: this.transactions,
            categories: this.categories,
            budget: this.budget,
            templates: this.templates,
            recurringTransactions: this.recurringTransactions
        }));
    },

    initializeDefaultCategories() {
        if (this.categories.length === 0) {
            this.categories = [
                { id: 'salary', name: 'Salary', icon: 'fa-money-bill-wave', color: '#10b981', type: 'income' },
                { id: 'freelance', name: 'Freelance', icon: 'fa-laptop-code', color: '#059669', type: 'income' },
                { id: 'investment', name: 'Investment', icon: 'fa-chart-line', color: '#34d399', type: 'income' },
                { id: 'other-income', name: 'Other Income', icon: 'fa-hand-holding-dollar', color: '#6ee7b7', type: 'income' },
                { id: 'food', name: 'Food & Dining', icon: 'fa-utensils', color: '#ef4444', type: 'expense' },
                { id: 'transport', name: 'Transportation', icon: 'fa-car', color: '#f59e0b', type: 'expense' },
                { id: 'shopping', name: 'Shopping', icon: 'fa-shopping-bag', color: '#8b5cf6', type: 'expense' },
                { id: 'bills', name: 'Bills & Utilities', icon: 'fa-file-invoice-dollar', color: '#3b82f6', type: 'expense' },
                { id: 'entertainment', name: 'Entertainment', icon: 'fa-film', color: '#ec4899', type: 'expense' },
                { id: 'health', name: 'Health & Fitness', icon: 'fa-heartbeat', color: '#06b6d4', type: 'expense' },
                { id: 'education', name: 'Education', icon: 'fa-graduation-cap', color: '#14b8a6', type: 'expense' },
                { id: 'other', name: 'Other', icon: 'fa-ellipsis', color: '#6b7280', type: 'both' }
            ];
            this.saveData();
        }
    },

    formatMoney(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);
    },

    renderIcon(icon) {
        if (!icon) return '<i class="fas fa-circle"></i>';
        // Check if icon is emoji or Font Awesome class
        const isEmoji = !icon.startsWith('fa-');
        return isEmoji
            ? `<span style="font-size: 1.5rem;">${icon}</span>`
            : `<i class="fas ${icon}"></i>`;
    },

    setupEventListeners() {
        // Sidebar navigation
        document.querySelectorAll('.nav-item').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tab = e.currentTarget.dataset.tab;
                this.switchTab(tab);
            });
        });

        // Transaction type toggle
        const typeButtons = document.querySelectorAll('.type-btn');
        if (typeButtons.length > 0) {
            typeButtons.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const type = e.currentTarget.dataset.type;
                    this.toggleTransactionType(type);
                });
            });
        }

        // Forms
        const transactionForm = document.getElementById('transaction-form');
        if (transactionForm) {
            transactionForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.addTransaction();
            });
        }

        const categoryForm = document.getElementById('category-form');
        if (categoryForm) {
            categoryForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.addCategory();
            });
        }

        const editCategoryForm = document.getElementById('edit-category-form');
        if (editCategoryForm) {
            editCategoryForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.updateCategory();
            });
        }

        const editForm = document.getElementById('edit-form');
        if (editForm) {
            editForm.addEventListener('submit', (e) => {
                this.handleEditSubmit(e);
            });
        }

        const budgetForm = document.getElementById('budget-form');
        if (budgetForm) {
            budgetForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.saveBudget();
            });
        }

        // Recurring checkbox
        const recurringCheckbox = document.getElementById('recurring');
        if (recurringCheckbox) {
            recurringCheckbox.addEventListener('change', (e) => {
                const options = document.getElementById('recurring-options');
                if (options) {
                    options.style.display = e.target.checked ? 'block' : 'none';
                }
            });
        }

        // Filters
        const periodFilter = document.getElementById('analytics-period');
        if (periodFilter) {
            periodFilter.addEventListener('change', () => this.renderCharts());
        }

        // Custom dropdown handlers
        this.setupCustomDropdowns();

        // Color picker for add category
        document.querySelectorAll('.color-option').forEach(option => {
            option.addEventListener('click', (e) => {
                e.preventDefault();
                const color = e.currentTarget.dataset.color;
                document.getElementById('category-color').value = color;
                document.querySelectorAll('.color-option').forEach(opt => opt.classList.remove('selected'));
                e.currentTarget.classList.add('selected');
            });
        });

        // Close modals
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.style.display = 'none';
                }
            });
        });

        document.querySelectorAll('.modal-close').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                if (modal) modal.style.display = 'none';
            });
        });
    },

    switchTab(tabName) {
        // Update nav items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');

        // Render specific content
        if (tabName === 'dashboard') {
            this.updatePeriodLabel();
            this.renderDashboard();
        } else if (tabName === 'transactions') {
            this.updateTransactionsPeriodLabel();
            this.renderTransactions();
        } else if (tabName === 'analytics') {
            this.renderCharts();
        } else if (tabName === 'categories') {
            this.renderCategories();
        } else if (tabName === 'automation') {
            this.renderAutomation();
        }
    },

    setupCustomDropdowns() {
        // Toggle dropdown on trigger click
        document.addEventListener('click', (e) => {
            const trigger = e.target.closest('.custom-select-trigger');

            if (trigger) {
                const dropdown = trigger.closest('.custom-select');
                const isOpen = dropdown.classList.contains('open');

                // Close all dropdowns
                document.querySelectorAll('.custom-select').forEach(d => d.classList.remove('open'));

                // Toggle current dropdown
                if (!isOpen) {
                    dropdown.classList.add('open');
                }

                e.stopPropagation();
            } else {
                // Close all dropdowns when clicking outside
                document.querySelectorAll('.custom-select').forEach(d => d.classList.remove('open'));
            }
        });

        // Setup custom date picker for main transaction form
        this.setupCustomDatePicker();
    },

    setupCustomDatePicker() {
        const dateDisplay = document.getElementById('date-display');
        const dateInput = document.getElementById('date');
        const datePicker = document.getElementById('date-picker');
        const calendar = document.getElementById('custom-calendar');
        const calendarDays = document.getElementById('calendar-days');
        const monthYearDisplay = document.getElementById('calendar-month-year');
        const prevMonthBtn = document.getElementById('prev-month');
        const nextMonthBtn = document.getElementById('next-month');
        const todayBtn = document.getElementById('calendar-today');
        const clearBtn = document.getElementById('calendar-clear');

        if (!dateDisplay || !dateInput || !calendar) return;

        let currentDate = new Date();
        let selectedDate = null;

        // Toggle calendar
        dateDisplay.addEventListener('click', (e) => {
            e.stopPropagation();
            calendar.classList.toggle('open');
            if (calendar.classList.contains('open')) {
                renderCalendar();
            }
        });

        // Close calendar when clicking outside
        document.addEventListener('click', (e) => {
            if (!datePicker.contains(e.target)) {
                calendar.classList.remove('open');
            }
        });

        // Navigation
        prevMonthBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            currentDate.setMonth(currentDate.getMonth() - 1);
            renderCalendar();
        });

        nextMonthBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            currentDate.setMonth(currentDate.getMonth() + 1);
            renderCalendar();
        });

        // Today button
        todayBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            selectDate(new Date());
            calendar.classList.remove('open');
        });

        // Clear button
        clearBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            selectedDate = null;
            dateInput.value = '';
            dateDisplay.value = '';
            calendar.classList.remove('open');
        });

        function renderCalendar() {
            const year = currentDate.getFullYear();
            const month = currentDate.getMonth();

            // Update header
            monthYearDisplay.textContent = new Date(year, month).toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric'
            });

            // Get first day of month and number of days
            const firstDay = new Date(year, month, 1).getDay();
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const today = new Date();

            // Clear previous days
            calendarDays.innerHTML = '';

            // Add empty cells for days before month starts
            for (let i = 0; i < firstDay; i++) {
                const emptyDay = document.createElement('button');
                emptyDay.type = 'button';
                emptyDay.className = 'calendar-day disabled';
                calendarDays.appendChild(emptyDay);
            }

            // Add days of month
            for (let day = 1; day <= daysInMonth; day++) {
                const dayBtn = document.createElement('button');
                dayBtn.type = 'button';
                dayBtn.className = 'calendar-day';
                dayBtn.textContent = day;

                const date = new Date(year, month, day);

                // Check if today
                if (date.toDateString() === today.toDateString()) {
                    dayBtn.classList.add('today');
                }

                // Check if selected
                if (selectedDate && date.toDateString() === selectedDate.toDateString()) {
                    dayBtn.classList.add('selected');
                }

                dayBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    selectDate(date);
                    calendar.classList.remove('open');
                });

                calendarDays.appendChild(dayBtn);
            }
        }

        function selectDate(date) {
            selectedDate = date;
            const formatted = date.toLocaleDateString('en-US', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
            dateDisplay.value = formatted;
            dateInput.value = date.toISOString().split('T')[0];
            currentDate = new Date(date);
        }

        // Set default to today
        selectDate(new Date());

        // Initialize all other custom calendars
        this.initializeAllCustomCalendars();
    },

    initializeAllCustomCalendars() {
        // Dashboard custom date range
        this.initializeCustomCalendar('custom-start-date', 'custom-start-date-display', 'custom-start-calendar', 'custom-start-calendar-days', 'custom-start-month-year', 'custom-start-prev-month', 'custom-start-next-month', 'custom-start-calendar-today', 'custom-start-calendar-clear', 'custom-start-date-picker');
        this.initializeCustomCalendar('custom-end-date', 'custom-end-date-display', 'custom-end-calendar', 'custom-end-calendar-days', 'custom-end-month-year', 'custom-end-prev-month', 'custom-end-next-month', 'custom-end-calendar-today', 'custom-end-calendar-clear', 'custom-end-date-picker');

        // Transactions custom date range
        this.initializeCustomCalendar('transactions-custom-start-date', 'transactions-custom-start-date-display', 'transactions-custom-start-calendar', 'transactions-custom-start-calendar-days', 'transactions-custom-start-month-year', 'transactions-custom-start-prev-month', 'transactions-custom-start-next-month', 'transactions-custom-start-calendar-today', 'transactions-custom-start-calendar-clear', 'transactions-custom-start-date-picker', () => this.handleTransactionsCustomDateChange());
        this.initializeCustomCalendar('transactions-custom-end-date', 'transactions-custom-end-date-display', 'transactions-custom-end-calendar', 'transactions-custom-end-calendar-days', 'transactions-custom-end-month-year', 'transactions-custom-end-prev-month', 'transactions-custom-end-next-month', 'transactions-custom-end-calendar-today', 'transactions-custom-end-calendar-clear', 'transactions-custom-end-date-picker', () => this.handleTransactionsCustomDateChange());

        // Recurring end date
        this.initializeCustomCalendar('recurring-end', 'recurring-end-display', 'recurring-end-calendar', 'recurring-end-calendar-days', 'recurring-end-month-year', 'recurring-end-prev-month', 'recurring-end-next-month', 'recurring-end-calendar-today', 'recurring-end-calendar-clear', 'recurring-end-picker');

        // Edit transaction date
        this.initializeCustomCalendar('edit-date', 'edit-date-display', 'edit-date-calendar', 'edit-date-calendar-days', 'edit-date-month-year', 'edit-date-prev-month', 'edit-date-next-month', 'edit-date-calendar-today', 'edit-date-calendar-clear', 'edit-date-picker');

        // Edit recurring dates
        this.initializeCustomCalendar('edit-recurring-next-date', 'edit-recurring-next-date-display', 'edit-recurring-next-date-calendar', 'edit-recurring-next-date-calendar-days', 'edit-recurring-next-date-month-year', 'edit-recurring-next-date-prev-month', 'edit-recurring-next-date-next-month', 'edit-recurring-next-date-calendar-today', 'edit-recurring-next-date-calendar-clear', 'edit-recurring-next-date-picker');
        this.initializeCustomCalendar('edit-recurring-end-date', 'edit-recurring-end-date-display', 'edit-recurring-end-date-calendar', 'edit-recurring-end-date-calendar-days', 'edit-recurring-end-date-month-year', 'edit-recurring-end-date-prev-month', 'edit-recurring-end-date-next-month', 'edit-recurring-end-date-calendar-today', 'edit-recurring-end-date-calendar-clear', 'edit-recurring-end-date-picker');
    },

    initializeCustomCalendar(dateInputId, dateDisplayId, calendarId, calendarDaysId, monthYearId, prevMonthId, nextMonthId, todayBtnId, clearBtnId, datePickerId, onChangeCallback) {
        const dateDisplay = document.getElementById(dateDisplayId);
        const dateInput = document.getElementById(dateInputId);
        const datePicker = document.getElementById(datePickerId);
        const calendar = document.getElementById(calendarId);
        const calendarDays = document.getElementById(calendarDaysId);
        const monthYearDisplay = document.getElementById(monthYearId);
        const prevMonthBtn = document.getElementById(prevMonthId);
        const nextMonthBtn = document.getElementById(nextMonthId);
        const todayBtn = document.getElementById(todayBtnId);
        const clearBtn = document.getElementById(clearBtnId);

        if (!dateDisplay || !dateInput || !calendar) return;

        let currentDate = new Date();
        let selectedDate = null;

        // Toggle calendar
        dateDisplay.addEventListener('click', (e) => {
            e.stopPropagation();
            calendar.classList.toggle('open');
            if (calendar.classList.contains('open')) {
                renderCalendar();
            }
        });

        // Close calendar when clicking outside
        document.addEventListener('click', (e) => {
            if (datePicker && !datePicker.contains(e.target)) {
                calendar.classList.remove('open');
            }
        });

        // Navigation
        prevMonthBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            currentDate.setMonth(currentDate.getMonth() - 1);
            renderCalendar();
        });

        nextMonthBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            currentDate.setMonth(currentDate.getMonth() + 1);
            renderCalendar();
        });

        // Today button
        todayBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            selectDate(new Date());
            calendar.classList.remove('open');
        });

        // Clear button
        clearBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            selectedDate = null;
            dateInput.value = '';
            dateDisplay.value = '';
            calendar.classList.remove('open');
            if (onChangeCallback) onChangeCallback();
        });

        function renderCalendar() {
            const year = currentDate.getFullYear();
            const month = currentDate.getMonth();

            // Update header
            monthYearDisplay.textContent = new Date(year, month).toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric'
            });

            // Get first day of month and number of days
            const firstDay = new Date(year, month, 1).getDay();
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const today = new Date();

            // Clear previous days
            calendarDays.innerHTML = '';

            // Add empty cells for days before month starts
            for (let i = 0; i < firstDay; i++) {
                const emptyDay = document.createElement('button');
                emptyDay.type = 'button';
                emptyDay.className = 'calendar-day disabled';
                calendarDays.appendChild(emptyDay);
            }

            // Add days of month
            for (let day = 1; day <= daysInMonth; day++) {
                const dayBtn = document.createElement('button');
                dayBtn.type = 'button';
                dayBtn.className = 'calendar-day';
                dayBtn.textContent = day;

                const date = new Date(year, month, day);

                // Check if today
                if (date.toDateString() === today.toDateString()) {
                    dayBtn.classList.add('today');
                }

                // Check if selected
                if (selectedDate && date.toDateString() === selectedDate.toDateString()) {
                    dayBtn.classList.add('selected');
                }

                dayBtn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    selectDate(date);
                    calendar.classList.remove('open');
                });

                calendarDays.appendChild(dayBtn);
            }
        }

        function selectDate(date) {
            selectedDate = date;
            const formatted = date.toLocaleDateString('en-US', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
            dateDisplay.value = formatted;
            dateInput.value = date.toISOString().split('T')[0];
            currentDate = new Date(date);
            if (onChangeCallback) onChangeCallback();
        }
    },

    createSimpleCustomDropdown(selectId, options, defaultValue, onChangeCallback) {
        const selectElement = document.getElementById(selectId);
        if (!selectElement) return;

        // Create custom dropdown structure
        const customDropdown = document.createElement('div');
        customDropdown.className = 'custom-select';
        customDropdown.id = `${selectId}-custom`;

        const trigger = document.createElement('div');
        trigger.className = 'custom-select-trigger';

        const valueSpan = document.createElement('span');
        valueSpan.className = 'custom-select-value';
        const defaultOption = options.find(opt => opt.value === defaultValue);
        valueSpan.textContent = defaultOption ? defaultOption.label : options[0].label;

        const icon = document.createElement('i');
        icon.className = 'fas fa-chevron-down';

        trigger.appendChild(valueSpan);
        trigger.appendChild(icon);

        const optionsContainer = document.createElement('div');
        optionsContainer.className = 'custom-select-options';

        options.forEach(option => {
            const optionDiv = document.createElement('div');
            optionDiv.className = 'custom-select-option';
            if (option.value === defaultValue) {
                optionDiv.classList.add('selected');
            }
            optionDiv.textContent = option.label;
            optionDiv.dataset.value = option.value;

            optionDiv.addEventListener('click', (e) => {
                e.stopPropagation();

                // Update selected state
                optionsContainer.querySelectorAll('.custom-select-option').forEach(opt => {
                    opt.classList.remove('selected');
                });
                optionDiv.classList.add('selected');

                // Update display
                valueSpan.textContent = option.label;

                // Update hidden select
                selectElement.value = option.value;

                // Close dropdown
                customDropdown.classList.remove('open');

                // Call callback
                if (onChangeCallback) {
                    onChangeCallback(option.value);
                }
            });

            optionsContainer.appendChild(optionDiv);
        });

        customDropdown.appendChild(trigger);
        customDropdown.appendChild(optionsContainer);

        // Replace select with custom dropdown
        selectElement.style.display = 'none';
        selectElement.parentNode.insertBefore(customDropdown, selectElement);

        return customDropdown;
    },

    initializeCustomDropdowns() {
        // Setup click handlers for all custom dropdowns
        this.setupCustomDropdownHandlers('dashboard-period', (value) => this.handlePeriodChange());
        this.setupCustomDropdownHandlers('transactions-period', (value) => this.handleTransactionsPeriodChange());
        this.setupCustomDropdownHandlers('analytics-period', (value) => this.renderCharts());
        this.setupCustomDropdownHandlers('recurring-frequency', null);
        this.setupCustomDropdownHandlers('category-type', null);
        this.setupCustomDropdownHandlers('edit-category-type', null);
        this.setupCustomDropdownHandlers('edit-recurring-type', null);
        this.setupCustomDropdownHandlers('edit-recurring-frequency', null);
    },

    setupCustomDropdownHandlers(selectId, onChangeCallback) {
        const customDropdown = document.getElementById(`${selectId}-select`);
        const hiddenInput = document.getElementById(selectId);

        if (!customDropdown || !hiddenInput) return;

        const trigger = customDropdown.querySelector('.custom-select-trigger');
        const valueSpan = customDropdown.querySelector('.custom-select-value');
        const optionsContainer = customDropdown.querySelector('.custom-select-options');
        const options = optionsContainer.querySelectorAll('.custom-select-option');

        options.forEach(option => {
            option.addEventListener('click', (e) => {
                e.stopPropagation();

                // Update selected state
                options.forEach(opt => opt.classList.remove('selected'));
                option.classList.add('selected');

                // Update display
                valueSpan.textContent = option.textContent;

                // Update hidden input
                hiddenInput.value = option.dataset.value;

                // Close dropdown
                customDropdown.classList.remove('open');

                // Call callback
                if (onChangeCallback) {
                    onChangeCallback(option.dataset.value);
                }
            });
        });
    },

    updateCustomDropdown(selectId, options, selectedValue) {
        const customDropdown = document.getElementById(`${selectId}-custom`);
        const selectElement = document.getElementById(selectId);

        if (!customDropdown || !selectElement) return;

        const valueSpan = customDropdown.querySelector('.custom-select-value');
        const optionsContainer = customDropdown.querySelector('.custom-select-options');

        // Clear existing options
        optionsContainer.innerHTML = '';

        // Add new options
        options.forEach(option => {
            const optionDiv = document.createElement('div');
            optionDiv.className = 'custom-select-option';
            if (option.value === selectedValue) {
                optionDiv.classList.add('selected');
                valueSpan.textContent = option.label;
            }
            optionDiv.textContent = option.label;
            optionDiv.dataset.value = option.value;

            optionDiv.addEventListener('click', (e) => {
                e.stopPropagation();

                // Update selected state
                optionsContainer.querySelectorAll('.custom-select-option').forEach(opt => {
                    opt.classList.remove('selected');
                });
                optionDiv.classList.add('selected');

                // Update display
                valueSpan.textContent = option.label;

                // Update hidden select
                selectElement.value = option.value;

                // Close dropdown
                customDropdown.classList.remove('open');
            });

            optionsContainer.appendChild(optionDiv);
        });

        // Update hidden select value
        selectElement.value = selectedValue;
    },

    toggleTransactionType(type) {
        document.querySelectorAll('.type-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`.type-btn[data-type="${type}"]`).classList.add('active');
        
        const typeInput = document.getElementById('transaction-type');
        if (typeInput) {
            typeInput.value = type;
        }
        
        this.updateCategoryOptions(type);
    },

    updateCategoryOptions(type = null) {
        // Update the custom dropdown
        this.updateCategoryDropdown(type);
    },

    updateCategoryDropdown(type = null) {
        const container = document.getElementById('category-options');
        const trigger = document.querySelector('#category-select .custom-select-trigger');
        if (!container || !trigger) return;

        const filteredCategories = type
            ? this.categories.filter(c => c.type === type || c.type === 'both')
            : this.categories;

        if (filteredCategories.length === 0) {
            container.innerHTML = '<div style="padding: 1rem; text-align: center; color: var(--text-secondary);">No categories available</div>';
            return;
        }

        container.innerHTML = filteredCategories.map(cat => `
            <div class="custom-select-option" data-category-id="${cat.id}" data-category-name="${cat.name}" data-category-icon="${cat.icon}" data-category-color="${cat.color}">
                <div class="category-icon-small" style="background: ${cat.color}20; color: ${cat.color}">
                    ${this.renderIcon(cat.icon)}
                </div>
                <span class="category-name">${cat.name}</span>
            </div>
        `).join('');

        // Add click handlers
        container.querySelectorAll('.custom-select-option').forEach(option => {
            option.addEventListener('click', () => {
                const categoryId = option.dataset.categoryId;
                const categoryName = option.dataset.categoryName;
                const categoryIcon = option.dataset.categoryIcon;
                const categoryColor = option.dataset.categoryColor;

                this.selectCategory(categoryId, categoryName, categoryIcon, categoryColor);
            });
        });
    },

    selectCategory(categoryId, categoryName, categoryIcon, categoryColor) {
        // Update hidden input
        document.getElementById('category').value = categoryId;

        // Update trigger display
        const trigger = document.querySelector('#category-select .custom-select-trigger');
        if (trigger) {
            trigger.innerHTML = `
                <span class="custom-select-value">
                    <div class="category-icon-small" style="background: ${categoryColor}20; color: ${categoryColor}">
                        ${this.renderIcon(categoryIcon)}
                    </div>
                    <span>${categoryName}</span>
                </span>
                <i class="fas fa-chevron-down"></i>
            `;
        }

        // Close dropdown
        document.getElementById('category-select').classList.remove('open');

        // Update selected state
        document.querySelectorAll('#category-options .custom-select-option').forEach(opt => {
            opt.classList.toggle('selected', opt.dataset.categoryId === categoryId);
        });
    },

    updateCategoryChipSelector(type = null) {
        const container = document.getElementById('category-chips-selector');
        if (!container) return;

        const filteredCategories = type
            ? this.categories.filter(c => c.type === type || c.type === 'both')
            : this.categories;

        if (filteredCategories.length === 0) {
            container.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 1rem;">No categories available. Add categories first.</p>';
            return;
        }

        container.innerHTML = filteredCategories.map(cat => `
            <button type="button" class="category-chip-option" data-category-id="${cat.id}" onclick="app.selectCategory('${cat.id}')">
                <div class="category-icon-circle" style="background: ${cat.color}20; color: ${cat.color}">
                    ${this.renderIcon(cat.icon)}
                </div>
                <div class="category-name">${cat.name}</div>
            </button>
        `).join('');
    },

    selectCategory(categoryId) {
        // Update hidden input
        document.getElementById('category').value = categoryId;

        // Update visual selection
        document.querySelectorAll('.category-chip-option').forEach(chip => {
            chip.classList.toggle('selected', chip.dataset.categoryId === categoryId);
        });
    },

    setDefaultDate() {
        const dateInput = document.getElementById('date');
        if (dateInput) {
            const today = new Date().toISOString().split('T')[0];
            dateInput.value = today;
        }
    },

    addTransaction() {
        const type = document.getElementById('transaction-type').value;
        const amount = parseFloat(document.getElementById('amount').value);
        const category = document.getElementById('category').value;
        const description = document.getElementById('description').value;
        const date = document.getElementById('date').value;
        const isRecurring = document.getElementById('recurring')?.checked || false;
        const frequency = isRecurring ? document.getElementById('recurring-frequency')?.value : null;
        const saveAsTemplate = document.getElementById('save-template')?.checked || false;

        if (!amount || !category || !date) {
            alert('Please fill in all required fields');
            return;
        }

        const transaction = {
            id: Date.now().toString(),
            type,
            amount,
            category,
            description,
            date,
            isRecurring,
            frequency,
            timestamp: new Date().toISOString()
        };

        this.transactions.unshift(transaction);

        // If recurring, also create a recurring transaction entry
        if (isRecurring && frequency) {
            const recurringTransaction = {
                id: 'recurring-' + Date.now(),
                type,
                amount,
                category,
                description,
                frequency,
                nextDate: this.calculateNextDate(date, frequency),
                active: true,
                createdDate: date
            };
            this.recurringTransactions.push(recurringTransaction);
        }

        // If save as template is checked, create a template
        if (saveAsTemplate) {
            const template = {
                id: 'template-' + Date.now(),
                name: description || 'Unnamed Template',
                type,
                amount,
                category,
                description
            };
            this.templates.push(template);
        }

        this.saveData();

        // Reset form
        document.getElementById('transaction-form').reset();
        this.setDefaultDate();
        this.toggleTransactionType('expense');

        // Hide recurring options
        const recurringOptions = document.getElementById('recurring-options');
        if (recurringOptions) {
            recurringOptions.style.display = 'none';
        }

        // Show success and switch to transactions
        let message = 'Transaction added successfully!';
        if (saveAsTemplate && isRecurring) {
            message = 'Transaction, template, and recurring transaction created!';
        } else if (saveAsTemplate) {
            message = 'Transaction added and template saved!';
        } else if (isRecurring) {
            message = 'Transaction and recurring transaction created!';
        }

        this.showNotification(message, 'success');
        this.switchTab('transactions');
    },

    calculateNextDate(currentDate, frequency) {
        const date = new Date(currentDate);

        switch(frequency) {
            case 'daily':
                date.setDate(date.getDate() + 1);
                break;
            case 'weekly':
                date.setDate(date.getDate() + 7);
                break;
            case 'biweekly':
                date.setDate(date.getDate() + 14);
                break;
            case 'monthly':
                date.setMonth(date.getMonth() + 1);
                break;
            case 'yearly':
                date.setFullYear(date.getFullYear() + 1);
                break;
        }

        return date.toISOString().split('T')[0];
    },

    deleteTransaction(id) {
        if (confirm('Are you sure you want to delete this transaction?')) {
            this.transactions = this.transactions.filter(t => t.id !== id);
            this.saveData();
            this.render();
            this.showNotification('Transaction deleted', 'success');
        }
    },

    addCategory() {
        const name = document.getElementById('category-name').value;
        const icon = document.getElementById('category-icon').value;
        const color = document.getElementById('category-color').value;
        const type = document.getElementById('category-type').value;

        console.log('Adding category:', { name, icon, color, type });

        if (!name || !icon || !color || !type) {
            alert('Please fill in all fields');
            return;
        }

        const category = {
            id: name.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now(),
            name,
            icon,
            color,
            type
        };

        console.log('Category object:', category);
        this.categories.push(category);
        console.log('All categories:', this.categories);
        this.saveData();

        document.getElementById('category-form').reset();
        document.getElementById('category-icon').value = '⭕'; // Reset to default emoji
        this.closeAddCategoryModal();
        this.render();
        this.showNotification('Category added successfully!', 'success');
    },

    deleteCategory(id) {
        const hasTransactions = this.transactions.some(t => t.category === id);
        if (hasTransactions) {
            alert('Cannot delete category with existing transactions');
            return;
        }

        if (confirm('Are you sure you want to delete this category?')) {
            this.categories = this.categories.filter(c => c.id !== id);
            this.saveData();
            this.renderCategories();
            this.showNotification('Category deleted', 'success');
        }
    },

    toggleSelectMode() {
        const isSelectMode = document.body.classList.toggle('select-mode');
        const selectBtn = document.getElementById('select-mode-btn');
        const deleteBtn = document.getElementById('delete-selected-btn');

        if (isSelectMode) {
            selectBtn.innerHTML = '<i class="fas fa-times"></i> Cancel';
            selectBtn.classList.remove('btn-secondary');
            selectBtn.classList.add('btn-secondary-active');
            deleteBtn.style.display = 'inline-flex';
        } else {
            selectBtn.innerHTML = '<i class="fas fa-check-square"></i> Select';
            selectBtn.classList.remove('btn-secondary-active');
            selectBtn.classList.add('btn-secondary');
            deleteBtn.style.display = 'none';

            // Uncheck all checkboxes
            document.querySelectorAll('.category-checkbox:checked').forEach(cb => cb.checked = false);
            this.updateSelectedCount();
        }
    },

    updateSelectedCount() {
        const checkboxes = document.querySelectorAll('.category-checkbox:checked');
        const count = checkboxes.length;
        const countTextEl = document.getElementById('selected-count-text');
        const deleteBtn = document.getElementById('delete-selected-btn');

        if (countTextEl) {
            countTextEl.textContent = count > 0 ? `(${count})` : '';
        }
        if (deleteBtn) {
            deleteBtn.disabled = count === 0;
            if (count > 0) {
                deleteBtn.classList.remove('btn-danger-outline');
                deleteBtn.classList.add('btn-danger');
            } else {
                deleteBtn.classList.remove('btn-danger');
                deleteBtn.classList.add('btn-danger-outline');
            }
        }

        // Update card selected state
        document.querySelectorAll('.category-card').forEach(card => {
            const checkbox = card.querySelector('.category-checkbox');
            if (checkbox && checkbox.checked) {
                card.classList.add('selected');
            } else {
                card.classList.remove('selected');
            }
        });
    },

    attachCategoryCardListeners() {
        document.querySelectorAll('.category-card').forEach(card => {
            card.addEventListener('click', (e) => {
                // Only allow selection in select mode
                if (!document.body.classList.contains('select-mode')) {
                    return;
                }

                // Don't toggle if clicking on buttons or checkbox itself
                if (e.target.closest('.category-card-actions') ||
                    e.target.closest('.category-checkbox-wrapper')) {
                    return;
                }

                const checkbox = card.querySelector('.category-checkbox');
                if (checkbox) {
                    checkbox.checked = !checkbox.checked;
                    this.updateSelectedCount();
                }
            });
        });
    },

    toggleTransactionSelectMode() {
        const isSelectMode = document.body.classList.toggle('transaction-select-mode');
        const selectBtn = document.getElementById('select-transactions-btn');
        const deleteBtn = document.getElementById('delete-selected-transactions-btn');

        if (isSelectMode) {
            selectBtn.innerHTML = '<i class="fas fa-times"></i> Cancel';
            selectBtn.classList.remove('btn-secondary');
            selectBtn.classList.add('btn-secondary-active');
            deleteBtn.style.display = 'inline-flex';
        } else {
            selectBtn.innerHTML = '<i class="fas fa-check-square"></i> Select';
            selectBtn.classList.remove('btn-secondary-active');
            selectBtn.classList.add('btn-secondary');
            deleteBtn.style.display = 'none';

            // Uncheck all checkboxes
            document.querySelectorAll('.transaction-checkbox:checked').forEach(cb => cb.checked = false);
            this.updateSelectedTransactionsCount();
        }
    },

    updateSelectedTransactionsCount() {
        const checkboxes = document.querySelectorAll('.transaction-checkbox:checked');
        const count = checkboxes.length;
        const countTextEl = document.getElementById('selected-transactions-count-text');
        const deleteBtn = document.getElementById('delete-selected-transactions-btn');

        if (countTextEl) {
            countTextEl.textContent = count > 0 ? `(${count})` : '';
        }
        if (deleteBtn) {
            deleteBtn.disabled = count === 0;
            if (count > 0) {
                deleteBtn.classList.remove('btn-danger-outline');
                deleteBtn.classList.add('btn-danger');
            } else {
                deleteBtn.classList.remove('btn-danger');
                deleteBtn.classList.add('btn-danger-outline');
            }
        }

        // Update card selected state
        document.querySelectorAll('.transaction-card').forEach(card => {
            const checkbox = card.querySelector('.transaction-checkbox');
            if (checkbox && checkbox.checked) {
                card.classList.add('selected');
            } else {
                card.classList.remove('selected');
            }
        });
    },

    attachTransactionCardListeners() {
        document.querySelectorAll('.transaction-card').forEach(card => {
            card.addEventListener('click', (e) => {
                // Only allow selection in select mode
                if (!document.body.classList.contains('transaction-select-mode')) {
                    return;
                }

                // Don't toggle if clicking on buttons or checkbox itself
                if (e.target.closest('.transaction-actions') ||
                    e.target.closest('.transaction-checkbox-wrapper')) {
                    return;
                }

                const checkbox = card.querySelector('.transaction-checkbox');
                if (checkbox) {
                    checkbox.checked = !checkbox.checked;
                    this.updateSelectedTransactionsCount();
                }
            });
        });
    },

    deleteSelectedTransactions() {
        const checkboxes = document.querySelectorAll('.transaction-checkbox:checked');
        const selectedIds = Array.from(checkboxes).map(cb => cb.dataset.transactionId);

        if (selectedIds.length === 0) return;

        const confirmMsg = `Are you sure you want to delete ${selectedIds.length} ${selectedIds.length === 1 ? 'transaction' : 'transactions'}?`;
        if (confirm(confirmMsg)) {
            this.transactions = this.transactions.filter(t => !selectedIds.includes(t.id));
            this.saveData();
            this.render();
            this.showNotification(`${selectedIds.length} ${selectedIds.length === 1 ? 'transaction' : 'transactions'} deleted`, 'success');
        }
    },

    showEditTransactionModal(id) {
        const transaction = this.transactions.find(t => t.id === id);
        if (!transaction) return;

        // Populate the form
        document.getElementById('edit-id').value = transaction.id;
        document.getElementById('edit-type').value = transaction.type;
        document.getElementById('edit-amount').value = transaction.amount;
        document.getElementById('edit-category').value = transaction.category;
        document.getElementById('edit-date').value = transaction.date;
        document.getElementById('edit-description').value = transaction.description;

        // Update category dropdown based on transaction type
        this.updateEditCategoryDropdown(transaction.type, transaction.category);

        // Show the modal
        document.getElementById('edit-modal').style.display = 'flex';
    },

    updateEditCategoryDropdown(type, selectedCategoryId = null) {
        const container = document.getElementById('edit-category-options');
        const trigger = document.querySelector('#edit-category-select .custom-select-trigger');
        if (!container || !trigger) return;

        const filteredCategories = this.categories.filter(c => c.type === type || c.type === 'both');

        if (filteredCategories.length === 0) {
            container.innerHTML = '<div style="padding: 1rem; text-align: center; color: var(--text-secondary);">No categories available</div>';
            return;
        }

        container.innerHTML = filteredCategories.map(cat => `
            <div class="custom-select-option ${cat.id === selectedCategoryId ? 'selected' : ''}" data-category-id="${cat.id}" data-category-name="${cat.name}" data-category-icon="${cat.icon}" data-category-color="${cat.color}">
                <div class="category-icon-small" style="background: ${cat.color}20; color: ${cat.color}">
                    ${this.renderIcon(cat.icon)}
                </div>
                <span class="category-name">${cat.name}</span>
            </div>
        `).join('');

        // Update trigger to show selected category
        if (selectedCategoryId) {
            const selectedCat = this.categories.find(c => c.id === selectedCategoryId);
            if (selectedCat) {
                trigger.innerHTML = `
                    <span class="custom-select-value">
                        <div class="category-icon-small" style="background: ${selectedCat.color}20; color: ${selectedCat.color}">
                            ${this.renderIcon(selectedCat.icon)}
                        </div>
                        <span>${selectedCat.name}</span>
                    </span>
                    <i class="fas fa-chevron-down"></i>
                `;
            }
        }

        // Add click handlers
        container.querySelectorAll('.custom-select-option').forEach(option => {
            option.addEventListener('click', () => {
                const categoryId = option.dataset.categoryId;
                const categoryName = option.dataset.categoryName;
                const categoryIcon = option.dataset.categoryIcon;
                const categoryColor = option.dataset.categoryColor;

                this.selectEditCategory(categoryId, categoryName, categoryIcon, categoryColor);
            });
        });
    },

    selectEditCategory(categoryId, categoryName, categoryIcon, categoryColor) {
        // Update hidden input
        document.getElementById('edit-category').value = categoryId;

        // Update trigger display
        const trigger = document.querySelector('#edit-category-select .custom-select-trigger');
        if (trigger) {
            trigger.innerHTML = `
                <span class="custom-select-value">
                    <div class="category-icon-small" style="background: ${categoryColor}20; color: ${categoryColor}">
                        ${this.renderIcon(categoryIcon)}
                    </div>
                    <span>${categoryName}</span>
                </span>
                <i class="fas fa-chevron-down"></i>
            `;
        }

        // Close dropdown
        document.getElementById('edit-category-select').classList.remove('open');

        // Update selected state
        document.querySelectorAll('#edit-category-options .custom-select-option').forEach(opt => {
            opt.classList.toggle('selected', opt.dataset.categoryId === categoryId);
        });
    },

    updateEditCategoryChipSelector(type, selectedCategoryId = null) {
        const container = document.getElementById('edit-category-chips-selector');
        if (!container) return;

        const filteredCategories = this.categories.filter(c => c.type === type || c.type === 'both');

        if (filteredCategories.length === 0) {
            container.innerHTML = '<p style="color: var(--text-secondary); text-align: center; padding: 1rem;">No categories available.</p>';
            return;
        }

        container.innerHTML = filteredCategories.map(cat => `
            <button type="button" class="category-chip-option ${cat.id === selectedCategoryId ? 'selected' : ''}" data-category-id="${cat.id}" onclick="app.selectEditCategory('${cat.id}')">
                <div class="category-icon-circle" style="background: ${cat.color}20; color: ${cat.color}">
                    ${this.renderIcon(cat.icon)}
                </div>
                <div class="category-name">${cat.name}</div>
            </button>
        `).join('');
    },

    selectEditCategory(categoryId) {
        // Update hidden input
        document.getElementById('edit-category').value = categoryId;

        // Update visual selection
        document.querySelectorAll('#edit-category-chips-selector .category-chip-option').forEach(chip => {
            chip.classList.toggle('selected', chip.dataset.categoryId === categoryId);
        });
    },

    updateEditCategoryOptions(type) {
        const select = document.getElementById('edit-category');
        const categories = this.categories.filter(c => c.type === type || c.type === 'both');

        select.innerHTML = categories.map(c =>
            `<option value="${c.id}">${c.name}</option>`
        ).join('');
    },

    closeEditModal() {
        document.getElementById('edit-modal').style.display = 'none';
        document.getElementById('edit-form').reset();
    },

    handleEditSubmit(e) {
        e.preventDefault();

        const id = document.getElementById('edit-id').value;
        const amount = parseFloat(document.getElementById('edit-amount').value);
        const category = document.getElementById('edit-category').value;
        const date = document.getElementById('edit-date').value;
        const description = document.getElementById('edit-description').value;
        const type = document.getElementById('edit-type').value;

        const transactionIndex = this.transactions.findIndex(t => t.id === id);
        if (transactionIndex === -1) return;

        this.transactions[transactionIndex] = {
            ...this.transactions[transactionIndex],
            amount,
            category,
            date,
            description,
            type
        };

        this.saveData();
        this.render();
        this.closeEditModal();
        this.showNotification('Transaction updated successfully!', 'success');
    },

    deleteSelectedCategories() {
        const checkboxes = document.querySelectorAll('.category-checkbox:checked');
        const selectedIds = Array.from(checkboxes).map(cb => cb.dataset.categoryId);

        if (selectedIds.length === 0) return;

        // Check if any selected categories have transactions
        const categoriesWithTransactions = selectedIds.filter(id =>
            this.transactions.some(t => t.category === id)
        );

        if (categoriesWithTransactions.length > 0) {
            const categoryNames = categoriesWithTransactions
                .map(id => this.categories.find(c => c.id === id)?.name)
                .filter(Boolean)
                .join(', ');
            alert(`Cannot delete categories with existing transactions: ${categoryNames}`);
            return;
        }

        const confirmMsg = `Are you sure you want to delete ${selectedIds.length} ${selectedIds.length === 1 ? 'category' : 'categories'}?`;
        if (confirm(confirmMsg)) {
            this.categories = this.categories.filter(c => !selectedIds.includes(c.id));
            this.saveData();
            this.renderCategories();
            this.showNotification(`${selectedIds.length} ${selectedIds.length === 1 ? 'category' : 'categories'} deleted`, 'success');
        }
    },

    showEditCategoryModal(categoryId) {
        const category = this.categories.find(c => c.id === categoryId);
        if (!category) return;

        // Populate the edit form
        document.getElementById('edit-category-id').value = category.id;
        document.getElementById('edit-category-name').value = category.name;
        document.getElementById('edit-category-type').value = category.type;
        document.getElementById('edit-category-color').value = category.color;

        // Select the icon
        document.querySelectorAll('#edit-icon-grid .icon-option').forEach(option => {
            option.classList.remove('selected');
            if (option.dataset.icon === category.icon) {
                option.classList.add('selected');
            }
        });

        // Show modal
        document.getElementById('edit-category-modal').style.display = 'flex';
    },

    updateCategory() {
        const id = document.getElementById('edit-category-id').value;
        const name = document.getElementById('edit-category-name').value;
        const type = document.getElementById('edit-category-type').value;
        const color = document.getElementById('edit-category-color').value;
        const selectedIcon = document.querySelector('#edit-icon-grid .icon-option.selected');
        const icon = selectedIcon ? selectedIcon.dataset.icon : 'fa-question';

        if (!name || !type || !color) {
            alert('Please fill in all fields');
            return;
        }

        const category = this.categories.find(c => c.id === id);
        if (category) {
            category.name = name;
            category.type = type;
            category.color = color;
            category.icon = icon;

            this.saveData();
            this.renderCategories();
            this.closeModal('edit-category-modal');
            this.showNotification('Category updated successfully!', 'success');
        }
    },

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'none';
        }
    },

    showNotification(message, type = 'info') {
        // Simple notification - you can enhance this
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 1rem 1.5rem;
            background: ${type === 'success' ? '#10b981' : '#3b82f6'};
            color: white;
            border-radius: 8px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            z-index: 1000;
            animation: slideIn 0.3s ease;
        `;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    },

    render() {
        this.renderDashboard();
        this.renderTransactions();
        this.renderCategories();
        this.renderAutomation();
        const currentType = document.getElementById('transaction-type')?.value || 'expense';
        this.updateCategoryOptions(currentType);
        this.updateCategoryFilterChips();
    },

    currentFilters: {
        type: 'all',
        category: 'all',
        period: 'all'
    },

    setTypeFilter(value) {
        this.currentFilters.type = value;
        document.querySelectorAll('#type-filter-chips .filter-chip').forEach(chip => {
            chip.classList.toggle('active', chip.dataset.value === value);
        });
        this.applyTransactionFilters();
    },

    setCategoryFilter(value) {
        this.currentFilters.category = value;
        document.querySelectorAll('#category-filter-chips .filter-chip').forEach(chip => {
            chip.classList.toggle('active', chip.dataset.value === value);
        });
        this.applyTransactionFilters();
    },

    setPeriodFilter(value) {
        this.currentFilters.period = value;
        document.querySelectorAll('#period-filter-chips .filter-chip').forEach(chip => {
            chip.classList.toggle('active', chip.dataset.value === value);
        });
        this.applyTransactionFilters();
    },

    navigateTransactionsPeriod(direction) {
        if (this.transactionsPeriod === 'custom' || this.transactionsPeriod === 'all') return;
        this.transactionsOffset += direction;
        this.updateTransactionsPeriodLabel();
        this.applyTransactionFilters();
    },

    handleTransactionsPeriodChange() {
        const select = document.getElementById('transactions-period');
        this.transactionsPeriod = select.value;
        this.transactionsOffset = 0;

        const customRange = document.getElementById('transactions-custom-date-range');
        if (this.transactionsPeriod === 'custom') {
            customRange.style.display = 'flex';
        } else {
            customRange.style.display = 'none';
        }

        this.updateTransactionsPeriodLabel();
        this.applyTransactionFilters();
    },

    handleTransactionsCustomDateChange() {
        this.transactionsCustomStartDate = document.getElementById('transactions-custom-start-date').value;
        this.transactionsCustomEndDate = document.getElementById('transactions-custom-end-date').value;

        if (this.transactionsCustomStartDate && this.transactionsCustomEndDate) {
            this.applyTransactionFilters();
        }
    },

    updateTransactionsPeriodLabel() {
        const label = document.getElementById('transactions-period-label');
        if (!label) return;

        if (this.transactionsPeriod === 'all') {
            label.textContent = '';
            return;
        }

        if (this.transactionsPeriod === 'custom') {
            if (this.transactionsCustomStartDate && this.transactionsCustomEndDate) {
                const start = new Date(this.transactionsCustomStartDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                const end = new Date(this.transactionsCustomEndDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                label.textContent = `${start} - ${end}`;
            } else {
                label.textContent = 'Select dates';
            }
            return;
        }

        const now = new Date();
        let displayText = '';

        switch(this.transactionsPeriod) {
            case 'daily':
                const targetDay = new Date(now);
                targetDay.setDate(targetDay.getDate() + this.transactionsOffset);
                displayText = targetDay.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                });
                break;

            case 'weekly':
                const targetWeek = new Date(now);
                targetWeek.setDate(targetWeek.getDate() + (this.transactionsOffset * 7));
                const dayOfWeek = targetWeek.getDay();
                const weekStart = new Date(targetWeek);
                weekStart.setDate(targetWeek.getDate() - dayOfWeek);
                const weekEnd = new Date(weekStart);
                weekEnd.setDate(weekStart.getDate() + 6);
                displayText = `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
                break;

            case 'monthly':
                const targetMonth = new Date(now.getFullYear(), now.getMonth() + this.transactionsOffset, 1);
                displayText = targetMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
                break;

            case 'yearly':
                const targetYear = now.getFullYear() + this.transactionsOffset;
                displayText = targetYear.toString();
                break;
        }

        label.textContent = displayText;
    },

    getFilteredTransactionsByTransactionsPeriod() {
        if (this.transactionsPeriod === 'all') {
            return this.transactions;
        }

        const now = new Date();
        let startDate, endDate;

        switch(this.transactionsPeriod) {
            case 'daily':
                const targetDay = new Date(now);
                targetDay.setDate(targetDay.getDate() + this.transactionsOffset);
                startDate = new Date(targetDay.setHours(0, 0, 0, 0));
                endDate = new Date(targetDay.setHours(23, 59, 59, 999));
                break;

            case 'weekly':
                const targetWeek = new Date(now);
                targetWeek.setDate(targetWeek.getDate() + (this.transactionsOffset * 7));
                const dayOfWeek = targetWeek.getDay();
                startDate = new Date(targetWeek);
                startDate.setDate(targetWeek.getDate() - dayOfWeek);
                startDate.setHours(0, 0, 0, 0);
                endDate = new Date(startDate);
                endDate.setDate(startDate.getDate() + 6);
                endDate.setHours(23, 59, 59, 999);
                break;

            case 'monthly':
                const targetMonth = new Date(now.getFullYear(), now.getMonth() + this.transactionsOffset, 1);
                startDate = new Date(targetMonth.getFullYear(), targetMonth.getMonth(), 1);
                endDate = new Date(targetMonth.getFullYear(), targetMonth.getMonth() + 1, 0, 23, 59, 59, 999);
                break;

            case 'yearly':
                const targetYear = now.getFullYear() + this.transactionsOffset;
                startDate = new Date(targetYear, 0, 1);
                endDate = new Date(targetYear, 11, 31, 23, 59, 59, 999);
                break;

            case 'custom':
                if (!this.transactionsCustomStartDate || !this.transactionsCustomEndDate) {
                    return this.transactions;
                }
                startDate = new Date(this.transactionsCustomStartDate);
                endDate = new Date(this.transactionsCustomEndDate);
                endDate.setHours(23, 59, 59, 999);
                break;

            default:
                return this.transactions;
        }

        return this.transactions.filter(t => {
            const transactionDate = new Date(t.date);
            return transactionDate >= startDate && transactionDate <= endDate;
        });
    },

    updateCategoryFilterChips() {
        const container = document.getElementById('category-filter-chips');
        if (!container) return;

        // Keep the "All Categories" button
        const allButton = container.querySelector('[data-value="all"]');
        container.innerHTML = '';
        if (allButton) {
            container.appendChild(allButton);
        } else {
            container.innerHTML = `
                <button class="filter-chip active" data-value="all" onclick="app.setCategoryFilter('all')">
                    <i class="fas fa-th"></i>
                    <span>All Categories</span>
                </button>
            `;
        }

        // Add category chips with icons
        this.categories.forEach(cat => {
            const chip = document.createElement('button');
            chip.className = 'filter-chip';
            chip.dataset.value = cat.id;
            chip.onclick = () => this.setCategoryFilter(cat.id);

            chip.innerHTML = `
                <div class="category-icon-mini" style="background: ${cat.color}20; color: ${cat.color}">
                    ${this.renderIcon(cat.icon)}
                </div>
                <span>${cat.name}</span>
            `;

            container.appendChild(chip);
        });

        // Restore active state
        if (this.currentFilters.category !== 'all') {
            document.querySelectorAll('#category-filter-chips .filter-chip').forEach(chip => {
                chip.classList.toggle('active', chip.dataset.value === this.currentFilters.category);
            });
        }
    },

    updateTransactionFilterCategories() {
        const categoryFilter = document.getElementById('category-filter');
        if (!categoryFilter) return;

        // Keep the "All Categories" option and add all categories
        const currentValue = categoryFilter.value;
        categoryFilter.innerHTML = '<option value="all">All Categories</option>';

        this.categories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat.id;
            option.textContent = cat.name;
            categoryFilter.appendChild(option);
        });

        // Restore previous selection if it still exists
        if (currentValue && currentValue !== 'all') {
            const optionExists = this.categories.find(c => c.id === currentValue);
            if (optionExists) {
                categoryFilter.value = currentValue;
            }
        }
    },

    renderDashboard() {
        // Get filtered transactions based on selected period
        const filteredTransactions = this.getFilteredTransactionsByPeriod();

        const income = filteredTransactions
            .filter(t => t.type === 'income')
            .reduce((sum, t) => sum + t.amount, 0);

        const expenses = filteredTransactions
            .filter(t => t.type === 'expense')
            .reduce((sum, t) => sum + t.amount, 0);

        const net = income - expenses;

        // Update balance cards
        const totalIncomeEl = document.getElementById('total-income');
        const totalExpensesEl = document.getElementById('total-expenses');
        const netBalanceEl = document.getElementById('net-balance');

        if (totalIncomeEl) totalIncomeEl.textContent = this.formatMoney(income);
        if (totalExpensesEl) totalExpensesEl.textContent = this.formatMoney(expenses);
        if (netBalanceEl) {
            netBalanceEl.textContent = this.formatMoney(net);
            netBalanceEl.style.color = net >= 0 ? '#10b981' : '#ef4444';
        }

        // Update transaction counts
        const incomeCount = filteredTransactions.filter(t => t.type === 'income').length;
        const expenseCount = filteredTransactions.filter(t => t.type === 'expense').length;

        const incomeCountEl = document.getElementById('income-count');
        const expenseCountEl = document.getElementById('expense-count');

        if (incomeCountEl) incomeCountEl.textContent = `${incomeCount} transaction${incomeCount !== 1 ? 's' : ''}`;
        if (expenseCountEl) expenseCountEl.textContent = `${expenseCount} transaction${expenseCount !== 1 ? 's' : ''}`;

        // Update budget progress
        this.renderBudgetProgress(expenses);

        // Render recent transactions with filtered data
        this.renderRecentTransactions(filteredTransactions);

        // Render spending by category with filtered data
        this.renderSpendingByCategory(filteredTransactions);
    },

    getFilteredTransactionsByPeriod() {
        const now = new Date();
        let startDate, endDate;

        if (this.currentPeriodType === 'custom') {
            if (!this.customStartDate || !this.customEndDate) {
                return this.transactions;
            }
            startDate = new Date(this.customStartDate);
            endDate = new Date(this.customEndDate);
            endDate.setHours(23, 59, 59, 999);
        } else {
            const period = this.calculatePeriodDates(now, this.currentPeriodType, this.currentPeriodOffset);
            startDate = period.startDate;
            endDate = period.endDate;
        }

        return this.transactions.filter(t => {
            const transactionDate = new Date(t.date);
            return transactionDate >= startDate && transactionDate <= endDate;
        });
    },

    calculatePeriodDates(baseDate, periodType, offset) {
        const date = new Date(baseDate);
        let startDate, endDate;

        switch(periodType) {
            case 'daily':
                date.setDate(date.getDate() + offset);
                startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
                endDate = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999);
                break;
            case 'weekly':
                // Week starts on Sunday
                const dayOfWeek = date.getDay();
                date.setDate(date.getDate() - dayOfWeek + (offset * 7));
                startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
                endDate = new Date(startDate);
                endDate.setDate(endDate.getDate() + 6);
                endDate.setHours(23, 59, 59, 999);
                break;
            case 'monthly':
                date.setMonth(date.getMonth() + offset);
                startDate = new Date(date.getFullYear(), date.getMonth(), 1);
                endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
                break;
            case 'yearly':
                date.setFullYear(date.getFullYear() + offset);
                startDate = new Date(date.getFullYear(), 0, 1);
                endDate = new Date(date.getFullYear(), 11, 31, 23, 59, 59, 999);
                break;
        }

        return { startDate, endDate };
    },

    handlePeriodChange() {
        const periodSelect = document.getElementById('dashboard-period');
        this.currentPeriodType = periodSelect.value;
        this.currentPeriodOffset = 0;

        const navigation = document.getElementById('period-navigation');
        const customRange = document.getElementById('custom-date-range');

        if (this.currentPeriodType === 'custom') {
            navigation.style.display = 'none';
            customRange.style.display = 'flex';
        } else {
            navigation.style.display = 'flex';
            customRange.style.display = 'none';
            this.updatePeriodLabel();
            this.renderDashboard();
        }
    },

    navigatePeriod(direction) {
        this.currentPeriodOffset += direction;
        this.updatePeriodLabel();
        this.renderDashboard();
    },

    updatePeriodLabel() {
        const label = document.getElementById('period-label');
        if (!label) return;

        const now = new Date();
        const period = this.calculatePeriodDates(now, this.currentPeriodType, this.currentPeriodOffset);

        let labelText = '';
        const options = { month: 'short', day: 'numeric', year: 'numeric' };

        switch(this.currentPeriodType) {
            case 'daily':
                labelText = period.startDate.toLocaleDateString('en-US', options);
                break;
            case 'weekly':
                const weekStart = period.startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                const weekEnd = period.endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                labelText = `${weekStart} - ${weekEnd}`;
                break;
            case 'monthly':
                labelText = period.startDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
                break;
            case 'yearly':
                labelText = period.startDate.getFullYear().toString();
                break;
        }

        label.textContent = labelText;
    },

    applyCustomRange() {
        const startInput = document.getElementById('custom-start-date');
        const endInput = document.getElementById('custom-end-date');

        if (!startInput.value || !endInput.value) {
            this.showNotification('Please select both start and end dates', 'error');
            return;
        }

        this.customStartDate = startInput.value;
        this.customEndDate = endInput.value;

        if (new Date(this.customStartDate) > new Date(this.customEndDate)) {
            this.showNotification('Start date must be before end date', 'error');
            return;
        }

        this.renderDashboard();
    },

    renderBudgetProgress(expenses) {
        const budgetFill = document.getElementById('budget-fill');
        const budgetSpent = document.getElementById('budget-spent');
        const budgetLimit = document.getElementById('budget-limit');
        const budgetPercent = document.getElementById('budget-percent');

        if (!budgetFill || !budgetSpent || !budgetLimit) return;

        const budget = typeof this.budget === 'number' ? this.budget : (this.budget?.monthly || 0);

        if (budget > 0) {
            const percentage = Math.min((expenses / budget) * 100, 100);
            budgetFill.style.width = percentage + '%';

            // Change color based on percentage
            if (percentage >= 90) {
                budgetFill.style.background = '#ef4444';
            } else if (percentage >= 75) {
                budgetFill.style.background = '#f59e0b';
            } else {
                budgetFill.style.background = '#10b981';
            }

            if (budgetPercent) budgetPercent.textContent = Math.round(percentage) + '%';
            budgetSpent.textContent = this.formatMoney(expenses);
            budgetLimit.textContent = 'of ' + this.formatMoney(budget);
        } else {
            budgetFill.style.width = '0%';
            if (budgetPercent) budgetPercent.textContent = '0%';
            budgetSpent.textContent = this.formatMoney(expenses);
            budgetLimit.textContent = 'of $0';
        }
    },

    renderRecentTransactions(transactions = null) {
        const container = document.getElementById('recent-list');
        if (!container) return;

        const transactionsToUse = transactions || this.transactions;
        const recent = transactionsToUse.slice(0, 5);

        if (recent.length === 0) {
            container.innerHTML = '<p class="empty-state">No transactions yet. Add your first transaction to get started!</p>';
            return;
        }

        container.innerHTML = recent.map(t => {
            const category = this.categories.find(c => c.id === t.category);
            return `
                <div class="transaction-card">
                    <div class="transaction-icon" style="background: ${category?.color}20; color: ${category?.color}">
                        ${this.renderIcon(category?.icon)}
                    </div>
                    <div class="transaction-details">
                        <div class="transaction-name">${category?.name || 'Unknown'}</div>
                        <div class="transaction-meta">
                            ${t.description ? `<span>${t.description}</span> • ` : ''}
                            <span>${new Date(t.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                        </div>
                    </div>
                    <div class="transaction-amount ${t.type}">
                        ${t.type === 'income' ? '+' : '-'}${this.formatMoney(t.amount)}
                    </div>
                </div>
            `;
        }).join('');
    },

    renderSpendingByCategory(transactions = null) {
        const container = document.getElementById('top-categories');
        if (!container) return;

        const transactionsToUse = transactions || this.transactions;
        const expensesByCategory = {};
        let totalExpenses = 0;

        transactionsToUse
            .filter(t => t.type === 'expense')
            .forEach(t => {
                expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
                totalExpenses += t.amount;
            });

        const sortedCategories = Object.entries(expensesByCategory)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

        if (sortedCategories.length === 0) {
            container.innerHTML = '<p class="empty-state">No expenses yet</p>';
            return;
        }

        container.innerHTML = sortedCategories.map(([catId, amount]) => {
            const category = this.categories.find(c => c.id === catId);
            const percentage = (amount / totalExpenses * 100).toFixed(1);

            return `
                <div class="category-spending-item">
                    <div class="category-spending-header">
                        <div class="category-spending-info">
                            <div class="category-icon-small" style="background: ${category?.color}20; color: ${category?.color}">
                                ${this.renderIcon(category?.icon)}
                            </div>
                            <span class="category-spending-name">${category?.name || 'Unknown'}</span>
                        </div>
                        <span class="category-spending-amount">${this.formatMoney(amount)}</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${percentage}%; background: ${category?.color}"></div>
                    </div>
                    <div class="category-spending-percentage">${percentage}% of total expenses</div>
                </div>
            `;
        }).join('');
    },

    renderTransactions() {
        const container = document.getElementById('transaction-list');
        if (!container) return;

        if (this.transactions.length === 0) {
            container.innerHTML = '<p class="empty-state">No transactions yet. Click "Add New" to create your first transaction!</p>';
            return;
        }

        // Group by date
        const grouped = {};
        this.transactions.forEach(t => {
            const date = new Date(t.date).toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            });
            if (!grouped[date]) grouped[date] = [];
            grouped[date].push(t);
        });

        container.innerHTML = Object.entries(grouped).map(([date, transactions]) => `
            <div class="transaction-group">
                <div class="transaction-group-date">${date}</div>
                <div class="transaction-group-items">
                    ${transactions.map(t => {
                        const category = this.categories.find(c => c.id === t.category);
                        return `
                            <div class="transaction-card" data-transaction-id="${t.id}">
                                <label class="transaction-checkbox-wrapper">
                                    <input type="checkbox" class="transaction-checkbox" data-transaction-id="${t.id}" onchange="app.updateSelectedTransactionsCount()">
                                    <span class="checkbox-custom"></span>
                                </label>
                                <div class="transaction-icon" style="background: ${category?.color}20; color: ${category?.color}">
                                    ${this.renderIcon(category?.icon)}
                                </div>
                                <div class="transaction-details">
                                    <div class="transaction-name">${category?.name || 'Unknown'}</div>
                                    <div class="transaction-description">${t.description || 'No description'}</div>
                                </div>
                                <div class="transaction-amount ${t.type}">
                                    ${t.type === 'income' ? '+' : '-'}${this.formatMoney(t.amount)}
                                </div>
                                <div class="transaction-actions">
                                    <button class="btn-icon" onclick="app.showEditTransactionModal('${t.id}')" title="Edit">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="btn-icon-danger" onclick="app.deleteTransaction('${t.id}')" title="Delete">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `).join('');

        this.attachTransactionCardListeners();
    },

    applyTransactionFilters() {
        const typeFilter = this.currentFilters.type;
        const categoryFilter = this.currentFilters.category;

        // Start with period-filtered transactions
        let filtered = this.getFilteredTransactionsByTransactionsPeriod();

        // Filter by type
        if (typeFilter !== 'all') {
            filtered = filtered.filter(t => t.type === typeFilter);
        }

        // Filter by category
        if (categoryFilter !== 'all') {
            filtered = filtered.filter(t => t.category === categoryFilter);
        }

        this.renderFilteredTransactions(filtered);
    },

    renderFilteredTransactions(transactions) {
        const container = document.getElementById('transaction-list');
        if (!container) return;

        if (transactions.length === 0) {
            container.innerHTML = '<p class="empty-state">No transactions match the selected filters.</p>';
            return;
        }

        // Group by date
        const grouped = {};
        transactions.forEach(t => {
            const date = new Date(t.date).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
            if (!grouped[date]) grouped[date] = [];
            grouped[date].push(t);
        });

        container.innerHTML = Object.entries(grouped).map(([date, transactions]) => `
            <div class="transaction-group">
                <div class="transaction-group-date">${date}</div>
                <div class="transaction-group-items">
                    ${transactions.map(t => {
                        const category = this.categories.find(c => c.id === t.category);
                        return `
                            <div class="transaction-card" data-transaction-id="${t.id}">
                                <label class="transaction-checkbox-wrapper">
                                    <input type="checkbox" class="transaction-checkbox" data-transaction-id="${t.id}" onchange="app.updateSelectedTransactionsCount()">
                                    <span class="checkbox-custom"></span>
                                </label>
                                <div class="transaction-icon" style="background: ${category?.color}20; color: ${category?.color}">
                                    ${this.renderIcon(category?.icon)}
                                </div>
                                <div class="transaction-details">
                                    <div class="transaction-name">${category?.name || 'Unknown'}</div>
                                    <div class="transaction-description">${t.description || 'No description'}</div>
                                </div>
                                <div class="transaction-amount ${t.type}">
                                    ${t.type === 'income' ? '+' : '-'}${this.formatMoney(t.amount)}
                                </div>
                                <div class="transaction-actions">
                                    <button class="btn-icon" onclick="app.showEditTransactionModal('${t.id}')" title="Edit">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="btn-icon-danger" onclick="app.deleteTransaction('${t.id}')" title="Delete">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `).join('');

        this.attachTransactionCardListeners();
    },

    renderCategories() {
        console.log('renderCategories called');
        const incomeContainer = document.getElementById('income-categories-list');
        const expenseContainer = document.getElementById('expense-categories-list');
        console.log('Income container:', incomeContainer);
        console.log('Expense container:', expenseContainer);

        if (!incomeContainer && !expenseContainer) return;

        const allCategories = this.categories;
        console.log('All categories:', allCategories);

        const incomeCategories = allCategories.filter(c => c.type === 'income' || c.type === 'both');
        const expenseCategories = allCategories.filter(c => c.type === 'expense' || c.type === 'both');

        const renderCategoryCard = (cat) => {
            // Check if icon is emoji or Font Awesome class
            const isEmoji = !cat.icon.startsWith('fa-');
            const iconHtml = isEmoji
                ? `<span style="font-size: 1.5rem;">${cat.icon}</span>`
                : `<i class="fas ${cat.icon}"></i>`;

            return `
                <div class="category-card" data-category-id="${cat.id}">
                    <label class="category-checkbox-wrapper">
                        <input type="checkbox" class="category-checkbox" data-category-id="${cat.id}" onchange="app.updateSelectedCount()">
                        <span class="checkbox-custom"></span>
                    </label>
                    <div class="category-card-icon" style="background: ${cat.color}20; color: ${cat.color}">
                        ${iconHtml}
                    </div>
                    <div class="category-card-info">
                        <div class="category-card-name">${cat.name}</div>
                        <div class="category-card-type">${cat.type}</div>
                    </div>
                    <div class="category-card-actions">
                        <button class="btn-icon" onclick="app.showEditCategoryModal('${cat.id}')" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon-danger" onclick="app.deleteCategory('${cat.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        };

        if (incomeContainer) {
            incomeContainer.innerHTML = incomeCategories.length > 0
                ? incomeCategories.map(renderCategoryCard).join('')
                : '<p class="empty-state">No income categories yet</p>';
        }

        if (expenseContainer) {
            expenseContainer.innerHTML = expenseCategories.length > 0
                ? expenseCategories.map(renderCategoryCard).join('')
                : '<p class="empty-state">No expense categories yet</p>';
        }

        console.log('Categories rendered');
        this.updateSelectedCount();
        this.attachCategoryCardListeners();
    },

    toggleRecurringView() {
        const showRecurring = document.getElementById('show-recurring')?.checked || false;

        if (showRecurring) {
            // Filter to show only recurring transactions
            const recurringTransactions = this.transactions.filter(t => t.isRecurring);
            this.renderFilteredTransactions(recurringTransactions);
        } else {
            // Show all transactions
            this.renderTransactions();
        }
    },

    renderFilteredTransactions(transactions) {
        const container = document.getElementById('transaction-list');
        if (!container) return;

        if (transactions.length === 0) {
            container.innerHTML = '<p class="empty-state">No recurring transactions found.</p>';
            return;
        }

        // Group by date
        const grouped = {};
        transactions.forEach(t => {
            const date = new Date(t.date).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
            if (!grouped[date]) grouped[date] = [];
            grouped[date].push(t);
        });

        container.innerHTML = Object.entries(grouped).map(([date, trans]) => `
            <div class="transaction-group">
                <div class="transaction-group-date">${date}</div>
                <div class="transaction-group-items">
                    ${trans.map(t => {
                        const category = this.categories.find(c => c.id === t.category);
                        return `
                            <div class="transaction-card">
                                <div class="transaction-icon" style="background: ${category?.color}20; color: ${category?.color}">
                                    ${this.renderIcon(category?.icon)}
                                </div>
                                <div class="transaction-details">
                                    <div class="transaction-name">${category?.name || 'Unknown'}</div>
                                    <div class="transaction-meta">
                                        ${t.description || 'No description'}
                                        ${t.isRecurring ? `<span class="recurring-badge"><i class="fas fa-sync-alt"></i> ${t.frequency}</span>` : ''}
                                    </div>
                                </div>
                                <div class="transaction-right">
                                    <div class="transaction-amount ${t.type}">
                                        ${t.type === 'income' ? '+' : '-'}${this.formatMoney(t.amount)}
                                    </div>
                                    <button class="btn-icon-danger" onclick="app.deleteTransaction('${t.id}')" title="Delete">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `).join('');
    },

    renderAutomation() {
        this.renderTemplates();
        this.renderRecurringTransactions();
    },

    renderTemplates() {
        const container = document.getElementById('templates-list');
        if (!container) return;

        if (this.templates.length === 0) {
            container.innerHTML = '<p class="empty-state">No templates yet. Save a transaction as a template to get started.</p>';
            return;
        }

        container.innerHTML = this.templates.map(template => {
            const category = this.categories.find(c => c.id === template.category);
            return `
                <div class="template-card">
                    <div class="template-header">
                        <div class="template-icon" style="background: ${category?.color}20; color: ${category?.color}">
                            ${this.renderIcon(category?.icon)}
                        </div>
                        <div class="template-info">
                            <div class="template-name">${template.name}</div>
                            <div class="template-category">${category?.name || 'Unknown'}</div>
                        </div>
                    </div>
                    <div class="template-amount ${template.type}">
                        ${template.type === 'income' ? '+' : '-'}${this.formatMoney(template.amount)}
                    </div>
                    <div class="template-actions">
                        <button class="btn-secondary btn-sm" onclick="app.useTemplate('${template.id}')">
                            <i class="fas fa-plus"></i> Use
                        </button>
                        <button class="btn-icon-danger" onclick="app.deleteTemplate('${template.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    },

    renderRecurringTransactions() {
        const container = document.getElementById('recurring-list');
        if (!container) return;

        if (this.recurringTransactions.length === 0) {
            container.innerHTML = '<p class="empty-state">No recurring transactions yet. Create one to automate your regular expenses or income.</p>';
            return;
        }

        container.innerHTML = this.recurringTransactions.map(recurring => {
            const category = this.categories.find(c => c.id === recurring.category);
            const nextDate = new Date(recurring.nextDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

            return `
                <div class="recurring-card">
                    <div class="recurring-header">
                        <div class="recurring-icon" style="background: ${category?.color}20; color: ${category?.color}">
                            ${this.renderIcon(category?.icon)}
                        </div>
                        <div class="recurring-info">
                            <div class="recurring-name">${recurring.description || category?.name}</div>
                            <div class="recurring-frequency">
                                <i class="fas fa-sync-alt"></i> ${recurring.frequency}
                            </div>
                        </div>
                    </div>
                    <div class="recurring-amount ${recurring.type}">
                        ${recurring.type === 'income' ? '+' : '-'}${this.formatMoney(recurring.amount)}
                    </div>
                    <div class="recurring-next">Next: ${nextDate}</div>
                    <div class="recurring-actions">
                        <button class="btn-secondary btn-sm" onclick="app.toggleRecurringStatus('${recurring.id}')" title="${recurring.active ? 'Pause' : 'Resume'}">
                            <i class="fas fa-${recurring.active ? 'pause' : 'play'}"></i>
                        </button>
                        <button class="btn-icon" onclick="app.editRecurring('${recurring.id}')" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon-danger" onclick="app.deleteRecurring('${recurring.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    },

    deleteTemplate(templateId) {
        if (!confirm('Are you sure you want to delete this template?')) return;

        this.templates = this.templates.filter(t => t.id !== templateId);
        this.saveData();
        this.renderTemplates();
        this.showNotification('Template deleted', 'success');
    },

    deleteRecurring(recurringId) {
        if (!confirm('Are you sure you want to delete this recurring transaction?')) return;

        this.recurringTransactions = this.recurringTransactions.filter(r => r.id !== recurringId);
        this.saveData();
        this.renderRecurringTransactions();
        this.showNotification('Recurring transaction deleted', 'success');
    },

    toggleRecurringStatus(recurringId) {
        const recurring = this.recurringTransactions.find(r => r.id === recurringId);
        if (!recurring) return;

        recurring.active = !recurring.active;
        this.saveData();
        this.renderRecurringTransactions();
        this.showNotification(`Recurring transaction ${recurring.active ? 'resumed' : 'paused'}`, 'success');
    },

    editRecurring(recurringId) {
        const recurring = this.recurringTransactions.find(r => r.id === recurringId);
        if (!recurring) return;

        // Populate the form
        document.getElementById('edit-recurring-id').value = recurring.id;
        document.getElementById('edit-recurring-type').value = recurring.type;
        document.getElementById('edit-recurring-amount').value = recurring.amount;
        document.getElementById('edit-recurring-description').value = recurring.description || '';
        document.getElementById('edit-recurring-frequency').value = recurring.frequency;
        document.getElementById('edit-recurring-next-date').value = recurring.nextDate;
        document.getElementById('edit-recurring-end-date').value = recurring.endDate || '';

        // Update custom dropdowns
        const typeCustom = document.getElementById('edit-recurring-type-custom');
        if (typeCustom) {
            const typeValue = typeCustom.querySelector('.custom-select-value');
            typeValue.textContent = recurring.type === 'expense' ? 'Expense' : 'Income';
            typeCustom.querySelectorAll('.custom-select-option').forEach(opt => {
                opt.classList.toggle('selected', opt.dataset.value === recurring.type);
            });
        }

        const frequencyCustom = document.getElementById('edit-recurring-frequency-custom');
        if (frequencyCustom) {
            const frequencyLabels = {
                'daily': 'Daily',
                'weekly': 'Weekly',
                'biweekly': 'Bi-weekly',
                'monthly': 'Monthly',
                'yearly': 'Yearly'
            };
            const frequencyValue = frequencyCustom.querySelector('.custom-select-value');
            frequencyValue.textContent = frequencyLabels[recurring.frequency];
            frequencyCustom.querySelectorAll('.custom-select-option').forEach(opt => {
                opt.classList.toggle('selected', opt.dataset.value === recurring.frequency);
            });
        }

        // Populate categories based on type
        const filteredCategories = this.categories.filter(c => c.type === recurring.type || c.type === 'both');
        const categoryOptions = filteredCategories.map(cat => ({
            value: cat.id,
            label: cat.name
        }));
        this.updateCustomDropdown('edit-recurring-category', categoryOptions, recurring.category);

        // Show modal
        document.getElementById('edit-recurring-modal').style.display = 'flex';
    },

    updateRecurring(event) {
        event.preventDefault();

        const id = document.getElementById('edit-recurring-id').value;
        const type = document.getElementById('edit-recurring-type').value;
        const amount = parseFloat(document.getElementById('edit-recurring-amount').value);
        const category = document.getElementById('edit-recurring-category').value;
        const description = document.getElementById('edit-recurring-description').value;
        const frequency = document.getElementById('edit-recurring-frequency').value;
        const nextDate = document.getElementById('edit-recurring-next-date').value;
        const endDate = document.getElementById('edit-recurring-end-date').value;

        const recurring = this.recurringTransactions.find(r => r.id === id);
        if (!recurring) return;

        recurring.type = type;
        recurring.amount = amount;
        recurring.category = category;
        recurring.description = description;
        recurring.frequency = frequency;
        recurring.nextDate = nextDate;
        recurring.endDate = endDate || null;

        this.saveData();
        this.renderRecurringTransactions();
        this.closeModal('edit-recurring-modal');
        this.showNotification('Recurring transaction updated!', 'success');
    },

    saveAsTemplate(transactionId) {
        const transaction = this.transactions.find(t => t.id === transactionId);
        if (!transaction) return;

        const template = {
            id: 'template-' + Date.now(),
            name: transaction.description || 'Unnamed Template',
            type: transaction.type,
            amount: transaction.amount,
            category: transaction.category,
            description: transaction.description
        };

        this.templates.push(template);
        this.saveData();
        this.renderTemplates();
        this.showNotification('Template saved!', 'success');
    },

    useTemplate(templateId) {
        const template = this.templates.find(t => t.id === templateId);
        if (!template) return;

        // Create transaction directly with today's date
        const transaction = {
            id: Date.now().toString(),
            type: template.type,
            amount: template.amount,
            category: template.category,
            description: template.description,
            date: new Date().toISOString().split('T')[0],
            isRecurring: false,
            frequency: null,
            timestamp: new Date().toISOString()
        };

        this.transactions.unshift(transaction);
        this.saveData();
        this.render();

        this.showNotification('Transaction created from template!', 'success');
    },

    renderCharts() {
        this.renderCategoryChart();
        this.renderIncomeExpenseChart();
        this.renderTrendChart();
        this.renderMonthlyComparisonChart();
    },

    renderCategoryChart() {
        const canvas = document.getElementById('category-chart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');

        if (this.charts.category) {
            this.charts.category.destroy();
        }

        const expensesByCategory = {};
        this.transactions
            .filter(t => t.type === 'expense')
            .forEach(t => {
                expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
            });

        const data = Object.entries(expensesByCategory).map(([catId, amount]) => {
            const category = this.categories.find(c => c.id === catId);
            return {
                label: category?.name || 'Unknown',
                value: amount,
                color: category?.color || '#6b7280'
            };
        });

        this.charts.category = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: data.map(d => d.label),
                datasets: [{
                    data: data.map(d => d.value),
                    backgroundColor: data.map(d => d.color),
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 15,
                            font: { size: 12 },
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const label = context.label || '';
                                const value = this.formatMoney(context.parsed);
                                return `${label}: ${value}`;
                            }
                        }
                    }
                }
            }
        });
    },

    renderIncomeExpenseChart() {
        const canvas = document.getElementById('income-expense-chart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');

        if (this.charts.incomeExpense) {
            this.charts.incomeExpense.destroy();
        }

        // Get last 6 months
        const months = [];
        const incomeData = [];
        const expenseData = [];

        for (let i = 5; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            months.push(date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }));

            const monthIncome = this.transactions
                .filter(t => t.type === 'income' && t.date.startsWith(monthKey))
                .reduce((sum, t) => sum + t.amount, 0);

            const monthExpenses = this.transactions
                .filter(t => t.type === 'expense' && t.date.startsWith(monthKey))
                .reduce((sum, t) => sum + t.amount, 0);

            incomeData.push(monthIncome);
            expenseData.push(monthExpenses);
        }

        this.charts.incomeExpense = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: months,
                datasets: [
                    {
                        label: 'Income',
                        data: incomeData,
                        backgroundColor: '#10b981',
                        borderRadius: 8
                    },
                    {
                        label: 'Expenses',
                        data: expenseData,
                        backgroundColor: '#ef4444',
                        borderRadius: 8
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            padding: 15,
                            font: { size: 12 },
                            usePointStyle: true
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                return `${context.dataset.label}: ${this.formatMoney(context.parsed.y)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => this.formatMoney(value)
                        }
                    }
                }
            }
        });
    },

    renderTrendChart() {
        const canvas = document.getElementById('trend-chart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');

        if (this.charts.trend) {
            this.charts.trend.destroy();
        }

        // Get last 6 months
        const months = [];
        const netData = [];

        for (let i = 5; i >= 0; i--) {
            const date = new Date();
            date.setMonth(date.getMonth() - i);
            const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            months.push(date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }));

            const monthIncome = this.transactions
                .filter(t => t.type === 'income' && t.date.startsWith(monthKey))
                .reduce((sum, t) => sum + t.amount, 0);

            const monthExpenses = this.transactions
                .filter(t => t.type === 'expense' && t.date.startsWith(monthKey))
                .reduce((sum, t) => sum + t.amount, 0);

            netData.push(monthIncome - monthExpenses);
        }

        this.charts.trend = new Chart(ctx, {
            type: 'line',
            data: {
                labels: months,
                datasets: [{
                    label: 'Net Balance',
                    data: netData,
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    fill: true,
                    tension: 0.4,
                    borderWidth: 2,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                return `Net: ${this.formatMoney(context.parsed.y)}`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        ticks: {
                            callback: (value) => this.formatMoney(value)
                        }
                    }
                }
            }
        });
    },

    renderMonthlyComparisonChart() {
        const canvas = document.getElementById('monthly-comparison-chart');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');

        if (this.charts.monthlyComparison) {
            this.charts.monthlyComparison.destroy();
        }

        const expensesByCategory = {};
        this.transactions
            .filter(t => t.type === 'expense')
            .forEach(t => {
                expensesByCategory[t.category] = (expensesByCategory[t.category] || 0) + t.amount;
            });

        const sortedData = Object.entries(expensesByCategory)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 8);

        const labels = sortedData.map(([catId]) => {
            const category = this.categories.find(c => c.id === catId);
            return category?.name || 'Unknown';
        });

        const data = sortedData.map(([, amount]) => amount);
        const colors = sortedData.map(([catId]) => {
            const category = this.categories.find(c => c.id === catId);
            return category?.color || '#6b7280';
        });

        this.charts.monthlyComparison = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Spending',
                    data: data,
                    backgroundColor: colors,
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: 'y',
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                return `${this.formatMoney(context.parsed.x)}`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        beginAtZero: true,
                        ticks: {
                            callback: (value) => this.formatMoney(value)
                        }
                    }
                }
            }
        });
    },

    showAddCategoryModal() {
        const modal = document.getElementById('add-category-modal');
        if (modal) modal.classList.add('active');
    },

    closeAddCategoryModal() {
        const modal = document.getElementById('add-category-modal');
        if (modal) modal.classList.remove('active');
    },

    showBudgetModal() {
        const modal = document.getElementById('budget-modal');
        const budgetInput = document.getElementById('monthly-budget');
        if (budgetInput) {
            const budget = typeof this.budget === 'number' ? this.budget : (this.budget?.monthly || 0);
            if (budget > 0) {
                budgetInput.value = budget;
            }
        }
        if (modal) modal.classList.add('active');
    },

    closeBudgetModal() {
        const modal = document.getElementById('budget-modal');
        if (modal) modal.classList.remove('active');
    },

    saveBudget() {
        const budgetInput = document.getElementById('monthly-budget');
        if (!budgetInput) return;

        const budget = parseFloat(budgetInput.value);
        if (isNaN(budget) || budget <= 0) {
            this.showNotification('Please enter a valid budget amount', 'error');
            return;
        }

        this.budget = budget;
        this.saveData();
        this.closeBudgetModal();
        this.renderDashboard();
        this.showNotification('Budget updated successfully!', 'success');
    },

    exportData() {
        if (this.transactions.length === 0) {
            alert('No transactions to export');
            return;
        }

        const data = this.transactions.map(t => {
            const category = this.categories.find(c => c.id === t.category);
            return {
                Date: t.date,
                Type: t.type.charAt(0).toUpperCase() + t.type.slice(1),
                Category: category?.name || 'Unknown',
                Description: t.description || '',
                Amount: t.amount
            };
        });

        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Transactions');
        
        const fileName = `budget-tracker-${new Date().toISOString().split('T')[0]}.xlsx`;
        XLSX.writeFile(wb, fileName);
        
        this.showNotification('Data exported successfully!', 'success');
    }
};

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    app.init();
});
