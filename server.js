require('dotenv').config();
const express = require('express');
const pool = require('./db');

const app = express();
app.use(express.static('public'));
app.use(express.json()); 

const port = Number(process.env.PORT)

const fluelPrice = 40; 

app.get('/vehicles', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM vehicles ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        console.error('Error db:', err.message);
        res.status(500).json({ error: 'ไม่สามารถดึงข้อมูลยานพาหนะได้' });
    }
});

app.get('/vehicles/:id', async (req, res) => {
    try {
        const { id: vehicleId } = req.params;

        const result = await pool.query('SELECT * FROM vehicles WHERE id = $1', [vehicleId]);
        const vehicle = result.rows[0];

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'ไม่พบยานพาหนะ' });
        }
        res.json(vehicle);
    } catch (err) {
        console.error('Error db:', err.message);
        res.status(500).json({ error: 'ไม่สามารถดึงข้อมูลยานพาหนะได้' });
    }
});

app.post('/vehicles', async (req, res) => {
    try {
    const { id, type, km } = req.body;

    if (
    typeof id !== 'string' || id === "" ||
    typeof type !== 'string' || type === "" ||
    typeof km !== 'number' || km <= 0)
    {
        return res.status(400).json({ error: 'ข้อมูลยานพาหนะไม่ถูกต้อง' });
    }

    const result = await pool.query(
        'INSERT INTO vehicles (id, type, km) VALUES ($1, $2, $3) RETURNING *',
        [id, type, km]
    );

    res.status(201).json({
        message: 'เพิ่มข้อมูลยานพาหนะเรียบร้อยแล้ว',
        vehicle: result.rows[0]
    });
    } catch (err) {
    console.error('Error db:', err.message);

    if (err.code === '23505') {
        return res.status(400).json({ error: 'รหัสยานพาหนะซ้ำกัน' });
    }
    res.status(500).json({ error: 'ไม่สามารถเพิ่มข้อมูลยานพาหนะได้' });
    }
});

app.put('/vehicles/:id', async (req, res) => {
    try {
        const { id: vehicleId } = req.params;
        const { type, km } = req.body;
    if (
        typeof type !== 'string' || type === "" ||
        typeof km !== 'number' || km <= 0)
    {
        return res.status(400).json({ error: 'ข้อมูลยานพาหนะไม่ถูกต้อง' });
    }
    const result = await pool.query(
        'UPDATE vehicles SET type = $1, km = $2 WHERE id = $3 RETURNING *',
        [type, km, vehicleId]
    );
    if (result.rows.length === 0) {
        return res.status(404).json({ error: 'ไม่พบยานพาหนะ' });
    }
    res.json({
        message: 'แก้ไขข้อมูลยานพาหนะเรียบร้อยแล้ว',

        vehicle: result.rows[0]
    });
    } catch (err) {
    console.error('Error db:', err.message);
    res.status(500).json({ error: 'ไม่สามารถแก้ไขข้อมูลยานพาหนะได้' });
    }
});

app.delete('/vehicles/:id',async (req,res) => {
    try {
        const { id } = req.params;

        const result =await pool.query(
            'DELETE FROM vehicles WHERE id = $1 RETURNING *',
            [id]
        );
        if (result.rows.length ===0){
            return res.status(400).json({
                error: 'ไม่พบยานพาหนะ'
            });
        }

        res.json({
            message: 'ลบข้อมูลรถสำเร็จ',
            vehicle: result.rows[0]
        });

    } catch (err) {
        console.error('Error db',err.message);

        res.status(500).json({
            error: 'เกิดข้อผิดพลาด'
        });
    }
});

app.post('/calculate', async (req, res) => {
    const { vehicleId, distanceKm } = req.body;

    if (typeof vehicleId !== 'string' || vehicleId === "") {
        return res.status(400).json({ error: 'กรุณาระบุยานพาหนะ' });
    }
    if (typeof distanceKm !== 'string' || distanceKm === " ") {
        return res.status(400).json({ error: 'กรุณาระบุระยะทาง' });
    }

    try {
        const result = await pool.query('SELECT * FROM vehicles WHERE id = $1', [vehicleId]);
        const vehicle = result.rows[0];

        if (!vehicle) {
            return res.status(404).json({ error: 'ไม่พบยานพาหนะ' });
        }

        const distance = Number(distanceKm);
        if (!Number.isFinite(distance) || distance <= 0) {
        return res.status(400).json({error:'ระยะทางต้องเป็นจำนวนมากกว่า 0'});
        }

        const flueTotal = (distance / vehicle.km);
        const total = flueTotal * fluelPrice;
    
    res.json({
        vehicle: vehicle.type,
        distance_Km: distance,
        fuel: flueTotal,
        total : total
    });
    }catch (err) {
    console.error('Error db:', err.message);
    res.status(500).json({ error: 'เกิดข้อผิดพลาดในการคำนวณ' });
    }
});

    app.listen(port,"0.0.0.0", () => {
        console.log(`Server is running on port ${port}`);
    });