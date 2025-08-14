# Better Bahn Clone

This tool finds the cheapest train ticket for a given journey in Germany, checking if splitting the journey into two tickets is cheaper than a direct booking.

## How it Works

The script takes a start and end station and finds the next 5 available train connections. For each connection, it calculates the direct price and also checks the price of booking two separate tickets via each major intermediate stop. It then presents the cheapest option found for each of the 5 connections.

## Prerequisites

- Node.js (>= 16.x)
- npm

## Installation

1.  Clone the repository or download the files.
2.  Open a terminal in the project directory.
3.  Install the dependencies:
    ```bash
    npm install
    ```

## Usage

Run the script from your terminal using the `--start` and `--end` options.

### Example

```bash
node index.js --start "Freiburg(Breisgau) Hbf" --end "Hamburg Hbf"
```

You can also use aliases:

```bash
node index.js -s "Berlin Hbf" -e "München Hbf"
```

The output will show the 5 next connections and the cheapest way to book each one.
