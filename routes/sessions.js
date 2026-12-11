const express = require('express')
const db = require('../db')
const router = express.Router()

const selectAll = db.prepare('SELECT id, pc_id, title, rating, created_at FROM sessions ORDER BY id')
const selectById = db.prepare('SELECT id, pc_id, title, rating, created_at FROM sessions WHERE id = ?')
const selectParent = db.prepare('SELECT id FROM pcs WHERE id = ?')
const insert = db.prepare('INSERT INTO sessions (pc_id, title, rating) VALUES (?, ?, ?)')
const update = db.prepare('UPDATE sessions SET title = ?, rating = ? WHERE id = ?')
const del = db.prepare('DELETE FROM sessions WHERE id = ?')

function validateTitle(raw) {
    if (typeof raw !== 'string') {
        return { error: 'Поле title обязательно и должно быть строкой' }
    }
    const title = raw.trim()
    if (title.length === 0) {
        return { error: 'Поле title не может быть пустым' }
    }
    if (title.length > 200) {
        return { error: 'Поле title не должно быть длиннее 200 символов' }
    }
    return { title }
}

function validateId(raw) {
    const id = Number(raw)
    if (!Number.isInteger(id) || id <= 0) {
        return { error: 'Параметр id должен быть положительным целым числом' }
    }
    return { id }
}

function validateRating(raw) {
    if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 1 || raw > 5) {
        return { error: 'Поле rating должно быть целым числом от 1 до 5' }
    }
    return { rating: raw }
}

router.get('/', (req, res) => {
    res.json(selectAll.all())
})

router.post('/', (req, res) => {
    const pcId = Number(req.body?.pc_id)
    if (!Number.isInteger(pcId) || pcId <= 0) {
        return res.status(400).json({ error: 'Параметр pc_id должен быть положительным целым числом' })
    }
    if (!selectParent.get(pcId)) {
        return res.status(404).json({ error: `Родитель с id=${pcId} не найден` })
    }
    const titleResult = validateTitle(req.body?.title)
    if (titleResult.error) {
        return res.status(400).json({ error: titleResult.error })
    }
    const ratingResult = validateRating(req.body?.rating)
    if (ratingResult.error) {
        return res.status(400).json({ error: ratingResult.error })
    }
    const { lastInsertRowid } = insert.run(pcId, titleResult.title, ratingResult.rating)
    res.status(201).json(selectById.get(lastInsertRowid))
})

router.get('/:id', (req, res) => {
    const result = validateId(req.params.id)
    if (result.error) {
        return res.status(400).json({ error: result.error })
    }
    const row = selectById.get(result.id)
    if (!row) {
        return res.status(404).json({ error: `Сессия с id=${result.id} не найдена` })
    }
    res.json(row)
})

router.patch('/:id', (req, res) => {
    const idResult = validateId(req.params.id)
    if (idResult.error) {
        return res.status(400).json({ error: idResult.error })
    }
    const row = selectById.get(idResult.id)
    if (!row) {
        return res.status(404).json({ error: `Сессия с id=${idResult.id} не найдена` })
    }

    const body = req.body ?? {}
    const hasTitle = 'title' in body
    const hasRating = 'rating' in body

    if (!hasTitle && !hasRating) {
        return res.status(400).json({ error: 'Передайте хотя бы одно поле: title или rating' })
    }

    let title = row.title
    if (hasTitle) {
        const titleResult = validateTitle(body.title)
        if (titleResult.error) {
            return res.status(400).json({ error: titleResult.error })
        }
        title = titleResult.title
    }

    let rating = row.rating
    if (hasRating) {
        const ratingResult = validateRating(body.rating)
        if (ratingResult.error) {
            return res.status(400).json({ error: ratingResult.error })
        }
        rating = ratingResult.rating
    }

    update.run(title, rating, idResult.id)
    res.json(selectById.get(idResult.id))
})

router.delete('/:id', (req, res) => {
    const result = validateId(req.params.id)
    if (result.error) {
        return res.status(400).json({ error: result.error })
    }
    const row = selectById.get(result.id)
    if (!row) {
        return res.status(404).json({ error: `Сессия с id=${result.id} не найдена` })
    }
    del.run(result.id)
    res.sendStatus(204)
})

module.exports = router
