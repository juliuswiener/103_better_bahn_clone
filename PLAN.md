# Implementation Plan: Better Bahn Clone (Node.js Version)

This document outlines the incremental development plan for the train ticket price optimization tool using the `db-vendo-client` Node.js library. Each step represents a runnable and testable increment of the software.

### Prerequisites

- Node.js (>= 16.x)
- The `npm` package manager

---

### Step 1: Node.js Setup and Direct Connection Retrieval

**Goal:** Create a script that can fetch and display the next 5 direct connections between two hardcoded stations using `db-vendo-client`. This verifies the new library works as expected.

**Tasks:**
1.  Initialize a new Node.js project: `npm init -y`.
2.  Install the required library: `npm install db-vendo-client`.
3.  Create a main script file: `index.js`.
4.  In `index.js`, import `db-vendo-client`.
5.  Hardcode a start (e.g., "Freiburg(Breisgau) Hbf") and destination (e.g., "Hamburg Hbf").
6.  Use the library to find the next 5 connections. The library may require station IDs (EVA numbers), so the first step might involve using a station search function from the library.
7.  Iterate through the results and log the key details (departure, arrival, duration, price) to the console.

**Test/Verification:**
- Run `node index.js`.
- **Expected Output:** The script prints a formatted list of the next 5 train connections from Freiburg to Hamburg, including their prices.

---

### Step 2: User Input via Command-Line Arguments

**Goal:** Make the script interactive by allowing the user to specify the start and destination stations via command-line arguments.

**Tasks:**
1.  Modify `index.js` to parse command-line arguments (e.g., using `process.argv` or a library like `yargs`).
2.  Set up arguments for `--start` and `--end`. An optional `--time` can be added later.
3.  Use the library's station search feature to find the correct station IDs for the user-provided names.
4.  Replace the hardcoded station IDs with the ones found from the user's input.
5.  Add error handling for missing arguments or if stations cannot be found.

**Test/Verification:**
- Run `node index.js --start "Berlin Hbf" --end "München Hbf"`.
- **Expected Output:** The script prints the next 5 connections for the specified route.
- Run `node index.js`.
- **Expected Output:** A help message indicating the required arguments.

---

### Step 3: Identify Intermediate Stops for a Single Journey

**Goal:** For the *first* connection found, identify all possible intermediate stops. This is the foundational step for the split-ticket logic.

**Tasks:**
1.  Modify `index.js` to focus only on the first result from the connections search.
2.  Inspect the journey object to access its segments/legs (e.g., `journey.legs`).
3.  Iterate through the legs of the journey.
4.  For each leg, log the name of the stop and its station ID.
5.  Exclude the origin and final destination from the list of potential split points.

**Test/Verification:**
- Run the script with a long-distance route like `node index.js --start "Freiburg(Breisgau) Hbf" --end "Hamburg Hbf"`.
- **Expected Output:** The script first prints the details of the first available connection, followed by a list of all intermediate station names and their IDs for that specific journey.

---

### Step 4: Calculate and Compare Prices for a Single Journey

**Goal:** For the first connection, calculate the direct price vs. the cheapest "split-ticket" price by querying the prices for each potential split.

**Tasks:**
1.  Store the direct price for the first connection (A -> B).
2.  Create a loop that iterates through each identified intermediate stop (C).
3.  Inside the loop, for each stop C:
    a. Make a *new* API call to find the price of the first leg (A -> C). You will need the station IDs and the specific departure/arrival times for that segment.
    b. Make another API call for the second leg (C -> B).
    c. Sum the prices of the two legs. Handle cases where a price might not be available.
4.  Keep track of the minimum split-price found.
5.  After the loop, compare the direct price with the minimum split-price.
6.  Print a summary for this single journey: "Direct Price: X EUR. Cheapest Split Option: Y EUR via Station C."

**Test/Verification:**
- Run the script: `node index.js --start "Freiburg(Breisgau) Hbf" --end "Hamburg Hbf"`.
- **Expected Output:** A clear printout showing the direct price for the first connection and the best split-price found, including the station where the "split" occurs.

---

### Step 5: Integrate Logic for All 5 Connections

**Goal:** Apply the price comparison logic from Step 4 to all 5 connections returned by the initial search and present a final, clean report.

**Tasks:**
1.  Refactor the logic from Step 4 into a reusable `async` function, e.g., `findCheapestOption(journey)`. This function will take a journey object and return an object with the direct price, best split price, and split station.
2.  Get the initial 5 journeys.
3.  Loop through each of the 5 journeys (e.g., using `for...of` or `Promise.all`).
4.  For each journey, call `findCheapestOption()`.
5.  Print a well-formatted summary for each of the 5 journeys, showing its details and its cheapest price option.

**Test/Verification:**
- Run the script with any two stations.
- **Expected Output:** A list of 5 journeys. For each journey, the output clearly states the departure/arrival times and the cheapest price available, indicating if it's a direct booking or a split-ticket booking.

---

### Step 6: Refinement and Final Touches

**Goal:** Add robust error handling, code comments, and a README file to make the tool user-friendly and maintainable.

**Tasks:**
1.  Add `try...catch` blocks to gracefully handle API errors, network issues, invalid station names, or journeys with no connections.
2.  Create a `README.md` file explaining what the tool does, how to install dependencies (`npm install`), and how to run it with examples.
3.  Clean up the final output for maximum readability.

**Test/Verification:**
- Run the script with invalid station names (e.g., `node index.js --start "Fakeville"`).
- **Expected Output:** A user-friendly error message like "Could not find station 'Fakeville'. Please check the spelling."
- Review the `README.md` file for clarity and completeness.