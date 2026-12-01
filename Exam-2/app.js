// app.js 
class NutriPlanApp {
    constructor() {
        this.apiBaseUrl = 'https://www.themealdb.com/api/json/v1/1';
        this.currentPage = 'meals';
        this.currentView = 'grid';
        this.selectedCategory = null;
        this.selectedArea = null;
        this.currentMeal = null;
        this.allMeals = [];
        this.foodLog = this.loadFoodLog();
        this.dailyTargets = {
            calories: 2000,
            protein: 50,
            carbs: 250,
            fats: 65
        };
        
        this.init();
    }

    async init() {
        this.setupEventListeners();
        await this.loadInitialData();
        this.updateFoodLogUI();
        this.hideLoading();
    }

    setupEventListeners() {
        // Sidebar navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const page = link.dataset.page;
                this.navigateTo(page);
            });
        });

        // Mobile menu
        document.getElementById('header-menu-btn').addEventListener('click', () => {
            document.getElementById('sidebar').classList.add('active');
            document.getElementById('sidebar-overlay').classList.add('active');
        });

        document.getElementById('sidebar-close-btn').addEventListener('click', () => {
            document.getElementById('sidebar').classList.remove('active');
            document.getElementById('sidebar-overlay').classList.remove('active');
        });

        document.getElementById('sidebar-overlay').addEventListener('click', () => {
            document.getElementById('sidebar').classList.remove('active');
            document.getElementById('sidebar-overlay').classList.remove('active');
        });

        // Search
        document.getElementById('search-input').addEventListener('input', (e) => {
            this.searchMeals(e.target.value);
        });

        // View toggle
        document.getElementById('grid-view-btn').addEventListener('click', () => {
            this.setView('grid');
        });

        document.getElementById('list-view-btn').addEventListener('click', () => {
            this.setView('list');
        });

        // Back to meals 
        document.getElementById('back-to-meals-btn').addEventListener('click', () => {
            this.showMealsList();
        });

        // Product search
        document.getElementById('search-product-btn').addEventListener('click', () => {
            this.searchProducts();
        });

        document.getElementById('product-search-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.searchProducts();
        });

        // Barcode lookup
        document.getElementById('lookup-barcode-btn').addEventListener('click', () => {
            this.lookupBarcode();
        });

        document.getElementById('barcode-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.lookupBarcode();
        });

        // Nutri-score filters
        document.querySelectorAll('.nutri-score-filter').forEach(btn => {
            btn.addEventListener('click', () => {
                this.filterByNutriScore(btn.dataset.grade);
            });
        });

        // Clear food log
        document.getElementById('clear-foodlog').addEventListener('click', () => {
            this.clearFoodLog();
        });
    }

    hideLoading() {
        const overlay = document.getElementById('app-loading-overlay');
        overlay.classList.add('hidden');
        setTimeout(() => {
            overlay.style.display = 'none';
        }, 500);
    }

    async loadInitialData() {
        try {

            const categoriesRes = await fetch(`${this.apiBaseUrl}/categories.php`);
            const categoriesData = await categoriesRes.json();
            this.displayCategories(categoriesData.categories || []);


            const areasRes = await fetch(`${this.apiBaseUrl}/list.php?a=list`);
            const areasData = await areasRes.json();
            this.displayAreaFilters(areasData.meals || []);


            await this.loadMeals();
        } catch (error) {
            console.error('Error loading initial data:', error);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'Failed to load data. Please try again.'
            });
        }
    }

    displayCategories(categories) {
        const container = document.getElementById('categories-grid');
        const icons = {
            'Beef': 'fa-drumstick-bite',
            'Chicken': 'fa-drumstick-bite',
            'Dessert': 'fa-ice-cream',
            'Lamb': 'fa-drumstick-bite',
            'Miscellaneous': 'fa-utensils',
            'Pasta': 'fa-wheat-awn',
            'Pork': 'fa-bacon',
            'Seafood': 'fa-fish',
            'Side': 'fa-plate-wheat',
            'Starter': 'fa-bowl-food',
            'Vegan': 'fa-leaf',
            'Vegetarian': 'fa-carrot',
            'Breakfast': 'fa-mug-hot',
            'Goat': 'fa-drumstick-bite'
        };

        container.innerHTML = categories.map(category => {
            const icon = icons[category.strCategory] || 'fa-utensils';
            return `
                <div class="category-card bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl p-3 border border-emerald-200 hover:border-emerald-400 hover:shadow-md cursor-pointer transition-all group"
                     data-category="${category.strCategory}">
                    <div class="flex items-center gap-2.5">
                        <div class="text-white w-9 h-9 bg-gradient-to-br from-emerald-400 to-green-500 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm">
                            <i class="fa-solid ${icon}"></i>
                        </div>
                        <div>
                            <h3 class="text-sm font-bold text-gray-900">${category.strCategory}</h3>
                        </div>
                    </div>
                </div>
            `;
        }).join('');


        container.querySelectorAll('.category-card').forEach(card => {
            card.addEventListener('click', () => {
                const category = card.dataset.category;
                this.selectedCategory = category;
                this.filterByCategory(category);
            });
        });
    }

    displayAreaFilters(areas) {
        const container = document.getElementById('area-filters');
        const uniqueAreas = [...new Set(areas.map(a => a.strArea))];
        
        container.innerHTML = `
            <button class="area-filter-btn px-4 py-2 bg-emerald-600 text-white rounded-full font-medium text-sm whitespace-nowrap hover:bg-emerald-700 transition-all" data-area="">
                All Recipes
            </button>
            ${uniqueAreas.slice(0, 10).map(area => `
                <button class="area-filter-btn px-4 py-2 bg-gray-100 text-gray-700 rounded-full font-medium text-sm whitespace-nowrap hover:bg-gray-200 transition-all" data-area="${area}">
                    ${area}
                </button>
            `).join('')}
        `;

        container.querySelectorAll('.area-filter-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const area = btn.dataset.area;
                this.selectedArea = area;
                
                container.querySelectorAll('.area-filter-btn').forEach(b => {
                    b.className = 'area-filter-btn px-4 py-2 bg-gray-100 text-gray-700 rounded-full font-medium text-sm whitespace-nowrap hover:bg-gray-200 transition-all';
                });
                btn.className = 'area-filter-btn px-4 py-2 bg-emerald-600 text-white rounded-full font-medium text-sm whitespace-nowrap hover:bg-emerald-700 transition-all';
                
                this.filterByArea(area);
            });
        });
    }

    async loadMeals() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/search.php?s=`);
            const data = await response.json();
            this.allMeals = (data.meals || []).slice(0, 25);
            this.displayMeals(this.allMeals);
        } catch (error) {
            console.error('Error loading meals:', error);
        }
    }

    async filterByCategory(category) {
        try {
            const response = await fetch(`${this.apiBaseUrl}/filter.php?c=${category}`);
            const data = await response.json();
            
            // For filter endpoint, we need to fetch full details for each meal
            const mealDetails = await Promise.all(
                (data.meals || []).slice(0, 25).map(async (meal) => {
                    const detailRes = await fetch(`${this.apiBaseUrl}/lookup.php?i=${meal.idMeal}`);
                    const detailData = await detailRes.json();
                    return detailData.meals ? detailData.meals[0] : meal;
                })
            );
            
            this.allMeals = mealDetails;
            this.displayMeals(this.allMeals);
        } catch (error) {
            console.error('Error filtering by category:', error);
        }
    }

    async filterByArea(area) {
        if (!area) {
            await this.loadMeals();
            return;
        }
        
        try {
            const response = await fetch(`${this.apiBaseUrl}/filter.php?a=${area}`);
            const data = await response.json();
            
            const mealDetails = await Promise.all(
                (data.meals || []).slice(0, 25).map(async (meal) => {
                    const detailRes = await fetch(`${this.apiBaseUrl}/lookup.php?i=${meal.idMeal}`);
                    const detailData = await detailRes.json();
                    return detailData.meals ? detailData.meals[0] : meal;
                })
            );
            
            this.allMeals = mealDetails;
            this.displayMeals(this.allMeals);
        } catch (error) {
            console.error('Error filtering by area:', error);
        }
    }

    searchMeals(query) {
        if (!query.trim()) {
            this.displayMeals(this.allMeals);
            return;
        }
        
        const filtered = this.allMeals.filter(meal => 
            meal.strMeal.toLowerCase().includes(query.toLowerCase())
        );
        this.displayMeals(filtered);
    }

    displayMeals(meals) {
        const container = document.getElementById('recipes-grid');
        const countText = document.getElementById('recipes-count');
        
        countText.textContent = `Showing ${meals.length} recipes`;
        
        if (meals.length === 0) {
            container.innerHTML = `
                <div class="col-span-full text-center py-12">
                    <i class="fa-solid fa-utensils text-4xl text-gray-300 mb-3"></i>
                    <p class="text-gray-500">No recipes found</p>
                </div>
            `;
            return;
        }

        container.innerHTML = meals.map(meal => `
            <div class="recipe-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group fade-in"
                 data-meal-id="${meal.idMeal}">
                <div class="relative h-48 overflow-hidden">
                    <img class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                         src="${meal.strMealThumb || 'https://via.placeholder.com/300x200?text=Meal'}"
                         alt="${meal.strMeal}"
                         loading="lazy"
                         onerror="this.src='https://via.placeholder.com/300x200?text=Meal'">
                    <div class="absolute bottom-3 left-3 flex gap-2">
                        ${meal.strCategory ? `
                            <span class="px-2 py-1 bg-white/90 backdrop-blur-sm text-xs font-semibold rounded-full text-gray-700">
                                ${meal.strCategory}
                            </span>
                        ` : ''}
                        ${meal.strArea ? `
                            <span class="px-2 py-1 bg-emerald-500 text-xs font-semibold rounded-full text-white">
                                ${meal.strArea}
                            </span>
                        ` : ''}
                    </div>
                </div>
                <div class="p-4">
                    <h3 class="text-base font-bold text-gray-900 mb-1 group-hover:text-emerald-600 transition-colors line-clamp-1">
                        ${meal.strMeal}
                    </h3>
                    <p class="text-xs text-gray-600 mb-3 line-clamp-2">Click to view full recipe details</p>
                    <div class="flex items-center justify-between text-xs">
                        <span class="font-semibold text-gray-900">
                            <i class="fa-solid fa-utensils text-emerald-600 mr-1"></i>
                            ${meal.strCategory || 'Recipe'}
                        </span>
                        <span class="font-semibold text-gray-500">
                            <i class="fa-solid fa-globe text-blue-500 mr-1"></i>
                            ${meal.strArea || 'Various'}
                        </span>
                    </div>
                </div>
            </div>
        `).join('');


        container.querySelectorAll('.recipe-card').forEach(card => {
            card.addEventListener('click', () => {
                const mealId = card.dataset.mealId;
                console.log('Clicked meal:', mealId); 
                this.openMealDetails(mealId);
            });
        });
    }

    setView(view) {
        this.currentView = view;
        const grid = document.getElementById('recipes-grid');
        const gridBtn = document.getElementById('grid-view-btn');
        const listBtn = document.getElementById('list-view-btn');

        if (view === 'list') {
            grid.classList.add('list-view');
            gridBtn.className = 'px-3 py-1.5';
            listBtn.className = 'px-3 py-1.5 bg-white rounded-md shadow-sm';
        } else {
            grid.classList.remove('list-view');
            gridBtn.className = 'px-3 py-1.5 bg-white rounded-md shadow-sm';
            listBtn.className = 'px-3 py-1.5';
        }
    }

    async openMealDetails(mealId) {
        console.log('Opening meal details for ID:', mealId); 
        
        try {

            Swal.fire({
                title: 'Loading...',
                text: 'Fetching recipe details',
                allowOutsideClick: false,
                didOpen: () => {
                    Swal.showLoading();
                }
            });

            const response = await fetch(`${this.apiBaseUrl}/lookup.php?i=${mealId}`);
            const data = await response.json();
            
            if (data.meals && data.meals[0]) {
                this.currentMeal = data.meals[0];
                this.displayMealDetails(this.currentMeal);
                Swal.close();
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    text: 'Meal not found'
                });
            }
        } catch (error) {
            console.error('Error loading meal details:', error);
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: 'Failed to load meal details'
            });
        }
    }

    displayMealDetails(meal) {
        console.log('Displaying meal details:', meal.strMeal); // للتصحيح
        

        const sectionsToHide = [
            document.querySelector('#search-filters-section'),
            document.querySelector('#meal-categories-section'),
            document.querySelector('#all-recipes-section')
        ];
        
        sectionsToHide.forEach(el => {
            if (el) el.style.display = 'none';
        });


        const detailsSection = document.getElementById('meal-details-section');
        detailsSection.classList.remove('hidden');
        detailsSection.style.display = 'block';


        const ingredients = [];
        for (let i = 1; i <= 20; i++) {
            const ingredient = meal[`strIngredient${i}`];
            const measure = meal[`strMeasure${i}`];
            if (ingredient && ingredient.trim()) {
                ingredients.push({ ingredient, measure: measure || '' });
            }
        }

        const nutrition = this.calculateNutrition(meal);

        const container = document.getElementById('meal-details-content');
        container.innerHTML = `
            <div class="bg-white rounded-2xl shadow-lg overflow-hidden mb-8">
                <div class="relative h-80 md:h-96">
                    <img src="${meal.strMealThumb}" alt="${meal.strMeal}" class="w-full h-full object-cover"
                         onerror="this.src='https://via.placeholder.com/800x400?text=Meal'">
                    <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"></div>
                    <div class="absolute bottom-0 left-0 right-0 p-8">
                        <div class="flex items-center gap-3 mb-3">
                            <span class="px-3 py-1 bg-emerald-500 text-white text-sm font-semibold rounded-full">${meal.strCategory}</span>
                            <span class="px-3 py-1 bg-blue-500 text-white text-sm font-semibold rounded-full">${meal.strArea}</span>
                            ${meal.strTags ? meal.strTags.split(',').map(tag => 
                                `<span class="px-3 py-1 bg-purple-500 text-white text-sm font-semibold rounded-full">${tag.trim()}</span>`
                            ).join('') : ''}
                        </div>
                        <h1 class="text-3xl md:text-4xl font-bold text-white mb-2">${meal.strMeal}</h1>
                        <div class="flex items-center gap-6 text-white/90">
                            <span class="flex items-center gap-2">
                                <i class="fa-solid fa-fire"></i>
                                <span>${nutrition.calories} cal/serving</span>
                            </span>
                            <span class="flex items-center gap-2">
                                <i class="fa-solid fa-utensils"></i>
                                <span>${ingredients.length} ingredients</span>
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <div class="flex flex-wrap gap-3 mb-8">
                <button onclick="app.logCurrentMeal()" class="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-semibold hover:bg-blue-700 transition-all">
                    <i class="fa-solid fa-clipboard-list"></i>
                    <span>Log This Meal</span>
                </button>
                ${meal.strYoutube ? `
                    <a href="${meal.strYoutube}" target="_blank" class="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-all">
                        <i class="fa-brands fa-youtube"></i>
                        <span>Watch Video</span>
                    </a>
                ` : ''}
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div class="lg:col-span-2 space-y-8">
                    <!-- Ingredients -->
                    <div class="bg-white rounded-2xl shadow-lg p-6">
                        <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <i class="fa-solid fa-list-check text-emerald-600"></i>
                            Ingredients
                            <span class="text-sm font-normal text-gray-500 ml-auto">${ingredients.length} items</span>
                        </h2>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                            ${ingredients.map(ing => `
                                <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-emerald-50 transition-colors">
                                    <img src="https://www.themealdb.com/images/ingredients/${ing.ingredient}-Small.png" 
                                         alt="${ing.ingredient}"
                                         class="w-10 h-10 rounded-lg object-cover"
                                         onerror="this.src='https://via.placeholder.com/40?text=?'">
                                    <div class="flex-1">
                                        <p class="font-medium text-gray-900">${ing.ingredient}</p>
                                        <p class="text-sm text-gray-500">${ing.measure}</p>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <!-- Instructions -->
                    <div class="bg-white rounded-2xl shadow-lg p-6">
                        <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <i class="fa-solid fa-shoe-prints text-emerald-600"></i>
                            Instructions
                        </h2>
                        <div class="space-y-4">
                            ${meal.strInstructions.split(/\r?\n/).filter(step => step.trim()).map((step, index) => `
                                <div class="flex gap-4 p-4 rounded-xl hover:bg-gray-50 transition-colors">
                                    <div class="w-10 h-10 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">${index + 1}</div>
                                    <p class="text-gray-700 leading-relaxed pt-2">${step.trim()}</p>
                                </div>
                            `).join('')}
                        </div>
                    </div>

                    <!-- Video -->
                    ${meal.strYoutube ? `
                        <div class="bg-white rounded-2xl shadow-lg p-6">
                            <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <i class="fa-solid fa-video text-red-500"></i>
                                Video Tutorial
                            </h2>
                            <div class="relative aspect-video rounded-xl overflow-hidden bg-gray-100">
                                <iframe src="https://www.youtube.com/embed/${meal.strYoutube.split('v=')[1]}" 
                                        class="absolute inset-0 w-full h-full" 
                                        frameborder="0" 
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                                        allowfullscreen></iframe>
                            </div>
                        </div>
                    ` : ''}
                </div>

                <!-- Nutrition Sidebar -->
                <div class="space-y-6">
                    <div class="bg-white rounded-2xl shadow-lg p-6 sticky top-24">
                        <h2 class="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                            <i class="fa-solid fa-chart-pie text-emerald-600"></i>
                            Nutrition Facts
                        </h2>
                        <p class="text-sm text-gray-500 mb-4">Per serving</p>
                        
                        <div class="text-center py-4 mb-4 bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl">
                            <p class="text-sm text-gray-600">Calories per serving</p>
                            <p class="text-4xl font-bold text-emerald-600">${nutrition.calories}</p>
                            <p class="text-xs text-gray-500 mt-1">Total: ${nutrition.calories * 4} cal</p>
                        </div>

                        <div class="space-y-4">
                            ${this.createNutritionBar('Protein', nutrition.protein, 'emerald', `${nutrition.protein}g`)}
                            ${this.createNutritionBar('Carbs', nutrition.carbs, 'blue', `${nutrition.carbs}g`)}
                            ${this.createNutritionBar('Fat', nutrition.fats, 'purple', `${nutrition.fats}g`)}
                        </div>
                    </div>
                </div>
            </div>
        `;

        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    createNutritionBar(label, value, color, displayValue) {
        const colors = {
            emerald: 'bg-emerald-500',
            blue: 'bg-blue-500',
            purple: 'bg-purple-500',
            orange: 'bg-orange-500',
            pink: 'bg-pink-500'
        };
        
        const percentage = Math.min((value / 100) * 100, 100);
        
        return `
            <div>
                <div class="flex items-center justify-between">
                    <div class="flex items-center gap-2">
                        <div class="w-3 h-3 rounded-full ${colors[color]}"></div>
                        <span class="text-gray-700">${label}</span>
                    </div>
                    <span class="font-bold text-gray-900">${displayValue}</span>
                </div>
                <div class="w-full bg-gray-100 rounded-full h-2 mt-1">
                    <div class="${colors[color]} h-2 rounded-full" style="width: ${percentage}%"></div>
                </div>
            </div>
        `;
    }

    calculateNutrition(meal) {
        const categoryNutrition = {
            'Beef': { calories: 450, protein: 35, carbs: 25, fats: 25 },
            'Chicken': { calories: 380, protein: 40, carbs: 20, fats: 15 },
            'Dessert': { calories: 350, protein: 8, carbs: 55, fats: 12 },
            'Lamb': { calories: 480, protein: 32, carbs: 30, fats: 28 },
            'Pasta': { calories: 420, protein: 15, carbs: 65, fats: 10 },
            'Seafood': { calories: 300, protein: 35, carbs: 15, fats: 10 },
            'Side': { calories: 200, protein: 5, carbs: 30, fats: 8 },
            'Starter': { calories: 250, protein: 12, carbs: 25, fats: 10 },
            'Vegan': { calories: 280, protein: 12, carbs: 40, fats: 8 },
            'Vegetarian': { calories: 320, protein: 15, carbs: 35, fats: 12 },
            'Breakfast': { calories: 380, protein: 20, carbs: 45, fats: 15 }
        };

        return categoryNutrition[meal.strCategory] || categoryNutrition['Chicken'];
    }

    logCurrentMeal() {
        if (!this.currentMeal) return;
        
        const nutrition = this.calculateNutrition(this.currentMeal);
        const entry = {
            id: Date.now(),
            name: this.currentMeal.strMeal,
            type: 'meal',
            image: this.currentMeal.strMealThumb,
            calories: nutrition.calories,
            protein: nutrition.protein,
            carbs: nutrition.carbs,
            fats: nutrition.fats,
            timestamp: new Date().toISOString()
        };

        this.foodLog.push(entry);
        this.saveFoodLog();
        this.updateFoodLogUI();

        Swal.fire({
            icon: 'success',
            title: 'Meal Logged!',
            text: `${this.currentMeal.strMeal} has been added to your food log.`,
            timer: 2000,
            showConfirmButton: false
        });
    }

    showMealsList() {
        console.log('Going back to meals list'); 
        
        // Hide meal details
        const detailsSection = document.getElementById('meal-details-section');
        detailsSection.classList.add('hidden');
        detailsSection.style.display = 'none';

        // Show meals sections
        const sectionsToShow = [
            document.querySelector('#search-filters-section'),
            document.querySelector('#meal-categories-section'),
            document.querySelector('#all-recipes-section')
        ];
        
        sectionsToShow.forEach(el => {
            if (el) el.style.display = '';
        });

        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    async searchProducts() {
        const query = document.getElementById('product-search-input').value.trim();
        if (!query) {
            Swal.fire({ icon: 'warning', title: 'Please enter a product name' });
            return;
        }

        const grid = document.getElementById('products-grid');
        grid.innerHTML = '<div class="col-span-full text-center py-12"><i class="fa-solid fa-spinner fa-spin text-3xl text-emerald-500"></i></div>';

        try {
            const response = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(query)}&search_simple=1&action=process&json=1&page_size=20`);
            const data = await response.json();
            this.displayProducts(data.products || []);
        } catch (error) {
            console.error('Error searching products:', error);
            grid.innerHTML = '<div class="col-span-full text-center py-12"><p class="text-gray-500">Error searching products</p></div>';
        }
    }

    async lookupBarcode() {
        const barcode = document.getElementById('barcode-input').value.trim();
        if (!barcode) {
            Swal.fire({ icon: 'warning', title: 'Please enter a barcode' });
            return;
        }

        const grid = document.getElementById('products-grid');
        grid.innerHTML = '<div class="col-span-full text-center py-12"><i class="fa-solid fa-spinner fa-spin text-3xl text-emerald-500"></i></div>';

        try {
            const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json`);
            const data = await response.json();
            
            if (data.status === 1 && data.product) {
                this.displayProducts([data.product]);
            } else {
                grid.innerHTML = '<div class="col-span-full text-center py-12"><p class="text-gray-500">Product not found</p></div>';
            }
        } catch (error) {
            console.error('Error looking up barcode:', error);
            grid.innerHTML = '<div class="col-span-full text-center py-12"><p class="text-gray-500">Error looking up product</p></div>';
        }
    }

    displayProducts(products) {
        const grid = document.getElementById('products-grid');
        const countText = document.getElementById('products-count');
        
        countText.textContent = `Found ${products.length} products`;

        if (products.length === 0) {
            grid.innerHTML = '<div class="col-span-full text-center py-12"><p class="text-gray-500">No products found</p></div>';
            return;
        }

        grid.innerHTML = products.map(product => {
            const nutriments = product.nutriments || {};
            const calories = Math.round(nutriments['energy-kcal_100g'] || 0);
            const protein = Math.round(nutriments.proteins_100g || 0);
            const carbs = Math.round(nutriments.carbohydrates_100g || 0);
            const fats = Math.round(nutriments.fat_100g || 0);
            const sugar = Math.round(nutriments.sugars_100g || 0);
            
            return `
                <div class="product-card bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all cursor-pointer group fade-in">
                    <div class="relative h-40 bg-gray-100 flex items-center justify-center overflow-hidden">
                        <img class="w-full h-full object-contain group-hover:scale-110 transition-transform duration-300"
                             src="${product.image_front_url || 'https://via.placeholder.com/200x200?text=No+Image'}"
                             alt="${product.product_name || 'Product'}"
                             loading="lazy"
                             onerror="this.src='https://via.placeholder.com/200x200?text=No+Image'">
                    </div>
                    <div class="p-4">
                        <p class="text-xs text-emerald-600 font-semibold mb-1 truncate">${product.brands || 'Unknown Brand'}</p>
                        <h3 class="font-bold text-gray-900 mb-2 line-clamp-2">${product.product_name || 'Unknown Product'}</h3>
                        <div class="flex items-center gap-3 text-xs text-gray-500 mb-3">
                            <span><i class="fa-solid fa-fire mr-1"></i>${calories} kcal/100g</span>
                        </div>
                        <button onclick="app.logProduct('${product.product_name || 'Product'}', ${calories}, ${protein}, ${carbs}, ${fats}, '${product.image_front_url || ''}')"
                                class="mt-3 w-full py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 transition-all">
                            <i class="fa-solid fa-plus mr-1"></i> Log Product
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    logProduct(name, calories, protein, carbs, fats, image) {
        const entry = {
            id: Date.now(),
            name: name,
            type: 'product',
            image: image,
            calories: calories,
            protein: protein,
            carbs: carbs,
            fats: fats,
            timestamp: new Date().toISOString()
        };

        this.foodLog.push(entry);
        this.saveFoodLog();
        this.updateFoodLogUI();

        Swal.fire({
            icon: 'success',
            title: 'Product Logged!',
            text: `${name} has been added to your food log.`,
            timer: 2000,
            showConfirmButton: false
        });
    }

    loadFoodLog() {
        const stored = localStorage.getItem('nutriplan-food-log');
        return stored ? JSON.parse(stored) : [];
    }

    saveFoodLog() {
        localStorage.setItem('nutriplan-food-log', JSON.stringify(this.foodLog));
    }

    clearFoodLog() {
        Swal.fire({
            title: 'Clear Food Log?',
            text: 'This will remove all logged items.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Yes, clear it',
            cancelButtonText: 'Cancel'
        }).then((result) => {
            if (result.isConfirmed) {
                this.foodLog = [];
                this.saveFoodLog();
                this.updateFoodLogUI();
                Swal.fire('Cleared!', 'Your food log has been cleared.', 'success');
            }
        });
    }

    updateFoodLogUI() {
        const today = new Date().toDateString();
        const todayItems = this.foodLog.filter(item => {
            return new Date(item.timestamp).toDateString() === today;
        });

        const totals = todayItems.reduce((acc, item) => {
            acc.calories += item.calories || 0;
            acc.protein += item.protein || 0;
            acc.carbs += item.carbs || 0;
            acc.fats += item.fats || 0;
            return acc;
        }, { calories: 0, protein: 0, carbs: 0, fats: 0 });

        document.getElementById('foodlog-date').textContent = new Date().toLocaleDateString('en-US', {
            weekday: 'long',
            month: 'short',
            day: 'numeric'
        });

        this.updateProgressBar('calories', totals.calories, this.dailyTargets.calories);
        this.updateProgressBar('protein', totals.protein, this.dailyTargets.protein);
        this.updateProgressBar('carbs', totals.carbs, this.dailyTargets.carbs);
        this.updateProgressBar('fat', totals.fats, this.dailyTargets.fats);

        this.displayLoggedItems(todayItems);
    }

    updateProgressBar(type, value, target) {
        const percentage = Math.min((value / target) * 100, 100);
        const bar = document.getElementById(`${type}-bar`);
        const text = document.getElementById(`${type}-text`);
        
        if (bar) bar.style.width = `${percentage}%`;
        if (text) text.textContent = `${Math.round(value)} / ${target} ${type === 'calories' ? 'kcal' : 'g'}`;
    }

    displayLoggedItems(items) {
        const container = document.getElementById('logged-items-list');
        const title = document.getElementById('logged-items-title');
        const clearBtn = document.getElementById('clear-foodlog');

        title.textContent = `Logged Items (${items.length})`;
        clearBtn.style.display = items.length > 0 ? 'block' : 'none';

        if (items.length === 0) {
            container.innerHTML = `
                <div class="text-center py-8 text-gray-500">
                    <i class="fa-solid fa-utensils text-4xl mb-3 text-gray-300"></i>
                    <p class="font-medium">No meals logged today</p>
                    <p class="text-sm">Add meals from the Meals page or scan products</p>
                </div>
            `;
            return;
        }

        container.innerHTML = items.map(item => `
            <div class="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                ${item.image ? `
                    <img src="${item.image}" alt="${item.name}" class="w-10 h-10 rounded-lg object-cover"
                         onerror="this.src='https://via.placeholder.com/40?text=?'">
                ` : `
                    <div class="w-10 h-10 rounded-lg bg-gray-200 flex items-center justify-center">
                        <i class="fa-solid fa-utensils text-gray-400"></i>
                    </div>
                `}
                <div class="flex-1">
                    <p class="font-semibold text-gray-900 text-sm">${item.name}</p>
                    <p class="text-xs text-gray-500">${item.calories} kcal • ${item.protein}g protein</p>
                </div>
                <button onclick="app.removeFoodItem(${item.id})" class="text-red-400 hover:text-red-600 transition-colors">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        `).join('');
    }

    removeFoodItem(id) {
        this.foodLog = this.foodLog.filter(item => item.id !== id);
        this.saveFoodLog();
        this.updateFoodLogUI();
    }

    navigateTo(page) {
        this.currentPage = page;

        document.querySelectorAll('.page-section').forEach(el => {
            el.classList.add('hidden');
        });

        const pageMap = {
            'meals': 'meals-page',
            'products': 'products-page',
            'foodlog': 'foodlog-page'
        };

        const pageElement = document.getElementById(pageMap[page]);
        if (pageElement) {
            pageElement.classList.remove('hidden');
        }

        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('bg-emerald-50', 'text-emerald-700');
            link.classList.add('text-gray-600');
            
            if (link.dataset.page === page) {
                link.classList.add('bg-emerald-50', 'text-emerald-700');
                link.classList.remove('text-gray-600');
            }
        });

        const titles = {
            'meals': { title: 'Meals & Recipes', subtitle: 'Discover delicious and nutritious recipes tailored for you' },
            'products': { title: 'Product Scanner', subtitle: 'Search for packaged food products to view nutrition information' },
            'foodlog': { title: 'Food Log', subtitle: 'Track and monitor your daily nutrition intake' }
        };

        document.getElementById('page-title').textContent = titles[page].title;
        document.getElementById('page-subtitle').textContent = titles[page].subtitle;

        document.getElementById('sidebar').classList.remove('active');
        document.getElementById('sidebar-overlay').classList.remove('active');

        if (page === 'foodlog') {
            this.updateFoodLogUI();
        }
        
        if (page === 'meals') {
            this.showMealsList();
        }
    }
}

// Initialize app
const app = new NutriPlanApp();