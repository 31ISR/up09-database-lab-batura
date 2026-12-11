const express = require("express")
const app = express()

app.use(express.json())

app.use((req, res, next) => {
    const startedAt = new Date()

    res.on("finish", () => {
        console.log(
            `${startedAt.toISOString()} - ${req.method} ${req.originalUrl}`,
        )
    })

    next()
})

const clubsRouter = require("./routes/clubs")
const pcsRouter = require("./routes/pcs")
const sessionsRouter = require("./routes/sessions")

app.use("/api/clubs", clubsRouter)
app.use("/api/pcs", pcsRouter)
app.use("/api/sessions", sessionsRouter)

app.get("/api", (req, res) => {
    res.json({ message: "Service is healthy" })
})

app.use((req, res) => {
    res.status(404).json({ error: `Маршрут ${req.originalUrl} не найден` })
})

app.use((err, req, res, next) => {
    console.error(err)
    res.status(500).json({ error: "Внутренняя ошибка сервера" })
})

module.exports = app
