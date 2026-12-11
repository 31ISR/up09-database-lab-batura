const express = require('express')
const db = require('../db')
const router = express.Router()

const selectAll = db.prepare('SELECT id, title, created_at FROM clubs ORDER BY id')
const selectById = db.prepare('SELECT id, title, created_at FROM clubs WHERE id = ?')
const insert = db.prepare('INSERT INTO clubs (title) VALUES (?)')
const update = db.prepare('UPDATE clubs SET title = ? WHERE id = ?')
const del = db.prepare('DELETE FROM clubs WHERE id = ?')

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

router.get('/', (req, res) => {
    res.json(selectAll.all())
})

router.post('/', (req, res) => {
    const result = validateTitle(req.body?.title)
    if (result.error) {
        return res.status(400).json({ error: result.error })
    }
    const { lastInsertRowid } = insert.run(result.title)
    res.status(201).json(selectById.get(lastInsertRowid))
})

router.get('/:id', (req, res) => {
    const result = validateId(req.params.id)
    if (result.error) {
        return res.status(400).json({ error: result.error })
    }
    const row = selectById.get(result.id)
    if (!row) {
        return res.status(404).json({ error: `Клуб с id=${result.id} не найден` })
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
        return res.status(404).json({ error: `Клуб с id=${idResult.id} не найден` })
    }
    if (!('title' in (req.body ?? {}))) {
        return res.status(400).json({ error: 'Поле title обязательно' })
    }
    const titleResult = validateTitle(req.body.title)
    if (titleResult.error) {
        return res.status(400).json({ error: titleResult.error })
    }
    update.run(titleResult.title, idResult.id)
    res.json(selectById.get(idResult.id))
})

router.delete('/:id', (req, res) => {
    const result = validateId(req.params.id)
    if (result.error) {
        return res.status(400).json({ error: result.error })
    }
    const row = selectById.get(result.id)
    if (!row) {
        return res.status(404).json({ error: `Клуб с id=${result.id} не найден` })
    }
    del.run(result.id)
    res.sendStatus(204)
})

module.exports = router
