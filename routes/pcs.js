const express = require('express')
const db = require('../db')
const router = express.Router()

const selectAll = db.prepare('SELECT id, club_id, title, done, created_at FROM pcs ORDER BY id')
const selectById = db.prepare('SELECT id, club_id, title, done, created_at FROM pcs WHERE id = ?')
const selectParent = db.prepare('SELECT id FROM clubs WHERE id = ?')
const insert = db.prepare('INSERT INTO pcs (club_id, title) VALUES (?, ?)')
const update = db.prepare('UPDATE pcs SET title = ?, done = ? WHERE id = ?')
const del = db.prepare('DELETE FROM pcs WHERE id = ?')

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

function mapRow(row) {
    return { ...row, done: Boolean(row.done) }
}

router.get('/', (req, res) => {
    res.json(selectAll.all().map(mapRow))
})

router.post('/', (req, res) => {
    const clubId = Number(req.body?.club_id)
    if (!Number.isInteger(clubId) || clubId <= 0) {
        return res.status(400).json({ error: 'Параметр club_id должен быть положительным целым числом' })
    }
    if (!selectParent.get(clubId)) {
        return res.status(404).json({ error: `Родитель с id=${clubId} не найден` })
    }
    const titleResult = validateTitle(req.body?.title)
    if (titleResult.error) {
        return res.status(400).json({ error: titleResult.error })
    }
    const { lastInsertRowid } = insert.run(clubId, titleResult.title)
    res.status(201).json(mapRow(selectById.get(lastInsertRowid)))
})

router.get('/:id', (req, res) => {
    const result = validateId(req.params.id)
    if (result.error) {
        return res.status(400).json({ error: result.error })
    }
    const row = selectById.get(result.id)
    if (!row) {
        return res.status(404).json({ error: `ПК с id=${result.id} не найден` })
    }
    res.json(mapRow(row))
})

router.patch('/:id', (req, res) => {
    const idResult = validateId(req.params.id)
    if (idResult.error) {
        return res.status(400).json({ error: idResult.error })
    }
    const row = selectById.get(idResult.id)
    if (!row) {
        return res.status(404).json({ error: `ПК с id=${idResult.id} не найден` })
    }

    const body = req.body ?? {}
    const hasTitle = 'title' in body
    const hasDone = 'done' in body

    if (!hasTitle && !hasDone) {
        return res.status(400).json({ error: 'Передайте хотя бы одно поле: title или done' })
    }

    if (hasDone && typeof body.done !== 'boolean') {
        return res.status(400).json({ error: 'Поле done должно быть boolean (true или false)' })
    }

    let title = row.title
    if (hasTitle) {
        const titleResult = validateTitle(body.title)
        if (titleResult.error) {
            return res.status(400).json({ error: titleResult.error })
        }
        title = titleResult.title
    }

    const done = hasDone ? (body.done ? 1 : 0) : row.done

    update.run(title, done, idResult.id)
    res.json(mapRow(selectById.get(idResult.id)))
})

router.delete('/:id', (req, res) => {
    const result = validateId(req.params.id)
    if (result.error) {
        return res.status(400).json({ error: result.error })
    }
    const row = selectById.get(result.id)
    if (!row) {
        return res.status(404).json({ error: `ПК с id=${result.id} не найден` })
    }
    del.run(result.id)
    res.sendStatus(204)
})

module.exports = router
