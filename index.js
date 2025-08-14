import { createClient } from 'db-vendo-client'
import { profile as dbProfile } from 'db-vendo-client/p/db/index.js'
import yargs from 'yargs'
import { hideBin } from 'yargs/helpers'

// Create a client with the correct profile and a user agent.
// The profile defines the API endpoint and behavior, and is required.
const client = createClient(dbProfile, 'my-awesome-bahn-app')

/**
 * For a given journey, finds the cheapest way to book it by comparing the direct
 * price with the combined price of two tickets split at each intermediate stop.
 * @param {object} journey The journey object from the API.
 * @param {string} start The user-provided start station name.
 * @param {string} end The user-provided end station name.
 * @param {string} startId The station ID for the start.
 * @param {string} endId The station ID for the end.
 * @returns {object} An object containing prices and the best split station.
 */
const findCheapestOption = async (journey, start, end, startId, endId) => {
    const directPrice = journey.price ? journey.price.amount : Infinity
    let bestSplitPrice = Infinity
    let bestSplitStation = null

    // Identify unique intermediate stops, excluding the start and end stations.
    const intermediateStops = journey.legs
        .slice(0, -1)
        .map(leg => leg.destination)
        .filter((stop, index, self) =>
            stop.id !== startId &&
            stop.id !== endId &&
            (index === 0 || stop.id !== self[index - 1].id) // De-duplicate consecutive stops
        )

    // For each potential split point, get the price of the two new legs.
    for (const stop of intermediateStops) {
        // Leg 1: Original start to intermediate stop
        const part1Result = await client.journeys(startId, stop.id, { departure: new Date(journey.legs[0].departure) })
        const part1Price = part1Result.journeys[0]?.price?.amount

        if (!part1Price) continue // Skip if no price is found

        // Find the exact departure time from the intermediate stop in the original journey
        const legAfterStop = journey.legs.find(leg => leg.origin.id === stop.id)
        if (!legAfterStop) continue
        const departureFromStop = legAfterStop.departure

        // Leg 2: Intermediate stop to original end
        const part2Result = await client.journeys(stop.id, endId, { departure: new Date(departureFromStop) })
        const part2Price = part2Result.journeys[0]?.price?.amount

        if (!part2Price) continue // Skip if no price is found

        const splitPrice = part1Price + part2Price
        if (splitPrice < bestSplitPrice) {
            bestSplitPrice = splitPrice
            bestSplitStation = stop.name
        }
    }

    return { directPrice, bestSplitPrice, bestSplitStation }
}

const main = async (argv) => {
    const { start, end } = argv
    try {
        console.log(`Searching for stations: Start='${start}', End='${end}'`)
        const startStations = await client.locations(start)
        const endStations = await client.locations(end)

        if (!startStations || startStations.length === 0) {
            console.error(`Could not find start station: '${start}'`)
            return
        }
        if (!endStations || endStations.length === 0) {
            console.error(`Could not find end station: '${end}'`)
            return
        }

        const startId = startStations[0].id
        const endId = endStations[0].id

        console.log(`Found station IDs: Start (${startId}), End (${endId})`)
        console.log('Searching for journeys and comparing prices...')

        const journeyResult = await client.journeys(startId, endId, { results: 5 })

        if (!journeyResult || !journeyResult.journeys || journeyResult.journeys.length === 0) {
            console.log('No journeys found for the specified route.')
            return
        }

        // Process each of the 5 journeys found
        for (const [i, journey] of journeyResult.journeys.entries()) {
            console.log(`
--- Journey #${i + 1} ---`)
            const firstLeg = journey.legs[0]
            const lastLeg = journey.legs[journey.legs.length - 1]
            console.log(`  Departure: ${new Date(firstLeg.departure).toLocaleString('de-DE')}`)
            console.log(`  Arrival:   ${new Date(lastLeg.arrival).toLocaleString('de-DE')}`)

            const { directPrice, bestSplitPrice, bestSplitStation } = await findCheapestOption(journey, start, end, startId, endId)

            // Display the results to the user
            if (bestSplitPrice < directPrice) {
                console.log(`  Cheapest Option: Split Ticket`)
                console.log(`    Direct price:  ${directPrice} EUR`)
                console.log(`    Split price:   ${bestSplitPrice.toFixed(2)} EUR via ${bestSplitStation}`)
                console.log(`    You save:      ${(directPrice - bestSplitPrice).toFixed(2)} EUR`)
            } else {
                console.log(`  Cheapest Option: Direct Ticket`)
                console.log(`    Price: ${directPrice} EUR`)
            }
        }

    } catch (error) {
        console.error('An error occurred:', error)
    }
}

// Set up command-line argument parsing
const argv = yargs(hideBin(process.argv))
    .option('start', {
        alias: 's',
        type: 'string',
        description: 'Start station',
        demandOption: true,
    })
    .option('end', {
        alias: 'e',
        type: 'string',
        description: 'End station',
        demandOption: true,
    })
    .help()
    .argv

main(argv)
