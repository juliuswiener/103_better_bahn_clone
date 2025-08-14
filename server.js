import express from 'express'
import cors from 'cors'
import pino from 'pino'
import { createClient } from 'db-vendo-client'
import { profile as dbProfile } from 'db-vendo-client/p/db/index.js'

const app = express()
const port = 3000
const logger = pino({
    transport: {
      target: 'pino-pretty'
    },
})

// Middleware
app.use(cors()) // Allow cross-origin requests from the frontend
app.use(express.static('public')) // Serve static files from the 'public' directory

// Create the DB client
const client = createClient(dbProfile, 'my-awesome-bahn-app')

/**
 * For a given journey, finds the cheapest way to book it by comparing the direct
 * price with the combined price of two tickets split at each intermediate stop.
 */
const findCheapestOption = async (journey, startId, endId) => {
    const directPrice = journey.price ? journey.price.amount : Infinity
    let bestSplitPrice = Infinity
    let bestSplitStation = null

    const intermediateStops = journey.legs
        .slice(0, -1)
        .map(leg => leg.destination)
        .filter((stop, index, self) =>
            stop.id !== startId &&
            stop.id !== endId &&
            (index === 0 || stop.id !== self[index - 1].id)
        )

    for (const stop of intermediateStops) {
        try {
            const part1Result = await client.journeys(startId, stop.id, { departure: new Date(journey.legs[0].departure) })
            const part1Price = part1Result.journeys[0]?.price?.amount
            if (!part1Price) continue

            const legAfterStop = journey.legs.find(leg => leg.origin.id === stop.id)
            if (!legAfterStop) continue
            const departureFromStop = legAfterStop.departure

            const part2Result = await client.journeys(stop.id, endId, { departure: new Date(departureFromStop) })
            const part2Price = part2Result.journeys[0]?.price?.amount
            if (!part2Price) continue

            const splitPrice = part1Price + part2Price
            if (splitPrice < bestSplitPrice) {
                bestSplitPrice = splitPrice
                bestSplitStation = stop.name
            }
        } catch (e) {
            // Ignore errors for single split calculations
            logger.warn(`Error calculating split via ${stop.name}: ${e.message}`)
        }
    }

    return { directPrice, bestSplitPrice, bestSplitStation }
}

// API Endpoint: /search
app.get('/search', async (req, res) => {
    const { start, end } = req.query
    const requestId = Math.random().toString(36).substring(2, 8)
    const requestLogger = logger.child({ requestId, start, end })

    requestLogger.info('Received search request')

    if (!start || !end) {
        requestLogger.warn('Search request missing start or end station')
        return res.status(400).json({ error: 'Start and end stations are required.' })
    }

    try {
        // 1. Find station IDs
        requestLogger.info('Finding station IDs')
        const startStations = await client.locations(start)
        const endStations = await client.locations(end)
        if (!startStations?.length) {
            requestLogger.warn('Start station not found')
            return res.status(404).json({ error: `Could not find station: ${start}` })
        }
        if (!endStations?.length) {
            requestLogger.warn('End station not found')
            return res.status(404).json({ error: `Could not find station: ${end}` })
        }
        
        const startId = startStations[0].id
        const endId = endStations[0].id
        requestLogger.info({ startId, endId }, 'Found station IDs')

        // 2. Find journeys
        requestLogger.info('Finding journeys')
        const journeyResult = await client.journeys(startId, endId, { results: 5 })
        if (!journeyResult?.journeys?.length) {
            requestLogger.info('No journeys found')
            return res.json([]) // Return empty array if no journeys found
        }
        requestLogger.info(`Found ${journeyResult.journeys.length} journeys`)

        // 3. Find the cheapest option for each journey
        requestLogger.info('Calculating cheapest options')
        const results = []
        for (const journey of journeyResult.journeys) {
            const { directPrice, bestSplitPrice, bestSplitStation } = await findCheapestOption(journey, startId, endId)
            results.push({
                departure: journey.legs[0].departure,
                arrival: journey.legs[journey.legs.length - 1].arrival,
                directPrice,
                bestSplitPrice,
                bestSplitStation,
            })
        }
        
        requestLogger.info('Search successful')
        res.json(results)

    } catch (error) {
        requestLogger.error(error, 'An error occurred during search')
        res.status(500).json({ error: 'An internal server error occurred.' })
    }
})

app.listen(port, () => {
    logger.info(`Server listening at http://localhost:${port}`)
})
