
// ======================================
// PV LEFT - CYCLE MANAGEMENT
// ======================================

const STORAGE_KEY = "stockProPVData";


// Get current local date
function getToday() {
    return new Date();
}


// Format year and month
function monthKey(date) {
    return `${date.getFullYear()}-${String(
        date.getMonth() + 1
    ).padStart(2, "0")}`;
}


// Get previous month
function previousMonth(date) {
    return new Date(
        date.getFullYear(),
        date.getMonth() - 1,
        1
    );
}


// ======================================
// INITIAL DATA
// ======================================

function loadData() {

    const saved = localStorage.getItem(STORAGE_KEY);

    return saved ? JSON.parse(saved) : {
        cycles: {
            A: {
                balance: 0,
                period: null
            },

            B: {
                balance: 0,
                period: null
            }
        },

        history: []
    };
}


let data = loadData();


// ======================================
// SAVE DATA
// ======================================

function saveData() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(data)
    );
}


// ======================================
// CYCLE PERIOD CALCULATION
// ======================================

function getCyclePeriod(cycle, date) {

    const day = date.getDate();

    const currentMonth = monthKey(date);

    const previousMonthKey = monthKey(
        previousMonth(date)
    );


    if (cycle === "A") {

        // Cycle A: 2nd to 14th

        if (day >= 2 && day <= 14) {
            return `A-${currentMonth}`;
        }

        if (day >= 15) {
            return `A-reset-${currentMonth}`;
        }

        return `A-reset-${previousMonthKey}`;
    }


    if (cycle === "B") {

        // Cycle B: 2nd to last day

        if (day >= 2) {
            return `B-${currentMonth}`;
        }

        return `B-reset-${previousMonthKey}`;
    }

}


// ======================================
// CHECK AUTOMATIC RESET
// ======================================

function checkReset(cycle) {

    const today = getToday();

    const currentPeriod = getCyclePeriod(
        cycle,
        today
    );

    const cycleData = data.cycles[cycle];


    if (cycleData.period !== currentPeriod) {

        // Preserve previous balance
        if (
            cycleData.period !== null &&
            cycleData.balance > 0
        ) {

            data.history.unshift({
                cycle: cycle,
                period: cycleData.period,
                balance: cycleData.balance,
                resetDate: today.toLocaleDateString()
            });

        }


        // Reset balance
        cycleData.balance = 0;

        cycleData.period = currentPeriod;

        saveData();
    }

}


// ======================================
// CHECK BOTH CYCLES
// ======================================

function initializeCycles() {

    checkReset("A");

    checkReset("B");

    displayData();
}


// ======================================
// CHECK WHETHER CYCLE IS ACTIVE
// ======================================

function isActive(cycle) {

    const day = getToday().getDate();

    if (cycle === "A") {
        return day >= 2 && day <= 14;
    }

    if (cycle === "B") {
        return day >= 2;
    }

}


// ======================================
// UPDATE PV BALANCE
// ======================================

function updateBalance(cycle) {

    if (!isActive(cycle)) {
        alert("This PV cycle is currently inactive.");
        return;
    }

    const input = document.getElementById(
        `input${cycle}`
    );

    const amount = input.value.trim();

    if (amount === "" || !Number.isFinite(Number(amount)) || Number(amount) < 0) {
        alert("Please enter a valid PV balance.");
        return;
    }


    data.cycles[cycle].balance = Number(amount);

    saveData();

    input.value = "";

    displayData();

    alert("PV balance updated successfully!");
}


// ======================================
// DISPLAY DATA
// ======================================

function displayData() {

    ["A", "B"].forEach(cycle => {

        const cycleData = data.cycles[cycle];

        const active = isActive(cycle);

        document.getElementById(
            `balance${cycle}`
        ).textContent = cycleData.balance.toLocaleString();

        const status = document.getElementById(
            `status${cycle}`
        );

        status.textContent = active ? "Active" : "Inactive";

        status.classList.toggle(
            "inactive",
            !active
        );

        document.getElementById(
            `input${cycle}`
        ).disabled = !active;

        document.getElementById(
            `save${cycle}`
        ).disabled = !active;


        document.getElementById(
            `reset${cycle}`
        ).textContent = cycle === "A"
            ? "Resets on 15th of every month"
            : "Resets on 1st of every month";

    });


    displayHistory();
}


// ======================================
// DISPLAY PREVIOUS HISTORY
// ======================================

function displayHistory() {

    const historyBody = document.getElementById(
        "historyBody"
    );

    historyBody.innerHTML = "";


    if (data.history.length === 0) {

        historyBody.innerHTML = `
            <tr>
                <td colspan="4">
                    No previous cycle records available
                </td>
            </tr>
        `;

        return;
    }


    data.history.forEach(record => {

        const row = document.createElement("tr");

        const values = [
            `Cycle ${record.cycle}`,
            record.period,
            record.balance.toLocaleString(),
            record.resetDate
        ];

        values.forEach(value => {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        historyBody.appendChild(row);

    });

}


// ======================================
// BUTTON EVENTS
// ======================================

document.getElementById("saveA").addEventListener(
    "click",
    () => updateBalance("A")
);

document.getElementById("saveB").addEventListener(
    "click",
    () => updateBalance("B")
);


// ======================================
// START APPLICATION
// ======================================

initializeCycles();
