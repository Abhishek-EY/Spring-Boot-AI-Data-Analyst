// Smartly detect the label for each chart item
function getLabel(item) {
    if (!item) return "Unknown";

    // Common direct fields
    if (item.customerName) return item.customerName;
    if (item.productName) return item.productName;
    if (item.regionName) return item.regionName;
    if (item.category) return item.category;
    if (item.state) return item.state;
    if (item.city) return item.city;
    if (item.country) return item.country;

    // Nested _id object
    if (item._id && typeof item._id === "object") {
        const nested = item._id;
        if (nested.customerName) return nested.customerName;
        if (nested.productName) return nested.productName;
        if (nested.regionName) return nested.regionName;
        if (nested.category) return nested.category;
        if (nested.state) return nested.state;
        if (nested.city) return nested.city;
        if (nested.country) return nested.country;

        // Fallback: use first key's value inside _id
        const firstKey = Object.keys(nested)[0];
        if (firstKey && nested[firstKey] != null) return nested[firstKey];
    }

    // Plain _id values
    if (item._id && typeof item._id !== "object") return item._id;

    // Dynamic fallback: first string-type field (auto-detect)
    const stringKey = Object.keys(item).find(
        key => typeof item[key] === "string" && key !== "_id"
    );
    if (stringKey) return item[stringKey];

    return "Unknown";
}

// Smartly detect numeric value (for chart Y-axis)
function getValue(item) {
    // Prioritized known fields
    if (item.totalSales) return item.totalSales;
    if (item.sales) return item.sales;
    if (item.totalProfit) return item.totalProfit;
    if (item.profit) return item.profit;
    if (item.profitMargin) return item.profitMargin;
    if (item.quantity) return item.quantity;
    if (item.discount) return item.discount;

    // Fallback: pick first numeric field dynamically
    const numericKey = Object.keys(item).find(
        key => typeof item[key] === "number"
    );
    if (numericKey) return item[numericKey];

    return 0;
}

// ---------------- Main Event Listener ----------------

document.getElementById('promptForm').addEventListener('submit', async function (e) {
    e.preventDefault();

    const prompt = document.getElementById('prompt').value.trim();
    const responseText = document.getElementById('responseText');
    const ctx = document.getElementById('resultChart').getContext('2d');
    const resultsContainer = document.querySelector('.results');

    // Reset insight text
    responseText.textContent = '💡 Generating insight...';
    responseText.classList.add('loading');

    // 🧹 Clear previous chart and layout
    if (window.myChart) {
        window.myChart.destroy();
        window.myChart = null;
    }

    resultsContainer.classList.remove('column-layout');
    try {
        const res = await fetch('http://localhost:8080/api/dataAnalyst/analyse', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt })
        });

        if (!res.ok) throw new Error("Something went wrong");

        const { insight, chartData } = await res.json();

        // Display insight
        responseText.classList.remove('loading');
        responseText.innerHTML = marked.parse(insight || "No insight generated.");

        // Destroy old chart if exists
        if (window.myChart) window.myChart.destroy();

        // Handle no data case
        if (!chartData || chartData.length === 0) {
            console.warn("No chart data received.");
            resultsContainer.classList.add('column-layout');
            return;
        }

        // Debug logs
        console.log("Chart Data:", chartData);

        // Build chart data
        const labels = chartData.map(getLabel);
        const values = chartData.map(getValue);

        console.log("Resolved Labels:", labels);
        console.log("Resolved Values:", values);

        // Adjust layout based on data size
        if (labels.length > 8 || labels.some(l => String(l).length > 15)) {
            resultsContainer.classList.add('column-layout');
        } else {
            resultsContainer.classList.remove('column-layout');
        }

        // Render Chart.js bar chart
        window.myChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: "Value",
                    data: values,
                    backgroundColor: 'rgba(75, 192, 192, 0.5)',
                    borderColor: 'rgba(75, 192, 192, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    y: { beginAtZero: true }
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: ${context.formattedValue}`;
                            }
                        }
                    }
                }
            }
        });

    } catch (err) {
        responseText.textContent = '❌ Failed to generate insight. Please try again.';
        console.error(err);
    }
});
