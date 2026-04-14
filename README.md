# Expert System for Preliminary Car Service Diagnosis

## Overview

This is a rule-based expert system that performs preliminary diagnosis of common car problems in an auto service context. The system collects standardized symptoms from the user through a web-based questionnaire, transforms selected answers into facts, and applies **forward chaining** inference to determine probable issues and provide recommendations.

This project was developed as part of the university course **Expert Systems**.

> **Important:** This system provides preliminary, rule-based assessments only. It does not replace professional automotive diagnosis.

## Contribuțiile Echipei

Proiectul a fost realizat de o echipă de 3 persoane. Fiecare membru s-a ocupat de un „strat" diferit al aplicației. Toate cele 3 straturi comunică prin fișierul `knowledge_base.json`, care funcționează ca un contract comun.

### Persoana 1 — Inginerul de Cunoștințe (`knowledge_base.json`)

Această persoană a scris tot ce „știe" sistemul despre mașini. Practic, fără munca ei, aplicația ar fi o cutie goală.

- **A formulat cele 14 întrebări** pe care sistemul le pune utilizatorului. Pentru fiecare întrebare, a decis:
  - Cum să fie formulată (ex: *„How does the engine respond when you attempt to start the vehicle?"*)
  - Ce variante de răspuns să existe (ex: *„Engine cranks very slowly"*, *„No response at all"*, etc.)
  - Ce tip de control HTML să se folosească: `"type": "radio"` dacă poți alege un singur răspuns, `"type": "checkbox"` dacă poți alege mai multe, `"type": "select"` dacă e un dropdown
  - Dacă întrebarea e obligatorie sau nu (`"required": true` sau `false`)
- **A creat cele 15 reguli de inferență** — adică logica de tip „DACĂ … ATUNCI …". De exemplu:
  - Regula `R01`: DACĂ utilizatorul spune că motorul pornește greu (`engine_slow_crank`) **ȘI** farurile sunt slabe (`headlights_dim`) → ATUNCI se deduce că sistemul electric e slab (`electrical_system_weak`). Aceasta e o regulă **intermediară** — nu dă diagnostic final, ci doar o concluzie parțială
  - Regula `R05`: DACĂ sistemul electric e slab (`electrical_system_weak`) **ȘI** bateria are peste 3 ani (`battery_over_3_years`) → ATUNCI diagnosticul final e: *„Probable Battery End of Life"*. Aceasta e o regulă de **diagnostic**
- **A proiectat înlănțuirea pe 2 niveluri**: regulile intermediare (R01–R04) produc fapte noi care alimentează regulile de diagnostic (R05–R15). Fără acest mecanism, sistemul ar fi un simplu tabel de lookup, nu un motor de inferență real
- **A scris explicațiile și recomandările** pentru fiecare regulă. De exemplu, pentru R05 explicația spune *„The weak electrical system combined with a battery older than 3 years strongly suggests the battery has reached the end of its useful service life"*, iar recomandarea zice *„Have the battery load-tested at a service center"*
- **Fișierul pe care l-a livrat** e `knowledge_base.json` — un JSON cu 2 secțiuni: `"questions"` (lista de întrebări) și `"rules"` (lista de reguli)

### Persoana 2 — Dezvoltator Backend (`inference_engine.py`, `app.py`)

Această persoană a construit „creierul" aplicației (algoritmul) și serverul web. Ea face legătura între cunoștințele din JSON și interfața vizuală.

- **A implementat algoritmul de forward chaining** în fișierul `inference_engine.py`:
  - Funcția principală se numește `forward_chaining(initial_facts, rules)` — primește lista de fapte inițiale (simptomele selectate de utilizator) și lista de reguli din baza de cunoștințe
  - Algoritmul funcționează în buclă: parcurge toate regulile, verifică pentru fiecare dacă toate premisele sunt prezente în setul curent de fapte, și dacă da, „trage" regula — adică adaugă concluzia ei ca fapt nou. Apoi repetă, până când nu mai apare niciun fapt nou (punct fix)
  - Verificarea premiselor se face cu funcția helper `_check_premises(premises, facts)` care pur și simplu verifică dacă **fiecare** element din lista `premises` există în setul `facts` (linia: `return all(premise in facts for premise in premises)`)
  - Exemplu concret ce se întâmplă la rulare: utilizatorul selectează `engine_slow_crank` + `headlights_dim` + `battery_over_3_years` → în iterația 1, regula R01 se activează și adaugă `electrical_system_weak` → în iterația 2, regula R05 se activează (pentru că acum `electrical_system_weak` există) și produce diagnosticul final. Rezultat: 2 iterații, 2 reguli activate, 1 diagnostic
  - Funcția returnează un dicționar cu: `initial_facts`, `final_facts`, `triggered_rules`, `diagnoses`, `inferred_facts`, `explanations`, `recommendations`, `iterations`
- **A construit aplicația web Flask** în fișierul `app.py`:
  - Ruta `GET /` (funcția `index()`) — încarcă baza de cunoștințe din JSON cu `load_knowledge_base()`, apoi trimite lista de întrebări către template-ul HTML: `render_template("index.html", questions=kb["questions"])`. Practic, HTML-ul nu are întrebări hardcodate — le primește dinamic
  - Ruta `POST /diagnose` (funcția `diagnose()`) — primește răspunsurile din formular, le transformă în fapte. De exemplu, dacă utilizatorul a selectat radio button-ul *„Engine cranks very slowly"*, codul ia valoarea `engine_slow_crank` din `request.form.get("engine_start")`. Pentru checkbox-uri (unde poți selecta mai multe), folosește `request.form.getlist()`. Apoi apelează `forward_chaining(initial_facts, kb["rules"])` și trimite rezultatul la pagina de rezultate
  - A creat funcția `build_fact_label_map(kb)` care construiește un dicționar de traducere din coduri tehnice în text lizibil (ex: `"engine_slow_crank"` → `"Engine cranks very slowly"`), ca pagina de rezultate să poată afișa text uman, nu coduri

### Persoana 3 — Dezvoltator Frontend (`templates/index.html`, `templates/result.html`, `static/style.css`, `static/app.js`)

Această persoană a construit tot ce vede și atinge utilizatorul — interfața grafică, stilizarea și comportamentul interactiv.

- **Pagina de chestionar** (`index.html`):
  - E un template Jinja2 care generează dinamic toate întrebările. Codul `{% for question in questions %}` parcurge lista de întrebări primită de la server și creează un card HTML pentru fiecare
  - În funcție de `question.type`, generează radio buttons (`{% if question.type == 'radio' %}`), checkboxes (`{% elif question.type == 'checkbox' %}`), sau un dropdown select (`{% elif question.type == 'select' %}`)
  - Fiecare card are un număr de ordine (cercul cu `{{ loop.index }}`), textul întrebării, un marker de `*` dacă e obligatorie, și un hint „You may select more than one option" pentru checkbox-uri
  - Include o bară de progres (`#progress-bar`) care arată câte întrebări au fost completate
  - Are butoane de „Run Diagnosis" (submit) și „Reset Answers" (reset)
- **Pagina de rezultate** (`result.html`):
  - Afișează diagnosticele într-un limbaj uman, nu tehnic. De exemplu, în loc de cod, utilizatorul vede: *„Probable Battery End of Life"* cu explicația de sub
  - Fiecare diagnostic are două sub-secțiuni: „Why we think this" (explicația regulii) și „What you should do" (recomandarea)
  - Are o secțiune „What You Reported" care arată simptomele raportate, ca utilizatorul să verifice ce a introdus
  - Are o secțiune pliabilă „How the System Reasoned" unde se pot vedea toate regulile care s-au activat, cu premisele și concluziile lor — utilă la prezentare/evaluare
  - Dacă nu se găsește niciun diagnostic, afișează un mesaj de fallback care recomandă inspecție profesională
- **Stilizarea** (`style.css`):
  - Folosește variabile CSS (`:root { --primary: ...; }`) ca să fie ușor de modificat culorile
  - Radio buttons și checkboxes native sunt ascunse (`opacity: 0`) și înlocuite cu elemente vizuale custom (`.option-radio`, `.option-check`) — arată mai bine decât cele default ale browserului
  - Cardurile de întrebare au un efect vizual: când sunt completate, numărul devine verde (clasa `.answered`)
  - Cardurile de diagnostic au header colorat, border lateral, și layout structurat
  - Layout-ul e responsive — se adaptează la ecrane mici
- **Logica JavaScript** (`app.js`):
  - **Bara de progres**: funcția `updateProgress()` numără câte întrebări au cel puțin o opțiune selectată și actualizează lățimea barei și textul „X of 14 answered"
  - **Exclusivitate mutuală la checkbox-uri**: dacă utilizatorul bifează „None of the above", se debifează automat toate celelalte opțiuni — și invers. Codul identifică checkbox-ul „None" prin atributul `data-is-none="true"` pus în HTML
  - **Validare formular**: la submit, verifică dacă toate întrebările obligatorii au răspuns. Dacă nu, adaugă clasa `.validation-error` pe card și face scroll automat la prima eroare
  - **Buton Reset**: la apăsare, șterge toate clasele `.answered` și `.validation-error` de pe carduri și resetează bara de progres la 0

## Technologies Used

| Component         | Technology          |
|--------------------|---------------------|
| Backend            | Python 3, Flask     |
| Frontend           | HTML, CSS, Vanilla JavaScript |
| Knowledge Base     | JSON                |
| Inference Method   | Forward Chaining    |

## Project Structure

```
project/
├── app.py                  # Flask web application (routes, form handling)
├── inference_engine.py     # Forward chaining inference engine
├── knowledge_base.json     # Knowledge base (questions, rules, explanations)
├── requirements.txt        # Python dependencies
├── README.md               # Project documentation
├── templates/
│   ├── index.html          # Dynamic questionnaire page
│   └── result.html         # Diagnosis results page
└── static/
    ├── style.css           # Stylesheet
    └── app.js              # Client-side validation and interaction logic
```

## Setup Instructions

### Prerequisites

- Python 3.8 or later
- pip (Python package manager)

### Installation

1. **Clone or extract** the project to a local directory.

2. **Create a virtual environment** (recommended):
   ```bash
   python -m venv venv
   ```

3. **Activate the virtual environment:**
   - Windows: `venv\Scripts\activate`
   - Linux/macOS: `source venv/bin/activate`

4. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

5. **Run the application:**
   ```bash
   python app.py
   ```

6. **Open** `http://127.0.0.1:5000` in your web browser.

## How the System Works

### 1. Knowledge Base

The knowledge base (`knowledge_base.json`) contains:
- **14 standardized questions** with predefined answer options
- **15 inference rules** (4 intermediate + 11 diagnosis rules)
- Each rule includes premises, conclusion, explanation, and recommendation

Questions are loaded dynamically — the HTML does not contain hardcoded questions.

### 2. User Interaction

The user completes a structured questionnaire rendered dynamically from the knowledge base. Input controls (radio buttons, checkboxes, dropdowns) match the question type to prevent invalid input. Mutually exclusive answers use radio buttons; multiple-selection questions use checkboxes with mutual exclusivity logic for "None" options.

### 3. Forward Chaining Inference

After submission, the system:

1. **Collects** all selected answers and transforms them into initial facts.
2. **Iterates** through all rules in the knowledge base.
3. **Checks** if all premises of each rule are present in the current fact set.
4. **Fires** rules whose premises are fully satisfied, adding their conclusions as new facts.
5. **Repeats** until no new facts can be inferred (fixed-point reached).

This process demonstrates genuine forward chaining with two observable levels of inference:
- **Intermediate rules** derive intermediate facts (e.g., "Weak Electrical System Detected") from user-reported symptoms.
- **Diagnosis rules** combine intermediate facts with additional evidence to conclude probable issues (e.g., "Probable Battery End of Life").

### 4. Result Display

The results page shows:
- All selected symptoms (initial facts)
- Every rule that was triggered, with IF/THEN logic displayed
- Intermediate inferences and final diagnoses
- Explanations of why each rule fired
- Actionable recommendations
- Disclaimer about the preliminary nature of the diagnosis

If no diagnosis rules fire, a fallback message recommends manual professional inspection.

## Explanation of Forward Chaining

Forward chaining is a **data-driven** inference strategy. Starting from known facts (user-reported symptoms), the engine repeatedly scans the rule base, looking for rules whose conditions (premises) are entirely satisfied. When such a rule is found, its conclusion is added to the fact set. This may enable previously unsatisfied rules to fire in subsequent iterations.

The process continues until a **fixed point** is reached — i.e., no new facts can be derived. All matching rules fire; the system does not stop at the first match.

This approach contrasts with **backward chaining**, which starts from a hypothesis and searches backward for supporting evidence.

## Dynamic UI from Knowledge Base

The questionnaire is **not hardcoded** in HTML. The Flask backend loads all question definitions from `knowledge_base.json` and passes them to the Jinja2 template, which dynamically renders:
- Radio button groups for mutually exclusive answers
- Checkbox groups for multiple-selection questions
- Select dropdowns where appropriate

This means the questionnaire can be extended or modified by editing the JSON file alone — no HTML changes are needed.

## Limitations

- The knowledge base covers a limited number of common car issues. Real automotive diagnosis involves significantly more variables.
- The system uses binary symptom matching. It does not support probabilistic reasoning, certainty factors, or fuzzy logic.
- It cannot ask follow-up questions based on previous answers (the questionnaire is fixed).
- It assumes the user can accurately observe and report symptoms.
- It is not a substitute for professional diagnostic equipment (e.g., OBD-II scanners).

## Screenshots

*(Insert screenshots of the questionnaire page and results page here.)*
