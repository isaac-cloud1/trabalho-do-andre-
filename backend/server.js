require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 3000;

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error('Configure SUPABASE_URL e SUPABASE_ANON_KEY no .env');
}

app.use(cors({
    origin: [
        'http://localhost:5500',
        'http://127.0.0.1:5500',
        'http://localhost:5501',
        'http://127.0.0.1:5501',
        'http://localhost:3000',
        'http://127.0.0.1:3000'
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

const verifier = createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
);

// Middleware de autenticação
async function authenticate(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            error: 'Token de autenticação não fornecido.'
        });
    }

    const token = authHeader.substring(7);

    try {
        const { data, error } = await verifier.auth.getUser(token);

        if (error || !data.user) {
            return res.status(401).json({
                error: 'Token inválido ou expirado.'
            });
        }

        req.user = data.user;

        // Cliente Supabase usando o token do usuário
        req.supabase = createClient(
            SUPABASE_URL,
            SUPABASE_ANON_KEY,
            {
                auth: {
                    persistSession: false,
                    autoRefreshToken: false,
                    detectSessionInUrl: false
                },
                global: {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            }
        );

        next();

    } catch (err) {
        return res.status(401).json({
            error: 'Falha na autenticação.'
        });
    }
}

// Validar dados da transação
function validateTransaction(body) {
    const {
        description,
        amount,
        type,
        category,
        date
    } = body || {};

    if (
        typeof description !== 'string' ||
        !description.trim()
    ) {
        return 'Descrição inválida.';
    }

    if (description.trim().length > 200) {
        return 'Descrição muito longa.';
    }

    if (
        amount === undefined ||
        amount === null ||
        amount === '' ||
        !Number.isFinite(Number(amount)) ||
        Number(amount) <= 0
    ) {
        return 'Valor inválido.';
    }

    if (!['income', 'expense'].includes(type)) {
        return 'Tipo de transação inválido.';
    }

    if (
        typeof category !== 'string' ||
        !category.trim()
    ) {
        return 'Categoria inválida.';
    }

    if (category.trim().length > 100) {
        return 'Categoria muito longa.';
    }

    if (
        typeof date !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
        return 'Data inválida.';
    }

    const parsedDate = new Date(`${date}T00:00:00Z`);

    if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== date
    ) {
        return 'Data inválida.';
    }

    return null;
}

// Validar ID
function isValidId(id) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

// Rota de teste
app.get('/api/health', (req, res) => {
    res.json({
        message: 'FinanceControl backend funcionando!'
    });
});

// GET - Listar transações
app.get('/api/transactions', authenticate, async (req, res) => {
    const { data, error } = await req.supabase
        .from('transactions')
        .select('*')
        .eq('user_id', req.user.id)
        .order('date', { ascending: false });

    if (error) {
        return res.status(500).json({
            error: error.message
        });
    }

    res.json(data);
});

// POST - Criar transação
app.post('/api/transactions', authenticate, async (req, res) => {
    const validationError = validateTransaction(req.body);

    if (validationError) {
        return res.status(400).json({
            error: validationError
        });
    }

    const transaction = {
        description: req.body.description.trim(),
        amount: Number(req.body.amount),
        type: req.body.type,
        category: req.body.category.trim(),
        date: req.body.date,
        user_id: req.user.id
    };

    const { data, error } = await req.supabase
        .from('transactions')
        .insert(transaction)
        .select()
        .single();

    if (error) {
        return res.status(500).json({
            error: error.message
        });
    }

    res.status(201).json(data);
});

// PUT - Atualizar transação
app.put('/api/transactions/:id', authenticate, async (req, res) => {
    if (!isValidId(req.params.id)) {
        return res.status(400).json({
            error: 'ID inválido.'
        });
    }

    const validationError = validateTransaction(req.body);

    if (validationError) {
        return res.status(400).json({
            error: validationError
        });
    }

    const updatedTransaction = {
        description: req.body.description.trim(),
        amount: Number(req.body.amount),
        type: req.body.type,
        category: req.body.category.trim(),
        date: req.body.date
    };

    const { data, error } = await req.supabase
        .from('transactions')
        .update(updatedTransaction)
        .eq('id', req.params.id)
        .eq('user_id', req.user.id)
        .select()
        .maybeSingle();

    if (error) {
        return res.status(500).json({
            error: error.message
        });
    }

    if (!data) {
        return res.status(404).json({
            error: 'Transação não encontrada.'
        });
    }

    res.json(data);
});

// DELETE - Excluir transação
app.delete('/api/transactions/:id', authenticate, async (req, res) => {
    if (!isValidId(req.params.id)) {
        return res.status(400).json({
            error: 'ID inválido.'
        });
    }

    const { data, error } = await req.supabase
        .from('transactions')
        .delete()
        .eq('id', req.params.id)
        .eq('user_id', req.user.id)
        .select()
        .maybeSingle();

    if (error) {
        return res.status(500).json({
            error: error.message
        });
    }

    if (!data) {
        return res.status(404).json({
            error: 'Transação não encontrada.'
        });
    }

    res.json({
        message: 'Transação excluída com sucesso.',
        data
    });
});

// Tratamento de rotas inexistentes
app.use((req, res) => {
    res.status(404).json({
        error: 'Rota não encontrada.'
    });
});

// Exportar aplicação para a Vercel
module.exports = app;
pwd
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`FinanceControl API rodando em http://localhost:${PORT}`);
    });
}