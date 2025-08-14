document.addEventListener('DOMContentLoaded', () => {
    const searchForm = document.getElementById('search-form');
    const startStationInput = document.getElementById('start-station');
    const endStationInput = document.getElementById('end-station');
    const statusMessage = document.getElementById('status-message');
    const resultsContainer = document.getElementById('results-container');

    searchForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const start = startStationInput.value.trim();
        const end = endStationInput.value.trim();

        if (!start || !end) {
            showMessage('Please enter both a start and end station.', 'error');
            return;
        }

        // Clear previous results and show loading message
        resultsContainer.innerHTML = '';
        showMessage('Searching for connections...', 'loading');

        try {
            const response = await fetch(`/search?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`);
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || `HTTP error! Status: ${response.status}`);
            }

            const results = await response.json();
            renderResults(results);

        } catch (error) {
            showMessage(`Error: ${error.message}`, 'error');
            console.error('Fetch error:', error);
        }
    });

    function showMessage(message, type = 'info') {
        statusMessage.textContent = message;
        statusMessage.className = `status-${type}`; // e.g., status-loading, status-error
    }

    function renderResults(results) {
        if (results.length === 0) {
            showMessage('No connections found for this route.', 'info');
            return;
        }

        showMessage(''); // Clear status message
        results.forEach((result, index) => {
            const card = document.createElement('div');
            card.className = 'result-card';

            const departure = new Date(result.departure).toLocaleString('de-DE');
            const arrival = new Date(result.arrival).toLocaleString('de-DE');

            const isSplitCheaper = result.bestSplitPrice !== null && result.bestSplitPrice < result.directPrice;
            const directPriceDisplay = result.directPrice ? `${result.directPrice.toFixed(2)} €` : 'N/A';
            
            let splitHTML = '';
            if (isSplitCheaper) {
                const savings = (result.directPrice - result.bestSplitPrice).toFixed(2);
                splitHTML = `
                    <div class="price-option split">
                        <h3>Split Ticket</h3>
                        <div class="price">${result.bestSplitPrice.toFixed(2)} €</div>
                        <p>via ${result.bestSplitStation}</p>
                        <div class="savings">You save ${savings} €!</div>
                    </div>
                `;
            }

            card.innerHTML = `
                <h2>Journey #${index + 1}</h2>
                <p><strong>Departure:</strong> ${departure}</p>
                <p><strong>Arrival:</strong> ${arrival}</p>
                <div class="price-info">
                    <div class="price-option direct">
                        <h3>Direct Ticket</h3>
                        <div class="price">${directPriceDisplay}</div>
                    </div>
                    ${splitHTML}
                </div>
            `;
            resultsContainer.appendChild(card);
        });
    }
});