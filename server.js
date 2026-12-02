const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Conexão com o banco agroiot_db (criado na Entrega 2)
const db = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'agroiot_db',
  waitForConnections: true,
  connectionLimit: 5
});

// Fallback em memória caso o MySQL local não esteja rodando durante os testes
let memoriaTelemetria = [
  { id: 1, etapa: 1, status_bomba: 'ENCHENDO', nivel_reservatorio: 10, data_hora: new Date(Date.now() - 15000).toISOString() },
  { id: 2, etapa: 2, status_bomba: 'NIVEL_1_ATINGIDO', nivel_reservatorio: 33, data_hora: new Date(Date.now() - 10000).toISOString() },
  { id: 3, etapa: 3, status_bomba: 'NIVEL_2_ATINGIDO', nivel_reservatorio: 66, data_hora: new Date(Date.now() - 5000).toISOString() }
];

let memoriaLogs = [
  { id: 1, equipamento: 'Sistema AgroIoT', estado: 'INICIALIZADO', motivo: 'Boot do servidor web', data_hora: new Date().toISOString() }
];

// ROTA 1: Recebe telemetria do ESP32/Arduino (Entrega 2 + 3)
app.post('/api/telemetria', (req, res) => {
  const { etapa, status_bomba, nivel_reservatorio } = req.body;

  if (etapa === undefined || !status_bomba || nivel_reservatorio === undefined) {
    return res.status(400).json({ error: 'Payload inválido. Envie etapa, status_bomba e nivel_reservatorio.' });
  }

  const sql = 'INSERT INTO leituras_telemetria (etapa, status_bomba, nivel_reservatorio) VALUES (?, ?, ?)';
  db.query(sql, [etapa, status_bomba, nivel_reservatorio], (err, result) => {
    if (err) {
      const novoRegistro = {
        id: memoriaTelemetria.length + 1,
        etapa,
        status_bomba,
        nivel_reservatorio,
        data_hora: new Date().toISOString()
      };
      memoriaTelemetria.push(novoRegistro);
      if (memoriaTelemetria.length > 30) memoriaTelemetria.shift();
      return res.status(201).json({ source: 'memory', data: novoRegistro });
    }
    res.status(201).json({ source: 'mysql', id: result.insertId });
  });
});

// ROTA 2: Retorna histórico recente para o Dashboard e Chart.js
app.get('/api/telemetria/historico', (req, res) => {
  const sql = 'SELECT id, etapa, status_bomba, nivel_reservatorio, data_hora FROM leituras_telemetria ORDER BY id DESC LIMIT 20';
  db.query(sql, (err, rows) => {
    if (err) {
      return res.json({ source: 'memory', dados: memoriaTelemetria });
    }
    res.json({ source: 'mysql', dados: rows.reverse() });
  });
});

// ROTA 3: Envia comando remoto para os atuadores (Bomba / Emergência)
app.post('/api/atuador/rele', (req, res) => {
  const { comando, motivo } = req.body;
  const comandosValidos = ['LIGAR_CICLO', 'DESLIGAR', 'EMERGENCIA'];

  if (!comandosValidos.includes(comando)) {
    return res.status(400).json({ error: 'Comando inválido.' });
  }

  const equipamento = 'Bomba / Válvula de Irrigação (Pinos 0 e 4)';
  const descricaoMotivo = motivo || 'Acionamento remoto via Dashboard Web';

  const sqlLog = 'INSERT INTO log_atuadores (equipamento, estado, motivo) VALUES (?, ?, ?)';
  db.query(sqlLog, [equipamento, comando, descricaoMotivo], (err) => {
    if (err) {
      memoriaLogs.unshift({
        id: memoriaLogs.length + 1,
        equipamento,
        estado: comando,
        motivo: descricaoMotivo,
        data_hora: new Date().toISOString()
      });
    }

    // Atualiza também o estado atual na telemetria
    let novaEtapa = 0;
    let novoNivel = 0;
    if (comando === 'LIGAR_CICLO') {
      novaEtapa = 1;
      novoNivel = 10;
    } else if (comando === 'EMERGENCIA') {
      novaEtapa = 0;
      novoNivel = 0;
    }

    const sqlTel = 'INSERT INTO leituras_telemetria (etapa, status_bomba, nivel_reservatorio) VALUES (?, ?, ?)';
    db.query(sqlTel, [novaEtapa, comando, novoNivel], (errTel) => {
      if (errTel) {
        memoriaTelemetria.push({
          id: memoriaTelemetria.length + 1,
          etapa: novaEtapa,
          status_bomba: comando,
          nivel_reservatorio: novoNivel,
          data_hora: new Date().toISOString()
        });
      }
      res.json({ ok: true, comando, etapa: novaEtapa, nivel_reservatorio: novoNivel });
    });
  });
});

// ROTA 4: Lista logs de acionamento remoto
app.get('/api/atuadores/logs', (req, res) => {
  const sql = 'SELECT id, equipamento, estado, motivo, data_hora FROM log_atuadores ORDER BY id DESC LIMIT 10';
  db.query(sql, (err, rows) => {
    if (err) {
      return res.json({ source: 'memory', logs: memoriaLogs.slice(0, 10) });
    }
    res.json({ source: 'mysql', logs: rows });
  });
});

app.listen(PORT, () => {
  console.log(`Servidor AgroIoT rodando em http://localhost:${PORT}`);
});