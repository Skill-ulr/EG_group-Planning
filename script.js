const today = new Date();
today.setHours(0, 0, 0, 0);

const page = document.body.dataset.page;
const currentYearElement = document.getElementById("currentYear");

let employees = JSON.parse(localStorage.getItem("egEmployees")) || [];
let planningData = JSON.parse(localStorage.getItem("egPlanningData")) || [];

cleanOldDefaultEmployee();

document.addEventListener("DOMContentLoaded", () => {
  if (currentYearElement) {
    currentYearElement.textContent = new Date().getFullYear();
  }

  if (page === "dashboard") {
    initDashboardPage();
  }

  if (page === "planning") {
    initPlanningPage();
  }

  if (page === "employes") {
    initEmployeesPage();
  }
});

/* Nettoyage ancien Ulrich.F */
function cleanOldDefaultEmployee() {
  const before = employees.length;

  employees = employees.filter(employee => {
    const isOldDefault =
      employee.name === "Ulrich.F" &&
      employee.contractType === "CDI" &&
      employee.contractEnd === "CDI" &&
      employee.role === "Employé polyvalent";

    return !isOldDefault;
  });

  if (employees.length !== before) {
    const validEmployeeIds = employees.map(employee => employee.id);
    planningData = planningData.filter(shift => validEmployeeIds.includes(shift.employeeId));

    saveEmployees();
    savePlanning();
  }
}

/* Stockage */
function saveEmployees() {
  localStorage.setItem("egEmployees", JSON.stringify(employees));
}

function savePlanning() {
  localStorage.setItem("egPlanningData", JSON.stringify(planningData));
}

/* Dates */
function getDateInputValue(date) {
  return date.toISOString().split("T")[0];
}

function getMonthInputValue(date) {
  return date.toISOString().slice(0, 7);
}

function getMonthName(monthValue) {
  const [year, month] = monthValue.split("-");
  const date = new Date(Number(year), Number(month) - 1, 1);

  return date.toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric"
  });
}

function formatDateFR(date) {
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short"
  });
}

function formatShortDateNumeric(date) {
  return date.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit"
  }).replace(/\//g, "-");
}

function isSameDate(dateA, dateB) {
  return getDateInputValue(dateA) === getDateInputValue(dateB);
}

function getMonday(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;

  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);

  return d;
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function getWeeksOfMonth(monthValue) {
  const [year, month] = monthValue.split("-").map(Number);

  const firstDayOfMonth = new Date(year, month - 1, 1);
  const lastDayOfMonth = new Date(year, month, 0);

  let currentMonday = getMonday(firstDayOfMonth);
  const weeks = [];

  while (currentMonday <= lastDayOfMonth) {
    const weekStart = new Date(currentMonday);
    const weekEnd = addDays(weekStart, 6);

    weeks.push({
      start: getDateInputValue(weekStart),
      end: getDateInputValue(weekEnd),
      label: `Du ${formatDateFR(weekStart)} au ${formatDateFR(weekEnd)}`
    });

    currentMonday = addDays(currentMonday, 7);
  }

  return weeks;
}

function getCurrentWeekRange() {
  const monday = getMonday(today);
  const sunday = addDays(monday, 6);

  return {
    start: getDateInputValue(monday),
    end: getDateInputValue(sunday)
  };
}

function dateIsBetween(dateValue, startValue, endValue) {
  return dateValue >= startValue && dateValue <= endValue;
}

function isPastDate(dateValue) {
  return dateValue < getDateInputValue(today);
}

/* =========================
   DASHBOARD
========================= */

function initDashboardPage() {
  const monthInput = document.getElementById("dashboardMonthSelect");
  const weekSelect = document.getElementById("dashboardWeekSelect");
  const viewMode = document.getElementById("dashboardViewMode");

  monthInput.value = getMonthInputValue(today);
  fillGenericWeekSelect(monthInput, weekSelect, true);

  const currentWeek = getCurrentWeekRange();
  const matchingOption = [...weekSelect.options].find(option => {
    return option.dataset.start === currentWeek.start;
  });

  if (matchingOption) {
    weekSelect.value = matchingOption.value;
  }

  viewMode.value = "month";

  monthInput.addEventListener("change", () => {
    fillGenericWeekSelect(monthInput, weekSelect, true);
    renderDashboardPlanning();
  });

  weekSelect.addEventListener("change", () => {
    if (weekSelect.value) {
      viewMode.value = "week";
    } else {
      viewMode.value = "month";
    }

    renderDashboardPlanning();
  });

  viewMode.addEventListener("change", () => {
    if (viewMode.value === "month") {
      weekSelect.value = "";
    } else if (!weekSelect.value) {
      const firstWeekOption = weekSelect.querySelector("option[value]:not([value=''])");
      if (firstWeekOption) {
        weekSelect.value = firstWeekOption.value;
      }
    }

    renderDashboardPlanning();
  });

  renderDashboardPlanning();
}

function renderDashboardPlanning() {
  const viewMode = document.getElementById("dashboardViewMode").value;

  document.getElementById("totalEmployees").textContent = employees.length;

  if (viewMode === "week") {
    renderDashboardWeekPlanning();
  } else {
    renderDashboardMonthPlanning();
  }
}

function renderDashboardMonthPlanning() {
  const monthInput = document.getElementById("dashboardMonthSelect");
  const head = document.getElementById("dashboardPlanningHead");
  const body = document.getElementById("dashboardPlanningBody");
  const title = document.getElementById("dashboardPlanningTitle");
  const subtitle = document.getElementById("dashboardPlanningSubtitle");
  const period = document.getElementById("dashboardPeriod");

  const monthValue = monthInput.value;
  const weeks = getWeeksOfMonth(monthValue);
  const currentWeek = getCurrentWeekRange();

  title.textContent = "Planning mensuel";
  subtitle.textContent = getMonthName(monthValue);
  period.textContent = getMonthName(monthValue);

  let headHTML = `<tr><th>Employé</th>`;

  weeks.forEach(week => {
    const isCurrentWeek = week.start === currentWeek.start && week.end === currentWeek.end;

    headHTML += `
      <th class="${isCurrentWeek ? "current-week-header" : ""}">
        ${week.label}
      </th>
    `;
  });

  headHTML += `<th>Total heure</th></tr>`;
  head.innerHTML = headHTML;

  if (employees.length === 0) {
    body.innerHTML = `
      <tr>
        <td colspan="${weeks.length + 2}" class="text-muted">
          Aucun employé enregistré pour le moment.
        </td>
      </tr>
    `;
    return;
  }

  let bodyHTML = "";

  employees.forEach(employee => {
    let rowHTML = `<tr><td class="employee-name">${employee.name}</td>`;
    let monthTotal = 0;

    weeks.forEach(week => {
      const isCurrentWeek = week.start === currentWeek.start && week.end === currentWeek.end;

      const shifts = planningData.filter(shift => {
        return shift.employeeId === employee.id &&
          dateIsBetween(shift.date, week.start, week.end);
      });

      const total = shifts.reduce((sum, shift) => sum + calculateWorkedHours(shift.start, shift.end), 0);
      monthTotal += total;

      rowHTML += `
        <td class="${isCurrentWeek ? "current-week" : ""}">
          ${renderShiftList(shifts, false)}
          <div class="small mt-1">Total : ${formatHours(total)}</div>
        </td>
      `;
    });

    rowHTML += `<td><strong>${formatHours(monthTotal)}</strong></td></tr>`;
    bodyHTML += rowHTML;
  });

  body.innerHTML = bodyHTML;
}

function renderDashboardWeekPlanning() {
  const weekSelect = document.getElementById("dashboardWeekSelect");
  const head = document.getElementById("dashboardPlanningHead");
  const body = document.getElementById("dashboardPlanningBody");
  const title = document.getElementById("dashboardPlanningTitle");
  const subtitle = document.getElementById("dashboardPlanningSubtitle");
  const period = document.getElementById("dashboardPeriod");

  const selectedOption = weekSelect.options[weekSelect.selectedIndex];

  if (!selectedOption || !selectedOption.dataset.start) {
    document.getElementById("dashboardViewMode").value = "month";
    renderDashboardMonthPlanning();
    return;
  }

  const startDate = new Date(selectedOption.dataset.start);
  const days = [];

  for (let i = 0; i < 7; i++) {
    days.push(addDays(startDate, i));
  }

  title.textContent = "Planning hebdomadaire";
  subtitle.textContent = selectedOption.textContent;
  period.textContent = selectedOption.textContent;

  let headHTML = `<tr><th>Employé</th>`;

  days.forEach(day => {
    const isToday = isSameDate(day, today);

    headHTML += `
      <th class="${isToday ? "current-day-header" : ""}">
        ${day.toLocaleDateString("fr-FR", { weekday: "long" })}<br>
        ${formatDateFR(day)}
      </th>
    `;
  });

  headHTML += `<th>Total heure</th></tr>`;
  head.innerHTML = headHTML;

  if (employees.length === 0) {
    body.innerHTML = `
      <tr>
        <td colspan="9" class="text-muted">
          Aucun employé enregistré pour le moment.
        </td>
      </tr>
    `;
    return;
  }

  let bodyHTML = "";

  employees.forEach(employee => {
    let rowHTML = `<tr><td class="employee-name">${employee.name}</td>`;
    let weekTotal = 0;

    days.forEach(day => {
      const dateValue = getDateInputValue(day);
      const isToday = isSameDate(day, today);

      const shifts = planningData.filter(shift => {
        return shift.employeeId === employee.id && shift.date === dateValue;
      });

      const dayTotal = shifts.reduce((sum, shift) => sum + calculateWorkedHours(shift.start, shift.end), 0);
      weekTotal += dayTotal;

      rowHTML += `
        <td class="${isToday ? "current-day" : ""}">
          ${renderShiftList(shifts, false)}
        </td>
      `;
    });

    rowHTML += `<td><strong>${formatHours(weekTotal)}</strong></td></tr>`;
    bodyHTML += rowHTML;
  });

  body.innerHTML = bodyHTML;
}

/* =========================
   PLANNING
========================= */

function initPlanningPage() {
  const planningMonthInput = document.getElementById("planningMonth");
  const planningWeekSelect = document.getElementById("planningWeek");
  const shiftForm = document.getElementById("shiftForm");

  planningMonthInput.value = getMonthInputValue(today);
  fillGenericWeekSelect(planningMonthInput, planningWeekSelect, false);

  const currentWeek = getCurrentWeekRange();
  const matchingOption = [...planningWeekSelect.options].find(option => {
    return option.dataset.start === currentWeek.start;
  });

  if (matchingOption) {
    planningWeekSelect.value = matchingOption.value;
  }

  populateEmployeeSelect();
  populateShiftDays();
  renderPlanningView();

  planningMonthInput.addEventListener("change", () => {
    fillGenericWeekSelect(planningMonthInput, planningWeekSelect, false);
    populateShiftDays();
    renderPlanningView();
  });

  planningWeekSelect.addEventListener("change", () => {
    populateShiftDays();
    renderPlanningView();
  });

  shiftForm.addEventListener("submit", event => {
    event.preventDefault();
    addShift();
  });
}

function fillGenericWeekSelect(monthInput, weekSelect, allowMonthlyOption) {
  const weeks = getWeeksOfMonth(monthInput.value);

  weekSelect.innerHTML = allowMonthlyOption
    ? `<option value="">Vue mensuelle</option>`
    : `<option value="">Choisir une semaine</option>`;

  weeks.forEach((week, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.dataset.start = week.start;
    option.dataset.end = week.end;
    option.textContent = week.label;
    weekSelect.appendChild(option);
  });
}

function populateEmployeeSelect() {
  const shiftEmployeeSelect = document.getElementById("shiftEmployee");

  if (!shiftEmployeeSelect) return;

  shiftEmployeeSelect.innerHTML = `<option value="">Choisir un employé</option>`;

  employees.forEach(employee => {
    const option = document.createElement("option");
    option.value = employee.id;
    option.textContent = employee.name;
    shiftEmployeeSelect.appendChild(option);
  });
}

function populateShiftDays() {
  const planningWeekSelect = document.getElementById("planningWeek");
  const shiftDaySelect = document.getElementById("shiftDay");

  if (!planningWeekSelect || !shiftDaySelect) return;

  const selectedOption = planningWeekSelect.options[planningWeekSelect.selectedIndex];

  shiftDaySelect.innerHTML = `<option value="">Choisir</option>`;

  if (!selectedOption || !selectedOption.dataset.start) {
    return;
  }

  const startDate = new Date(selectedOption.dataset.start);

  for (let i = 0; i < 7; i++) {
    const day = addDays(startDate, i);
    const dateValue = getDateInputValue(day);

    const option = document.createElement("option");
    option.value = dateValue;
    option.textContent =
      `${day.toLocaleDateString("fr-FR", { weekday: "long" })} ${formatDateFR(day)}`;

    if (isPastDate(dateValue)) {
      option.disabled = true;
      option.textContent += " - passé";
    }

    shiftDaySelect.appendChild(option);
  }
}

function addShift() {
  const employeeId = Number(document.getElementById("shiftEmployee").value);
  const date = document.getElementById("shiftDay").value;
  const start = document.getElementById("startTime").value;
  const end = document.getElementById("endTime").value;
  const poste = document.getElementById("poste").value;

  const planningWeekSelect = document.getElementById("planningWeek");

  if (!planningWeekSelect.value) {
    alert("Veuillez d’abord choisir une semaine à planifier.");
    return;
  }

  if (!employeeId || !date || !start || !end || !poste) {
    alert("Veuillez remplir tous les champs du planning.");
    return;
  }

  if (isPastDate(date)) {
    alert("Il n’est pas possible de créer un planning sur une date déjà passée.");
    return;
  }

  if (start >= end) {
    alert("L’heure de fin doit être après l’heure de début.");
    return;
  }

  planningData.push({
    id: Date.now(),
    employeeId,
    date,
    start,
    end,
    poste
  });

  savePlanning();

  const selectedEmployee = document.getElementById("shiftEmployee").value;
  const selectedDay = document.getElementById("shiftDay").value;

  document.getElementById("shiftForm").reset();

  document.getElementById("shiftEmployee").value = selectedEmployee;
  document.getElementById("shiftDay").value = selectedDay;

  renderPlanningView();
}

function renderPlanningView() {
  renderWeekPlanning();
}

function renderWeekPlanning() {
  const planningWeekSelect = document.getElementById("planningWeek");
  const planningHead = document.getElementById("planningHead");
  const planningBody = document.getElementById("planningBody");
  const planningTitle = document.getElementById("planningTitle");
  const planningSubtitle = document.getElementById("planningSubtitle");

  if (!planningWeekSelect) return;

  const selectedOption = planningWeekSelect.options[planningWeekSelect.selectedIndex];

  if (!selectedOption || !selectedOption.dataset.start) {
    planningHead.innerHTML = "";
    planningBody.innerHTML = `
      <tr>
        <td class="text-muted">
          Veuillez choisir une semaine à planifier.
        </td>
      </tr>
    `;
    planningTitle.textContent = "Planning hebdomadaire";
    planningSubtitle.textContent = "";
    return;
  }

  const startDate = new Date(selectedOption.dataset.start);
  const days = [];

  for (let i = 0; i < 7; i++) {
    days.push(addDays(startDate, i));
  }

  planningTitle.textContent = "Planning hebdomadaire";
  planningSubtitle.textContent = selectedOption.textContent;

  let headHTML = `<tr><th>Employé</th>`;

  days.forEach(day => {
    const isToday = isSameDate(day, today);

    headHTML += `
      <th class="${isToday ? "current-day-header" : ""}">
        ${day.toLocaleDateString("fr-FR", { weekday: "long" })}<br>
        ${formatDateFR(day)}
      </th>
    `;
  });

  headHTML += `<th>Total heure</th></tr>`;
  planningHead.innerHTML = headHTML;

  if (employees.length === 0) {
    planningBody.innerHTML = `
      <tr>
        <td colspan="9" class="text-muted">
          Aucun employé enregistré. Veuillez ajouter un employé depuis la page Employés.
        </td>
      </tr>
    `;
    return;
  }

  let bodyHTML = "";

  employees.forEach(employee => {
    let rowHTML = `<tr><td class="employee-name">${employee.name}</td>`;
    let weekTotal = 0;

    days.forEach(day => {
      const dateValue = getDateInputValue(day);
      const isToday = isSameDate(day, today);

      const shifts = planningData.filter(shift => {
        return shift.employeeId === employee.id && shift.date === dateValue;
      });

      const dayTotal = shifts.reduce((sum, shift) => sum + calculateWorkedHours(shift.start, shift.end), 0);
      weekTotal += dayTotal;

      rowHTML += `
        <td class="${isToday ? "current-day" : ""}">
          ${renderShiftList(shifts, true)}
        </td>
      `;
    });

    rowHTML += `<td><strong>${formatHours(weekTotal)}</strong></td></tr>`;
    bodyHTML += rowHTML;
  });

  planningBody.innerHTML = bodyHTML;
}

function renderShiftList(shifts, withDeleteButton = true) {
  if (!shifts.length) {
    return `<span class="empty-cell">-</span>`;
  }

  return shifts.map(shift => {
    const deleteButton = withDeleteButton
      ? `
        <button class="btn btn-sm btn-danger mt-1" onclick="deleteShift(${shift.id})">
          Supprimer
        </button>
      `
      : "";

    return `
      <div class="shift-badge">
        ${shift.start} - ${shift.end}<br>
        <span class="shift-poste">${shift.poste}</span><br>
        ${deleteButton}
      </div>
    `;
  }).join("");
}

function deleteShift(id) {
  const shift = planningData.find(item => item.id === id);

  if (shift && isPastDate(shift.date)) {
    alert("Il n’est pas possible de modifier ou supprimer un créneau d’une date passée.");
    return;
  }

  if (!confirm("Voulez-vous supprimer ce créneau ?")) {
    return;
  }

  planningData = planningData.filter(shift => shift.id !== id);
  savePlanning();
  renderPlanningView();
}

function resetPlanning() {
  if (!confirm("Voulez-vous vraiment réinitialiser tout le planning à venir ?")) {
    return;
  }

  planningData = planningData.filter(shift => isPastDate(shift.date));
  savePlanning();
  renderPlanningView();
}

/* =========================
   EMPLOYÉS
========================= */

function initEmployeesPage() {
  const contractTypeInput = document.getElementById("contractType");
  const employeeForm = document.getElementById("employeeForm");

  contractTypeInput.addEventListener("change", handleContractTypeChange);

  employeeForm.addEventListener("submit", event => {
    event.preventDefault();
    saveEmployeeFromForm();
  });

  renderEmployees();
}

function handleContractTypeChange() {
  const contractTypeInput = document.getElementById("contractType");
  const contractEndInput = document.getElementById("contractEnd");
  const contractEndCdiInput = document.getElementById("contractEndCdi");

  if (contractTypeInput.value === "CDI") {
    contractEndInput.classList.add("d-none");
    contractEndInput.required = false;
    contractEndInput.value = "";
    contractEndCdiInput.classList.remove("d-none");
  } else {
    contractEndInput.classList.remove("d-none");
    contractEndInput.required = true;
    contractEndCdiInput.classList.add("d-none");
  }
}

function saveEmployeeFromForm() {
  const employeeIdInput = document.getElementById("employeeId");
  const employeeNameInput = document.getElementById("employeeName");
  const contractTypeInput = document.getElementById("contractType");
  const contractStartInput = document.getElementById("contractStart");
  const contractEndInput = document.getElementById("contractEnd");
  const employeeRoleInput = document.getElementById("employeeRole");

  const id = employeeIdInput.value;
  const name = employeeNameInput.value.trim();
  const contractType = contractTypeInput.value;
  const contractStart = contractStartInput.value;
  const contractEnd = contractType === "CDI" ? "CDI" : contractEndInput.value;
  const role = employeeRoleInput.value;

  if (!name || !contractType || !contractStart) {
    alert("Veuillez remplir tous les champs obligatoires.");
    return;
  }

  if (contractType === "CDD" && !contractEndInput.value) {
    alert("Veuillez sélectionner une date de fin pour le CDD.");
    return;
  }

  if (contractType === "CDD" && contractEndInput.value < contractStart) {
    alert("La date de fin ne peut pas être avant la date de début.");
    return;
  }

  if (id) {
    const employee = employees.find(item => item.id === Number(id));

    employee.name = name;
    employee.contractType = contractType;
    employee.contractStart = contractStart;
    employee.contractEnd = contractEnd;
    employee.role = role;
  } else {
    employees.push({
      id: Date.now(),
      name,
      contractType,
      contractStart,
      contractEnd,
      role
    });
  }

  saveEmployees();
  renderEmployees();
  resetEmployeeForm();
}

function renderEmployees() {
  const employeesTable = document.getElementById("employeesTable");

  if (!employeesTable) return;

  if (employees.length === 0) {
    employeesTable.innerHTML = `
      <tr>
        <td colspan="6" class="text-muted">
          Aucun employé enregistré pour le moment.
        </td>
      </tr>
    `;
    return;
  }

  let html = "";

  employees.forEach(employee => {
    html += `
      <tr>
        <td class="employee-name">${employee.name}</td>
        <td>${employee.contractType}</td>
        <td>${employee.contractStart}</td>
        <td>${employee.contractEnd}</td>
        <td>${employee.role}</td>
        <td>
          <button class="btn btn-sm btn-subway" onclick="editEmployee(${employee.id})">
            Modifier
          </button>
          <button class="btn btn-sm btn-danger" onclick="deleteEmployee(${employee.id})">
            Supprimer
          </button>
        </td>
      </tr>
    `;
  });

  employeesTable.innerHTML = html;
}

function editEmployee(id) {
  const employee = employees.find(item => item.id === id);

  document.getElementById("employeeId").value = employee.id;
  document.getElementById("employeeName").value = employee.name;
  document.getElementById("contractType").value = employee.contractType;
  document.getElementById("contractStart").value = employee.contractStart;
  document.getElementById("employeeRole").value = employee.role;

  handleContractTypeChange();

  if (employee.contractType === "CDD") {
    document.getElementById("contractEnd").value = employee.contractEnd;
  }

  document.getElementById("employeeSubmitBtn").textContent = "Modifier l’employé";
}

function deleteEmployee(id) {
  if (!confirm("Voulez-vous supprimer cet employé ? Ses créneaux seront également supprimés.")) {
    return;
  }

  employees = employees.filter(employee => employee.id !== id);
  planningData = planningData.filter(shift => shift.employeeId !== id);

  saveEmployees();
  savePlanning();
  renderEmployees();
}

function resetEmployeeForm() {
  const employeeForm = document.getElementById("employeeForm");

  employeeForm.reset();
  document.getElementById("employeeId").value = "";
  document.getElementById("employeeSubmitBtn").textContent = "Ajouter l’employé";
  document.getElementById("contractEnd").classList.remove("d-none");
  document.getElementById("contractEndCdi").classList.add("d-none");
}

/* =========================
   CALCUL HEURES
========================= */

function calculateWorkedHours(start, end) {
  const [startHour, startMinute] = start.split(":").map(Number);
  const [endHour, endMinute] = end.split(":").map(Number);

  const startTotalMinutes = startHour * 60 + startMinute;
  const endTotalMinutes = endHour * 60 + endMinute;

  let workedMinutes = endTotalMinutes - startTotalMinutes;

  if (workedMinutes >= 360) {
    workedMinutes -= 30;
  }

  return workedMinutes / 60;
}

function formatHours(hours) {
  const h = Math.floor(hours);
  const minutes = Math.round((hours - h) * 60);

  if (minutes === 0) {
    return `${h}h`;
  }

  return `${h}h${String(minutes).padStart(2, "0")}`;
}

/* =========================
   PRINT / EXPORT
========================= */

function printCurrentDashboardTable() {
  document.body.classList.add("print-dashboard");
  window.print();

  setTimeout(() => {
    document.body.classList.remove("print-dashboard");
  }, 500);
}

function exportCurrentDashboardCSV() {
  const table = document.getElementById("dashboardPlanningTable");

  if (!table) {
    alert("Aucun tableau à exporter.");
    return;
  }

  let csv = [];

  const rows = table.querySelectorAll("tr");

  rows.forEach(row => {
    const cols = row.querySelectorAll("th, td");

    const rowData = Array.from(cols).map(col => {
      return `"${col.innerText.replace(/"/g, '""').replace(/\n/g, " ")}"`;
    });

    csv.push(rowData.join(";"));
  });

  const blob = new Blob([csv.join("\n")], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "planning-affiche-eg-group.csv";
  link.click();

  URL.revokeObjectURL(url);
}

function exportPlanningJSON() {
  const data = {
    employees,
    planningData,
    exportedAt: new Date().toISOString()
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "planning-eg-group.json";
  link.click();

  URL.revokeObjectURL(url);
}

function clearAllData() {
  if (!confirm("Voulez-vous vraiment supprimer toutes les données ?")) {
    return;
  }

  localStorage.removeItem("egEmployees");
  localStorage.removeItem("egPlanningData");

  alert("Toutes les données ont été supprimées.");
  window.location.href = "index.html";
}
