
const expenseName = document.getElementById("expenseName");
const amount = document.getElementById("amount");
const paidBy = document.getElementById("paidBy");
const participants = document.getElementById("participants");

const addExpenseBtn = document.getElementById("addExpenseBtn");
const expenseHistory = document.getElementById("expenseHistory");

const totalExpenses = document.getElementById("totalExpenses");
const balanceSummary = document.getElementById("balanceSummary");
const settlements = document.getElementById("settlements");

let expenses = JSON.parse(localStorage.getItem("expenses")) || [];

// Add Expense
addExpenseBtn.addEventListener("click", function () {

    const name = expenseName.value.trim();
    const money = Number(amount.value);
    const payer = paidBy.value.trim();

    const friends = participants.value
        .split(",")
        .map(friend => friend.trim())
        .filter(friend => friend !== "");

    if (!name || amount.value === "" || !payer || friends.length === 0) {
        alert("Please fill all fields!");
        return;
    }

    if (!Number.isFinite(money) || money <= 0) {
        alert("Enter a valid amount!");
        return;
    }

    if (!friends.some(friend => friend.toLowerCase() === payer.toLowerCase())) {
        alert("Paid By person must be in the friends list!");
        return;
    }

    const uniqueFriends = [...new Set(
        friends.map(friend => friend.toLowerCase())
    )];

    if (uniqueFriends.length !== friends.length) {
        alert("Please don't enter duplicate names!");
        return;
    }

    // Convert rupees into paise
    const totalPaise = Math.round(money * 100);

    // Divide amount equally, distributing leftover paise
    const baseShare = Math.floor(totalPaise / friends.length);
    const remainder = totalPaise % friends.length;

    const shares = friends.map((friend, index) => ({
        name: friend,
        amount: baseShare + (index < remainder ? 1 : 0)
    }));

    const expense = {
        name: name,
        amount: totalPaise,
        payer: payer,
        friends: friends,
        shares: shares
    };

    expenses.push(expense);
    localStorage.setItem("expenses", JSON.stringify(expenses));

    displayExpenses();
    updateDashboard();

    expenseName.value = "";
    amount.value = "";
    paidBy.value = "";
    participants.value = "";
});

// Display Expense History

function displayExpenses() {

    expenseHistory.innerHTML = "";

    expenses.forEach(function (expense, index) {

        const card = document.createElement("div");

        const heading = document.createElement("h3");
        heading.textContent = expense.name;

        const details = document.createElement("p");
        details.textContent =
            "Total: ₹" + formatMoney(expense.amount) +
            " | Paid by: " + expense.payer;

        const split = document.createElement("p");
        split.textContent =
            "Each person's share: ₹" +
            (expense.amount / 100 / expense.friends.length).toFixed(2);

        card.appendChild(heading);
        card.appendChild(details);
        card.appendChild(split);

        expense.shares.forEach(function (share) {

            const person = document.createElement("p");

            person.textContent =
                share.name + " - ₹" +
                formatMoney(share.amount);

            card.appendChild(person);
        });

        // Edit Button
        const editBtn = document.createElement("button");
        editBtn.textContent = "Edit";
        editBtn.style.marginRight = "10px";

        editBtn.addEventListener("click", function () {
            editExpense(index);
        });

        // Delete Button
        const deleteBtn = document.createElement("button");
        deleteBtn.textContent = "Delete";

        deleteBtn.style.background = "#dc3545";

        deleteBtn.addEventListener("click", function () {
            deleteExpense(index);
        });

        card.appendChild(editBtn);
        card.appendChild(deleteBtn);

        card.style.padding = "15px";
        card.style.marginBottom = "15px";
        card.style.background = "#f4f1ff";
        card.style.borderRadius = "10px";

        expenseHistory.appendChild(card);
    });
}

// Format paise into rupees
function formatMoney(paise) {
    return (paise / 100).toFixed(2);
}

// Calculate Individual Balances
function updateDashboard() {

    let total = 0;

    const balances = {};

    expenses.forEach(function (expense) {

        total += expense.amount;

        // Add the person who paid
        const payerKey = expense.payer.toLowerCase();

        if (!balances[payerKey]) {
            balances[payerKey] = {
                name: expense.payer,
                amount: 0
            };
        }

        balances[payerKey].amount += expense.amount;

        // Subtract each person's share
        expense.shares.forEach(function (share) {

            const key = share.name.toLowerCase();

            if (!balances[key]) {
                balances[key] = {
                    name: share.name,
                    amount: 0
                };
            }

            balances[key].amount -= share.amount;
        });
    });

    // Display total expenses
    totalExpenses.textContent = "₹" + formatMoney(total);

    // Display individual balances
    balanceSummary.innerHTML = "";

    if (Object.keys(balances).length === 0) {
        balanceSummary.textContent = "No balances yet.";
        settlements.textContent = "No settlements yet.";
        return;
    }

    Object.values(balances).forEach(function (person) {

        const p = document.createElement("p");

        if (person.amount > 0) {
            p.textContent =
                person.name + " gets ₹" +
                formatMoney(person.amount);
        } else if (person.amount < 0) {
            p.textContent =
                person.name + " owes ₹" +
                formatMoney(Math.abs(person.amount));
        } else {
            p.textContent =
                person.name + " is settled (₹0.00)";
        }

        balanceSummary.appendChild(p);
    });

    // Calculate Who Pays Whom
    calculateSettlements(balances);
}

// Settlement Calculation
function calculateSettlements(balances) {

    settlements.innerHTML = "";

    const people = Object.values(balances);

    const creditors = people
        .filter(person => person.amount > 0)
        .map(person => ({
            name: person.name,
            amount: person.amount
        }));

    const debtors = people
        .filter(person => person.amount < 0)
        .map(person => ({
            name: person.name,
            amount: Math.abs(person.amount)
        }));

    if (creditors.length === 0 && debtors.length === 0) {
        settlements.textContent = "Everyone is settled!";
        return;
    }

    let i = 0;
    let j = 0;

    while (i < debtors.length && j < creditors.length) {

        const payment = Math.min(
            debtors[i].amount,
            creditors[j].amount
        );

        const p = document.createElement("p");

        p.textContent =
            debtors[i].name + " pays " +
            creditors[j].name + " ₹" +
            formatMoney(payment);

        settlements.appendChild(p);

        debtors[i].amount -= payment;
        creditors[j].amount -= payment;

        if (debtors[i].amount === 0) {
            i++;
        }

        if (creditors[j].amount === 0) {
            j++;
        }
    }
}
// Load saved expenses when website opens
displayExpenses();
updateDashboard();


function deleteExpense(index) {

    const confirmDelete = confirm(
        "Are you sure you want to delete this expense?"
    );

    if (confirmDelete) {

        expenses.splice(index, 1);

        localStorage.setItem(
            "expenses",
            JSON.stringify(expenses)
        );

        displayExpenses();
        updateDashboard();
    }
}

function editExpense(index) {

    const expense = expenses[index];

    const newName = prompt(
        "Enter expense name:",
        expense.name
    );

    if (newName === null) return;

    const newAmount = prompt(
        "Enter amount:",
        expense.amount / 100
    );

    if (newAmount === null) return;

    const newPayer = prompt(
        "Who paid?",
        expense.payer
    );

    if (newPayer === null) return;

    const newFriends = prompt(
        "Enter friends separated by commas:",
        expense.friends.join(", ")
    );

    if (newFriends === null) return;

    const name = newName.trim();
    const money = Number(newAmount);
    const payer = newPayer.trim();

    const friends = newFriends
        .split(",")
        .map(friend => friend.trim())
        .filter(friend => friend !== "");

    if (!name || !payer || !newAmount.trim() ||
        !Number.isFinite(money) || money <= 0 ||
        friends.length === 0) {

        alert("Please enter valid details!");
        return;
    }

    const uniqueFriends = new Set(
        friends.map(friend => friend.toLowerCase())
    );

    if (uniqueFriends.size !== friends.length) {
        alert("Duplicate friends are not allowed!");
        return;
    }

    if (!friends.some(
        friend => friend.toLowerCase() === payer.toLowerCase()
    )) {
        alert("Payer must be in the friends list!");
        return;
    }

    const totalPaise = Math.round(money * 100);

    const baseShare = Math.floor(
        totalPaise / friends.length
    );

    const remainder = totalPaise % friends.length;

    const shares = friends.map((friend, i) => ({
        name: friend,
        amount: baseShare + (i < remainder ? 1 : 0)
    }));

    expenses[index] = {
        name: name,
        amount: totalPaise,
        payer: payer,
        friends: friends,
        shares: shares
    };

    localStorage.setItem(
        "expenses",
        JSON.stringify(expenses)
    );

    displayExpenses();
    updateDashboard();

    alert("Expense updated successfully!");
}


