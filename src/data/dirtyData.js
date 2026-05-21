const firstNames = ["Aarav","Priya","Ravi","Sneha","Vikram","Anjali","Rohit","Meera","Kiran","Deepa","Arjun","Kavya","Suresh","Nisha","Arun"];
const lastNames = ["Sharma","Patel","Kumar","Reddy","Singh","Nair","Mehta","Joshi","Gupta","Rao"];
const cities = ["Mumbai","Delhi","Bangalore","Hyderabad","Chennai","Pune","  mumbai ","DELHI","bangalore","hyderabad ","NULL",""];
const departments = ["Sales","Marketing","Engineering","HR","Finance","sales","MARKETING","engineering","","null","N/A"];
const genders = ["Male","Female","Other","M","F","male","FEMALE","","Unknown"];

function rnd(min, max) { return Math.random() * (max - min) + min; }
function rndInt(min, max) { return Math.floor(rnd(min, max + 1)); }
function pick(arr) { return arr[rndInt(0, arr.length - 1)]; }
function maybe(val, prob = 0.12) { return Math.random() < prob ? null : val; }

let idCounter = 1;

function makeRow(forceIssue = null) {
  const name = `${pick(firstNames)} ${pick(lastNames)}`;
  const age = rndInt(18, 65);
  const salary = Math.round(rnd(15000, 150000));
  const score = parseFloat(rnd(1, 100).toFixed(1));
  const joiningDate = `${rndInt(2015, 2024)}-${String(rndInt(1,12)).padStart(2,'0')}-${String(rndInt(1,28)).padStart(2,'0')}`;

  const row = {
    id: idCounter++,
    name: maybe(name, 0.05),
    age: maybe(age, 0.08),
    gender: maybe(pick(genders), 0.07),
    city: maybe(pick(cities), 0.06),
    department: maybe(pick(departments), 0.09),
    salary: maybe(salary, 0.1),
    performanceScore: maybe(score, 0.08),
    joiningDate: maybe(joiningDate, 0.06),
  };

  // Force specific issues
  if (forceIssue === "outlier_salary") row.salary = rndInt(500000, 2000000);
  if (forceIssue === "outlier_age") row.age = rndInt(130, 200);
  if (forceIssue === "negative_salary") row.salary = -rndInt(1000, 5000);
  if (forceIssue === "outlier_score") row.performanceScore = rndInt(200, 999);

  return row;
}

export function generateDirtyData(n = 200) {
  idCounter = 1;
  const rows = Array.from({ length: n }, () => makeRow());

  // Add intentional duplicates (10 rows)
  for (let i = 0; i < 10; i++) {
    const src = rows[rndInt(0, 30)];
    rows.push({ ...src, id: idCounter++ });
  }

  // Add outliers
  rows.push(makeRow("outlier_salary"));
  rows.push(makeRow("outlier_salary"));
  rows.push(makeRow("outlier_age"));
  rows.push(makeRow("negative_salary"));
  rows.push(makeRow("outlier_score"));

  // Shuffle
  return rows.sort(() => Math.random() - 0.5);
}
